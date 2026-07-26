/**
 * Real ElevenLabs adapters. The only file in the codebase that talks to them.
 *
 * `RELAY_MODE=demo` swaps these for the fixtures in `demo.ts`; nothing else in
 * the pipeline changes, and no service knows which is in use.
 */
import { createHash } from 'node:crypto'
import type {
  SpeechRequest,
  SpeechResult,
  SttAdapter,
  TranscriptionRequest,
  TranscriptionResult,
  TtsAdapter,
} from './types'

const API = 'https://api.elevenlabs.io/v1'

/** Default voice. Held consistent per language: a patient hearing a different
 *  voice each time has no way to know it is the same service. */
const VOICE = process.env.ELEVENLABS_VOICE_ID ?? 'JBFqnCBsd6RMkjVDRZzb'

/** Matches the fixture pack's seed, so the whole demo is one deterministic run. */
const DEFAULT_SEED = 20260725

const key = (): string => {
  const value = process.env.ELEVENLABS_API_KEY
  if (!value) throw new Error('ELEVENLABS_API_KEY is not set')
  return value
}

const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16)

/**
 * Scribe takes ISO 639-3, while the needs record and the blueprint use BCP-47.
 *
 * Mapped explicitly rather than mangled, because the failure mode of a guess is
 * silent: an unrecognised code makes Scribe auto-detect, and auto-detection on
 * a language it handles poorly produces a confident transcript in the wrong
 * language rather than an error.
 *
 * Sylheti is absent from Scribe's list entirely, which is consistent with
 * everything else: it has no written form, no synthesis voice and no
 * recogniser, and resolves to a live interpreter.
 */
const SCRIBE_LANGUAGE: Record<string, string> = {
  'en-GB': 'eng', en: 'eng',
  ur: 'urd',
  pa: 'pan',
  so: 'som',
  pl: 'pol',
  bn: 'ben',
}

export const scribeLanguageCode = (bcp47: string | undefined): string | undefined =>
  bcp47 ? SCRIBE_LANGUAGE[bcp47] : undefined

class ElevenLabsTts implements TtsAdapter {
  readonly name = 'elevenlabs'

  async synthesise(request: SpeechRequest): Promise<SpeechResult> {
    // eleven_v3 is the only model that covers the demo language set. Flash and
    // Multilingual v2 carry Polish and English and nothing else we need.
    const modelId = process.env.ELEVENLABS_TTS_MODEL ?? 'eleven_v3'
    const outputFormat = request.outputFormat ?? 'mp3_44100_128'
    const voiceId = request.voiceId ?? VOICE

    const response = await fetch(
      `${API}/text-to-speech/${voiceId}?output_format=${outputFormat}`,
      {
        method: 'POST',
        headers: { 'xi-api-key': key(), 'content-type': 'application/json' },
        body: JSON.stringify({
          text: request.text,
          model_id: modelId,
          // Seeded by default. Without one, the same text produces different
          // audio on every call, and "any rendition can be reproduced and
          // re-gated" stops being true — observed directly: consecutive runs
          // of this letter transcribed the date three different ways.
          seed: request.seed ?? DEFAULT_SEED,
        }),
      },
    )
    if (!response.ok) {
      throw new Error(`elevenlabs tts ${response.status}: ${await response.text()}`)
    }

    return {
      audio: await response.arrayBuffer(),
      modelId,
      voiceId,
      seed: request.seed ?? null,
      voiceSettings: { stability: 0.5, similarity_boost: 0.75 },
      outputFormat,
      textHash: hash(request.text),
    }
  }

  async supportedLanguages(): Promise<readonly string[]> {
    const response = await fetch(`${API}/models`, { headers: { 'xi-api-key': key() } })
    if (!response.ok) throw new Error(`elevenlabs models ${response.status}`)
    const models = (await response.json()) as {
      model_id: string
      languages?: { language_id: string }[]
    }[]
    const model = models.find((m) => m.model_id === (process.env.ELEVENLABS_TTS_MODEL ?? 'eleven_v3'))
    return (model?.languages ?? []).map((l) => l.language_id)
  }
}

class ScribeStt implements SttAdapter {
  readonly name = 'elevenlabs-scribe'

  async transcribe(request: TranscriptionRequest): Promise<TranscriptionResult> {
    // Invariant 9. Disfluencies and false starts are evidence, so the flag that
    // strips them is never set — and is rejected here rather than trusted to a
    // provider default.
    if (request.noVerbatim) {
      throw new Error('stt: no_verbatim is never enabled. Verbatim transcripts are an invariant.')
    }
    if (!(request.audio instanceof ArrayBuffer)) {
      throw new Error('scribe: streaming transcription is not wired yet')
    }

    const modelId = process.env.ELEVENLABS_STT_MODEL ?? 'scribe_v2'
    const form = new FormData()
    form.append('file', new Blob([request.audio], { type: 'audio/mpeg' }), 'audio.mp3')
    form.append('model_id', modelId)
    // Omitted where we have no mapping, so Scribe auto-detects rather than
    // rejecting the request. Sending a language it does not know is worse than
    // sending none.
    const code = scribeLanguageCode(request.language)
    if (code) form.append('language_code', code)

    const response = await fetch(`${API}/speech-to-text`, {
      method: 'POST',
      headers: { 'xi-api-key': key() },
      body: form,
    })
    if (!response.ok) {
      throw new Error(`elevenlabs scribe ${response.status}: ${await response.text()}`)
    }

    const body = (await response.json()) as {
      text: string
      language_code?: string
      language_probability?: number
      words?: { text: string; logprob?: number; type?: string }[]
    }

    // Scribe reports per-word log probabilities rather than a single confidence.
    // The mean over real words is the honest summary; it is NOT a word error
    // rate, and the fairness panel is careful about the difference.
    const words = (body.words ?? []).filter((w) => w.type === 'word' && typeof w.logprob === 'number')
    const asrConfidence = words.length
      ? words.reduce((sum, w) => sum + Math.exp(w.logprob!), 0) / words.length
      : (body.language_probability ?? 0)

    return {
      transcript: body.text,
      asrConfidence: Math.round(asrConfidence * 1000) / 1000,
      engine: 'elevenlabs-scribe',
      engineVersion: modelId,
      speakerCount: 1,
    }
  }
}

export const elevenLabsTts: TtsAdapter = new ElevenLabsTts()
export const scribeStt: SttAdapter = new ScribeStt()

/** True when real providers should be used. Demo mode is the default, so a
 *  missing env var never spends credits by accident. */
export const useRealProviders = (): boolean =>
  process.env.RELAY_MODE === 'live' && Boolean(process.env.ELEVENLABS_API_KEY)
