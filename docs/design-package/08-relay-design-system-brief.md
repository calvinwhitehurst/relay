# Relay — Design system brief and screen inventory

**Version:** 1.0 · 25 July 2026
**Purpose:** choose a design system, then generate screens against it
**Inputs:** Personas · Global Requirements · Journeys · Design Principles · Content Guidelines · Accessibility Guidelines

---

## 1. The decision this document forces

Relay has **two surfaces with opposite requirements**, and treating them as one product is the most likely design mistake.

| | **Patient surface** | **Staff surface** |
|---|---|---|
| Users | People with recorded access needs, under stress, on old devices | Professionals, in queues, under time pressure |
| Density | Minimal — one thing at a time | High — counts, tables, drill-downs |
| Familiarity value | **Very high.** Looking like the NHS is a trust signal | Low. Looking like the NHS is irrelevant |
| Accessibility bar | AAA on contrast, reading level, spacing | AA floor |
| Evidence available | GOV.UK and NHS patterns are the most user-tested public patterns in existence | None specific |
| Change frequency | Low — patterns are stable | High — this is where product iteration happens |

**Recommendation: a dual-surface strategy with one shared token layer.** One set of design tokens; two component libraries drawing from it. Patient surfaces adopt NHS/GOV.UK patterns wholesale. Staff surfaces use accessible headless primitives you control.

This is not a compromise. It is the correct answer to the fact that the patient surface's job is to be unremarkable and the staff surface's job is to be fast.

---

## 2. Evaluation criteria

Weighted for this product specifically. Anything scoring low on 1–3 is disqualified regardless of the rest.

| # | Criterion | Weight | Why it matters here |
|---|---|---|---|
| 1 | **Accessibility evidence** — tested with disabled users, not just axe-clean | Critical | The product's entire argument. A design system that fails here is an argument against the product |
| 2 | **Status and state expressiveness without colour** | Critical | C4 — bands, delivery states, confidence, record state. All must work with a label and an icon |
| 3 | **Dense data surfaces** — real tables, drill-downs, queues | Critical | Claire's evidence view and Sam's queue are the staff product |
| 4 | **Form patterns under stress** — error summary, one-thing-per-page, question protocol | High | Patient surface; GOV.UK has a decade of evidence here |
| 5 | **Trust signalling in a health context** | High | Patient surface only |
| 6 | **Generation speed** — how fast can screens be produced from a spec | High | 24-hour hackathon, then a pilot |
| 7 | **Token portability** — can it feed Figma and code from one source | High | Designer working in parallel with generation |
| 8 | **Low bandwidth / old device performance** | High | PA10 |
| 9 | **Internationalisation and RTL** | Medium | ML6 |
| 10 | **Licence and commercial reuse** | Medium | Post-hackathon |

---

## 3. Candidates

| System | Accessibility evidence | Dense data | Speed | Trust signal | Verdict |
|---|---|---|---|---|---|
| **NHS design system (frontend library)** | Strong — health-specific, tested with patients, extensive research log | Weak — not built for admin consoles | Medium | **Highest possible** for a UK patient surface | **Adopt for the patient surface** |
| **GOV.UK Design System** | Strongest public evidence base, particularly forms, errors and one-thing-per-page | Weak | Medium | High, but government rather than clinical | **Adopt its patterns** where NHS lacks an equivalent |
| **Radix primitives + Tailwind (shadcn-style)** | Good primitives, APG-conformant behaviour; **accessibility is yours to prove**, not inherited | Strong — full control | **Fastest** | None | **Adopt for the staff surface** |
| **IBM Carbon** | Strong, mature, enterprise-tested | Strong — best-in-class data tables | Medium | None; visually distinctive in a way that will fight the patient surface | Credible alternative for staff if you want more out of the box |
| **Material 3** | Good | Medium | Fast | Consumer, not clinical | Reject — the register is wrong for both surfaces |
| **Untitled UI** | Figma-first, not accessibility-audited to the same standard | Medium | Fast in Figma | None | Reject on criterion 1 |

### Recommendation

**Patient surface:** NHS design system patterns and component behaviour, extended with GOV.UK patterns where NHS has no equivalent (error summary, check-your-answers, one-thing-per-page). Do not invent patient-facing form patterns. There is nothing to gain and a decade of research to lose.

**Staff surface:** Radix primitives with a Tailwind token layer. You get APG keyboard behaviour, focus management and dialog semantics for free, and complete control over density — which is what the escalation card and the evidence view need.

**Shared:** one token file, generated from a single source, consumed by both. Design Tokens Community Group format so it feeds Figma variables and CSS custom properties from the same file.

**The honest trade:** Radix gives you primitives, not accessibility. Every staff component still has to pass Section 9 of the Accessibility Guidelines on its own merits. That is more work than adopting Carbon. It is worth it for the escalation card alone, which needs a density and a field order no library provides.

---

## 4. Token set to define before any screen is generated

Epic 1 of the UX Requirements document. Nothing gets built until these exist.

### 4.1 Colour — semantic tokens required

| Token group | Values needed | Constraint |
|---|---|---|
| Brand | Primary scale 25–950 | Patient surface uses NHS blue equivalents; staff surface may diverge |
| Band | `band-1` … `band-4` | **Must never carry meaning alone** — always with label and icon (C4). Must not read as clinical severity (Principle 03) |
| Delivery state | sent · descended · failed · non-response | Descended is not a success state and must not be green |
| Gate result | passed · blocked | Blocked is prominent, not alarming |
| Record state | confirmed · **provisional** · not-recorded | Provisional needs a distinct, non-error treatment — Principle 09 |
| Confidence | high · low | Low confidence is an action, not a warning |
| Suppression | suppressed · empty | An empty cohort row is informative, not an error (Principle 07) |
| Illustrative | illustrative-baseline | Applies a persistent label, not a colour |

> **A-01 gap.** Contrast-compliant pairings for every one of these are undefined. This is the single largest blocker to screen generation. It must be resolved before Epic 1 closes.

### 4.2 Typography
Two roles minimum. A UI face that performs at 400% zoom and at large-print sizes without loss of legibility, and a monospace face for reference codes, event names and rule versions (`GATE-DATE-01`, `post-op-wound v3.2`). Patient renditions have their own type requirements driven by the needs record — large print is a rendition parameter, not a UI zoom level.

### 4.3 Spacing, radius, elevation
Standard scale. One constraint worth naming: touch targets are 44px minimum (T1), which sets the floor for the interactive spacing scale rather than the other way round.

---

## 5. Screen inventory

Grouped by surface. `H` = hackathon, `V1`, `V2`. Journey references point at `03-relay-user-journeys.md`.

> **Reconciliation note.** The earlier demo walkthrough numbered fourteen screens with a MoSCoW priority. The inventory below is organised by surface and journey rather than by demo sequence. Before generation, reconcile the two numbering schemes so the demo tour and the build reference the same screen IDs. I have not assumed a mapping.

### Patient surface

| ID | Screen | Journey | Release | Notes |
|---|---|---|---|---|
| PT-01 | Rendition — letter preview | J1 | H | Plain, easy read, large print, translated views of one payload |
| PT-02 | Audio player | J1 | H | Segmented, one instruction per segment, transcript exposed |
| PT-03 | Voice capture (IVR representation) | J1, J3 | H | No DTMF path. Automated disclosure first |
| PT-04 | SMS thread | J1 | H | Rendered through the render engine, not hand-built (FR-016) |
| PT-05 | Confirmation and acknowledgement | J1, J3 | H | **Process, never prognosis.** Templated, gated |
| PT-06 | Correction / superseding contact | J1 | H | Void-first copy. Names and dates the earlier contact |
| PT-07 | Interpreter waiting and join | J2 | H | Concrete time, registration shown as text, no avatar |
| PT-08 | Video session | J2 | V1 | Interpreter pinnable, signing space uncropped |
| PT-09 | Easy read rendition | J6 | H | Approved-only. Cannot render an unapproved draft |
| PT-10 | Consent and proxy scope | J1 | V1 | One-step withdrawal on every channel |
| PT-11 | Emergency instruction interstitial | J3 | H | Returns before any other processing (PC5) |

### Staff — operational

| ID | Screen | Journey | Release | Notes |
|---|---|---|---|---|
| ST-01 | Needs record | all | H | The primitive. Provisional vs confirmed state visible |
| ST-02 | Channel ladder resolution | J1, J2 | H | Shows the resolution as a chain, with the filter that excluded each option |
| ST-03 | Renditions panel | J1 | H | Format, language, model version, validation result per rendition |
| ST-04 | Safety gate result | J1, J4 | H | Must show a block, not just passes |
| ST-05 | Exception queue | J4 | H | Count then detail. Grouped by reason code. No dismiss |
| ST-06 | Blocked send detail | J4 | H | Reason code, source/rendition diff, resolve in place |
| ST-07 | Easy read review | J6 | V1 | **No bulk action.** Diff view, enumerated changes, route-to-author |
| ST-08 | Extraction review | J4 | V1 | Verbatim above field, confidence, re-ask |
| ST-09 | Thread (staff view) | all | H | Full history including ladder descents as events |
| ST-10 | Correction console | J1 | V1 | Lock event, remaining window, marginal cost of each option |
| ST-11 | Compose / payload authoring | — | V1 | Later — polish over existing capability |

### Staff — clinical

| ID | Screen | Journey | Release | Notes |
|---|---|---|---|---|
| CL-01 | **Escalation card** | J3 | H | The highest-stakes screen in the product. Band · waiting · patient · reason · owner · acknowledge, above the fold on a phone, no scroll |
| CL-02 | Escalation detail | J3 | H | Verbatim utterance above extracted fields, rule version named, thread and needs record inline |
| CL-03 | Rota and ownership | J3 | V1 | Never queue without an owner. Auto-escalation visible |
| CL-04 | Callback context | J3 | V1 | Carries language and format — a callback in the wrong language is a failed outcome |

### Interpreter surface

| ID | Screen | Journey | Release | Notes |
|---|---|---|---|---|
| IN-01 | Pre-brief | J2 | H | Payload, terminology, appointment context. Minimum necessary only |
| IN-02 | Acknowledge and join | J2 | V1 | Acknowledgement gates connection |
| IN-03 | Decline / competence routing | J2 | V1 | Declining must be cheap and blameless |

> **Gap:** the interpreter's own journey is not yet written (`03` closing checklist). Do not generate IN-01 to IN-03 until it is.

### Service and evidence

| ID | Screen | Journey | Release | Notes |
|---|---|---|---|---|
| EV-01 | Reach report | J5 | H | The join in four counts. Cohort disaggregation as the default view |
| EV-02 | Fairness panel | J5 | H (labelled synthetic) | Same report as reach, never a separate tab |
| EV-03 | Findings | J5 | V1 | Causes not scores. Owner and date, or listed as a governance failure |
| EV-04 | Evidence trail / drill-down | J5 | V1 | Number → contacts → utterances, within consent scope |
| EV-05 | Export | J5 | V1 | Structure tags and illustrative labels survive the export |

### Demo mode

| ID | Screen | Release | Notes |
|---|---|---|---|
| DM-01 | Cohort switcher | H | Five synthetic patients, visibly synthetic |
| DM-02 | Guided tour shell | H | URL sequence with a next control, steppable-off at any point |
| DM-03 | Stub labelling overlay | H | Every stubbed capability labelled on the screen where it appears |

**Total: 36 screens.** Hackathon subset: 22.

---

## 6. Screen generation brief — the constraints that must be passed to every generation

Any tool generating a screen — Figma Make, Claude Code, a designer — receives these with the spec. They are the ones that will otherwise be quietly lost.

1. **No colour-only status.** Every band, state, confidence and delivery indicator carries a text label and an icon.
2. **No signing avatar.** Anywhere. Including loading states and placeholders.
3. **No individual risk score.** The capability must not exist, including visually.
4. **No reassurance copy.** No patient-facing string may evaluate a symptom.
5. **Routing language on bands.** "Band 1 — route to on-call within 15 minutes", never "High risk".
6. **Named owner on every list item**, or the screen's only action is to assign one.
7. **The reach number is four counts, never one percentage.**
8. **Illustrative baselines render their label from the data flag**, and it survives export.
9. **Empty cohort rows render.** Suppression is stated, never blank.
10. **No bulk action on any human-approval queue.**
11. **No dismiss action** anywhere in the exception queue.
12. **44px touch targets**, 16px minimum input font size, 320px reflow, 400% zoom.
13. **Focus visible, 2px, 3:1, never obscured** by sticky headers, banners or toasts.
14. **Skip link first focusable** on every view.
15. **Real tables for real data** — the reach report is a `<table>`.
16. **No placeholder copy.** Every string comes from the Content Guidelines. "Lorem ipsum" in a screen about accessible communication is not a neutral placeholder.

---

## 7. Sequence from here

1. **Approve the epic structure** (`07`, §6). Nothing downstream is stable until this is fixed.
2. **Resolve A-01** — the status colour pairings. This is the blocker.
3. **Choose the design system** using §3. If you agree with the dual-surface recommendation, the decision is really just: Radix or Carbon for the staff surface.
4. **Write Epic 1 stories** (design tokens) using the UX Requirements Skill format.
5. **Generate CL-01 first.** Not the easiest screen — the hardest and highest-stakes one. If the token set and the accessibility rules cannot produce a legible escalation card on a phone at 400% zoom, that needs to be known on day one, not week three.
6. **Then PT-01 and EV-01.** Between them, the escalation card, one rendition and the reach report exercise every token group, every accessibility rule and all three surfaces.

---

## 8. Open decisions

| # | Decision | Blocks |
|---|---|---|
| D1 | Dual-surface or single design system? | All token work |
| D2 | Radix or Carbon for the staff surface? | Component library setup |
| D3 | Does the staff console meet AA or AAA? (A-06) | Contrast token values |
| D4 | Status colour pairings (A-01) | Every status component |
| D5 | Reconcile this screen inventory with the demo walkthrough's fourteen-screen numbering | Demo tours, build references |
| D6 | Is there a Relay brand, or does the patient surface carry the deploying organisation's brand? | Patient surface tokens entirely — and it is a bigger question than it looks, because a patient-facing NHS letter branded as a vendor product is a trust failure |
