# Stubbed

Every stub in the build, so the demo slide is accurate rather than optimistic.
Keep this current as things are wired — an out-of-date stub list is worse than
none, because it gets read aloud.

## Provider adapters — all five stubbed

| Adapter | File | Wired in | Note |
| --- | --- | --- | --- |
| Text to speech | `src/lib/providers/tts.ts` | Phase 1 | ElevenLabs. Voice per language must be verified with a native speaker |
| Speech to text | `src/lib/providers/stt.ts` | Phase 1 | ElevenLabs Scribe. Needed for the round-trip gate |
| Translation | `src/lib/providers/translate.ts` | Phase 1 | Provider not yet chosen |
| Language ID, audio | `src/lib/providers/langid-audio.ts` | Phase 3 | Urdu and Hindi are spoken-identical |
| Language ID, text | `src/lib/providers/langid-text.ts` | Phase 3 | Somali is a known weak point |

All five throw `AdapterNotImplemented` with a reason. None makes an SDK call.

## Not built, and stated on the slide

- Real EHR integration — the outbound FHIR payload is shown, not delivered
- Print handoff and braille production — partner integrations, nothing is embossed
- Live interpreter connection — the video bridge is stubbed; interpreters are
  recorded humans, visibly labelled, never an avatar
- Real clinical rules — the red-flag lexicon is illustrative
- Validated instrument handling — no licensed instrument is reproduced
- Production telephony — calls run in the browser
- SMS gateway — nothing leaves the machine

## Data

The synthetic fixture pack is incomplete: ten of its sixteen files are absent
and its generator cannot rebuild them. See `docs/decisions.md` N6.
