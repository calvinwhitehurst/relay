/**
 * Spoken-language identification. Pluggable — LANGID_AUDIO_PROVIDER.
 *
 * STUBBED — no SDK calls yet. See docs/stubbed.md.
 */
import { AdapterNotImplemented, type LangIdAudioAdapter, type LanguageDetection } from './types'

class PluggableLangIdAudio implements LangIdAudioAdapter {
  readonly name = process.env.LANGID_AUDIO_PROVIDER ?? 'unset'

  async detect(_audio: ArrayBuffer): Promise<LanguageDetection> {
    throw new AdapterNotImplemented(
      `langid-audio:${this.name}`,
      'Urdu and Hindi are spoken-identical; audio detection cannot separate them and must not pretend to.',
    )
  }
}

export const langIdAudio: LangIdAudioAdapter = new PluggableLangIdAudio()
