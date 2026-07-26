# Annotation — F1 · Admin Demo — Reach and Fairness Dashboard

**Component:** `AdminDashboard` | **Route:** `/demo/admin` | **Stepper:** Not applicable — this is a standing view, not a flow | **Progress:** Not applicable
**@req:** FR-110, FR-111, FR-113, FR-114, FR-115, FR-118, FR-119, FR-068, FR-069, FR-142

**Styling substrate.** Tailwind CSS v4 via `@tailwindcss/vite`. No `tailwind.config`, no PostCSS config. All design tokens are declared in an `@theme` block in `src/index.css` and consumed as generated utility classes. Typeface: Plus Jakarta Sans — Regular, Medium, SemiBold, Bold only; no other weight may be specified anywhere in this document or in build. Icons: `lucide-react`. Motion: `motion` + `tw-animate-css`. Component primitives available: `cmdk`, `vaul`, `sonner`, `react-resizable-panels`, `recharts`.

> ⚠️ **Gap:** No Figma PNG export supplied. Annotations derived from `eager-fluttering-ritchie.md` and the Relay design package — consultant review required before publication to Confluence.
> ⚠️ **Gap:** Route path not confirmed against `routes.tsx` — confirm before publishing.
> ⚠️ **Gap:** Status colour pairings (A-01, `06-relay-accessibility-guidelines.md` §10) are undefined for band, delivery, gate, record state, confidence and suppression. Every token reference below names a `@theme` entry that does not yet exist in `src/index.css`. Blocks build.
> ⚠️ **Gap:** `eager-fluttering-ritchie.md` specifies `src/styles/global.css` and raw variables (`--color-nhs-blue`, `--font-family-base`). Neither the file nor those variable names exist in this scaffold. The plan's design-system constraints section is superseded by the substrate above — confirm before build.
> ⚠️ **Gap:** `@make-kits/ios-nhs` is a dependency, and `Guidelines.md` mandates reading `node_modules/@make-kits/ios-nhs/guidelines/setup.md` and `guidelines/Guidelines.md` by exact path before any code is written. Those files have not been read. The kit's token names, component API and whether it supplies a Tailwind `@theme` layer are unknown — every token name below is provisional until they are.
> ⚠️ **Gap:** The kit is **iOS**-oriented. This frame is a dense desktop staff surface, which `08-relay-design-system-brief.md` §1 explicitly separates from the patient surface. Confirm the kit is intended for staff screens at all — this is a design-system selection question, not a styling detail.
> ⚠️ **Gap:** Both `lucide-react` and `carbon-icons` are installed. Status pills below assume lucide. Confirm one icon set and remove the other.

---

## 🟣 Behavioural Annotations

| ID | Element | Annotation | Principle |
|----|---------|------------|-----------|
| ANN-F1-01 | Header metadata strip — `SC-04 · August 2026 · Post-surgical wound care · Generated 4 Aug 2026` | Names the cohort, period, pathway and generation timestamp on every view. Claire is preparing to defend these numbers to an auditor; a figure without a stated scope and generation time is not defensible evidence. | DP-06 |
| ANN-F1-02 | Reach chain — four counts, 1,824 → 1,412 → 1,268 → 1,109 | Presents reach as a visible join across four conceptually distinct counts, not a single compliance percentage. A percentage conceals where the population is lost; the join names it. A single headline compliance figure on this screen is a defect. | DP-06 |
| ANN-F1-03 | Reach chain step 2 annotation — "412 patients have no communication need recorded" | States the denominator failure explicitly rather than reporting reach against the 1,412 who have a record. Reporting against the smaller denominator would flatter the service by excluding exactly the people the standard exists to protect. | DP-06 |
| ANN-F1-04 | Teal CTA pill — "Start capturing for these 412 patients" | Converts a governance failure into a single action from the surface that reports it. Claire's failure mode is reading a number she cannot act on; the finding and the remedy sit in one place. | DP-04 |
| ANN-F1-05 | Reach chain step 4 — 1,109 confirmed, 159 unconfirmed | Distinguishes "sent" from "confirmed delivered in that format". Sent is an act by the service; confirmed is a fact about the patient. Collapsing the two overstates reach by 159 patients. | DP-06 |
| ANN-F1-06 | Cohort breakdown table — six named need-cohorts | Disaggregates reach by cohort. The aggregate figure is the least useful number on the screen; the whole argument of the product is which cohorts the aggregate hides. Claire is expected to feel uncomfortable here, correctly. | DP-06 |
| ANN-F1-07 | Suppressed row — "11 cohorts — fewer than 5 patients (suppressed)" | Renders suppression as a visible row carrying its own count and reason. A suppressed cohort that is silently omitted is indistinguishable from a cohort that does not exist. | DP-06 |
| ANN-F1-08 | Empty-cohort rows | A cohort with zero reach renders as a populated row showing zero, never as an absent row. CR-12: an empty cell means the lane has nothing at that stage and is rendered as absent; a zero is a measured value and is rendered as zero. | DP-06 |
| ANN-F1-09 | Tab — "Fairness — the apparatus" | Names the tab for what it contains: the measurement apparatus, not a quality score. "Measurement quality" implies the service is being graded; "the apparatus" states that this panel shows what the service can and cannot see about itself. | DP-06 |
| ANN-F1-10 | Five-criterion access matrix (Approachability / Acceptability / Availability / Affordability / Appropriateness) | Enumerates each access criterion against what is actually measured, in the criterion's own words. "Acceptability — which channels responded (not why declined)" states the limit of the instrument on the same row as the claim. | DP-06 |
| ANN-F1-11 | Response rate by language — English 51%, Bengali 53%, Urdu 46%, Polish 56%, Romanian 39% | Reports response rate per language rather than per channel. Language is the axis on which this service most likely fails; channel is the axis on which it is most comfortable to report. | DP-07 |
| ANN-F1-12 | Somali row — hatched fill, no numeric value | Renders unmeasurable data with a distinct diagonal-stripe pattern and the label "suppressed — data unmeasurable". A hatched bar is visually a bar; it must never be read as a low value. The text label carries the meaning; the pattern reinforces it. | DP-06 |
| ANN-F1-13 | ASR accuracy sub-section | Retained below the language chart as the second fairness sub-section. Fairness metrics appear in the same report as reach metrics, not on a separate page a reader can decline to open. | DP-07 |
| ANN-F1-14 | Finding card `FIND-2026-014` — owner Sam Okonkwo, status Open | Every finding displays a named individual before it becomes visible. A finding owned by a team is a finding owned by nobody. | DP-04 |
| ANN-F1-15 | Finding card `FIND-2026-016` — unassigned 21+ days, amber warning banner | An ownerless finding is itself reported as a governance failure on the same screen, not hidden until someone claims it. The absence of an owner is the finding. | DP-04 |
| ANN-F1-16 | Status pill per finding (Open / Held / Unassigned) | Each pill carries icon, text and colour together. A held braille batch and an open translation delay require different actions; colour alone cannot carry that distinction for the 8% of male staff with colour vision deficiency. | DP-06 |
| ANN-F1-17 | Illustrative baseline labels | Any KPI flagged `baseline_is_illustrative` renders the label on screen, read from the flag, and the label survives export. CR-10: an illustrative baseline reaching a commissioner without its label is a prohibited output, not a cosmetic omission. | DP-06 |
| ANN-F1-18 | Synthetic-data banner | The demo cohort is visibly synthetic and labelled as such on this screen. No plausible NHS number, no real organisation name. | DP-14 |
| ANN-F1-19 | Absence of any individual-level figure | No screen element displays a risk score, a clinical characterisation, or a per-patient priority. Cohort level only. This is the regulatory argument, not a design preference. | DP-03 |

---

## ⚡ Interaction Specs

| ID | Element | Spec |
|----|---------|------|
| INT-F1-01 | Reach chain step (each of four) | `<button>` wrapping the count. On `click` or `Enter`/`Space`, opens the drill-down panel listing the underlying contacts for that step, within consent scope. Panel enters right, 200ms `ease-out`. Focus moves to the panel heading on open; on close, focus returns to the originating count. |
| INT-F1-02 | Teal CTA pill — "Start capturing for these 412 patients" | `<button>` styled from the `@theme` primary token set, composed with `clsx` + `tailwind-merge` via `class-variance-authority` — no ad-hoc class strings, no inline `style`. On `click`, navigates to `/demo/capture?cohort=SC-04&filter=no-need-record`. No confirmation dialog — the action is non-destructive and reversible. |
| INT-F1-03 | Cohort breakdown row | Row is not itself clickable. The reach percentage within the row is a `<button>` opening the same drill-down panel as INT-F1-01, scoped to that cohort. Prevents accidental navigation on row-hover. |
| INT-F1-04 | Suppressed cohort row | Renders as a non-interactive row. On `click` of the info affordance, displays a `<Tooltip>` and a persistent inline note: "Suppressed — fewer than 5 patients. Suppression is applied before render." Tooltip is dismissible with `Escape` and does not trap focus. |
| INT-F1-05 | Tab set (Reach / Fairness — the apparatus / Findings) | ARIA tabs pattern. `ArrowLeft`/`ArrowRight` move between tabs with automatic activation; `Home`/`End` jump to first/last. Selected tab state persists in the URL query string (`?tab=fairness`) so a shared link opens the same panel. Panel content swaps with no transition — data views do not animate. |
| INT-F1-06 | Language response-rate bars | **Do not build with `recharts`.** Recharts emits an SVG chart, which cannot carry the scoped table semantics ACC-F1-07 requires. Build as a real `<table>` with a CSS-width bar rendered inside each cell. Width transitions 0 → value on panel mount, 300ms `--ease-out`, staggered 40ms per row via `motion`. Each bar is a `<button>` opening the drill-down for that language cohort. `recharts` stays available for chart types where no tabular equivalent exists; this is not one of them. |
| INT-F1-07 | Somali hatched bar | Non-interactive. Rendered at fixed 100% track width using an arbitrary-value Tailwind utility over the `@theme` neutral token: `bg-[repeating-linear-gradient(45deg,var(--color-grey-200)_0_4px,transparent_4px_8px)]`, where `--color-grey-200` is declared in the `@theme` block. Carries no numeric value in the DOM — there is no value to expose. |
| INT-F1-08 | Finding card | Card is a `<article>`. The finding ID is a `<button>` opening the finding detail panel. The owner chip is a separate `<button>` opening the assignment control. Two distinct targets, minimum 8px apart. |
| INT-F1-09 | `FIND-2026-016` amber warning banner | Renders inside the card above the metadata row. Contains an inline `<button>` — "Assign owner" — opening the assignment control with focus placed on the search input. Banner does not dismiss; it clears only when an owner is assigned. |
| INT-F1-10 | Assignment control | `cmdk` `<Command>` combobox over the rota. Announcement uses a bare `aria-live` region, **not** `sonner` — a toast auto-dismisses, and an assignment confirmation must remain readable. On selection, the card status pill transitions Unassigned → Open, banner unmounts, and an `aria-live="polite"` region announces "Finding FIND-2026-016 assigned to [name]." No optimistic UI — the pill changes only on confirmed write. |
| INT-F1-11 | Export action | `<button>` in the header. On `click`, generates CSV and PDF carrying provenance and all `baseline_is_illustrative` labels. Disabled state is never used to hide the control; if export is unavailable the reason is stated inline. |

---

## ♿ Accessibility Notes

| ID | Element | Note |
|----|---------|------|
| ACC-F1-01 | Page shell | `<main>` landmark with `<h1>` — "Reach and fairness — cohort SC-04". Header metadata is a `<dl>`, not a paragraph of separators, so each field is programmatically labelled. |
| ACC-F1-02 | Reach chain | `<ol>` with each step an `<li>`. Each count has an accessible name giving the full sentence, not the digit alone: `aria-label="Step 3 of 4. Sent in their recorded format: 1,268 patients."` A screen reader user must not have to infer the label from adjacent DOM. |
| ACC-F1-03 | Reach chain visual connectors | Arrows and connector lines are `aria-hidden="true"`. Sequence is conveyed by list semantics and the "step N of 4" naming. |
| ACC-F1-04 | Cohort breakdown | A real `<table>` with `<caption>`, `<th scope="col">` and `<th scope="row">`. Never a grid of divs. Reach percentage is exposed as text within the cell; the coloured bar is decorative and `aria-hidden`. |
| ACC-F1-05 | Suppressed row | Announced in full: "11 cohorts, fewer than 5 patients, suppressed." Suppression is stated in the row's own text, never conveyed by styling or by omission from the tab order. |
| ACC-F1-06 | Five-criterion matrix | `<table>` with scoped headers. The "Measured / Not yet measurable" status is a text string in the cell, accompanied by an icon with `aria-hidden="true"`. Meaning survives with colour disabled and with images off. |
| ACC-F1-07 | Language response-rate chart | Marked up as a `<table>` first, with the bar rendering applied as presentation over it. Provides an accessible data structure without a separate "view as table" toggle. |
| ACC-F1-08 | Somali hatched bar | Accessible name: "Somali. Suppressed — data unmeasurable. No value available." The pattern fill is `aria-hidden`. The row must never be announced with an implied value of zero. |
| ACC-F1-09 | Status pills | Icon (`lucide-react`, `aria-hidden`) + text + colour on every pill. Contrast of pill text against pill background ≥ 4.5:1; contrast of the pill boundary against page background ≥ 3:1. ⚠️ **Gap:** pairings undefined pending A-01. |
| ACC-F1-16 | Typography | Plus Jakarta Sans, four weights only. Emphasis is carried by SemiBold or Bold, never by a weight the family does not ship — a missing weight synthesises in-browser and degrades stroke contrast. Numeric columns in the reach chain and cohort table use `font-variant-numeric: tabular-nums` so figures align on scan. |
| ACC-F1-17 | Focus visibility | Focus ring defined once in the `@theme` layer and applied via `focus-visible:`. Never removed by a utility. Ring contrast ≥ 3:1 against both the component and the page background. |
| ACC-F1-10 | Amber warning banner (`FIND-2026-016`) | `role="status"` with `aria-live="polite"` on mount. Not `assertive` — this is a standing condition, not an interruption. Text carries the full statement: "No owner assigned. 21 days." |
| ACC-F1-11 | Tabs | `role="tablist"` / `role="tab"` / `role="tabpanel"`, `aria-selected`, `aria-controls`, and `tabindex="-1"` on unselected tabs. Panel receives `tabindex="-1"` and is focused on activation. |
| ACC-F1-12 | Drill-down panel | `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing at the panel heading. Focus trapped while open, `Escape` closes, focus returns to the originating count. Drill-down is keyboard operable end to end — it is the product, not a power-user feature. |
| ACC-F1-13 | Live count updates | Any recomputation announces via a single `aria-live="polite"` region. Never `assertive` — no number on this screen is urgent enough to interrupt. |
| ACC-F1-14 | Export output | Document structure tags preserved in exported PDF; header rows preserved in CSV. Illustrative-baseline labels carried into both. |
| ACC-F1-15 | Colour independence | Every colour-coded reach bar has a text percentage adjacent. Every status has a text label. Removing colour entirely must not remove a single piece of information from this screen. |

---

## 📱 Responsive / Breakpoint Rules

Breakpoints below are Tailwind v4 defaults, addressed as `sm:` (640px), `md:` (768px), `lg:` (1024px), `xl:` (1280px). Mobile is the unprefixed base — write base styles first and add prefixed overrides upward. Do not introduce custom breakpoints without adding them to the `@theme` block.

| Breakpoint | Behaviour |
|------------|-----------|
| Mobile (<640px) — base, unprefixed | Reach chain stacks vertically, one count per row, connector arrows rotate to vertical. Cohort table becomes a stacked card list, each card carrying the cohort name as a heading and reach as a labelled value — never a horizontally scrolling table. Tabs become a full-width `<select>`-style disclosure. Findings stack single-column. CTA pills go full-width. All touch targets ≥ 44×44px with ≥ 8px spacing. Content reflows at 320px with no page-level horizontal scroll. |
| Tablet (640–1024px) — `sm:` / `md:` | Reach chain in a 2×2 grid. Cohort table retains table layout with the rationale column dropped and available on row expansion. Tabs remain horizontal. Findings in a single column at full width. Fairness matrix keeps table layout; language chart drops to two thirds width. |
| Desktop (>1024px) — `lg:` / `xl:` | Reach chain horizontal, four across. Cohort table full width with all columns. Fairness panel two-column: five-criterion matrix left, language response chart right, ASR accuracy table full width below. Findings in a single-column list — cards are read sequentially, not scanned in a grid. Maximum content width 1440px. |

---

## 🎞 Micro-animation Specs

Sequenced and value-driven animation uses `motion`, with `useReducedMotion()` gating the fallback column. Simple entry and exit transitions use `tw-animate-css` utilities gated by the `motion-reduce:` variant. Easing values reference Tailwind v4 theme tokens (`--ease-out`, `--ease-in`, `--ease-in-out`); do not write raw `cubic-bezier` in JSX.

| Element | Trigger | Animation | Duration | Easing | reduced-motion fallback |
|---------|---------|-----------|----------|--------|------------------------|
| Reach chain counts | On mount | `motion` numeric count-up 0 → value, staggered 60ms per step | 400ms | `--ease-out` | Final value rendered immediately, no count-up |
| Cohort reach bars | On mount | `motion` width 0 → value, staggered 40ms per row | 300ms | `--ease-out` | Final width rendered immediately |
| Language response bars | On tab activation | `motion` width 0 → value, staggered 40ms per row | 300ms | `--ease-out` | Final width rendered immediately |
| Somali hatched bar | On tab activation | None — renders static | — | — | No change |
| Drill-down panel | On open | `tw-animate-css` slide-in-from-right + fade | 200ms | `--ease-out` | `motion-reduce:` — opacity only, 100ms |
| Amber warning banner | On assignment confirmed | `motion` height collapse + fade out | 200ms | `--ease-in` | Immediate unmount |
| Status pill transition | On state change | `transition-colors` cross-fade | 150ms | `--ease-in-out` | `motion-reduce:transition-none` — immediate swap |
| Tab panel swap | On tab change | None — data views do not animate | — | — | No change |

---

## 🔗 Requirement Traceability

| Annotation ID | Maps to Requirement |
|---------------|---------------------|
| ANN-F1-01 | @req FR-113 |
| ANN-F1-02 | @req FR-110 |
| ANN-F1-03 | @req FR-111 |
| ANN-F1-04 | @req FR-111 |
| ANN-F1-05 | @req FR-110 |
| ANN-F1-06 | @req FR-111 |
| ANN-F1-07 | @req FR-119 |
| ANN-F1-08 | @req FR-111, CR-12 |
| ANN-F1-09 | @req FR-118 |
| ANN-F1-10 | @req FR-118 |
| ANN-F1-11 | @req FR-115, FR-116 |
| ANN-F1-12 | @req FR-119 |
| ANN-F1-13 | @req FR-115, FR-118 |
| ANN-F1-14 | @req FR-068, FR-069 |
| ANN-F1-15 | @req FR-069 |
| ANN-F1-16 | @req FR-069 |
| ANN-F1-17 | @req FR-113, CR-10 |
| ANN-F1-18 | @req FR-141, FR-142 |
| ANN-F1-19 | @req CR-02, CR-05, CR-11 |
| INT-F1-01 | @req FR-114 |
| INT-F1-03 | @req FR-114 |
| INT-F1-04 | @req FR-119 |
| INT-F1-10 | @req FR-069 |
| INT-F1-11 | @req FR-113, FR-121 |
| ACC-F1-01 – ACC-F1-15 | @req FR-143 · Accessibility Guidelines WCAG 2.2 AA (staff surface) |
