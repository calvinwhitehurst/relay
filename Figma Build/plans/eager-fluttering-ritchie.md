# Plan: Upgrade AdminDashboard and ResearcherBuilder from PDF specs

## Context

The user has provided two PDF wireframes representing more detailed, accurate versions of the Admin Demo and Researcher Demo screens. The current TSX implementations are earlier drafts — they have the right structure but use placeholder numbers and are missing key panels. The goal is to bring both screens in line with the PDFs while preserving the existing token-based design system and adding the nuance that makes the demo credible.

---

## Admin Demo — `src/screens/AdminDashboard.tsx`

### What changes

**1. Reach chain — update numbers and framing**

The PDF frames this as four *conceptually distinct* counts (not just a funnel), with explicit explanation of where join failures happen:

| Step | Label | Count |
|------|-------|-------|
| Defined population | Patients in cohort SC-04 | 1,824 |
| Has needs record | Communication need recorded | 1,412 (412 do not) |
| Sent in format | Sent in their recorded format | 1,268 |
| Confirmed delivered | Confirmed delivered in that format | 1,109 (159 unconfirmed) |

Add a small annotation under step 2: "412 patients have no communication need recorded" with a teal CTA pill → "Start capturing for these 412 patients".

**2. Cohort breakdown — six named groups**

Below the chain, add a table of the six largest need-cohorts:
- Low literacy — easy read
- Learning disability — easy read
- Vision impaired — large print
- Bengali — easy read
- Deaf — SMS only
- Blind — audio and braille

Show reach % per group with the existing colour-coded bar. Add a suppressed row: "11 cohorts — fewer than 5 patients (suppressed)".

**3. Fairness panel — rename tab and restructure**

Rename tab "Measurement quality" → "Fairness — the apparatus". Content: a 5-row matrix of access criteria against "measured" / "not yet measurable":

| Criterion | What it measures | Status |
|-----------|-----------------|--------|
| Approachability | Whether contact sent in perceivable format | Measured |
| Acceptability | Which channels responded (not why declined) | Measured |
| Availability | Interpreter latency and approval lag | Measured |
| Affordability | Marginal cost per rendition | Measured |
| Appropriateness | Format match: recorded vs actual | Measured |

Plus a response rate by language bar chart / row chart (English 51%, Bengali 53%, Urdu 46%, Polish 56%, Romanian 39%) with a hatched/pattern fill for Somali (suppressed — data unmeasurable). The ASR accuracy table can remain below this as a second sub-section.

**4. Findings tab — update to PDF findings**

Replace the three placeholder findings with:
- `FIND-2026-014` — Easy read renditions approved median 4 days late · Owner: Sam Okonkwo · Status: Open — needs review
- `FIND-2026-015` — 14 braille copies held before dispatch due to language record change mid-batch · Owner: Priya Raman · Status: Held — blocked before dispatch
- `FIND-2026-016` — 412 patients have no communication need recorded · Owner: unassigned · Status: Governance failure, unassigned 21+ days (amber warning banner)

Add status pill per finding (Open / Held / Unassigned) alongside the owner chip.

**5. Header metadata**

Update: `SC-04 · August 2026 · Post-surgical wound care · Generated 4 Aug 2026`.

---

## Researcher Demo — `src/screens/ResearcherBuilder.tsx`

This screen needs the most substantial upgrade. The PDF describes a *cohort builder + rendition planner*, not just a question editor. The redesign has two major areas:

### Left rail — Cohort builder (new)

Add a collapsible left rail or top section showing the live cohort counts (recomputes as criteria toggle):

| Count | Label | n |
|-------|-------|---|
| 1 | Patients on post-op wound care pathway | 746 |
| 2 | Meet clinical + capability criteria | 746 |
| 3 | Consented to research contact | 570 |
| 4 | Can actually be sent an approved rendition | 493 |

Show 77 as "eligible + consented but unserved" — a gap indicator between counts 3 and 4.

### Inclusion / exclusion criteria section (new)

Show criteria as toggleable cards with patient impact on the right:

Clinical criteria (active, cannot be toggled in demo):
- Aged 18+ (31 patients aged 16–17 currently included — amber note)
- Consented to research contact — removes 176 patients

Capability criteria (with explicit warning label — "the most common and damaging exclusion"):
- "Able to complete in English" → NOT applied (175 patients remain who would be removed)
- "Reachable by SMS or email" → NOT applied (43 patients need braille/audio/interpreter)

Show the exclusion ledger: a small table with criterion → patients removed → rationale.

### Renditions required (update existing preview section)

Replace the 4-column preview grid with a language × rendition-status table:

| Language | Patients | Status |
|----------|----------|--------|
| English | 429 | Ready (all formats approved) |
| Bengali | 71 | Blocked — easy read: no approved translation |
| Urdu | 30 | Blocked — easy read: no approved translation |
| Polish | 14 | Ready |
| Romanian | 11 | Blocked — no approved translation |
| British Sign Language | 19 | Interpreter routing needed (3 registered, booking not raised) |
| Language not recorded | 142 | Default English (not blocking) |
| Somali | suppressed | < 5 patients |

### Pre-launch gate (update)

Replace the generic "renditions incomplete" disable reason with specific gate failures matching the PDF:
1. Bengali + Urdu easy read: no approved translation of validated instrument
2. Romanian + 11 languages (37 patients): no translations
3. BSL: 19 patients — interpreter booking not raised
4. English easy read: awaiting human approval

### Instrument section (retain, update)

Keep the question editor panel but update metadata: AHPEQS · 12 questions · version ahpeqs v1.0 · post-op wound v3.2 · Source: Australian Commission on Safety and Quality in Health Care. Note "Wording is locked — format, language, and channel can vary."

---

## Design system constraints

- All styles via CSS variables from `src/styles/global.css` (no inline palette values)
- Typography: `--font-family-base` only
- Color tokens: `--color-nhs-blue`, `--color-green`, `--color-amber`, `--color-red`, `--color-purple`, etc.
- Hatched/unmeasured data: use a repeating CSS diagonal stripe pattern with `--color-grey-200`
- Status pills: always icon + text + color (never color-only)

---

## Files to modify

- `src/screens/AdminDashboard.tsx` — full rewrite of content; structure stays similar
- `src/screens/ResearcherBuilder.tsx` — full rewrite; add cohort builder left panel

## Files NOT to touch

- `src/styles/global.css` — already correct
- `src/App.tsx` — no nav changes needed
- All other screens

---

## Verification

1. `npx tsc --noEmit` — zero errors
2. Both screens render without console errors in preview
3. Admin: reach chain shows 1,824 → 1,412 → 1,268 → 1,109 with the 412 no-record CTA
4. Admin: fairness tab shows language response rates + 5-criterion matrix
5. Admin: findings show FIND-2026-014/015/016 with named owners and correct status pills
6. Researcher: cohort counts show 746 → 746 → 570 → 493 with 77-patient gap
7. Researcher: rendition table shows Ready/Blocked per language
8. Researcher: pre-launch gate lists specific blockers, not generic message
