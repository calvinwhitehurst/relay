# Relay

A patient communications layer for health services. It takes one authored
message, renders it into every format and language a patient can actually use,
selects the channel their record says to use, captures the reply on any channel,
and produces evidence of who was reached.

All data in this repository is synthetic. Every patient, letter, figure and
organisation is fabricated, and the fixture generator enforces it — no
NHS-number-shaped string, no real organisation name, no licensed instrument.

---

## The problem

A health service records that a patient needs large print in Urdu, and then
sends them a standard English PDF. Not because the need is unknown, but because
the record lives in one system, the letter is produced by another, translation
is a purchase order rather than an API, and the reply comes back through a
third. No component is broken. The joins between them do not exist.

Relay is those joins:

- **The needs record** as a versioned, event-publishing store that every other
  system reads and that inbound contact keeps current
- **Rendition and validation**, turning one payload into every format with a
  deterministic check that no value drifted
- **Channel resolution** from the recorded need, filtered by consent and quiet
  hours, showing the lock point and cost of every rung
- **Correction** across contacts already in flight, resolving each to a terminal
  state according to what can still be changed
- **Evidence** — the join between the needs flag and the send log, reported as a
  join rather than asserted as a percentage

---

## How it works

### The safety gate compares meaning, not text

Generation is model-based. Validation never is.

An Urdu rendition writes 2:30pm as `۲:۳۰`. It shares no digit with its source,
so a string comparison would either block every translation or catch nothing.
The gate parses both sides to a normalised semantic value — a datetime, a
quantity, a phone number — and compares those. Every result carries a rule id
and a ruleset version, and no model output can determine pass or fail.

It runs twice. Once before synthesis, comparing the rendered slots against the
source. Once as a round trip, transcribing the generated audio and re-parsing
what comes back. The second pass catches what the first structurally cannot: a
value that was correct in text and did not survive being spoken.

Real speech recognition returns words, not digits — `"twelfth August twenty
twenty-six at two thirty PM"` — so spoken numerals are recovered before any
comparison. Getting that wrong in either direction makes the gate useless:
block everything, or catch nothing.

### Payloads are frames with typed slots

The prose frame may be translated. The slots — dates, times, doses, phone
numbers — are never sent to a translation provider. They are substituted
afterwards, rendered into the target locale's numeral system. A provider that
never sees `2:30pm` cannot drift it to `2:00pm`, which is what lets the gate
verify a narrow claim about rendering rather than a broad one about translation.

### Correction is bounded by what each channel still permits

Every channel carries a lock event, a recall window, a correction mode and a
marginal cost. When a language turns out to be wrong, each contact in flight
resolves to exactly one terminal state — corrected in session, recalled,
superseded, unrecallable, rebooking required, or held before dispatch.

The same code returns a different answer as time passes. A letter inside its
print-batch window recalls; past it, the contact is reported as unrecallable
with its cost and arrival lag attached and routed to a named approver. Failures
are reported, not hidden.

### Detection may re-render; only assertion may rewrite the record

A patient answering in an unexpected language is enough to re-render contacts in
flight. It is not enough to overwrite their record — a family member may have
answered on their behalf. Model-assisted detection writes `provisional` and
waits for an asserted source. The database enforces it: a correction row cannot
set `auto_updated_record` unless its confidence class is `asserted`.

### Some needs are not a formatting problem

A signed language has its own grammar; re-rendering English at any reading level
does not produce it. A language with no practical written form has no valid
written rendition at all. These resolve to a channel class change — video with
an interpreter, or in person — and the system refuses to render rather than
degrading. A deafblind reader gets braille and not print, because print and
speech are equally unusable to them.

---

## Constraints enforced in code

Nine invariants are enforced rather than documented. Five live in the database,
where no code path can route around them:

| Invariant | Enforcement |
| --- | --- |
| No speech synthesis for signed or tactile languages | `CHECK` on `renditions` |
| Gate results always carry a rule id and ruleset version | `CHECK` on `gate_results` |
| No individual risk scoring exists | No column exists; asserted by test |
| Only an asserted source may confirm a language | `CHECK` on `corrections` |
| Verbatim transcripts — `no_verbatim` is never set | `CHECK` on `utterances` |

The audit log and the needs-record version history are append-only at the grant
level rather than by convention: `UPDATE`, `DELETE` and `TRUNCATE` are revoked.
An application that can rewrite its own audit trail has a log file, not
governance infrastructure.

Two further rules shape most of the reporting code:

**Absence is not zero.** A cohort with no recorded need reports `null` and
renders as absent. A zero reads as a low score, and there is nothing to score.

**Every state carries a word.** No status is communicated by colour alone. The
vocabulary is a single lookup that throws on an unknown state rather than
falling back, because a fallback would render a state as colour alone silently.

---

## Running it

```bash
npm ci
cp .env.example .env.local        # Supabase required; ElevenLabs optional
npm run fixtures                  # generate the synthetic cohort
npm run db:migrate                # apply migrations
npm run db:seed                   # seed one demo session
npm run build && npm start
```

Open `/demo`.

Four controls sit above every screen — advance the clock, switch persona, inject
a fault, reset. Each fault changes a real input and lets the system reach its own
conclusion; none forces an outcome. Injecting a gate block drifts the renditions
so the gate blocks on genuinely wrong text, rather than stamping a result onto
one that is fine.

| Route | |
| --- | --- |
| `/demo/renditions` | One payload, eight renditions, both gate passes, the exception queue |
| `/demo/ladder` | Channel resolution including the rungs ruled out and why |
| `/demo/correction` | Every in-flight contact resolved, with a clock that changes the answer |
| `/demo/admin` | Reach as a four-count join, the fairness apparatus, findings with named owners |
| `/demo/thread` | One patient thread across channels, including a superseding contact |
| `/demo/comparison` | The same message in every format, side by side |

---

## Architecture

`blueprint/service-blueprint.v1.json` describes the service — its channels,
their mutability, the language classes, the correction policy, the event
vocabulary and the KPI definitions. It is read at runtime and validated in CI
against its schema in two passes: JSON Schema for shape, then referential
integrity for what a schema cannot express, such as whether a channel's lock
event is an event that exists.

Nothing duplicates it. TypeScript types are generated from the schema; a channel
or a lock event is never a string literal in application code.

Four things are generated and gitignored, so hand-editing one cannot be
committed:

```
blueprint/blueprint.schema.json  →  src/lib/blueprint/types.ts
design/tokens.source.css         →  src/styles/tokens.css, src/lib/design/tokens.ts
design/status-map.json           →  src/lib/design/status-map.ts
fixtures/build.py                →  out/
```

The token build also verifies contrast: every ink is checked against its own
tint and against every page surface, and the build fails below 7:1. It
cross-checks every `var()` in every stylesheet against what the tokens declare,
because a missing custom property does not error in CSS — it silently falls back
and the page keeps rendering.

Provider integrations sit behind adapters in `src/lib/providers/`. No provider
SDK is imported anywhere else, and a test enforces it. `RELAY_MODE=demo` swaps
in fixtures at the edges; the pipeline, the gate and the events are identical in
both modes.

The deployment target is not fixed. All route handlers run on the Node runtime,
no host-specific primitive appears in application code, and a test fails the
build if an edge runtime export or a host SDK import does. Configuration for
both targets lives in `vercel.json` and `firebase.json`.

---

## Commands

```
npm run check            blueprint, types, tests, fixture integrity
npm run verify           every route, every fault, accessibility — starts a server
npm run audit:a11y       structural accessibility across all routes
npm run demo:gate        the safety gate, in the terminal
npm run demo:roundtrip   real synthesis and transcription, if keys are present
npm run fixtures         regenerate the synthetic cohort, then validate it
npm run db:migrate       apply migrations in order, once each, in a transaction
```

The fixture pack is deterministic — same seed, same bytes — and ships with 998
integrity assertions of its own, checking the things that are easy to get wrong
and expensive to get wrong in public: that no recommend-style score exists
anywhere, that no risk-score field holds a value, that cold-start cohorts render
as absent rather than zero, and that suppression is applied before publication.

---

## How it was built

**Next.js** on the Node runtime, with **Supabase** for Postgres, row-level
security and auth. Row-level security is enabled and forced on every table; the
demo removes the login, not the scoping, and every row is keyed to a session so
a reset is a scoped delete rather than a truncate.

**ElevenLabs** provides speech, behind an adapter. `eleven_v3` for synthesis —
the only model covering the language set — and `scribe_v2` for transcription,
which the round-trip gate depends on. Building against the real API rather than
a mock is what surfaced that recognition returns spoken numerals, that
transcription is non-deterministic without a seed, and that the agent platform
supports a much narrower set of languages than synthesis does. None of those
were visible against a fixture.

**Claude Code** wrote and reviewed the implementation, and holds the project's
rules in a way that survives a long build: the invariants above are enforced by
constraints and tests it wrote alongside each feature rather than at the end.

**Claude Design** and **Claude Cowork** carried the specification work — the
service blueprint, the personas, the accessibility guidelines and the content
rules — which is why the blueprint is machine-readable data the application
reads at runtime rather than a document somebody transcribed into constants.

**Figma Make** produced the interface. The React components it generated are
used as delivered, with only their hardcoded sample data replaced by props; the
stylesheet it exports is the token source, passed through whole rather than
reconstructed, so nothing added to it needs to be manually copied across.
