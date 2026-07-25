# Relay — Design package

**Version:** 1.0 · 25 July 2026
**Built from:** `PRD-patient-comms-layer.md`, `relay-blueprint.schema.json`, the service blueprint and demo walkthrough
**Purpose:** everything needed to choose a design system and start generating screens

---

## Documents

| # | Document | What it settles | Status |
|---|---|---|---|
| 01 | **Personas** | Who we are designing for, what breaks for each of them, and the tensions between them on shared screens | Draft — hypotheses, not research |
| 02 | **Global requirements** | 130+ FRs, 15 NFRs, 13 constraints, all traced to the PRD | Draft — 7 items need your decision |
| 03 | **User journeys** | Six journeys, step by step, with emotional arc and every outcome variant | Draft — 2 journeys missing |
| 04 | **Design principles** | The fourteen arguments that would otherwise be relitigated on every screen | Draft |
| 05 | **Content guidelines** | Every string in the product. Healthcare register, GDS-informed, GDPR/HIPAA content rules | Draft |
| 06 | **Accessibility guidelines** | WCAG 2.2 configuration plus eleven product-specific access rules with no WCAG equivalent | Draft — 6 gaps block token work |
| 07 | **Epics and build plan** | Nine epics, FR coverage map, 24-hour build order, v1 sequence | ⛔ **Awaiting your approval** |
| 08 | **Design system brief** | Selection criteria, candidate evaluation, 36-screen inventory, generation constraints | Draft — 6 decisions open |

**Load order for any generation task:** 06 Accessibility → 04 Design Principles → 05 Content → then the artefact.
Accessibility outranks everything. Where Content and Design Principles conflict, surface it rather than resolving it silently.

---

## The three things that shape every screen

1. **The needs record decides format, language and channel.** Nothing else does, nothing caches it, and failure to render correctly blocks the send rather than degrading it.
2. **Generation is model-based; validation never is.** The safety gate is what makes the rest shippable, and it must be visible.
3. **The product routes; a named human decides.** No individual risk score, no symptom characterisation, no clinical prioritisation. This is the regulatory argument, and interface language is part of it.

---

## What needs your decision before screen generation starts

**Blocking**

- **Epic structure approval** — `07` §6. Five questions. Stories cannot be written until this is fixed.
- **Status colour pairings (A-01)** — `06` §10. Undefined for band, delivery, gate, record state, confidence and suppression. This is the single largest blocker to Epic 1.
- **Design system choice** — `08` §3. If you accept the dual-surface recommendation, the remaining choice is Radix or Carbon for the staff surface.

**Shapes scope**

- **Q4 — device classification.** If deterministic banding does not stay outside UKCA Class IIa, Epic 3 does not ship in this form.
- **Q6 — lawful cohort labels.** The fairness claim depends on data the platform may not be entitled to hold. `06` flags this as a genuine conflict between PA7 and data minimisation.
- **Q1 — cold start.** No epic currently owns capturing needs from patients who have none recorded, and Q1 says most patients look like that. It may belong in E2, or it may be Epic 10.
- **D6 — whose brand is on the patient surface?** A patient-facing NHS letter branded as a vendor product is a trust failure. Bigger question than it looks.

**Missing artefacts**

- Cold-start journey (Alex Reed — no need recorded)
- Interpreter's own journey (Nadia — pre-brief receipt and acknowledgement)
- Reconciliation between this 36-screen inventory and the demo walkthrough's fourteen-screen numbering

---

## What I would generate first

Not the easiest screen. **CL-01, the escalation card.** It is the highest-stakes surface in the product, and it stresses every token group, the no-colour-alone rule, the 400% zoom requirement and the clinical language boundary simultaneously. If the token set cannot produce a legible escalation card on a phone, that should be discovered on day one.

Then PT-01 (a rendition) and EV-01 (the reach report). Those three exercise all three surfaces and every accessibility rule between them.
