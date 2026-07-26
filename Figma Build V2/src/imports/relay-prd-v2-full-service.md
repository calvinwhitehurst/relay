# Relay — Product Requirements Document

**Version:** 2.0 · 25 July 2026
**Status:** build-ready
**Supersedes:** `PRD-patient-comms-layer.md` v1, incorporating `relay-corrections-register.md`
in full
**Platform:** Next.js on Vercel, single application, GitHub-hosted
**Companion documents:** `relay-service-blueprint.v1.json` (1.2.0),
`relay-design-system.md`, `relay-demo-prd.md`

---

## 1. Document control

### 1.1 What changed from v1

| Change | Reason |
|---|---|
| The Accessible Information Standard is described as "due regard", not "legally binding" | v1 was factually wrong and a knowledgeable buyer would catch it |
| The AIS sixth stage — review — added throughout | Added in the June 2025 update; it is the loop this product closes |
| Baselines for format match and reach removed | They contradicted published evidence in the flattering direction |
| NHS Notify named as the England delivery layer | Answers v1 open question Q2. We integrate, we do not compete |
| Channel mutability and in-flight correction added as a first-class module | New capability, no incumbent equivalent |
| Researcher workspace specified | Was absent from v1 |
| Admin workspace specified | Was absent from v1 |
| Discharge specified as the primary pathway | Highest-stakes use case, and it forced the clinical content resolution |
| Clinical phrase library added | Resolves the collision between accessible clinical content and the no-generative-rewriting rule |

### 1.2 What this document is not

It is not a compliance claim. Nothing here makes an organisation compliant with the AIS,
Section 1557, the NSQHS Standards or anything else. Compliance belongs to the provider.

It is not evidence of performance. No metric in §12 is measured. They are targets and
placeholders.

---

## 2. The problem

Health systems already ask people how they need to be communicated with. In England, services
must have due regard to the Accessible Information Standard, which requires them to identify,
record, flag, share, meet and — since June 2025 — **review** communication needs. In the US,
Section 1557 requires meaningful access and auxiliary aids. In Australia, the NSQHS Standards
make consumer partnership accreditation-critical.

The asking is largely happening. The acting is not.

- **77%** of people with accessible information needs rarely or never receive information in a
  format they can use
- **11%** of patients covered by the AIS had equitable access to NHS services; **81%** reported
  unmet communication needs
- **43%** of working-age adults in England cannot act on health information presented in words;
  **61%** when numbers are involved
- NHS England estimates spend on translation and interpreting at **£75.5m a year against
  £250–300m needed**

Three failures, in sequence:

1. **The flag never reaches the renderer.** The need is coded in the record. The letter is
   produced by a different system that reads a flag once, at send time, with no version and no
   confidence.
2. **There is no return path.** Outbound and inbound are different suppliers, different threads,
   different identifiers. What a patient says changes nothing.
3. **Nobody can prove reach.** No national or trust-level figure exists for renditions matching
   recorded need, because nobody performs the join.

### 2.1 Why now

Producing six renditions of every communication used to mean paying humans to rewrite them,
hundreds of millions of times a year. The obligation was real and compliance was theatre. That
arithmetic changed roughly eighteen months ago. What has not changed is that nobody can tell you
who they actually reached.

---

## 3. What Relay is

**A communications layer that sits above existing systems.** It reads the communication need
already held on the patient record, renders each outbound contact into the required format and
language, delivers it on a channel the person can use, captures the reply on any channel,
routes it to a named human, and reports who was actually reached.

### 3.1 What Relay is not

- Not a delivery gateway. In England, NHS Notify is the delivery layer and Relay integrates
  above it
- Not an interpreting supply business. Interpreting is framework-procured; Relay routes and
  briefs, it does not employ
- Not a record system. It interoperates with DAPB4019 and the EPR; it does not replace them
- Not a marketing automation platform. See §9.1
- Not a medical device. See §8

---

## 4. Users

| User | Job to be done |
|---|---|
| **Patient or service user** | Receive and respond to health communications in a form I can actually use |
| **Carer, proxy or advocate** | Act on someone's behalf within a scope they consented to |
| **Administrative staff** | Send correspondence without a reformatting step, and resolve what goes wrong |
| **Clinical staff** | Receive an escalation with enough context to act |
| **Service manager** | Prove who was reached, and act on what patients said |
| **Researcher or trial coordinator** | Reach a representative population, in every format, with a valid instrument |
| **Interpreter** | Arrive at a session already briefed |
| **Commissioner or auditor** | Obtain evidence across all six AIS stages |

---

## 5. The loop

| Phase | What happens |
|---|---|
| **ASK** | Capture and confirm how a person needs to be communicated with. Versioned, coded, provenance-attributed |
| **TELL** | Author once, channel-neutral. Render into every required format and language. Validate deterministically. Deliver on a permitted channel |
| **LISTEN** | Capture the response on any channel, in any language, in their own words |
| **LEARN** | Route to a named human. Aggregate to themes. Write back to the record. Report reach by cohort |

The loop is the product. The individual phases are commodities.

---

## 6. Functional requirements

### 6.1 Needs record

- **R6.1.1** Versioned, append-only. Every change writes a new version with a current pointer. Versions are never overwritten.
- **R6.1.2** Fields: format, language (BCP-47), reading level, ordered channel preference, permitted channels, communication support, deafblind flag, interpreter preference, consent scope with expiry, proxy permissions, temporary address.
- **R6.1.3** Provenance mandatory on every write: recorder identity, timestamp, confidence, source channel.
- **R6.1.4** Publishes a change event on every write. No downstream service caches the record.
- **R6.1.5** Every rendition records the needs-record version it read. The safety gate rejects any rendition whose recorded version is not current at send time.
- **R6.1.6** Staleness: records unconfirmed for more than 12 months are flagged for review. This implements the AIS review stage.
- **R6.1.7** Interoperates with DAPB4019. Relay reads and writes the reasonable adjustment flag; it does not own it.
- **R6.1.8 (new)** Temporary address with `effective_from`, `effective_until`, reason, confirmed_by, and a flag for whether it supersedes the permanent address. Required at discharge, where the address on file is where the person lived before admission.

### 6.2 Payloads and authoring

- **R6.2.1** Payloads are channel-neutral and format-neutral. Authoring has no format controls.
- **R6.2.2** Payload types: inform, ask (structured), ask (open), instrument.
- **R6.2.3** Every payload carries a safety classification: administrative, clinical, or validated instrument.
- **R6.2.4** Validated instruments are locked against rewriting and reordering. Approved translations only.
- **R6.2.5 (new)** Payload sets. A discharge bundle is a named set of payloads sharing a thread, a needs-record read and an ordered sequence. Reach is reported across the set, not per payload — a patient who received the appointment letter but not the medication instructions is a failure the system currently records as a success.

### 6.3 Rendition

- **R6.3.1** Renders per format: plain language, easy read, large print, audio, braille, and per language.
- **R6.3.2** Model versions pinned per rendition class and recorded on every output.
- **R6.3.3** Translation is glossary-constrained against a clinical terminology list.
- **R6.3.4** Easy read always requires human approval before send. No bulk approval.
- **R6.3.5** Signed languages are a channel class change, not a rendition. BSL resolves to video plus a registered human interpreter. Synthetic signing is prohibited and will not be built.
- **R6.3.6** Deafblind provision blocks video and resolves to in-person.

### 6.4 Safety gate

- **R6.4.1** Rule-based. Never model-based. A model may not validate a model.
- **R6.4.2** Protected entity classes: dates, times, locations, dosages, quantities, named contacts, telephone numbers, patient identifiers.
- **R6.4.3 (new)** Validation compares **normalised semantic values**, not strings. A time rendered in Bengali is not byte-identical to the same time in English; both are parsed and the parsed values compared. A string comparison would either block every translation or catch nothing.
- **R6.4.4** Any mismatch blocks the send and routes to a human exception queue with a reason code from a fixed enumeration.
- **R6.4.5** Blocks are never auto-cleared and never silently retried.
- **R6.4.6** Clinical content is not generatively rewritten. See §6.5.

### 6.5 Clinical phrase library

- **R6.5.1** Clinical content is assembled from a pathway-level library of clinically authored, clinically approved components. It is never generated.
- **R6.5.2** Each component is pre-rendered into every required format and language once, at authoring time, with human verification.
- **R6.5.3** Approved translations only.
- **R6.5.4** The generative layer assembles approved components and inserts protected variables. It does not write clinical prose.
- **R6.5.5** Where no approved component exists for the required pathway, language and format, the contact is held and routed to a human. Absence is an exception, not a licence to generate.

### 6.6 Channel ladder and delivery

- **R6.6.1** Channel order is derived from the needs record, filtered by consent, quiet hours and regulatory constraint. Voice and post rank above app where a need is recorded.
- **R6.6.2** In England, delivery is via NHS Notify. Relay owns channel resolution and evidence; Notify owns dispatch.
- **R6.6.3** Failed attempts descend the ladder. Three failures raise a non-response event.
- **R6.6.4** Non-response is reported by cohort as an access failure, not as patient non-compliance.
- **R6.6.5** Interpreter routing verifies register status at routing time and generates a pre-brief before the session.
- **R6.6.6 (new)** Hold policy. Where language confidence is below threshold and the resolved channel has high marginal cost, the send is held and a confirmation is raised on a cheaper channel first.

### 6.7 Correction

- **R6.7.1** Every channel carries a mutability class, a lock event, a recall window, a correction mode and a marginal cost. See `relay-service-blueprint.v1.json` → `channels`.
- **R6.7.2** On detected mismatch, the system determines which in-flight contacts can still be changed and changes them: switch in session, recall before lock, or supersede.
- **R6.7.3** Contacts past their lock event are recorded as unrecallable, with cost and arrival lag. Never silently dropped.
- **R6.7.4** Superseding contacts must state, in the corrected language, that they replace a previous contact and which one.
- **R6.7.5 Two-track rule.** Model-assisted detection is sufficient to re-render an in-flight contact. It is **not** sufficient to overwrite the needs record. Record changes from model detection are written as provisional and await an assertion from the patient, a proxy, staff or an interpreter.
- **R6.7.6** Corrected renditions pass the safety gate. Urgency does not bypass validation.
- **R6.7.7** A correction never delays an urgent clinical escalation. Routing proceeds on the original contact while correction runs in parallel.

### 6.8 Capture and extraction

- **R6.8.1** Inbound on any channel: SMS, voice, video, image, letter reply slip.
- **R6.8.2** Fields below the confidence threshold are re-asked, never written.
- **R6.8.3** Cohort labels attached at capture: first language, recorded speech condition, age band, format need.
- **R6.8.4** Per-cohort accuracy measured continuously with a configured disparity threshold and a named alert owner.
- **R6.8.5** Where a cohort performs materially worse on one capture channel, the default channel changes. The patient is not expected to adapt.

### 6.9 Outcome routing

Six outcomes. Routing is deterministic; no model sits in the decision path.

1. Clinical escalation to a named human
2. Redirect to another service
3. Record update
4. Callback or booking
5. Experience theme
6. Instrument response

- **R6.9.1** Every response resolves to exactly one outcome. Unresolved is a defect.
- **R6.9.2** Severity banding is rule-based, versioned, auditable and clinically owned.
- **R6.9.3** Escalations always carry a named owner. Nothing queues without one.
- **R6.9.4** Every contact is an opportunity to update the needs record.

### 6.10 Themes and evidence

- **R6.10.1** Reports name causes, not scores. No recommend-style or Net Promoter score appears anywhere in this product.
- **R6.10.2** Themes are aggregated at cohort level with small-number suppression. Individual risk scoring does not exist.
- **R6.10.3** Urgent safety themes break the reporting cycle and escalate immediately.
- **R6.10.4** Every finding has a named owner and a date.
- **R6.10.5** Findings are traceable to source utterances within consent scope.
- **R6.10.6 (new)** Representativeness is reported by language, format need, age, gender and visiting frequency — the RACGP Criterion QI1.2 dimensions. The gap between cohorts is the primary figure, not the total.
- **R6.10.7 (new)** Return contact. Participants are told what their contribution changed, in their own format. Default on.

---

## 7. Workspaces

### 7.1 Administrator

An administrator reviewing data is doing four jobs with four different clocks. They are
separated, not merged into a dashboard.

| Screen | Purpose |
|---|---|
| **Work inbox** | Single list, ordered by consequence not age. Work-type filters, not widgets. Unassigned work past threshold displays as a governance failure |
| **Approval queue** | Easy read and held sends. Per-item only. No bulk approve |
| **Exception detail** | Blocked renditions, failed deliveries, low-confidence extractions. One layout, three types |
| **Provisional confirmations** | The two-track queue. Shows the original utterance in full. Three actions, of which **ask the patient** is the most prominent |
| **Evidence review** | Reach, fairness, findings. Analytical, never mixed with queues |

**R7.1.1** The provisional confirmation screen must make "I cannot tell from this" a first-class
outcome. A daughter answering in Urdu on her mother's behalf is indistinguishable in the data
from a mother whose recorded language was always wrong.

### 7.2 Researcher

The builder pattern is familiar from marketing automation. The value system is not. See §9.1.

| Screen | Purpose |
|---|---|
| **Cohort builder** | Define a population; immediately see its composition by language and format need |
| **Flow builder** | Trigger → wait → send → branch on response. Canvas and list view with full editing parity |
| **Rendition matrix** | Formats down, languages across. Every cell a state carrying a word. The signature screen |
| **Consent and scope** | Research consent is distinct from care consent. Excluded counts shown |
| **Pre-launch gate** | Launch disabled until every format and language is covered or explicitly excluded with a logged reason |
| **Live monitor** | Response rates by cohort. The gap is the headline, not the total |
| **Export** | CSV and FHIR QuestionnaireResponse with full administration metadata |

**R7.2.1 The exclusion gate.** A researcher cannot launch an instrument without either approved
renditions for every format and language present in the target population, or an explicitly
recorded exclusion with a reason from a fixed list, logged and reportable.

Trial exclusion happens by omission: of 4,982 US paediatric trials, 70% said nothing about
language and only 6.6% accommodated a language other than English. Nobody decided to exclude
Bengali speakers. The tooling never asked. This makes exclusion an act rather than a default.

**R7.2.2 Flow triggers** include: discharged, appointment booked, appointment missed, result
ready, discharge medicine due to run out, no response after N attempts, and **needs record
unconfirmed for 12 months** — the last being the AIS review stage as an automated flow.

---

## 8. Clinical safety boundary

The platform renders, delivers, captures, classifies and routes. It does not make clinical
judgements.

**Inside:** format and language transformation, channel selection, field extraction,
deterministic severity banding for routing, routing to a named human, cohort-level pattern
detection.

**Outside:** diagnosis, triage, individual risk scoring, clinical prioritisation, treatment
decisions, deterioration prediction.

- **R8.1** No model output determines a clinical action without a human decision in between.
- **R8.2** Severity banding is rule-based, versioned, auditable and clinically owned.
- **R8.3** Individual-level risk scoring is prohibited by design, not by policy. The capability
  must not exist in the codebase.
- **R8.4** Visual capture is routed, never assessed. The analysis panel is empty and says so.

---

## 9. Boundaries taken from adjacent categories

### 9.1 What we take from marketing automation, and what we refuse

The researcher workspace borrows a builder pattern that people already understand. It must not
borrow the value system, because marketing optimises for engagement and this optimises for
comprehension and reach equity.

| Take | Refuse | Why |
|---|---|---|
| Segment and cohort builder | Behavioural targeting | Cohorts derive from recorded need, not inferred interest |
| Visual flow builder | Send-time optimisation | Quiet hours and recorded preference decide timing, not open rates |
| Author-once templates | A/B testing on patients | Splitting access-critical content to see which performs better is human subjects research without consent |
| Multi-channel send | Channel ranked by engagement | Channel is derived from need. A channel that performs badly for a cohort is a fairness signal, not a deprioritisation |
| Live monitoring | Open rate as success | The metric is reached-in-format, not opened |
| — | "Campaign" language | These are contacts about someone's health |
| — | Non-response as churn | Non-response from a post-discharge patient is a clinical signal |

**R9.1.1** No A/B or multivariate testing on clinical or access-critical content, ever.
**R9.1.2** The word "campaign" does not appear in the interface.

---

## 10. Data model

Minimum tables for v0.

```
patients
needs_records                 -- current pointer
needs_record_versions         -- append-only, provenance mandatory
consents                      -- scope, expiry, withdrawal, proxy, research separate
payloads                      -- channel-neutral, typed, safety-classified
payload_sets                  -- discharge bundles
instruments                   -- validated flag, licence, approved translations
phrase_components             -- clinical phrase library, pathway-scoped
renditions                    -- format, language, model version, needs_record_version_id
gate_results                  -- pass/fail, reason code, rule version
deliveries
delivery_attempts             -- channel, lock event, recall window state
threads
messages                      -- inbound and outbound, supersedes_message_id
responses
extracted_fields              -- confidence per field
outcomes                      -- one per response
corrections                   -- detection source, confidence, per-contact resolution
themes
findings                      -- owner, date, actioned state
audit_entries                 -- APPEND ONLY
```

**R10.1** `audit_entries` has no UPDATE or DELETE grant for the application role. If the
application can rewrite its own audit trail, it is a log file, not governance infrastructure.

**R10.2** `needs_record_versions` is append-only for the same reason.

---

## 11. Architecture on Vercel

**One Next.js application.** The 21 services in the blueprint are ownership and regulatory
boundaries, not deployment units. They become modules. Extract later, if ever.

```
app/
  (patient)/        phone frame, rendition viewer, reply, instrument
  (admin)/          inbox, approvals, exceptions, provisional, evidence
  (researcher)/     cohorts, flows, matrix, gate, monitor
  api/
lib/
  needs-record/  payloads/  renditions/  safety-gate/  ladder/
  delivery/  correction/  capture/  extraction/  outcomes/  themes/  audit/
db/               schema, migrations
fixtures/         synthetic cohort, source letters, planted failures
```

| Concern | Approach |
|---|---|
| Database | Postgres. Drizzle or Prisma. Append-only tables enforced by grants |
| Rendition artefacts | Blob storage. Audio, PDF, braille files |
| Rendition fan-out | Queued. It will exceed function duration on any realistic payload set |
| Scheduled work | Cron: staleness sweep, ladder retries, discharge day-3 and day-5 reminders |
| Generation | AI SDK, streamed |
| Text to speech | ElevenLabs, for audio renditions |
| Speech to text | ElevenLabs, for inbound capture |
| Auth | Out of scope for v0. Persona switching by URL, stated as a demo property |

### 11.1 The caching rule

**R11.1** Next.js caches by default. The needs record must never be cached. Every route,
server action and data path reading a needs record opts out explicitly. The durable defence is
R6.1.5 — the gate rejects stale versions at send — because opt-outs get dropped in refactors and
a version check fails loudly.

**R11.2** Evidence reports carry their generation time on the face, not in a tooltip.

---

## 12. Success metrics

**Every baseline below is absent or illustrative. None is measured.** Two figures in v1 —
format match at 74% and reach at 66% — were removed because they contradicted published evidence
in the flattering direction.

| Metric | Baseline | Target |
|---|---|---|
| Needs capture rate | No published figure | ≥ 90% |
| Coded need coverage | No published figure | ≥ 95% |
| Format match rate | **Measure from zero** | ≥ 98% |
| Reached-in-format rate | **Measure from zero** | ≥ 92% |
| Reach rate by cohort | — | ≥ 92% in every cohort |
| Safety gate entity violations released | — | 0 |
| Response capture completion | — | ≥ 60% |
| ASR accuracy gap between cohorts | — | ≤ 5 percentage points |
| Escalation acknowledgement latency | — | ≤ 15 minutes, highest band |
| Unresolved outcome rate | — | 0% |
| Representativeness gap | — | Measure and close |
| Findings actioned | — | Measure. Production without action is theatre |
| Correction before read rate | — | ≥ 70% |
| Unrecallable wrong-language sends | — | ≤ 1% |

---

## 13. Scope

### v0 — the sandbox

One patient, one payload set, six surfaces. Synthetic data only.

Needs record with versioning · rendition fan-out into four formats · safety gate with a planted
failure · phone frame and SMS thread · capture, mismatch detection and the correction console ·
reach view across five synthetic patients · the admin work inbox and provisional queue · the
researcher cohort builder, flow builder, rendition matrix and pre-launch gate.

**Out of v0:** video and interpreter sessions, braille production, the clinical phrase library,
instruments, discharge bundles, auth, real integrations.

### v1

NHS Notify integration · EPR read of DAPB4019 · discharge bundles · instruments including
AHPEQS · interpreter routing and pre-brief · the clinical phrase library for two pathways ·
auth and tenancy · DCB0129 hazard log.

### Later

Braille production · US and Australian deployments · the research module at sponsor scale ·
financial communication.

---

## 14. Open decisions

| # | Decision | Blocks |
|---|---|---|
| 1 | Semantic normalisation approach for entity checks across languages | Safety gate |
| 2 | Who owns the provisional confirmation queue — administrative or clinical | Admin workspace |
| 3 | Sandbox or pilot. They are different projects with different governance | Everything |
| 4 | Is the flow canvas worth building given the list view needs full parity | Researcher workspace |
| 5 | Instrument licensing — many validated instruments cannot be freely translated | Instrument registry |
| 6 | Does the exclusion gate survive contact with a researcher on a deadline | R7.2.1 |
| 7 | Does a superseding contact reduce confusion or create it | Correction model |
| 8 | Who approves a high-cost reissue out of hours | Correction model |

---

## 15. Risks

| # | Risk | Impact |
|---|---|---|
| Q1 | Cold start. The needs record is empty or stale in most systems | High |
| Q4 | Does severity banding keep the platform outside UKCA Class IIa | Critical |
| Q6 | Can per-cohort accuracy be measured without collecting characteristics people have not consented to share | High |
| Q8 | Does better interpreter routing improve access or redistribute a shortage | High |
| Q13 | Does integrating above NHS Notify leave enough defensible surface in England | High |
| Q14 | Where did the v1 baselines come from, and what else shares that provenance | High |
| Q15 | If the AIS never becomes mandatory, does March 2027 still create a buying trigger | Medium |
| Q16 | Speech recognition accuracy for the cohorts this serves is unmeasured, and the product's fairness claim depends on it | **High** |

**Q16 is the one to resolve first.** It cannot be resolved without recorded speech from people
with different first languages and accents. Until it is, the product instruments fairness but
cannot claim it — and every fairness figure shown must be labelled as apparatus, not result.
