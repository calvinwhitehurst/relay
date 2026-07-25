/**
 * Provider adapter contracts.
 *
 * No provider SDK is imported anywhere outside its own adapter file. A screen
 * or a service that imports `elevenlabs` directly has broken the rule that lets
 * translation and language-ID providers be swapped without touching either.
 */

export type LanguageTag = string

/** Thrown by an unimplemented adapter. Carries the reason, so a stub that
 *  reaches a demo says what is missing rather than failing opaquely. */
export class AdapterNotImplemented extends Error {
  constructor(adapter: string, detail?: string) {
    super(
      `${adapter} is stubbed and has no implementation yet.` +
        (detail ? ` ${detail}` : '') +
        ' Every stub is listed in docs/stubbed.md.',
    )
    this.name = 'AdapterNotImplemented'
  }
}

// ---------------------------------------------------------------- tts

export interface SpeechRequest {
  text: string
  language: LanguageTag
  /** Held consistent per language. A patient hearing a different voice each
   *  time has no way to know it is the same service. */
  voiceId?: string
  seed?: number
  outputFormat?: string
}

export interface SpeechResult {
  audio: ArrayBuffer
  /** Persisted on the rendition row so any rendition can be reproduced and
   *  re-gated. Without these a round-trip gate result is unrepeatable. */
  modelId: string
  voiceId: string
  seed: number | null
  voiceSettings: Record<string, unknown>
  outputFormat: string
  textHash: string
}

export interface TtsAdapter {
  readonly name: string
  synthesise(request: SpeechRequest): Promise<SpeechResult>
  /** Languages this provider can actually voice. Verified against the provider,
   *  not assumed — a language in the demo set with no voice is a finding. */
  supportedLanguages(): Promise<readonly LanguageTag[]>
}

// ---------------------------------------------------------------- stt

export interface TranscriptionRequest {
  audio: ArrayBuffer | ReadableStream
  language?: LanguageTag
  /**
   * Always false. Disfluencies and false starts are evidence (invariant 9).
   * Present as a field only so that an adapter can assert on it rather than
   * silently accept a provider default that strips them.
   */
  noVerbatim?: false
}

export interface TranscriptionResult {
  transcript: string
  /** Recognition confidence. Never conflated with extraction confidence — they
   *  are separate columns on separate tables for exactly this reason. */
  asrConfidence: number
  engine: string
  engineVersion: string
  speakerCount?: number
}

export interface SttAdapter {
  readonly name: string
  transcribe(request: TranscriptionRequest): Promise<TranscriptionResult>
}

// ---------------------------------------------------------------- translate

export interface TranslationRequest {
  /**
   * The frame only. Typed slots are never sent to a translation provider —
   * dates, times, doses and phone numbers are substituted after translation.
   * That is what lets the safety gate pass by construction rather than by luck.
   */
  frame: string
  from: LanguageTag
  to: LanguageTag
  /** Protected spans handled the same way as slots. */
  glossaryTerms?: readonly string[]
}

export interface TranslationResult {
  frame: string
  provider: string
  modelId?: string
}

export interface TranslateAdapter {
  readonly name: string
  translateFrame(request: TranslationRequest): Promise<TranslationResult>
}

// ---------------------------------------------------------------- language id

export interface LanguageDetection {
  language: LanguageTag
  /** Raw, unthresholded. Thresholds are applied per language from
   *  detector_reliability, never as a global constant. */
  rawConfidence: number
  detector: string
  detectorVersion: string
  modality: 'audio' | 'text'
  speakerCount?: number
}

export interface LangIdAudioAdapter {
  readonly name: string
  detect(audio: ArrayBuffer): Promise<LanguageDetection>
}

export interface LangIdTextAdapter {
  readonly name: string
  detect(text: string): Promise<LanguageDetection>
}
