# Stubbed

## Screens built

All ten sit inside the designer's app shell, ported from `Figma Build V2`.
Where a screen is hers it is byte-identical and only the data moved to props.

| Route | Source | Data |
| --- | --- | --- |
| `/demo/admin` | Her `AdminDashboard` | Live — Postgres |
| `/demo/thread` | Her `PatientSMS` | Live — thread engine, correction built by `supersede()` |
| `/demo/comparison` | Her `ContentComparison` | Live — rendition pipeline per version |
| `/demo/letter` | Her `AppointmentLetter` | Static — the letter content is the design artefact |
| `/demo/video` | Her `VideoCall` + pre-brief | Call states are hers; the pre-brief is live — ladder, payload, glossary |
| `/demo/queue` | Her `NurseQueue` | Static — clinical surface, out of scope per D5 |
| `/demo/researcher` | Her `ResearcherBuilder` | Static — Epic 9, V2-only, licence unresolved |
| `/demo/renditions` | Mine — no design exists | Live — pipeline at request time |
| `/demo/ladder` | Mine — no design exists | Live — ladder resolver |
| `/demo/correction` | Mine — no design exists | Live — correction orchestrator |

Three screens are static: the letter is a print artefact where the content is
the design, and the queue and instrument builder are out of scope rather than
unfinished. This file is the stub list; the screens do not carry banners.

## Screens built — earlier note

| Route | Walkthrough screen | Backed by |
| --- | --- | --- |
| `/demo` | Console | Blueprint loader |
| `/demo/renditions` | 4 and 5 — renditions, safety gate, exception queue | `rendition/pipeline`, `gate/gate` |
| `/demo/ladder` | 6 — channel ladder | `ladder/resolve` |
| `/demo/thread` | 7 — phone simulator | `thread/thread` |
| `/demo/correction` | 11 — correction console | `correction/orchestrate` |
| `/demo/admin` | 14 — reach, fairness, findings | `evidence/*` |

Every figure on every screen is computed at request time from the synthetic
pack or by running the real pipeline. Nothing on a screen is a literal.

**Not built:** screens 1, 2, 3, 8, 9, 10, 12, 13. Screen 9 (voice capture) is
blocked by N7 rather than deprioritised — the agent platform does not support
four of the five demo languages.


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

## Phase 1 — real providers now wired

`src/lib/providers/elevenlabs.ts` talks to the real API. `RELAY_MODE=live`, or
`useRealProviders: true` per call, swaps them in. Demo remains the default so a
missing env var never spends credits by accident.

| Adapter | Real | Note |
| --- | --- | --- |
| Text to speech | `eleven_v3` | The only model covering the demo language set. Seeded, so a rendition can be reproduced |
| Speech to text | `scribe_v2` | Verified round-trip: all eight entities recovered from real synthesised speech |

**Still not verified:** whether the Urdu, Punjabi and Somali voices are any
good. That needs a native speaker, not a listen. And Scribe's own published
accuracy puts Urdu and Somali in the 25–50% word-error band — see decisions D4.

## Phase 1 — demo adapters

`src/lib/providers/demo.ts` stands in for providers so the pipeline runs
end to end without API keys. What is honestly simulated, and what is not:

| Adapter | Simulated | Honest limit |
| --- | --- | --- |
| `demo-translate` | Returns a `[lang]`-marked frame | **Does not translate.** Sound for the gate, because slots and glossary terms never reach a translation provider anyway |
| `demo-tts` | Deterministic bytes, not audio | No speech is produced. Language coverage is asserted, not measured |
| `demo-scribe` | Transcribes back on a 24-hour clock | The round-trip is a real re-parse, but it is not a real recogniser |
| `demo-rewrite` | Easy read reading-level rewrite | Drift is a fixed −30 minutes rather than a model's actual failure mode |

The round-trip gate is genuine in structure and simulated in substance: the
transcript really is re-parsed and really can block, but a demo recogniser
cannot tell you whether ElevenLabs Scribe would mishear a Somali speaker. That
is what the accented-speech experiment (decisions D4) is for, and it has not
been run yet.
