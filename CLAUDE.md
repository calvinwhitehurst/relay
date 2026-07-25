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
