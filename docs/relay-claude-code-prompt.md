# Relay: Claude Code setup

Two artefacts. Commit the first, paste the second.

---

# PART 1: `CLAUDE.md`

Save this at the repo root before you start. Claude Code reads it every session, so it does not need to be re-explained.

```markdown
# Relay

Patient communications platform for a health institution. Renders one authored
message into every format and language a patient can actually use, delivers it
across the right channel, captures the response, and proves who was reached.

## Source of truth

`docs/relay-service-blueprint.v1.json` is canonical. It is data, not
documentation. Services read it at runtime. Do not duplicate its contents into
constants, and do not hand-maintain a second copy of anything in it.

`docs/relay-blueprint.schema.json` validates it (JSON Schema draft 2020-12).
Validation runs in CI. A change that breaks the schema is a breaking change to
every consumer.

Generate TypeScript types from the schema into `src/lib/blueprint/types.ts`.
Never hand-write them.

Other specs in `docs/` describe screens and the demo environment. Read them
before building a screen. Do not restate them in code comments.

## Stack

- Next.js, App Router, TypeScript
- Supabase: Postgres, Auth, Storage, Realtime, Edge Functions
- Deploy target: Firebase App Hosting. Must remain deployable to Vercel.
- ElevenLabs for TTS and STT, behind an adapter

## Portability rule

Deployment target is not settled. Nothing may depend on a host-specific
primitive.

- All route handlers run on the Node runtime. Never `export const runtime = 'edge'`.
- No `@vercel/functions`, no `waitUntil`, no Vercel KV, no Firebase Functions
  imports in app code.
- All background and queued work runs in Supabase Edge Functions under
  `supabase/functions/`. The Next.js app enqueues; it does not process.
- Any host-specific config lives in `firebase.json` or `vercel.json` only.

If a task seems to need a host primitive, stop and ask.

## Provider adapters

Every external provider sits behind an interface in `src/lib/providers/`.
No provider SDK is imported anywhere outside its own adapter file.

- `tts.ts` (ElevenLabs)
- `stt.ts` (ElevenLabs Scribe)
- `translate.ts` (pluggable)
- `langid-audio.ts` and `langid-text.ts` (pluggable)

ElevenLabs is the default for speech. Translation and language ID providers must
be swappable without touching a screen or a service.

## Invariants

These are not preferences. Each one gets a test in `tests/invariants/` that
fails the build when violated. Do not implement any of them as a config flag.

1. **No speech synthesis for signed or tactile languages.** BSL and tactile
   languages resolve to a channel class change (video plus interpreter, or in
   person), never to a rendition. Enforced by a DB check constraint and a guard
   clause that throws. There is no synthetic signing avatar in this codebase,
   not even as a placeholder.

2. **The safety gate is rule-based and never model-based.** It compares
   normalised entity values (dates, times, doses, quantities, phone numbers,
   named contacts) between source and rendition. No model output may determine
   pass or fail. Every result carries a rule id and a ruleset version.

3. **No individual risk scoring exists.** Not disabled, not gated: absent.
   Captured images route to a human queue with no assessment, classification or
   score. The analysis panel is empty and says so.

4. **Two-track language correction.** Model-assisted detection may re-render
   in-flight contacts (track A). It may never write a confirmed language to the
   needs record (track B). Track B writes `provisional` and requires an asserted
   source to confirm. Provenance required: source channel, timestamp, detection
   confidence, original utterance.

5. **The voice agent identifies itself as automated in its first sentence**, in
   the patient's language, every time. Implemented as a per-language
   `first_message`, never as a system prompt instruction. A startup assertion
   fails the build if any configured language lacks one.

6. **No state communicated by colour alone.** Every status carries a word.
   Applies to every screen.

7. **Illustrative baselines are labelled on screen.** The UI reads the
   `baseline_is_illustrative` flag from the blueprint. It does not rely on
   anyone remembering.

8. **Corrected easy read re-enters human review.** A correction never inherits
   a prior approval.

9. **Verbatim transcripts.** Never enable `no_verbatim` on speech to text.
   Disfluencies and false starts are evidence.

## Design system

A designer owns the visual language. You implement it. You do not invent it.

- `design/design-tokens.json` is the designer's export and is the source of
  truth. **Never edit it.** It is replaced wholesale when she re-exports.
- `src/styles/tokens.css` is **generated** from that JSON by
  `scripts/build-tokens.ts`. Never hand-edit the CSS. Re-run the script.
- Components consume the generated custom properties only. No hex values, no
  `rgb()`, no Tailwind colour literals, no arbitrary spacing values.
- If a token you need does not exist in her export, add a line to
  `docs/tokens.requested.md` naming the semantic role required and where it is
  needed, then use the nearest existing token meanwhile. That file is her
  inbox. Do not invent a value and do not silently approximate.
- Build components structurally: correct semantic HTML, real ARIA, managed
  focus, state exposed as `data-*` attributes so her styling attaches without
  a refactor.
- Logical CSS properties throughout (`margin-inline-start`, not
  `margin-left`). Urdu is in the demo language set and the layout must mirror
  under `dir="rtl"` without a second stylesheet.
- WCAG 2.2 AA is a hard requirement, including on the demo sandbox itself.
  An inaccessible demo of an accessibility product is an argument against it.

## Demo languages

Five plus BSL. Each is in the set because it breaks a different assumption, so
do not quietly drop one to simplify a code path.

- `pl` Polish: control case, detectors reliable
- `ur` Urdu: spoken-identical to Hindi, script-distinct, RTL
- `pa` Punjabi: one language, two scripts (Shahmukhi, Gurmukhi)
- `syl` Sylheti: recorded as Bengali, no script in practical use, so no written
  rendition is ever valid. Must resolve to voice or interpreter.
- `so` Somali: known weak point for text LID. Exercises per-language thresholds.
- BSL: not a spoken or written language. Channel class change only.

Font stack must cover Perso-Arabic, Gurmukhi and Latin. Use Noto or equivalent
with real coverage, and verify rendering rather than assuming.

## Demo mode

`RELAY_MODE=demo` swaps adapters at the edges only. Same code, same services,
same events in both modes. Never build a separate demo app.

Demo mode requires no login, but **RLS stays on**. Scope every row by
`demo_session_id` and write policies against a session header. Reset is a
scoped delete. The clock is a per-session offset column, never a global.

Four demo controls: Reset, Clock (advance 1h / 4h / 24h), Persona switch, Fault
injection (gate block, delivery bounce, low ASR confidence, interpreter
unavailable, language mismatch).

## Conventions

- Migrations are SQL files in `supabase/migrations/`, never applied by hand.
- Server-only secrets never reach a client component. The Supabase service role
  key appears only in route handlers and Edge Functions.
- Emit blueprint events by name. Every event lands in the append-only audit log.
- Synthetic data must be visibly synthetic. No plausible NHS number, no real
  trust name, no licensed instrument.
- Prefer boring, readable code. This is a 24 hour build that has to be
  explainable to a judge.
```

---

# PART 2: Kickoff prompt

Paste this into Claude Code once `CLAUDE.md` and `docs/` are committed.

```
Read CLAUDE.md and every file in docs/ before doing anything else. The
blueprint JSON is the spec; the markdown files describe the screens.

Do not write application code yet. Start with Phase 0 and stop at the
checkpoint.

## Phase 0: foundations

1. Scaffold Next.js (App Router, TypeScript) with the Supabase JS client.
   Node runtime only, per the portability rule.
2. Generate TypeScript types from docs/relay-blueprint.schema.json into
   src/lib/blueprint/types.ts. Add a CI step that validates the blueprint
   against the schema.
3. Write a blueprint loader that reads the JSON once at startup and exposes
   typed accessors for channels, language_classes, correction_policy, events
   and kpis. Everything downstream reads through this. Nothing hardcodes a
   channel or a lock event.
4. Write the initial migration covering: needs_record and needs_record_versions
   (append-only, provenance columns), payloads, renditions, gate_results,
   deliveries, utterances, extracted_fields, language_evidence,
   detector_reliability, corrections, correction_targets, audit_log.

   Two specific requirements:
   - renditions carries a check constraint making an audio rendition of a
     signed or tactile language impossible at the database level.
   - utterances and extracted_fields keep ASR confidence and field extraction
     confidence in separate columns. They are different measurements and the
     fairness reporting depends on not conflating them.

5. RLS policies on every table, scoped by demo_session_id.
6. Stub the four provider adapters with interfaces and throwing
   implementations. No SDK calls yet.

STOP. Show me the schema and the blueprint loader. Wait for approval.

## Phase 1: rendition and the safety gate

Screens 4 and 5. This is the credibility beat, so build it before anything
prettier.

- Rendition service producing plain, easy read, large print, translation,
  audio and braille preview from one payload.
- Translation uses a frame-and-slot model: payloads are templates with typed
  slots, the frame is translated, slots are never sent to the translation
  provider. Glossary terms are protected spans handled the same way. This is
  what lets the gate pass by construction.
- Audio via the ElevenLabs adapter. Persist model_id, voice_id, seed,
  voice_settings, output_format and text_hash on the rendition row so any
  rendition can be reproduced and re-gated.
- The safety gate, two passes:
  pass 1, pre-synthesis: entity comparison on the text about to be rendered.
  pass 2, round-trip: transcribe the generated audio with Scribe and compare
  normalised entities against source.
  Both deterministic. Both versioned. Neither uses a model to judge.
- Blocked renditions route to an exception queue with a reason code, a rule
  version and a named owner. Nothing auto-clears a block. The stuck state is
  the feature.
- Seed a fixture with a planted entity failure (source says 2:30pm, one
  rendition drifts to 2:00pm). It must fail genuinely, so that changing the
  fixture date still produces a correct block.

STOP. Show me a passing round-trip and a genuine block.

## Phase 2: channel ladder and delivery

Screen 6 and 7. Ladder resolution from the needs record, filtered by consent
and quiet hours, showing lock event, recall window and marginal cost per rung,
all read from the blueprint. Clock advance visibly closes recall windows.

BSL resolves to video plus interpreter with the text path greyed out and
labelled. Deafblind blocks video and resolves to in person.

SMS thread simulator with real inbound capture.

## Phase 3: voice and capture

Screen 9. ElevenLabs agent, signed URL minted server side, key never client
side. Scribe realtime for the live transcript. Per-language first_message
carrying the automated-service disclosure.

Low extraction confidence triggers a visible re-ask and leaves the field empty.
It never writes a low-confidence guess.

Write every detection into language_evidence with detector, version, raw
confidence, modality and speaker count. Thresholds read from
detector_reliability per language, never a global constant.

## Phase 4: correction

Screen 11, the payoff. Detected mismatch drives the correction orchestrator.
Partition in-flight contacts by channel mutability from the blueprint and
resolve each to a terminal state: corrected in session, recalled, superseded,
unrecallable with cost and arrival lag, rebooking required, held.

Every state carries a word, not just a colour. The needs record row shows
provisional and awaiting confirmation, explicitly not overwritten.

Pre-render and pre-gate plausible alternate languages before a call connects,
so the in-session switch meets the 30 second target.

Advancing the clock before triggering must change the outcomes. At T+0 the
letter recalls. At T+4h it does not. Same code path.

## Phase 5: evidence

Screen 14. Reach, fairness and findings in one report. The join between the
needs flag and the send log rendered as a join. The patient with no recorded
need renders visibly empty and is never hidden. Fairness shows instrumentation
with per-language reliability, marked synthetic.

## Working rules

- Stop at every checkpoint and wait.
- Write the invariant tests as you implement each invariant, not at the end.
- If a spec in docs/ conflicts with something I have asked for, say so rather
  than picking one.
- If you need a design token that does not exist, log it in
  docs/tokens.requested.md. Do not invent a colour.
- Keep a running docs/stubbed.md listing every stub, so the demo slide is
  accurate.
```

---

# Environment

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=          # route handlers and Edge Functions only
ELEVENLABS_API_KEY=                 # server only, never in a client component
ELEVENLABS_AGENT_ID=
ELEVENLABS_WEBHOOK_SECRET=          # HMAC verification on the raw body
TRANSLATION_PROVIDER=               # adapter selector
LANGID_AUDIO_PROVIDER=
LANGID_TEXT_PROVIDER=
RELAY_MODE=demo
```

# Notes on running this

Feed the phases one at a time. Pasting all five at once produces a large diff
that nobody reviews, and the invariants are the first thing to get quietly
dropped under time pressure.

The checkpoint after Phase 1 is the one that matters. If the round-trip gate
works and produces a genuine block, the rest of the build is assembly. If it
does not, you want to know that at hour four, not hour twenty.

Phase 1 runs against placeholder tokens if the designer's export is not ready.
Wire `scripts/build-tokens.ts` on day one anyway, so swapping in the real
export is one command rather than a refactor.

`docs/tokens.requested.md` is the channel back to her. It fills up fast during
Phase 1 and tells her what to design next better than a screen list does.
