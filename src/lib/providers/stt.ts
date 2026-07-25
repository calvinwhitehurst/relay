/**
 * Speech to text. ElevenLabs Scribe is the default.
 *
 * STUBBED — no SDK calls yet. See docs/stubbed.md.
 */
import {
  AdapterNotImplemented,
  type SttAdapter,
  type TranscriptionRequest,
  type TranscriptionResult,
} from './types'

class ScribeStt implements SttAdapter {
  readonly name = 'elevenlabs-scribe'

  async transcribe(request: TranscriptionRequest): Promise<TranscriptionResult> {
    // Invariant 9, asserted at the adapter boundary rather than trusted to a
    // provider default. Disfluencies and false starts are evidence.
    if (request.noVerbatim) {
      throw new Error('stt: no_verbatim is never enabled. Verbatim transcripts are an invariant.')
    }
    throw new AdapterNotImplemented('stt:elevenlabs-scribe', 'Phase 1 wires this for the round-trip gate.')
  }
}

export const stt: SttAdapter = new ScribeStt()
