# Relay — what's missing before you build

**Purpose:** the gap between the specification set and a running system on Vercel.
**Version:** 1.0 · 25 July 2026
**Read with:** `relay-admin-researcher-screens.md` §1 for the Vercel caching trap

---

## 1. The question that changes everything

**"Trial it" means one of two projects.**

| | **Sandbox** | **Pilot** |
|---|---|---|
| Data | Synthetic cohort only | Real patients |
| Purpose | Judges, investors, design validation, internal proof | Evidence a service can use |
| Timeline | 2–3 weeks | 4–9 months |
| Governance | None | DPIA, DSPT, data processing agreement, DCB0129 hazard log, named Clinical Safety Officer, information governance approval, possibly ethics |
| ElevenLabs | Fine as-is | A data protection question, see §5 |
| What you learn | Whether the product is comprehensible and desirable | Whether it works |

**Almost everything below assumes sandbox.** Build that first regardless — a pilot without a
working sandbox is a proposal, not a trial. But do not describe the sandbox as a pilot to
anyone, because the first informed question will be "under what information governance?" and
there is no good answer.

**The line, stated plainly:** the moment one real patient's data touches this, the governance
column applies in full. There is no partial version.

---

## 2. The scope problem, and the cut

The specifications describe 21 services, 6 stages, 14 demo screens and 12 admin and researcher
screens. Nobody builds that. The blueprint describes a *target* architecture; treating it as a
v0 build plan is the fastest way to ship nothing.

**Build one app, not 21 services.** The blueprint's services become modules — directories in a
single Next.js application with clean internal boundaries. The service boundaries in the
blueprint are about ownership and regulatory scope, not deployment units. Extract later if you
ever need to.

### v0 — one patient, one payload, six surfaces

| # | Surface | Why it earns a place |
|---|---|---|
| 1 | Needs record, versioned, with provenance | The spine. Nothing works without it |
| 2 | Rendition fan-out — plain English, Bengali, easy read draft, audio | The visible product |
| 3 | Safety gate catching a planted failure | The credibility beat |
| 4 | Phone frame with a live SMS thread | Where the patient side becomes real |
| 5 | Voice capture → extraction → language mismatch → correction console | The payoff and the differentiator |
| 6 | Reach view across five synthetic patients | The unclaimed position |

**Explicitly out of v0:** the researcher workspace, the admin work inbox, video and interpreter
routing, braille, the clinical phrase library, the discharge bundle, instruments. Every one of
them is well specified and none of them is needed to prove the thing works.

**The one I would argue about:** the provisional confirmation queue (A4). It is the missing
screen from the two-track rule and it is cheap. If v0 slips by two days, add it.

---

## 3. What does not exist yet and blocks the build

Ordered by what stops work if it is missing.

### 3.1 The fixture set — half a day, unblocks everything

Nothing has been produced. You need, as actual files:

- Five synthetic patients as seed data, matching the cohort in the environment spec
- **One source appointment or discharge letter** with real structure — dates, times, a location,
  a dose, a phone number
- **The same letter with a planted entity failure** — the time drifted by thirty minutes — so
  the gate demo works and works repeatably
- Expected renditions for each format, as a fixture to test against
- A seeded SMS thread and a voice transcript
- The AHPEQS or a self-authored questionnaire, if instruments make it in

This is the smallest artefact with the largest unblocking effect. Everything else can be built
against it in parallel.

### 3.2 Database schema — nobody has written one

The PRD has a data model sketch. That is not a schema. You need tables, keys, and two
non-obvious decisions:

- **Needs record versioning.** Append-only version rows with a current pointer, not an updated
  row. Every rendition records the version it read, and the gate rejects stale versions at send.
  This is also the defence against Next.js caching
- **Audit log as genuinely append-only.** In Postgres that means no UPDATE or DELETE grant on
  the table for the application role. If the app can rewrite its own audit trail, it is a log
  file, not governance infrastructure

Suggested minimum: `patients`, `needs_records` + `needs_record_versions`, `consents`,
`payloads`, `renditions`, `deliveries`, `delivery_attempts`, `threads`, `messages`, `responses`,
`extracted_fields`, `outcomes`, `corrections`, `audit_entries`.

### 3.3 The safety gate, at implementation level

The highest-credibility component in the product and the least specified. Decide before
building:

- **Which entity classes** — dates, times, locations, dosages, quantities, named contacts,
  phone numbers, NHS or MRN numbers
- **How they are extracted from source** — regex plus a date/time library will cover most of it,
  and deterministic is the requirement, so do not reach for a model
- **What "byte-identical" means across a language change.** This is the hard part and it is not
  addressed anywhere. "2:30pm" in Bengali is not byte-identical to "2:30pm" in English. The
  check must be on the *normalised semantic value* — parse both, compare the parsed datetime —
  not on the string. Get this wrong and the gate either blocks every translation or catches
  nothing
- **Reason codes**, as a fixed enumerated list

That normalisation problem deserves an hour of thought before any code.

### 3.4 Auth and tenancy — not specified anywhere

Not glamorous, blocks everything with a login. For a sandbox: no auth, persona switching by URL,
stated clearly as a demo property. For anything else: who logs in, what a "service" is as a
tenancy boundary, and how a patient is scoped to one.

### 3.5 The queue

Rendition fan-out across formats and languages will exceed serverless function duration. You
need a queue and a job runner before the fan-out works on anything real. Check current Vercel
options rather than assuming — this area moves.

---

## 4. What does not block the build but will block the pilot

Start these in parallel if a pilot is the actual goal, because they run on calendar time rather
than engineering time.

- **DPIA** — special category data, automated processing, a third-country processor if
  ElevenLabs is in the stack
- **DSPT** submission
- **DCB0129 hazard log** and a named Clinical Safety Officer. This is a person you have to
  recruit, not a document you write
- **Data processing agreement** with every processor, ElevenLabs included
- **The clinical phrase library**, if discharge is in scope — clinical authoring time per
  pathway, before any patient benefits
- **Co-design with Deaf-led and disability-led organisations.** Not a compliance step. If BSL or
  easy read provision is built without it, it will be rejected, correctly, and the rejection will
  be public

---

## 5. ElevenLabs — the decisions to make now

You are describing three different products, and they have different risk profiles.

| Use | Product | Risk |
|---|---|---|
| Audio format renditions | Text to speech | Low. Output only, no patient data in, deterministic input |
| The voice channel | Conversational agent | Medium. Two-way, latency-sensitive, patient audio leaves the estate |
| Inbound transcription | Speech to text | **Highest.** Patient audio in, and the fairness claim rests on it |

### Decide before writing code

**Language coverage for the voices you need.** Bengali, Urdu, Polish, Somali, Gujarati. Verify
directly rather than assuming, and verify quality with a native speaker, not by listening
yourself. A poor Bengali synthetic voice is worse than no audio rendition, because it signals
we do not care enough to check.

**Voice identity rules.** Do not clone a real clinician. Do not use a voice that could be
mistaken for a specific named person. Pick a voice per language and hold it consistent, because
a patient hearing a different voice each time has no way to know it is the same service.

**Self-identification is non-negotiable.** The agent states it is an automated service in its
first sentence, in the patient's language, every call. Build it as a system-level constraint that
cannot be configured off, not as a prompt instruction that can be edited away.

**Latency budget.** Conversational quality collapses above roughly a second of turnaround. Test
this early with the actual language and the actual network path, not on a local machine.

**Cost model.** Per-minute pricing against interpreter minutes is the comparison that matters
commercially, and it is also the comparison that will be thrown at you. Know both numbers.

### The fairness problem you cannot dodge

The product claims per-cohort speech recognition accuracy measurement. **You cannot measure word
error rate without ground truth transcripts**, and five synthetic patients do not provide them.

Two honest options:

1. **Instrument only.** Show cohort labels attached, WER computable, threshold configured, alert
   owner named — and label every number synthetic. This is what the demo spec already says.
2. **Do the small real experiment.** Record five to eight people with different first languages
   and accents reading the same short script. Compute WER per speaker. It costs an afternoon and
   gives you one genuine, defensible number instead of a claim.

**Option two is worth the afternoon.** The PRD already calls for exactly this as an hour-one
de-risk: test speech-to-structured-field extraction on non-native accented speech *before*
building anything on top of it. If accuracy is poor, SMS becomes the primary capture channel and
voice becomes the accessibility option — a defensible design choice rather than a failure. That
decision needs to happen at the start of the build, not at the end.

### The data protection line

Patient audio to a third-party API is fine with synthetic data and is a serious question with
real patients: where is it processed, is it retained, does it train anything, and is there a
data processing agreement. Answer it before a pilot, not during one.

---

## 6. Decisions still open that affect the build

From across the specification set. The first three block code.

| # | Decision | Blocks |
|---|---|---|
| 1 | Semantic normalisation for entity checks across languages | The safety gate |
| 2 | Who owns the provisional confirmation queue — admin or clinical | Screen A4 |
| 3 | Sandbox or pilot | Everything in §4 |
| 4 | Discharge bundle or appointment letter as the v0 scenario | Fixtures and demo |
| 5 | Is the researcher flow canvas worth building given the list view needs parity | R1 |
| 6 | Instrument licensing — validated instruments are often licensed and cannot be freely translated | The instrument registry |
| 7 | Does the exclusion gate survive contact with a researcher on a deadline | R5 |

---

## 7. A two-week sandbox shape

Not a plan, a shape. Adjust to your team.

**Days 1–2.** Fixtures. Schema. The accented-speech WER experiment. Decide the safety gate
normalisation approach.

**Days 3–5.** Needs record with versioning and provenance. Rendition fan-out with the queue.
ElevenLabs TTS for the audio rendition.

**Days 6–7.** Safety gate, including the planted failure and the exception queue.

**Days 8–10.** Phone frame, SMS thread, ElevenLabs conversational agent for inbound capture,
extraction with confidence gating.

**Days 11–12.** Language mismatch detection, correction console, the clock control that makes
lock events visible.

**Day 13.** Reach view across the five synthetic patients.

**Day 14.** Accessibility pass on the sandbox itself, and the demo recording. Do not demo live.

**The riskiest item is the correction console**, because it is the payoff and the newest code. If
it is not working 48 hours out, cut to the safety gate as the payoff and ship.

---

## 8. What I would do first, if it were one thing

The accented-speech experiment on day one. Five people, one script, one WER number per speaker.

Everything else in this specification set is a claim. That would be a measurement — and it is the
measurement the entire fairness argument, and a good deal of the product's credibility, rests
on. If the answer is bad, you want to know on day one, when SMS-first is still a design choice
rather than a retreat.
