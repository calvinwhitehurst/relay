/**
 * Demo-mode adapters.
 *
 * `RELAY_MODE=demo` swaps adapters at the edges only. Same code, same services,
 * same events in both modes — these stand in for the provider, not for the
 * pipeline.
 *
 * What is honestly simulated and what is not:
 *
 *   Translation — returns a marked frame. It does NOT translate. That is
 *   sound for the gate's purposes, because slots and glossary terms never
 *   reach a translation provider anyway, so the gate's job is unchanged.
 *
 *   Text to speech — returns a deterministic byte string, not audio.
 *
 *   Speech to text — the interesting one. It transcribes what was "spoken"
 *   back into a DIFFERENT surface form: a 24-hour clock where the source used
 *   12-hour. A round-trip that returned the input unchanged would be a
 *   tautology and would prove nothing. Re-parsing a genuinely different string
 *   is what makes the round-trip a real check.
 */
import { createHash } from 'node:crypto'
import type {
  LanguageDetection,
  LangIdTextAdapter,
  SpeechRequest,
  SpeechResult,
  SttAdapter,
  TranscriptionRequest,
  TranscriptionResult,
  TranslateAdapter,
  TranslationRequest,
  TranslationResult,
  TtsAdapter,
} from './types'

const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16)

// ---------------------------------------------------------------- tts
class DemoTts implements TtsAdapter {
  readonly name = 'demo-tts'

  async synthesise(request: SpeechRequest): Promise<SpeechResult> {
    // Deterministic stand-in. The text is carried inside the "audio" so the
    // demo STT can recover it, which is what makes the round-trip runnable
    // without a provider.
    const payload = Buffer.from(request.text, 'utf8')
    return {
      audio: payload.buffer.slice(payload.byteOffset, payload.byteOffset + payload.byteLength) as ArrayBuffer,
      modelId: 'demo-tts-v1',
      voiceId: request.voiceId ?? `demo-voice-${request.language}`,
      seed: request.seed ?? 20260725,
      voiceSettings: { stability: 0.5, similarity: 0.75 },
      outputFormat: request.outputFormat ?? 'mp3_44100_128',
      textHash: hash(request.text),
    }
  }

  async supportedLanguages(): Promise<readonly string[]> {
    // Sylheti is absent deliberately, and that absence is a finding rather
    // than a gap to paper over: it forces the interpreter path the hero
    // patient's profile already demands.
    return ['en-GB', 'ur', 'pl', 'pa', 'so']
  }
}

// ---------------------------------------------------------------- stt

/**
 * Rewrites a 12-hour clock as 24-hour, so the transcript differs in text from
 * the rendition while meaning the same thing.
 */
const toTwentyFourHour = (text: string): string =>
  text.replace(/\b(\d{1,2}):(\d{2})\s*(am|pm)\b/gi, (_all, h: string, m: string, meridiem: string) => {
    let hours = Number(h)
    if (meridiem.toLowerCase() === 'pm' && hours < 12) hours += 12
    if (meridiem.toLowerCase() === 'am' && hours === 12) hours = 0
    return `${String(hours).padStart(2, '0')}:${m}`
  })

export interface DemoSttOptions {
  /**
   * Simulates a synthesiser or recogniser losing a value — the failure pass 1
   * structurally cannot catch, because the text was correct before it was
   * spoken. Applied as a transform on the recovered transcript.
   */
  mishear?: (transcript: string) => string
}

class DemoStt implements SttAdapter {
  readonly name = 'demo-scribe'
  constructor(private readonly options: DemoSttOptions = {}) {}

  async transcribe(request: TranscriptionRequest): Promise<TranscriptionResult> {
    if (request.noVerbatim) {
      throw new Error('stt: no_verbatim is never enabled. Verbatim transcripts are an invariant.')
    }
    const buffer = request.audio
    if (!(buffer instanceof ArrayBuffer)) {
      throw new Error('demo-scribe: streaming transcription is not simulated')
    }
    let transcript = toTwentyFourHour(Buffer.from(buffer).toString('utf8'))
    if (this.options.mishear) transcript = this.options.mishear(transcript)

    return {
      transcript,
      asrConfidence: 0.94,
      engine: 'demo-scribe',
      engineVersion: '1.0.0',
      speakerCount: 1,
    }
  }
}

// ---------------------------------------------------------------- translate
class DemoTranslate implements TranslateAdapter {
  readonly name = 'demo-translate'

  async translateFrame(request: TranslationRequest): Promise<TranslationResult> {
    // Placeholders must survive verbatim — they are substituted after this
    // returns. A provider that mangled them would be caught by the gate as a
    // missing entity, which is the correct failure.
    return {
      frame: `[${request.to}] ${request.frame}`,
      provider: this.name,
      modelId: 'demo-translate-v1',
    }
  }
}

// ---------------------------------------------------------------- langid
class DemoLangIdText implements LangIdTextAdapter {
  readonly name = 'demo-langid-text'

  async detect(text: string): Promise<LanguageDetection> {
    // Script-based, which is honest about what text language ID can actually
    // do. Urdu and Hindi are spoken-identical but script-distinct, so text
    // detection separates them where audio detection cannot.
    const language = /[؀-ۿ]/.test(text)
      ? 'ur'
      : /[਀-੿]/.test(text)
        ? 'pa'
        : 'en-GB'
    return {
      language,
      rawConfidence: 0.88,
      detector: this.name,
      detectorVersion: '1.0.0',
      modality: 'text',
    }
  }
}

// ---------------------------------------------------------------- rewrite

/**
 * Easy read reading-level rewrite.
 *
 * This is the one genuinely model-based step in the rendition pipeline, and so
 * it is the one place entity drift can actually originate. The frame-and-slot
 * model protects translation by never sending slots to the provider; a rewrite
 * has to touch the whole sentence, numbers included.
 *
 * The demo rewriter reproduces that failure honestly: it shifts every time it
 * finds back by 30 minutes. The drift is COMPUTED FROM THE SOURCE, not
 * hardcoded — change the fixture's appointment time and the drifted value moves
 * with it, and the gate still blocks. A planted failure that only works for one
 * hardcoded value proves nothing.
 */
export interface RewriteAdapter {
  readonly name: string
  rewrite(text: string): Promise<string>
}

class DemoDriftingRewrite implements RewriteAdapter {
  readonly name = 'demo-rewrite-drifting'
  constructor(private readonly driftMinutes = -30) {}

  async rewrite(text: string): Promise<string> {
    return text.replace(/\b(\d{1,2}):(\d{2})\s*(am|pm)\b/gi, (all, h: string, m: string, meridiem: string) => {
      let total = (Number(h) % 12) * 60 + Number(m)
      if (meridiem.toLowerCase() === 'pm') total += 12 * 60
      total = (total + this.driftMinutes + 24 * 60) % (24 * 60)
      const hours24 = Math.floor(total / 60)
      const mins = total % 60
      const display = hours24 % 12 === 0 ? 12 : hours24 % 12
      const suffix = hours24 < 12 ? 'am' : 'pm'
      return `${display}:${String(mins).padStart(2, '0')}${suffix}`
    })
  }
}

class DemoFaithfulRewrite implements RewriteAdapter {
  readonly name = 'demo-rewrite-faithful'
  async rewrite(text: string): Promise<string> {
    return text
  }
}

// ---------------------------------------------------------------- exports
export const demoTts = new DemoTts()
export const demoStt = (options?: DemoSttOptions) => new DemoStt(options)
export const demoTranslate = new DemoTranslate()
export const demoLangIdText = new DemoLangIdText()
export const demoRewrite = {
  faithful: new DemoFaithfulRewrite(),
  drifting: (minutes?: number) => new DemoDriftingRewrite(minutes),
}
