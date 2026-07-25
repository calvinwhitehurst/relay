# Relay — Global requirements and feature register

**Version:** 1.0 · 25 July 2026
**Sources:** `PRD-patient-comms-layer.md` (authoritative) · `relay-blueprint.schema.json` · `relay-service-blueprint.v1.json`
**Consumers:** Epic list · UX Requirements · test scenarios · SCORE-001 field-to-formula mapping

**ID conventions**
`F-nn` feature · `FR-nnn` functional requirement · `NFR-nnn` non-functional requirement · `CR-nn` constraint (a thing the product must **not** do)

**Release codes:** `H` hackathon (24h) · `V1` first deployment · `V2` second release

Every FR carries a PRD reference. Where an FR has no PRD reference it is marked **[new]** and needs the consultant's confirmation before it enters the epic list.

---

## 1. Feature map

| # | Feature | What it is | Release | Personas served |
|---|---|---|---|---|
| F-01 | Needs Record | Versioned canonical statement of how a person receives and sends information. Publishes change events. Never cached. | H | All |
| F-02 | Payload authoring | Format-agnostic content object: inform, ask-structured, ask-open | H | P4 |
| F-03 | Rendition engine | Plain language, reading level, easy read draft, translation, large print, audio | H | P1, P3, P7 |
| F-04 | Safety gate | Deterministic pre-send validation of invariants | H | P4, P5, P6 |
| F-05 | Channel ladder resolver | Resolves and orders permitted channels from record, consent, quiet hours, regulation | H | All patients |
| F-06 | Delivery and receipt | Send, attempt, receipt, bounce, ladder descent, non-response | H | P4 |
| F-07 | Inbound capture | Voice, SMS, email, video; transcript, confidence, cohort labels | H | P1, P3 |
| F-08 | Outcome router | Model-assisted classification, deterministic routing to six outcomes | H | P5, P4 |
| F-09 | Escalation and rota | Banding, named-owner resolution, acknowledgement clock, auto-escalation | V1 | P5 |
| F-10 | Interpreter routing and pre-brief | BSL → video + registered human, on-demand vs booked, pre-brief generation | H (routing) / V1 (live) | P2, P8 |
| F-11 | Correction orchestrator | Channel mutability, hold policy, supersede, recall, two-track rule | V1 | P1, P9 |
| F-12 | Consent and proxy | Scope, expiry, withdrawal, proxy permissions, research scope | V1 | P9, P12 |
| F-13 | Evidence and reach reporting | Format match, reach by cohort, DNA, non-response, drill to source | H (read-only) / V1 | P6 |
| F-14 | Fairness monitoring | Per-cohort ASR accuracy, drop-off, non-response; disparity alerting; channel adaptation | V1 | P6 |
| F-15 | Service learning and findings | Theme extraction, taxonomy growth, small-number suppression, named owners | V1 | P6, P11 |
| F-16 | Audit trail | Append-only, queryable, tamper-evident | V1 | P6 |
| F-17 | Exception, review and operational queues | Blocked sends, failed renders, low-confidence extractions, easy read approvals | H (partial) / V1 | P4 |
| F-18 | Instrument builder | Channel-neutral definition, verbatim rendering of validated instruments, administration metadata | V2 | P12 |
| F-19 | Visual clinical capture | Capture and route only, no assessment, separate storage and consent | V2 | P3 |
| F-20 | Demo mode | Fixture adapters, seeded cohort, deterministic clock — a mode of the real build | H | Judges, buyers |

---

## 2. Functional requirements

### F-01 Needs Record

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-001 | The needs record stores format, language (BCP-47, including BSL), reading level target, ordered channel preference, permitted channels, communication support, consent, proxy permissions and provenance | §4.1 | H |
| FR-002 | The needs record is versioned; every change creates a new version and publishes a change event | §4.1 | H |
| FR-003 | No consuming service may cache the needs record; resolution reads current state at point of use | §4.1 | H |
| FR-004 | Provenance records who recorded the need, when, with what confidence, and its staleness | §4.1 | H |
| FR-005 | A needs record field may hold state `provisional` pending assertion, distinct from `confirmed` | README two-track | V1 |
| FR-006 | `deafblind = true` blocks video resolution absolutely and routes to in-person provision | R5.2.6 | V1 |
| FR-007 | Interpreter preference (named or characteristic) is stored and honoured where supply allows | R5.2.5 | V2 |
| FR-008 | Where no need is recorded, the record exists in an explicit `not_recorded` state — never defaulted to standard print | §12.1, P10 | H |

### F-02 / F-03 Payload and renditions

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-010 | A payload is authored once, format-agnostic, and typed as inform, ask-structured or ask-open | §4.2 | H |
| FR-011 | The engine produces plain language, reading-level-adjusted, easy read draft, translated, large print and audio renditions from one source payload | §12.1 | H |
| FR-012 | Every rendition records its format, language, model version and validation result | §10 | H |
| FR-013 | Easy read renditions are always human-reviewed before send; no bulk approval action exists | §7.1 | V1 |
| FR-014 | Model versions are pinned per rendition class; a version change is a controlled release | R7.2.5 | V1 |
| FR-015 | Braille is produced by an external production partner, not generated in-product | §12.3 | V2 |
| FR-016 | The patient-facing thread view is generated through the rendition engine, not hand-built | [new] — P-cross §1 | V1 |

### F-04 Safety gate

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-020 | Dates, times, locations, dosages, quantities and named contacts must be byte-identical to source; any change blocks the send | R7.2.1 | H |
| FR-021 | The gate is rule-based; no model participates in the block decision | R7.2.3 | H |
| FR-022 | Clinical content — diagnosis, prognosis, treatment recommendation — is blocked from generative rewriting | R7.2.2 | H |
| FR-023 | Blocks are logged with a reason code and surfaced to a human queue; never silently retried | R7.2.4 | H |
| FR-024 | Blocked-send counts are visible in the operational view as a first-class number | [new] — P4 §2 | H |

### F-05 / F-06 Channel resolution and delivery

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-030 | Channel is resolved from the needs record, then filtered by consent, then quiet hours and regulatory constraint | §5 | H |
| FR-031 | Voice and post rank above app for patients with a recorded need | §5 | H |
| FR-032 | On delivery failure the resolver descends the ladder; descent is an event visible in the thread | §5 | H |
| FR-033 | Three failed contact attempts on an Ask payload raises a non-response event to the owning service | R6.7.1 | V1 |
| FR-034 | Non-response rates are reported by cohort | R6.7.2 | V1 |
| FR-035 | Where the render or gate service is unavailable, no send occurs; the item queues as an exception with a stated reason (fail closed) | [new] — P4 §4 | H |
| FR-036 | Each channel declares its mutability: class, recallability, lock event, recall window, correction mode, marginal cost | schema `$defs/mutability` | V1 |

### F-07 / F-08 Capture and outcome routing

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-040 | Inbound responses are accepted on SMS, email, voice and video | §5 | H |
| FR-041 | Every inbound response resolves to exactly one of six outcomes, or a non-response event | §4.4 | H |
| FR-042 | Classification is model-assisted; routing is deterministic | §6 | H |
| FR-043 | Unresolved responses are reported as an operational failure | §4.4 | V1 |
| FR-044 | Extracted fields carry a confidence score; low-confidence extractions are re-asked or flagged, never written | §6.3 | H |
| FR-045 | Extracted fields are read back to the patient in-session before being written | [new] — P3 §2 | V1 |
| FR-046 | Every write carries provenance: source channel, timestamp, extraction confidence, original utterance | R6.3.2 | V1 |
| FR-047 | Patient-reported data is visibly distinguished from clinician-entered data and never overwrites it | R6.3.1 | V1 |
| FR-048 | The patient can view and correct anything written on their behalf | R6.3.3 | V1 |
| FR-049 | Where no health profile exists, data is held locally and creation offered — never silently discarded | R6.3.4 | V1 |

### F-09 Escalation (Outcome 1)

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-050 | Severity band is assigned by deterministic rule with no model in the decision path | §6.1 | H |
| FR-051 | Band resolves to a named on-call human via rota; if no owner resolves, escalate up the rota and alert the service manager. Never queue without an owner | §6.1 | V1 |
| FR-052 | Escalation delivers transcript, extracted fields, thread history and needs record inline | §6.1 | H |
| FR-053 | Every escalation records which rule version fired, and displays it on the escalation surface | R6.1.2 | H |
| FR-054 | Rules are version-controlled, clinically authored and change-controlled by a named safety owner | R6.1.1 | V1 |
| FR-055 | Target acknowledgement ≤ 15 minutes for the highest band, configurable per service; acknowledgement time and human outcome are recorded | R6.1.3 | V1 |
| FR-056 | The patient receives immediate acknowledgement in their format stating what will happen and when | §6.1 | H |
| FR-057 | Emergency language on any channel returns emergency service instructions immediately, before any other processing | R6.1.5 | H |
| FR-058 | A patient who has triggered Outcome 1 is never redirected (Outcome 2) | R6.2.2 | V1 |

### Outcomes 2–5

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-060 | Redirects name the service, the contact method and the opening hours, explained in plain language in the patient's format | R6.2.1 | V1 |
| FR-061 | Where possible the onward contact is warm-transferred or pre-populated rather than restarted | §6.2 | V1 |
| FR-062 | Misroute reasons are aggregated by originating service and reported as a signposting defect | R6.2.3 | V1 |
| FR-063 | Actions within the platform's authority (rebook, cancel, interpreter request) complete in-session | §6.4 | V1 |
| FR-064 | A callback request always carries the needs record | R6.4.1 | V1 |
| FR-065 | Cancellations and rebookings write to the source scheduling system or fail visibly, never silently | R6.4.2 | V1 |
| FR-066 | Themes map to existing measurement domains where they fit; novel themes are surfaced, not discarded | §6.5 | V1 |
| FR-067 | Findings are aggregated by pathway, service, ward and cohort, with small-number suppression applied before publication | §6.5 | V1 |
| FR-068 | Reports name causes, not scores | R6.5.1 | V1 |
| FR-069 | Findings without an assigned owner are reported as a governance failure | R6.5.3 | V1 |
| FR-070 | An urgent-safety theme escalates immediately rather than waiting for a reporting cycle | R6.5.4 | V1 |

### F-10 Interpreter routing

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-080 | `language = BSL` resolves to `channel = video` with `communication_support = interpreter`. No other configuration produces a BSL contact | R5.2.1 | H |
| FR-081 | Routing distinguishes on-demand relay from booked interpreting; payload urgency selects the mode | R5.2.2 | V1 |
| FR-082 | Only interpreters on the relevant national register may be routed to; registration is verified at routing time, not assumed | R5.2.3 | V1 |
| FR-083 | The interpreter receives a pre-brief — payload content, likely clinical terminology, appointment context — and acknowledges it before connection | R5.2.4 | H (generate) / V1 (gate) |
| FR-084 | Deaf relay interpreters are routable as a distinct provision type | R5.2.7 | V2 |
| FR-085 | Every video contact has a non-video fallback; failure to connect descends the ladder rather than terminating the contact | §5.2 | V1 |
| FR-086 | Interpreter availability is presented to the patient as a concrete time, not a status | [new] — P2 §1 | V1 |

### F-11 Correction

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-090 | A language or format error triggers Track A (re-render in flight) and Track B (write the record as provisional) | README two-track | V1 |
| FR-091 | Track B never confirms from model-assisted detection alone; confirmation requires an assertion from patient, proxy, staff or interpreter | README two-track | V1 |
| FR-092 | Where language confidence is below threshold and the resolved channel is expensive, the send is held and confirmed on a cheap channel first | `correction_policy.hold_policy` | V1 |
| FR-093 | A superseding contact opens by naming and voiding the earlier contact before conveying anything new | `guards.reconciliation_required` | V1 |
| FR-094 | An unrecallable send is reported as unrecallable with its cost, never hidden | schema `mutability.recallable` | V1 |
| FR-095 | A signed language mismatch has correction scope `channel_class_change` — the ladder must refuse to resolve it to any text channel | `language_classes` | V1 |
| FR-096 | High-cost reissue requires a named approver, reachable within a stated window | Q12 | V1 |

### F-12 Consent and proxy

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-100 | Consent records scope, expiry and withdrawal; withdrawal is honoured immediately across all channels | §4.1, R9.6 | V1 |
| FR-101 | Consent for research use is a distinct scope from consent for care communications | R6.6.5 | V2 |
| FR-102 | Proxy permissions are explicit, scoped, expiring and visible to both patient and proxy; the patient can withdraw in one step on any permitted channel | §4.1, P9 | V1 |
| FR-103 | Visual clinical content requires explicit consent per capture and is stored separately under stricter retention | R5.2.9 | V2 |
| FR-104 | The national data opt-out is respected | R9.7 | V1 |

### F-13 / F-14 Evidence, reach and fairness

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-110 | Format match rate = renditions matching the recorded need ÷ total sends, presented as a visible join across flagged, sent, matched and reached counts | §8.2 | H |
| FR-111 | Reach rate is reported by cohort; cohorts with no recorded need render visibly empty rather than being excluded | §8.2, P10 | H |
| FR-112 | DNA rate and non-response rate are reported by need cohort against baseline | §8.2 | V1 |
| FR-113 | Any KPI flagged `baseline_is_illustrative` renders with an on-screen label, read from the flag, and the label survives export | README contract 1 | H |
| FR-114 | Any number drills back to the underlying contacts and then to source utterances, within consent scope | §8.3 | V1 |
| FR-115 | ASR accuracy is measured continuously and reported by cohort: accent, first language, age band, recorded speech condition | R7.3.1 | V1 |
| FR-116 | A disparity exceeding the configured threshold raises an alert to a named owner | R7.3.2 | V1 |
| FR-117 | Where accuracy is materially worse for a cohort, that cohort's default capture channel changes to the better-performing one | R7.3.4 | V1 |
| FR-118 | Fairness metrics appear in the same report as reach metrics | R7.3.5 | V1 |
| FR-119 | Small-number suppression is applied before render and is visibly indicated, not silently blanked | §6.5 | V1 |

### F-16 / F-17 Audit and queues

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-120 | Every contact produces auditable evidence of what was requested, what was sent, and whether it was received | G4 | H |
| FR-121 | The audit trail is append-only and queryable | §10 | V1 |
| FR-122 | Audit entries follow: timestamp · actor (role or service) · action · object · outcome. Partial entries are not permitted | Content RC1 | V1 |
| FR-123 | The exception queue holds failed renders, blocked sends, low-confidence extractions and unresolved outcomes, each with a reason code and single-screen resolution | §8.1 | H |
| FR-124 | No queue offers "dismiss" as the lowest-friction action; the cheapest action is always the correct one | [new] — P4 §3 | V1 |
| FR-125 | Queue items age against an SLA and escalate to a named supervisor rather than accumulating | [new] — P4 §4 | V1 |

### F-18 Research instruments (V2)

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-130 | Instruments are authored once in a channel-neutral definition and rendered per channel, format and language | §6.6 | V2 |
| FR-131 | Validated instruments are locked; any rewriting attempt is blocked and logged | R6.6.1 | V2 |
| FR-132 | Translation of a validated instrument uses a supplied approved translation, never machine translation | R6.6.2 | V2 |
| FR-133 | Every response records the exact rendering administered, so administration effects are analysable | R6.6.3 | V2 |
| FR-134 | Export in CSV and FHIR Questionnaire / QuestionnaireResponse | R6.6.4 | V2 |
| FR-135 | Items requiring a sense the patient does not have are suppressed and substituted, and the substitution recorded in administration metadata | [new] — P3 §1 | V2 |

### F-20 Demo mode

| ID | Requirement | PRD | Release |
|---|---|---|---|
| FR-140 | Demo mode is a mode of the real build; only edge adapters swap | demo spec §1 | H |
| FR-141 | Synthetic data is visibly synthetic — no plausible NHS number, no real organisation name, no licensed instrument | demo spec §7 | H |
| FR-142 | Stubbed capabilities are labelled as stubs on the screen where they appear | demo spec §7 | H |
| FR-143 | The demo environment itself meets the product's own accessibility standard | demo spec §7 | H |

---

## 3. Non-functional requirements

| ID | Category | Requirement | Source |
|---|---|---|---|
| NFR-001 | Accessibility | All product surfaces meet WCAG 2.2 AA as a floor; patient-facing surfaces target AAA for contrast, reading level and text spacing | Accessibility guidelines §1 |
| NFR-002 | Accessibility | An inaccessible surface is a release blocker, not a defect | demo spec §7 |
| NFR-003 | Performance | Escalation surfaces render decision-critical fields within 1s on 3G | P5 |
| NFR-004 | Performance | Rendition generation completes within the send batch window for the resolved channel; post has an 18h correction window that must not be consumed by generation | mutability model |
| NFR-005 | Availability | Fail closed: unavailability of render, gate or resolution services blocks sending rather than degrading format | FR-035 |
| NFR-006 | Security | Cyber Essentials Plus, DSPT, DTAC (UK); HIPAA (US) | R9.5 |
| NFR-007 | Privacy | Special category data handling, DPIA completed, national data opt-out respected | R9.7 |
| NFR-008 | Privacy | Minimum necessary disclosure to interpreters and proxies — payload scope only, not clinical history | P8 |
| NFR-009 | Clinical safety | DCB0129 hazard log maintained by a named Clinical Safety Officer; DCB0160 supported for deploying organisations | R9.4 |
| NFR-010 | Regulatory | TCPA constraints on US outbound voice and SMS: consent scope, quiet hours, immediate revocation | R9.6 |
| NFR-011 | Auditability | Every automated action is attributable and defensible without reference to model internals | P4, P6 |
| NFR-012 | Data | The blueprint JSON is the single source of truth for stages, lanes, channels, KPIs, events and flows; no consumer hand-maintains a second copy | README |
| NFR-013 | Data | A change that breaks `relay-blueprint.schema.json` is a breaking change to every consumer | README |
| NFR-014 | Fairness | Per-cohort fairness measurement must not require holding characteristics the patient has not consented to share | Q6 |
| NFR-015 | Interoperability | FHIR-compatible export for research responses; scheduling writes to the source system of record | R6.6.4, R6.4.2 |

---

## 4. Constraints — what the product must not do

These are as load-bearing as the requirements. Each is a design boundary, and several are the regulatory argument itself.

| ID | Constraint | Source |
|---|---|---|
| CR-01 | No model output may determine a clinical action without a human decision in between | R9.1 |
| CR-02 | Individual-level risk scoring is prohibited **by design, not by policy** — the capability must not exist in the codebase | R9.3 |
| CR-03 | The platform never tells a patient their symptoms are or are not serious | R6.1.4 |
| CR-04 | The platform never generates British Sign Language. No signing avatar, anywhere, including as a demo placeholder | §2, demo spec §7 |
| CR-05 | Cross-patient pattern detection operates at cohort level only | R6.5.2 |
| CR-06 | Visual clinical content is captured and routed only — no assessment, classification or scoring | R5.2.8 |
| CR-07 | No recommend-style or NPS score anywhere in the product | demo spec §7 |
| CR-08 | Validated instruments are never rewritten or machine-translated | R6.6.1, R6.6.2 |
| CR-09 | The voice agent identifies itself as automated in its first sentence, every time | demo spec §7 |
| CR-10 | Illustrative baselines are never presented as measured values in any artefact reaching a commissioner, auditor or funder | README contract 1 |
| CR-11 | The platform does not diagnose, triage clinically, or score individual patient risk | §2 |
| CR-12 | An empty cell means the lane has nothing at that stage — it is rendered as absent, never as a gap to be filled | README contract 2 |
| CR-13 | Anything on the `clinical_safety_boundary.outside` list is out of scope by design; adding it changes the regulatory classification of the platform | README contract 3 |

---

## 5. Success metrics

Carried from PRD §11. **All baselines are illustrative pending first deployment** and must render with the label.

| Metric | Baseline | Target | Owner persona |
|---|---|---|---|
| Needs capture rate | ~41% | ≥ 90% | P6 |
| Structured (coded) need coverage | ~58% | ≥ 95% | P6 |
| Format match rate | ~74% | ≥ 98% | P6 |
| Reached-in-format rate | ~66% | ≥ 92% | P6 |
| Response capture completion | ~48% | ≥ 60% | P4 |
| Escalation acknowledgement latency | — | ≤ 15 min (highest band) | P5 |
| Human agreement with assigned band | — | ≥ 80% | P5 |
| ASR accuracy gap between cohorts | — | ≤ 5 pp | P6 |
| DNA gap, flagged-need cohort vs baseline | — | ≤ 2 pp | P6 |
| Findings with a named owner | — | ≥ 70% | P6 |
| **Contacts completed without a proxy** | — | **[to define]** | P1 |

> The last row is proposed, not in the PRD. It is the only metric that measures P1's stated success signal — independence — and nothing currently in §11 does. **Consultant decision needed.**

---

## 6. Open items blocking requirements

| Ref | Blocks | Decision needed |
|---|---|---|
| Q1 cold start | FR-008, FR-111 | Does v1 launch into an empty registry, and is capture-to-record in v1 scope or v1.1? |
| Q3 easy read acceptance | FR-013, all P7 journeys | Is AI-drafted easy read acceptable to the Learning Disability community even as draft-for-approval? |
| Q4 device classification | FR-050 to FR-058, CR-01 | Does deterministic banding stay outside UKCA Class IIa? Determines whether escalation ships at all. |
| Q6 fairness data | FR-115, NFR-014 | What cohort labels may lawfully be held, and how are they obtained? |
| Q11 supersede confusion | FR-093 | Patient testing required before the correction UX is finalised. |
| Q12 reissue approval | FR-096 | Who approves out of hours, and within what window? |
| [new] independence metric | §5 last row | Confirm or drop. |
