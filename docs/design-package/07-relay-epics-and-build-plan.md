# Relay — Epic list and build plan

**Version:** 1.0 · 25 July 2026 — **DRAFT FOR APPROVAL**
**Produced under:** step-02 epic design rules (user-value first, standalone, dependency-free within epic)
**Status:** ⛔ **Not approved.** Stories must not be written until the epic structure below is explicitly approved. See §6.

---

## 1. Epic design rationale

Nine epics. Organised by what a user can accomplish, not by technical layer.

**Two deliberate deviations from the standard rules, both flagged for your decision:**

1. **Consent and audit are folded into the epics that use them**, not given their own epic. A "Consent Service" epic would be a technical layer with no user value. Consent lives in E1 (a patient receives a contact) and E6 (a service proves it). If you would rather have them separate for delivery-tracking reasons, say so — it is a defensible call, just not the one these rules point at.

2. **E1 is large.** It carries needs record, rendering, gate, ladder and delivery. Splitting it would create four epics that all modify the same core objects and none of which delivers a usable outcome alone — the file-churn anti-pattern. It stays one epic with ordered stories.

---

## 2. Epic list

### Epic 1 — A patient receives a contact they can actually use
Every outbound contact is rendered into the format, language and reading level on the patient's record, delivered on a channel they can use, and provably correct before it leaves.
**FRs covered:** FR-001 to FR-004, FR-008, FR-010 to FR-014, FR-016, FR-020 to FR-024, FR-030 to FR-032, FR-035, FR-100, FR-120
**Standalone:** yes. Delivers the AIS compliance story end to end with no other epic present.
**Personas:** P1, P3, P7, P4
**Release:** H (core) · V1 (easy read review, consent)

### Epic 2 — A patient can respond however they are able
Any patient can respond on any permitted channel, in their own language, in their own words, without reading, writing or keying anything they cannot.
**FRs covered:** FR-040 to FR-049, FR-033, FR-034
**Standalone:** yes, given E1. Does not require E3 to be useful — captured responses can be reviewed by a human without automated routing.
**Personas:** P1, P3
**Release:** H (capture, extraction) · V1 (read-back, non-response, record write)

### Epic 3 — A response reaches the right person, fast
Every inbound response resolves to exactly one outcome and reaches a named human within a defined window, with full context and a visible reason.
**FRs covered:** FR-041 to FR-043, FR-050 to FR-058, FR-060 to FR-065
**Standalone:** yes, given E2. Delivers the escalation and redirect story complete.
**Personas:** P5, P3, P4
**Release:** H (banding, card, outcomes 1/3/4) · V1 (rota, ack clock, outcomes 2/4 writes)
**⚠️ Gating risk:** Q4. If deterministic banding does not stay outside UKCA Class IIa, this epic does not ship in this form. It is architecturally separable for exactly that reason.

### Epic 4 — A Deaf patient gets a briefed human interpreter
BSL resolves to video plus a registered human who arrives already briefed, with concrete times and honest supply information.
**FRs covered:** FR-080 to FR-086, FR-006, NFR-008
**Standalone:** yes, given E1's ladder. The pre-brief is the value; the video bridge is an integration.
**Personas:** P2, P8
**Release:** H (routing + pre-brief generation, video stubbed) · V1 (one interpreter provider, on-demand relay) · V2 (booked, preference, Deaf relay)

### Epic 5 — What we learn changes the next contact
A detected format or language error corrects what can still be corrected, reports honestly what cannot, and updates the record only on evidence strong enough to justify it.
**FRs covered:** FR-005, FR-036, FR-090 to FR-096
**Standalone:** yes, given E1 and E2. This is the loop — the second unclaimed position in §14.2.
**Personas:** P1, P9, P4
**Release:** H (one correction path, demonstrated) · V1 (full mutability model, hold policy, approver)

### Epic 6 — A service can prove who it reached
A service manager can demonstrate to an auditor, from a single report, who was reached in their recorded format, who was not, and how the number was produced.
**FRs covered:** FR-110 to FR-114, FR-119 to FR-122
**Standalone:** yes, given E1's delivery log. This is the primary commercial artefact.
**Personas:** P6
**Release:** H (reach join, cohort breakdown, illustrative labels) · V1 (drill-down, audit trail, export)

### Epic 7 — The service can see where it performs worst
Speech recognition accuracy, drop-off and non-response are reported by cohort, disparities alert a named owner, and the system changes channel rather than asking the patient to adapt.
**FRs covered:** FR-115 to FR-118, NFR-014
**Standalone:** yes, given E2 and E6. Third unclaimed position.
**Personas:** P6
**Release:** H (instrumentation shown, labelled synthetic) · V1 (live measurement, alerting, adaptation)
**⚠️ Gating risk:** Q6. Depends on which cohort labels may lawfully be held.

### Epic 8 — A service learns from what patients say
Experience data becomes named findings with owners and dates, aggregated by pathway and cohort, with suppression applied and an evidence trail back to source.
**FRs covered:** FR-066 to FR-070, FR-114
**Standalone:** yes, given E2 and E6.
**Personas:** P6, P11
**Release:** V1

### Epic 9 — Research reaches everyone
One instrument, authored once, administered across every channel, format and language, with comparable data and full administration metadata.
**FRs covered:** FR-101, FR-103, FR-130 to FR-135
**Standalone:** yes, given E1 and E2.
**Personas:** P12
**Release:** V2 only. Do not build before v1 ships. Do not put a licensed instrument in a demo.

### Epic 0 — Demo mode *(cross-cutting, hackathon only)*
Fixture adapters, seeded cohort, deterministic clock, visible stub labelling, guided tours.
**FRs covered:** FR-140 to FR-143
**Not a user-value epic** and marked as such. It exists because the alternative — a separate demo app — rots and lies. Built as a mode of the real build, so its cost is adapters, not features.
**Release:** H

---

## 3. FR coverage map

| FR range | Epic | Note |
|---|---|---|
| FR-001 – FR-004, FR-008 | E1 | Needs record |
| FR-005 | E5 | Provisional state |
| FR-006 | E4 | Deafblind block |
| FR-007 | E4 (V2) | Interpreter preference |
| FR-010 – FR-016 | E1 | Payload and renditions |
| FR-020 – FR-024 | E1 | Safety gate |
| FR-030 – FR-032, FR-035 | E1 | Ladder and delivery |
| FR-033 – FR-034 | E2 | Non-response |
| FR-036 | E5 | Channel mutability |
| FR-040 – FR-049 | E2 | Capture and extraction |
| FR-041 – FR-043 | E3 | Outcome resolution |
| FR-050 – FR-058 | E3 | Escalation |
| FR-060 – FR-065 | E3 | Outcomes 2 and 4 |
| FR-066 – FR-070 | E8 | Service learning |
| FR-080 – FR-086 | E4 | Interpreter routing |
| FR-090 – FR-096 | E5 | Correction |
| FR-100, FR-102, FR-104 | E1 | Consent and proxy (folded) |
| FR-101, FR-103 | E9 | Research and visual consent |
| FR-110 – FR-114 | E6 | Evidence and reach |
| FR-115 – FR-119 | E7 | Fairness and suppression |
| FR-120 – FR-122 | E6 | Audit (folded) |
| FR-123 – FR-125 | E1 | Queues (folded into the epic that generates the exceptions) |
| FR-130 – FR-135 | E9 | Instruments |
| FR-140 – FR-143 | E0 | Demo mode |

**Coverage check:** every FR in `02-relay-global-requirements.md` maps to exactly one epic. No orphans.

---

## 4. Hackathon build plan — 24 hours

Build order from PRD §12.1, with the hour-one de-risk in place. **The order is not negotiable** — each step depends on the state the previous one establishes.

| Hours | Step | Output | Cut line |
|---|---|---|---|
| 0–1 | **De-risk first, build nothing** | Test speech-to-structured-field extraction on non-native accented speech. If accuracy is poor, SMS becomes the primary capture channel and voice becomes the accessibility option. That is a defensible design choice, not a failure — and it is a better story than a demo that mishears a Bengali speaker on stage. | — |
| 1–3 | Needs record as a real table | Five synthetic patients. Everything reads from it. | Never cut |
| 3–6 | Render: one letter → five renditions | Plain language, easy read draft, large print, one translation, audio | Never cut |
| 6–8 | Safety gate | Shown passing, and shown catching a planted date change | Never cut |
| 8–10 | Delivery simulation | SMS, email, letter preview, voice | Never cut |
| 10–13 | Capture: voice and SMS inbound → structured fields | Confidence scores visible | Never cut |
| 13–15 | Outcome routing | Outcomes 1, 3 and 4 | Never cut |
| 15–17 | **The loop** | Capture call updates the record; next send changes format | Never cut — this is the differentiator |
| 17–19 | Interpreter routing + live pre-brief generation | BSL patient resolves to video + briefed human. Video bridge stubbed and labelled | Cut the video stub before cutting the pre-brief |
| 19–21 | Service view | Format match and reach by cohort, four synthetic patients, illustrative labels | Never cut |
| 21–23 | Voice polish | Last, deliberately — it is the highest-risk demo component | Cut to SMS-primary if hour 0–1 said so |
| 23–24 | Freeze, rehearse, screenshot | No new code | — |

**Explicitly out, and stated on the slide:** real EHR integration, print and braille production, live interpreter connection, real clinical rules (the red-flag lexicon is illustrative), real patient data, validated instrument handling, any production telephony guarantee.

**Synthetic cohort — five patients:** blind English speaker · Bengali speaker with low literacy · person with a learning disability · Deaf BSL user · no need recorded. The BSL patient proves the architecture because they exercise the routing path rather than the rendering path. The patient with no need recorded proves the honesty.

**Screen priority (from the demo walkthrough):**

| Priority | Screens | Rationale |
|---|---|---|
| Must | Needs record · renditions · gate · phone · evidence view | Without these there is no demo |
| Should | Channel ladder · correction · voice | Where the differentiation lives |
| Could | Feedback · trial · video | Each is a separate pitch conversation |
| Later | Console · compose · letter viewer | Polish over existing capability |

If time runs out: cut video before correction (video is the most expensive to fake convincingly and the least honest when faked). Cut trial before feedback (trial is a v2 conversation, feedback is a v1 one).

---

## 5. v1 build sequence — first deployment

One service line, one trust or health system.

| Phase | Epics | Gate before proceeding |
|---|---|---|
| **V1.0 Foundations** | E1 complete, incl. consent, easy read human review, fail-closed | DCB0129 hazard log opened, Clinical Safety Officer named, DPIA started |
| **V1.1 Capture** | E2 complete | ASR baseline measured on the real population before any fairness claim is made |
| **V1.2 Evidence** | E6 complete | Reach join validated against a manual count. If they disagree, the join is wrong, not the count |
| **V1.3 Routing** | E3 | ⛔ **Q4 decision required first.** Regulatory advice on Class IIa before a single escalation reaches a clinician |
| **V1.4 Interpreter** | E4 with one provider, on-demand relay | Deaf community co-design engagement in place (Q9) — not after |
| **V1.5 Correction** | E5 | Q11 patient testing complete. Q12 approver named with an out-of-hours SLA |
| **V1.6 Fairness** | E7 | ⛔ **Q6 decision required first.** Information governance sign-off on cohort labels |
| **V1.7 Learning** | E8 | Small-number suppression validated. Named owners agreed with the service |

**Sequencing logic.** Evidence (E6) ships before routing (E3) deliberately. E6 is low clinical risk, is the commercial artefact, and generates the operational data that makes E3 safe to configure. Shipping escalation first inverts the risk profile of the whole deployment.

**v2:** E9 research and instruments, validated instrument handling, braille production partner, booked interpreting with preference matching, Deaf relay provision, visual clinical capture, multi-site cohort reporting, second market.

---

## 6. Approval required

Per the epic design process, stories are not written until this structure is approved.

**Please confirm:**

1. **Does the nine-epic structure match how you want to deliver?** Particularly: is E1 acceptably large, or do you want the needs record split out as its own epic despite the file-churn cost?
2. **Are consent and audit correctly folded into E1 and E6**, or do you want them tracked separately?
3. **Is the E6-before-E3 sequencing right for v1?** It puts the commercial artefact first and the regulated component later. The alternative — escalation first — makes a better demo and a worse deployment.
4. **Should E7 (fairness) be a v1 epic at all**, given Q6 may prevent lawful measurement? The alternative is instrumenting in v1 and reporting in v1.1.
5. **Anything missing?** The one thing I can see missing is a cold-start epic — capturing needs from patients who have none recorded. Q1 says most patients look like that, and no epic above owns it. It may belong inside E2, or it may be Epic 10.

**Next step on approval:** stories with acceptance criteria per epic, using the UX Requirements Skill format, at which point the screen inventory in `08-relay-design-system-brief.md` becomes buildable.
