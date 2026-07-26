# Relay

**A patient communications layer for health services.** One message, authored
once. Rendered into every format and language a patient can actually use.
Delivered down the channel their record says to use. Correctable while it is
still in flight. And at the end of it, evidence of who was actually reached.

> **Start here:** [READ-THIS-FIRST-Relay-introduction.pdf](READ-THIS-FIRST-Relay-introduction.pdf)
>
> That file is the full introduction: the problem across three markets, the
> broken joins, what the system claims and what it deliberately does not. Read
> or download it before this README. What follows is the shorter version, plus
> how to run the thing.

All data in this repository is synthetic. Every patient, letter, figure and
organisation is fabricated, and the fixture generator enforces it. No
NHS-number-shaped string, no real organisation name, no licensed instrument.

---

## Three health systems. Three laws. The same missing wiring.

The UK, the United States and Australia arrived at the same obligation through
completely different legal instruments. None of them can tell you who they
actually reached.

A patient who cannot read the letter is not a minority provision. Three in five
working-age adults cannot reliably act on the health information currently sent
to them, and every health system we looked at has written the obligation into
law without building the mechanism.

| Market | Instrument | Headline |
| --- | --- | --- |
| United Kingdom | Accessible Information Standard (DAPB1605) | **77%** of people with recorded accessible-information needs rarely or never receive information in a format they can use |
| United States | ACA Section 1557 and HCAHPS | **68m** people speak a language other than English at home, cited by HHS OCR in restating the language-access obligation |
| Australia | NSQHS Standards and the Aged Care Act 2024 | **21%** speak a language other than English at home; around 30% of the population was born overseas |

Supporting figures, in the same order:

- 43% and 61% of working-age adults cannot act on health information in words,
  or in words and numbers. £75.5m spent against £250-300m assessed as needed, on
  the commissioner's own estimate. Around 8m hospital appointments missed in
  2023/24 at £120-£165 each. 67% of Deaf and hard-of-hearing people have no
  accessible way to contact their GP.
- 49.1% against 29.5%: adverse events with physical harm, patients with limited
  English proficiency against those without. $3,861 higher mean hospital cost
  per critically ill LEP admission. Communication problems are the most frequent
  root cause of serious adverse events reported to the Joint Commission. Around
  $150bn a year in unkept appointments.
- 3.4% self-identify as not speaking English well, and professional interpreter
  use in public hospitals remains low relative to need. RACGP accreditation
  requires feedback from a representative sample including different cultural
  and linguistic backgrounds, which an English-only written survey cannot
  satisfy in a multilingual practice population. Failure is not a fine. A
  service can lose accreditation.

**The pattern is identical in all three.** The need is recorded somewhere. The
letter is produced by someone else. The translation is bought as a service. The
message goes out through a fourth system. The feedback comes back through a
fifth. None of them knows what the other four did.

### Five broken joins

Eight capabilities make up the loop. Five of them are well served everywhere.
The joins between them are owned by nobody, in any market.

```
01-02   Record the need        EPR / EHR flag
  |                            SEAM 1
03-04   Render formats         outbound middleware
  |                            SEAM 2
05      Translate              bought by contract
  |                            SEAM 3
06-07   Deliver and capture    gateway, survey vendor
  |                            SEAM 4
08      Learn                  board paper
```

**The flag never reaches the renderer.** It is passed once, at send time, with
no version, no confidence and no provenance. Nothing says the record is six
years old and was never confirmed.

**Language is a purchase order, not an API.** Interpreting is a framework
contract with a fill rate and an SLA. It cannot be called at the moment a letter
is being produced, which is the only moment it is needed.

**Outbound and inbound are different vendors.** The letter comes from one
supplier and the feedback request from another. No shared thread, no shared
identifier. A patient who replies to the wrong one is lost.

**Nothing writes back, so nothing changes.** A patient answers in a language
nobody expected, or says they could not read the letter, and the next letter is
identical. Capture rate, the binding constraint on the whole category, is
nobody's job.

This is not a hole in the middle of the market. It is a market with good parts
and no wiring.

---

## What Relay is

A communications layer that sits above the systems a provider already owns:
reading the needs record, producing every format, correcting a contact already
in flight, and reporting who was reached.

### ASK. The needs record decides.

Format, language and channel come from the record, with version, confidence and
date on the face of it. A 2019 flag at 0.6 confidence looks like what it is.
Nothing downstream is allowed to guess. The record is a versioned,
event-publishing store that every other component reads, and that inbound
contact keeps current.

### TELL. Render, gate, then send.

One payload becomes plain English, easy read, large print, translated text,
audio and braille. Generation is model-based. Validation never is. Every
rendition is checked against its source by a deterministic gate that carries a
rule id and a ruleset version, and no model output can determine pass or fail. A
failed gate routes to a named human and stays stuck.

The gate runs twice: once before synthesis, comparing rendered values against
the source, and once as a round trip, transcribing the generated audio and
re-parsing what comes back. The second pass catches what the first structurally
cannot, which is a value that was correct in text and did not survive being
spoken.

### LISTEN. Reply in any language.

SMS, voice, or video with a registered interpreter. When a patient answers in a
language the record did not predict, the correction console fires in front of
you and resolves every contact already in flight.

Correction is bounded by what each channel still permits. Every channel carries
a lock event, a recall window, a correction mode and a marginal cost, so each
in-flight contact resolves to exactly one terminal state: corrected in session,
recalled, superseded, unrecallable, rebooking required, or held before dispatch.
A letter inside its print-batch window recalls. Past it, the contact is reported
as unrecallable with its cost and arrival lag attached, and routed to a named
approver. Failures are recorded rather than hidden.

Detection and assertion are separate. A patient answering in an unexpected
language is enough to re-render contacts in flight. It is not enough to
overwrite their record, because a family member may have answered on their
behalf. Model-assisted detection writes `provisional` and waits for an asserted
source, and the database enforces it.

### LEARN. Report who was reached.

The needs flag joined to the send log, reported by cohort. Four counts, never
one percentage. The patient with nothing recorded renders as a visibly empty
row.

That last part is the point. Of the five patients in the demo, Alex R. has
nothing recorded at all. She renders as an empty row in every cohort report, and
everyone who sees the demo wants to fill her in. An empty row is the honest
picture of every provider today, in every market.

### Not specific to one country

Nothing in the architecture is tied to a jurisdiction. The needs record is a
versioned spine, not a national standard. In England it reads and writes the
reasonable-adjustment flag; elsewhere it reads whatever the EHR holds. Delivery
is an adapter, so NHS Notify in England and a different gateway anywhere else.
The jurisdiction changes which evidence report is produced at the end, not how
the loop works.

---

## What it claims, and what it does not

**Claimed.** The loop works: author once, render six ways, gate every rendition
against the source, deliver down a channel ladder. The correction works: a
contact already in flight can be recalled, replaced or superseded, and where it
cannot, that is recorded as a failure rather than hidden. The reach join
produces a figure that does not exist today, because no supplier in any of the
three markets reports format-match and reach rate by cohort.

**Not claimed.** No compliance claim, because compliance belongs to the
provider, in every jurisdiction. No measured performance: every number is
illustrative or synthetic and labelled on screen from the data flag. No causal
effect on missed appointments, readmissions or outcomes. No fairness result: you
see the measurement apparatus, but with five synthetic patients there is no
result, and claiming one would undermine the exact thing the product rests on.
No individual risk score, anywhere. No signing avatar, because signed languages
have their own grammar and are not formats.

Those are enforced rather than documented. Five of the nine invariants live in
the database, where no code path can route around them:

| Invariant | Enforcement |
| --- | --- |
| No speech synthesis for signed or tactile languages | `CHECK` on `renditions` |
| Gate results always carry a rule id and ruleset version | `CHECK` on `gate_results` |
| No individual risk scoring exists | No column exists; asserted by test |
| Only an asserted source may confirm a language | `CHECK` on `corrections` |
| Verbatim transcripts, so `no_verbatim` is never set | `CHECK` on `utterances` |

The audit log and the needs-record version history are append-only at the grant
level rather than by convention: `UPDATE`, `DELETE` and `TRUNCATE` are revoked.
An application that can rewrite its own audit trail has a log file, not
governance infrastructure.

Two further rules shape most of the reporting code. **Absence is not zero:** a
cohort with no recorded need reports `null` and renders as absent, because a
zero reads as a low score and there is nothing to score. **Every state carries a
word:** no status is communicated by colour alone, and the vocabulary is a
single lookup that throws on an unknown state rather than falling back, since a
fallback would silently render a state as colour alone.

---

## Demo mode is a mode of the real build

One architectural decision shapes everything here: this is not a separate demo
app. Same code, same routing logic, same events. What swaps is the adapter layer
at the edges. `RELAY_MODE=demo` puts fixtures behind the print partner,
telephony, the video bridge, the record write and interpreter supply. The
pipeline, the gate and the events are identical in both modes.

A separate demo rots in a fortnight and starts lying about the product. This one
is a permanent integration test. If the sandbox breaks, the product is broken.

So it is playable rather than watchable. Four controls sit above every screen:
advance the clock, switch persona, inject a fault, reset. Advance the clock four
hours and watch a letter become unrecallable. Inject a fault and try to break it
on purpose: force a gate block, a delivery bounce, a low-confidence extraction,
an interpreter who is unavailable.

Each fault changes a real input and lets the system reach its own conclusion.
None of them forces an outcome. Injecting a gate block drifts the renditions so
the gate blocks on genuinely wrong text, rather than stamping a failure onto one
that is fine.

---

## Running it

```bash
npm ci
cp .env.example .env.local        # Supabase required, ElevenLabs optional
npm run fixtures                  # generate the synthetic cohort
npm run db:migrate                # apply migrations
npm run db:seed                   # seed one demo session
npm run build && npm start
```

Open `/demo`.

| Route | |
| --- | --- |
| `/demo/renditions` | One payload, eight renditions, both gate passes, the exception queue |
| `/demo/ladder` | Channel resolution, including the rungs ruled out and why |
| `/demo/correction` | Every in-flight contact resolved, with a clock that changes the answer |
| `/demo/admin` | Reach as a four-count join, the fairness apparatus, findings with named owners |
| `/demo/thread` | One patient thread across channels, including a superseding contact |
| `/demo/comparison` | The same message in every format, side by side |

---

## Architecture

`blueprint/service-blueprint.v1.json` describes the service: its channels, their
mutability, the language classes, the correction policy, the event vocabulary
and the KPI definitions. It is read at runtime and validated in CI against its
schema in two passes. JSON Schema for shape, then referential integrity for what
a schema cannot express, such as whether a channel's lock event is an event that
exists.

Nothing duplicates it. TypeScript types are generated from the schema, so a
channel or a lock event is never a string literal in application code.

Four things are generated and gitignored, so hand-editing one cannot be
committed:

```
blueprint/blueprint.schema.json  ->  src/lib/blueprint/types.ts
design/tokens.source.css         ->  src/styles/tokens.css, src/lib/design/tokens.ts
design/status-map.json           ->  src/lib/design/status-map.ts
fixtures/build.py                ->  out/
```

The token build also verifies contrast. Every ink is checked against its own
tint and against every page surface, and the build fails below 7:1. It
cross-checks every `var()` in every stylesheet against what the tokens declare,
because a missing custom property does not error in CSS. It silently falls back
and the page keeps rendering.

Provider integrations sit behind adapters in `src/lib/providers/`. No provider
SDK is imported anywhere else, and a test enforces it.

The deployment target is not fixed. All route handlers run on the Node runtime,
no host-specific primitive appears in application code, and a test fails the
build if an edge runtime export or a host SDK import does. Configuration for
both targets lives in `vercel.json` and `firebase.json`.

---

## Commands

```
npm run check            blueprint, types, tests, fixture integrity
npm run verify           every route, every fault, accessibility; starts a server
npm run audit:a11y       structural accessibility across all routes
npm run demo:gate        the safety gate, in the terminal
npm run demo:roundtrip   real synthesis and transcription, if keys are present
npm run fixtures         regenerate the synthetic cohort, then validate it
npm run db:migrate       apply migrations in order, once each, in a transaction
```

The fixture pack is deterministic, same seed and same bytes, and ships with 998
integrity assertions of its own. They check the things that are easy to get
wrong and expensive to get wrong in public: that no recommend-style score exists
anywhere, that no risk-score field holds a value, that cold-start cohorts render
as absent rather than zero, and that suppression is applied before publication.

---

## How it was built

**Next.js** on the Node runtime, with **Supabase** for Postgres, row-level
security and auth. Row-level security is enabled and forced on every table. The
demo removes the login, not the scoping, and every row is keyed to a session so
a reset is a scoped delete rather than a truncate.

**ElevenLabs** provides speech, behind an adapter. `eleven_v3` for synthesis,
the only model covering the language set, and `scribe_v2` for transcription,
which the round-trip gate depends on. Building against the real API rather than
a mock is what surfaced that recognition returns spoken numerals rather than
digits, that transcription is non-deterministic without a seed, and that the
agent platform supports a much narrower set of languages than synthesis does.
None of those were visible against a fixture.

**Claude Code** wrote and reviewed the implementation, and held the project's
rules in a way that survives a long build. The invariants above are enforced by
constraints and tests written alongside each feature rather than bolted on at
the end.

**Claude Design** and **Claude Cowork** carried the specification work: the
service blueprint, the personas, 130+ traced requirements, the journeys, the
accessibility guidelines and the content rules. That is why the blueprint is
machine-readable data the application reads at runtime rather than a document
somebody transcribed into constants.

**Figma Make** produced the interface. The React components it generated are
used as delivered, with only their hardcoded sample data replaced by props. The
stylesheet it exports is the token source, passed through whole rather than
reconstructed, so nothing added to it needs to be manually copied across.

The design package was tested with a healthcare administrator, a nurse
practitioner, and NHS and GDS designers: the person who actually sends the
letter and carries the consequence of a wrong date, the clinical line between
routing and assessment, and whether an accessibility product's own interface
survives scrutiny.
