/**
 * The rendition pipeline: one payload in, a fan-out of gated renditions out.
 *
 * Order matters and is not arbitrary.
 *
 *   1. Render. Frame translated where needed, slots substituted after.
 *   2. Rewrite, for easy read only. The one model-based step, and therefore
 *      the only place entity drift can originate.
 *   3. Gate pass 1. Every rendition, before anything is synthesised or sent.
 *   4. Synthesise, audio only, and only if pass 1 passed. Never spend a
 *      provider call on a rendition already known to be wrong.
 *   5. Gate pass 2. Round-trip the generated audio.
 *
 * A blocked rendition stops here and routes to a human. Nothing auto-clears
 * and nothing is retried — the stuck state is the feature.
 */
import { gatePreSynthesis, gateRoundTrip, type GateResult } from '../gate/gate'
import type { Payload } from '../payload/types'
import { elevenLabsTts, scribeStt, useRealProviders } from '../providers/elevenlabs'
import { demoRewrite, demoStt, demoTranslate, demoTts, type DemoSttOptions, type RewriteAdapter } from '../providers/demo'
import { render, RenditionRefused, type Rendition, type RenditionTarget } from './render'

export interface ExceptionEntry {
  renditionId: string
  reasonCode: string
  ruleId: string | null
  rulesetVersion: string
  owner: string
  pass: string
  /** Nothing auto-clears a block. There is no `retry` here by design. */
  state: 'open'
  autoRetried: false
}

export interface PipelineOutcome {
  rendition: Rendition | null
  /** Refusals are not gate blocks. A signed language resolving to a channel
   *  class change is correct behaviour, not a failure to render. */
  refused: { reasonCode: string; message: string } | null
  gateResults: GateResult[]
  released: boolean
  exception: ExceptionEntry | null
}

export interface PipelineOptions {
  target: RenditionTarget
  language: string
  /** Injected so a test can choose a faithful or a drifting rewriter. Defaults
   *  to faithful — drift is something a test opts into, never a surprise. */
  rewriter?: RewriteAdapter
  stt?: DemoSttOptions
  /** Overrides RELAY_MODE. Real providers spend credits, so a test opts in
   *  explicitly rather than inheriting an environment. */
  useRealProviders?: boolean
}

export const runRendition = async (
  payload: Payload,
  options: PipelineOptions,
): Promise<PipelineOutcome> => {
  const { target, language } = options

  // ---- 1. render
  let rendition: Rendition
  try {
    const translatedFrame =
      language === 'en-GB'
        ? undefined
        : (await demoTranslate.translateFrame({ frame: payload.frame, from: 'en-GB', to: language })).frame

    rendition = render(payload, { target, language, translatedFrame })
  } catch (error) {
    if (error instanceof RenditionRefused) {
      return {
        rendition: null,
        refused: { reasonCode: error.reasonCode, message: error.message },
        gateResults: [],
        released: false,
        exception: null,
      }
    }
    throw error
  }

  // ---- 2. rewrite
  //
  // Easy read always goes through a rewriter, because reading-level adjustment
  // is a rewrite by definition and is the one genuinely model-based step in
  // this pipeline.
  //
  // Any other target rewrites only when a caller supplies one explicitly. That
  // is what lets a fault injection put drifted text in front of the gate for
  // every rendition rather than only the easy read — the fault changes the
  // input and the gate reaches its own conclusion, which is the difference
  // between demonstrating the gate and faking it.
  if (target === 'easy_read' || options.rewriter) {
    const rewriter = options.rewriter ?? demoRewrite.faithful
    const rewritten = await rewriter.rewrite(rendition.text)
    rendition = reconcileAfterRewrite(rendition, rewritten)
  }

  // ---- 3. gate, pass 1
  const gateResults: GateResult[] = []
  const pass1 = gatePreSynthesis(payload, rendition)
  gateResults.push(pass1)
  if (pass1.outcome === 'blocked') {
    return { rendition, refused: null, gateResults, released: false, exception: toException(pass1) }
  }

  // ---- 4. synthesise, audio only
  if (target === 'audio') {
    // The adapter swap happens here and nowhere else. Same pipeline, same gate,
    // same events in both modes.
    const real = options.useRealProviders ?? useRealProviders()
    const tts = real ? elevenLabsTts : demoTts
    const speech = await tts.synthesise({ text: rendition.text, language })
    rendition = {
      ...rendition,
      audio: {
        modelId: speech.modelId,
        voiceId: speech.voiceId,
        seed: speech.seed,
        voiceSettings: speech.voiceSettings,
        outputFormat: speech.outputFormat,
        textHash: speech.textHash,
      },
    }

    // ---- 5. gate, pass 2
    const stt = real ? scribeStt : demoStt(options.stt)
    const transcription = await stt.transcribe({
      audio: speech.audio,
      language,
      noVerbatim: false,
    })
    const pass2 = gateRoundTrip(payload, rendition, transcription.transcript)
    gateResults.push(pass2)
    if (pass2.outcome === 'blocked') {
      return { rendition, refused: null, gateResults, released: false, exception: toException(pass2) }
    }
  }

  // Easy read never releases on a gate pass alone. Human approval is a
  // separate gate, and a correction never inherits a prior approval.
  const released = rendition.humanReview.status === 'not_required'

  return { rendition, refused: null, gateResults, released, exception: null }
}

/**
 * After a rewrite the text has changed, so the slot offsets recorded at render
 * time are stale. Re-locate each rendered slot in the new text.
 *
 * A slot the rewriter altered will not be found verbatim — and that is the
 * point. Whatever now sits in its place is recovered so the gate compares
 * against reality rather than against what we intended to render.
 *
 * Re-location is by **entity kind and ordinal position**, not by text shape.
 * Shape matching is unsafe here: this letter contains two times, and a drifted
 * "11:35am" matched against the pattern of "12:05pm" will happily find the
 * *other* time, "10:30pm", and report a drift that never happened. Order is
 * the one thing a prose rewrite reliably preserves.
 */
const reconcileAfterRewrite = (rendition: Rendition, rewritten: string): Rendition => {
  const seenByKind = new Map<string, number>()

  return {
    ...rendition,
    text: rewritten,
    slots: rendition.slots.map((slot) => {
      const ordinal = seenByKind.get(slot.kind) ?? 0
      seenByKind.set(slot.kind, ordinal + 1)

      const exact = rewritten.indexOf(slot.rendered)
      if (exact >= 0) {
        return { ...slot, start: exact, end: exact + slot.rendered.length }
      }

      const candidate = nthCandidate(rewritten, slot.kind, ordinal)
      if (!candidate) {
        // Nothing of this kind remains where one was rendered. The gate reads
        // this as the entity having been dropped, which is the correct block.
        return { ...slot, rendered: '', start: -1, end: -1 }
      }
      return {
        ...slot,
        rendered: candidate.raw,
        start: candidate.index,
        end: candidate.index + candidate.raw.length,
      }
    }),
  }
}

/**
 * Candidate patterns for re-locating an entity after a rewrite.
 *
 * Deliberately permissive: the job is to find *what is there*, not to decide
 * whether it is right. Deciding is the gate's, on normalised values.
 */
const KIND_PATTERNS: Partial<Record<string, RegExp>> = {
  time: /\b\d{1,2}\s*[:.]\s*\d{2}\s*(?:am|pm)?/gi,
  date: /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}\s+[a-z]+\.?\s+\d{2,4}|\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4})/gi,
  dose: /\b\d+(?:\.\d+)?\s*(?:mg|mcg|µg|g|ml|units?)\b/gi,
  quantity: /\b\d+(?:\.\d+)?\s*(?:tablets?|capsules?|puffs?|drops?|units?)\b/gi,
  phone: /(?:\+?\d[\d\s().-]{8,}\d)/g,
}

const nthCandidate = (
  text: string,
  kind: string,
  ordinal: number,
): { raw: string; index: number } | null => {
  const pattern = KIND_PATTERNS[kind]
  if (!pattern) return null
  const matches = [...text.matchAll(new RegExp(pattern.source, pattern.flags))]
  const match = matches[ordinal]
  if (!match || match.index === undefined) return null
  return { raw: match[0].trim(), index: match.index }
}

const toException = (result: GateResult): ExceptionEntry => ({
  renditionId: result.renditionId,
  reasonCode: result.reasonCode!,
  ruleId: result.ruleId,
  rulesetVersion: result.rulesetVersion,
  owner: result.owner!,
  pass: result.pass,
  state: 'open',
  autoRetried: false,
})
