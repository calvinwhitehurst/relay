/**
 * Text to speech. ElevenLabs is the default for speech.
 *
 * STUBBED — no SDK calls yet. See docs/stubbed.md.
 */
import { AdapterNotImplemented, type SpeechRequest, type SpeechResult, type TtsAdapter } from './types'

class ElevenLabsTts implements TtsAdapter {
  readonly name = 'elevenlabs'

  async synthesise(_request: SpeechRequest): Promise<SpeechResult> {
    throw new AdapterNotImplemented(
      'tts:elevenlabs',
      'Phase 1 wires this. Voice per language must be verified with a native speaker, not by listening.',
    )
  }

  async supportedLanguages(): Promise<readonly string[]> {
    throw new AdapterNotImplemented(
      'tts:elevenlabs',
      'Coverage for pl, ur, pa, syl and so must be verified against the provider rather than assumed.',
    )
  }
}

export const tts: TtsAdapter = new ElevenLabsTts()
