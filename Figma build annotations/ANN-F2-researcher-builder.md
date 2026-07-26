# Annotation — F2 · Researcher Demo — Cohort Builder and Rendition Planner

**Component:** `ResearcherBuilder` | **Route:** `/demo/researcher` | **Stepper:** Not applicable — panels are concurrent, not sequential | **Progress:** Pre-launch gate state acts as completion indicator
**@req:** FR-101, FR-130, FR-131, FR-132, FR-133, FR-135, FR-119, FR-080, FR-142

**Styling substrate.** Tailwind CSS v4 via `@tailwindcss/vite`. No `tailwind.config`, no PostCSS config. All design tokens are declared in an `@theme` block in `src/index.css` and consumed as generated utility classes. Typeface: Plus Jakarta Sans — Regular, Medium, SemiBold, Bold only. Icons: `lucide-react`. Motion: `motion` + `tw-animate-css`. Component primitives available: `cmdk`, `vaul`, `sonner`, `react-resizable-panels`, `recharts`.

> ⚠️ **Gap:** No Figma PNG export supplied. Annotations derived from `eager-fluttering-ritchie.md` and the Relay design package — consultant review required before publication to Confluence.
> ⚠️ **Gap:** Route path not confirmed against `routes.tsx` — confirm before publishing.
> ⚠️ **Gap:** `eager-fluttering-ritchie.md` specifies `src/styles/global.css` and raw variables (`--color-nhs-blue`, `--font-family-base`). Neither the file nor those variable names exist in this scaffold. The plan's design-system constraints section is superseded by the substrate above.
> ⚠️ **Gap:** `@make-kits/ios-nhs` guidelines (`node_modules/@make-kits/ios-nhs/guidelines/setup.md` and `guidelines/Guidelines.md`) have not been read, and `Guidelines.md` mandates reading them by exact path before any code is written. Kit token names and component API unknown — token references below are provisional. Note the kit is iOS-oriented while this is a dense desktop staff surface.
> ⚠️ **Gap:** Epic 9 is marked **V2 only** in `07-relay-epics-and-build-plan.md`, with an explicit instruction not to place a licensed instrument in a demo. AHPEQS appears in this screen's metadata. Confirm licence position before this frame ships in any demo environment. This is a release-scope conflict, not an annotation ambiguity.
> ⚠️ **Gap:** Status colour pairings (A-01) undefined. Every token reference below names a `@theme` entry that does not yet exist in `src/index.css`.
> ⚠️ **Gap:** Both `lucide-react` and `carbon-icons` are installed. Status indicators below assume lucide. Confirm one set and remove the other.

---

## 🟣 Behavioural Annotations

| ID | Element | Annotation | Principle |
|----|---------|------------|-----------|
| ANN-F2-01 | Cohort builder rail — four live counts, 746 → 746 → 570 → 493 | Recomputes as criteria toggle, so the researcher sees the population cost of each decision at the moment of making it. A count computed after the fact is an audit; a count computed during is a design tool. | DP-06 |
| ANN-F2-02 | Count 1 → 2 showing no reduction (746 → 746) | Deliberately renders an unchanged count rather than collapsing the two rows. The steps are conceptually distinct; that they happen to be equal in this cohort is itself information. | DP-06 |
| ANN-F2-03 | Count 3 → 4 gap indicator — 77 patients | Names the 77 as "eligible and consented, but unserved". These are people who agreed to be contacted and cannot be. This is the single most important number on the screen and is positioned as the gap between two counts rather than as a footnote. | DP-13 |
| ANN-F2-04 | Clinical criteria block — marked active, not toggleable in demo | Distinguishes criteria that carry clinical justification from criteria that carry only convenience. Clinical criteria are shown as fixed so the researcher's attention goes to the ones they can actually reconsider. | DP-11 |
| ANN-F2-05 | Amber note — "31 patients aged 16–17 currently included" | States who the 18+ criterion would remove before it is applied, not after. Loss aversion framing is used deliberately here: the researcher should feel the cost of the exclusion. | DP-11 |
| ANN-F2-06 | Capability criteria block — warning label "the most common and damaging exclusion" | Labels the category in the interface itself. A researcher applying "able to complete in English" is usually not aware they are excluding a population; the interface says so at the point of decision rather than in documentation nobody reads. | DP-13 |
| ANN-F2-07 | "Able to complete in English" → NOT applied, 175 patients affected | Renders the criterion in its unapplied state with the population it would remove, so the default is inclusion and exclusion is the deliberate act. Defaults are the strongest design decision on this screen. | DP-13 |
| ANN-F2-08 | "Reachable by SMS or email" → NOT applied, 43 patients need braille/audio/interpreter | Names the specific access needs of the 43 rather than reporting a bare count. "43 excluded" is a number; "43 need braille, audio or an interpreter" is a decision. | DP-01 |
| ANN-F2-09 | Exclusion ledger — criterion → patients removed → rationale | Every exclusion carries a written rationale in the same row as its patient cost. A criterion without a rationale is an unexamined habit, and the ledger makes that visible. Exports with the study record. | DP-06 |
| ANN-F2-10 | Renditions required table — language × status | Replaces the format preview grid with a per-language readiness statement. The researcher's question is not "what will this look like" but "who can I actually reach", and the table answers that question directly. | DP-01 |
| ANN-F2-11 | Blocked rows — Bengali 71, Urdu 30, Romanian 11 | States the specific blocker ("easy read: no approved translation"), never a generic unavailable state. Fail closed and name the reason. A blocked rendition is not degraded to standard English. | DP-01 |
| ANN-F2-12 | BSL row — 19 patients, "Interpreter routing needed (3 registered, booking not raised)" | Reports honest supply information alongside the requirement: how many interpreters are registered and that no booking exists. Supply reality is stated, not implied by an availability indicator. No signing avatar appears anywhere, including as a placeholder. | DP-01 |
| ANN-F2-13 | "Language not recorded" — 142, default English, not blocking | The only default permitted on this screen, and it is labelled as a default rather than as a fact about those patients. 142 unrecorded needs is a data-quality finding, not a cohort. | DP-01 |
| ANN-F2-14 | Somali row — suppressed, < 5 patients | Suppression is rendered as a visible row with its reason. Applied before render, never silently blanked. | DP-06 |
| ANN-F2-15 | Pre-launch gate — four named failures | Lists each specific blocker rather than a single "renditions incomplete" state. A generic disable reason teaches the researcher to route around the gate; a named list tells them what to go and fix. | DP-02 |
| ANN-F2-16 | Gate item 4 — "English easy read: awaiting human approval" | Shows the human approval step as a first-class gate condition with equal weight to the missing translations. Model-drafted easy read never launches on model confidence alone. | DP-02 |
| ANN-F2-17 | Launch button in blocked state | Remains visible and focusable while blocked, with the reason list adjacent. Hiding the control conceals what the gate is doing; the gate being visible is the point. No override control exists on this screen. | DP-02 |
| ANN-F2-18 | Instrument panel metadata — AHPEQS · 12 questions · ahpeqs v1.0 · post-op wound v3.2 · Source: Australian Commission on Safety and Quality in Health Care | Carries instrument identity, version and attribution on the screen where it is administered, so administration effects remain analysable after the fact. | DP-06 |
| ANN-F2-19 | "Wording is locked — format, language, and channel can vary" | States the boundary of the product's variation in the interface. This is the whole argument of the instrument builder: everything varies except the validated words. | DP-02 |
| ANN-F2-20 | Absence of any rewrite or machine-translate control on the instrument panel | The capability is not present, not merely disabled. A validated instrument is never rewritten or machine-translated. | DP-02 |
| ANN-F2-21 | Synthetic-data and stub labelling | Cohort is visibly synthetic; any stubbed capability is labelled on this screen. | DP-14 |

---

## ⚡ Interaction Specs

| ID | Element | Spec |
|----|---------|------|
| INT-F2-01 | Cohort builder rail | Collapsible `<aside>` on desktop, persisted open by default, built with `react-resizable-panels` so the researcher can widen the rail against the rendition table. Collapse toggle is a `<button>` with `aria-expanded`. Collapse transition: width, 200ms `--ease-in-out`. Panel size persists in `localStorage`. On mobile the rail is a `vaul` drawer, not a resizable panel. |
| INT-F2-02 | Cohort count recompute | On any criterion toggle, counts 2–4 recompute. Changed values transition via a 300ms numeric tween and a 600ms background highlight that fades out. Recompute is synchronous against fixture data — no loading state, no spinner. Same input produces the same counts every time. |
| INT-F2-03 | Clinical criterion card | Rendered with `aria-disabled="true"`, remains in the tab order, and is focusable so a keyboard user can read the rationale. On `click`, displays inline note: "Clinical criteria are fixed in this demo." Does not toggle. |
| INT-F2-04 | Capability criterion toggle | `<Switch>` with `role="switch"` and `aria-checked`. On `change`, recomputes counts and updates the exclusion ledger in the same frame. Applying an exclusion requires no confirmation — it is reversible — but the patient-impact figure updates before the switch animation completes. |
| INT-F2-05 | Patient-impact figure on criterion card | Live text, right-aligned within the card. Updates on toggle. Not a tooltip — the number is never hidden behind a hover. |
| INT-F2-06 | Exclusion ledger | `<table>` appended to as criteria are applied. New rows insert at the bottom with a 200ms fade; removed rows fade out over 150ms. Row order is application order, never re-sorted, so the ledger reads as a decision history. |
| INT-F2-07 | Rendition status row | Row is non-interactive. The status cell contains a `<button>` opening a detail panel naming the missing artefact and the named owner responsible for supplying it. Panel enters right, 200ms `ease-out`; focus moves to panel heading; `Escape` closes and returns focus. |
| INT-F2-08 | BSL row action | Status cell `<button>` opens the interpreter routing panel showing the 3 registered interpreters and a "Raise booking" primary action. Booking is not raised implicitly by cohort selection. |
| INT-F2-09 | Suppressed Somali row | Non-interactive. Info affordance displays persistent inline text: "Suppressed — fewer than 5 patients." No numeric value exists in the DOM. |
| INT-F2-10 | Pre-launch gate panel | Renders as an `<ol>` of named failures. Each item's subject is a `<button>` scrolling to and focusing the related rendition row. Gate list recomputes on any change to the rendition table. |
| INT-F2-11 | Launch button — blocked | `<button aria-disabled="true">`, remains focusable. On `click`, does not launch; moves focus to the gate list heading and announces via `aria-live="assertive"`: "Launch blocked. 4 conditions unresolved." |
| INT-F2-12 | Launch button — clear | Enabled only when the gate list is empty. On `click`, opens a confirmation dialog enumerating the cohort size, the rendition set, and the named approver. No bulk launch, no keyboard shortcut. Friction is deliberate at this point. |
| INT-F2-13 | Instrument question editor | Question text renders as read-only `<p>` elements, not disabled inputs. There is no editable field for a locked instrument — the absence of the input is the control. Format, language and channel selectors sit outside the question block. |
| INT-F2-14 | Instrument metadata strip | Static. Version strings render as text, never as a `<select>`. |

---

## ♿ Accessibility Notes

| ID | Element | Note |
|----|---------|------|
| ACC-F2-01 | Page shell | `<main>` landmark, `<h1>` — "Build a research cohort". Cohort rail is `<aside>` with `aria-label="Cohort builder"`. Rendition table and gate sit within `<section>` elements with `aria-labelledby`. |
| ACC-F2-02 | Cohort counts | `<ol>` with each count an `<li>`. Accessible name gives the full statement: `aria-label="Step 4 of 4. Can actually be sent an approved rendition: 493 patients."` |
| ACC-F2-03 | 77-patient gap indicator | Rendered as its own list item, not as decoration between two rows. Accessible name: "Gap: 77 patients are eligible and consented but cannot be sent an approved rendition." |
| ACC-F2-04 | Count recompute | Single `aria-live="polite"` region announcing the changed counts as one sentence, not four separate updates. Announcement is debounced 500ms so rapid toggling does not flood the buffer. |
| ACC-F2-05 | Criterion toggles | `role="switch"`, `aria-checked`, labelled by the criterion name. The patient-impact figure is joined via `aria-describedby` so it is announced with the control, not separately. |
| ACC-F2-06 | Clinical criteria | `aria-disabled="true"` rather than the `disabled` attribute, keeping them focusable so the rationale is reachable by keyboard and screen reader. |
| ACC-F2-07 | Capability criteria warning label | `role="note"`, placed before the group in DOM order so it is encountered before the controls it qualifies. |
| ACC-F2-08 | Exclusion ledger | `<table>` with `<caption>` "Exclusion ledger", `<th scope="col">`, `<th scope="row">` on the criterion. Rationale is table content, not a tooltip. |
| ACC-F2-09 | Rendition table | `<table>` with scoped headers. Status is a text string; the status icon is `aria-hidden`. Ready and Blocked are distinguishable with colour disabled. |
| ACC-F2-10 | Blocked status cells | Accessible name carries the full reason: "Bengali. 71 patients. Blocked — easy read: no approved translation." Never "Blocked" alone. |
| ACC-F2-11 | Suppressed row | Announced as "Somali. Suppressed — fewer than 5 patients." No value implied. |
| ACC-F2-12 | Pre-launch gate | `role="region"` with `aria-labelledby`. On blocked launch attempt, `aria-live="assertive"` — this is the one assertive region on the frame, because the user has just attempted an action that did not happen. |
| ACC-F2-13 | Launch button | `aria-disabled` with `aria-describedby` pointing at the gate list, so the reason is available before activation, not only after. |
| ACC-F2-14 | Instrument questions | Marked up as an `<ol>` of read-only text. Not `<input disabled>` — a disabled input announces as a form control the user might be able to complete, which is false here. |
| ACC-F2-15 | Detail panels | `role="dialog"`, `aria-modal="true"`, focus trapped, `Escape` closes, focus returns to the originating status button. |
| ACC-F2-16 | Colour independence | Ready / Blocked / Interpreter needed / Suppressed each carry a `lucide-react` icon (`aria-hidden`) and text. Removing colour removes no information. Contrast ≥ 4.5:1 for text, ≥ 3:1 for UI component boundaries. ⚠️ **Gap:** pairings undefined pending A-01. |
| ACC-F2-17 | Typography | Plus Jakarta Sans, four weights only. Patient counts in the cohort rail, exclusion ledger and rendition table use `font-variant-numeric: tabular-nums` so figures do not reflow during recompute — a count that shifts horizontally while tweening is read as instability in the data. |
| ACC-F2-18 | Focus visibility | Focus ring defined once in the `@theme` layer, applied via `focus-visible:`, never removed by a utility. Applies to `aria-disabled` controls, which remain focusable per ACC-F2-06 and ACC-F2-13 and must show a ring. |
| ACC-F2-19 | Token discipline | No inline `style` attributes and no arbitrary colour values in JSX. Bar and pattern fills reference `@theme` variables via arbitrary-value utilities only. Class composition via `class-variance-authority` + `clsx` + `tailwind-merge`. |

---

## 📱 Responsive / Breakpoint Rules

Breakpoints are Tailwind v4 defaults: `sm:` 640px, `md:` 768px, `lg:` 1024px, `xl:` 1280px. Mobile is the unprefixed base. No custom breakpoints without an `@theme` entry.

| Breakpoint | Behaviour |
|------------|-----------|
| Mobile (<640px) — base, unprefixed | Cohort rail moves above the main content as a collapsed summary showing the final count and the 77-patient gap; expands to full list on tap. Criteria become full-width stacked cards with the toggle right-aligned and the impact figure beneath the label. Rendition table becomes a stacked card list — one card per language, status as a labelled line — never a horizontally scrolling table. Gate list and Launch button pin to the bottom of the content flow, full width. All touch targets ≥ 44×44px, ≥ 8px apart. Reflows at 320px with no page-level horizontal scroll. Input `font-size` ≥ 16px. |
| Tablet (640–1024px) — `sm:` / `md:` | Cohort rail collapses to an icon rail by default, expanding as an overlay. Criteria in a single column at full width. Rendition table retains table layout, dropping the patient-count column into the status cell. Gate list full width above the Launch button. |
| Desktop (>1024px) — `lg:` / `xl:` | Three regions: cohort rail left (fixed 320px), criteria and rendition table centre, gate panel right (sticky, 360px). Gate panel remains in view while the researcher scrolls the criteria — the constraint should never scroll out of sight while decisions are being made. Maximum content width 1600px. |

---

## 🎞 Micro-animation Specs

Value-driven and sequenced animation uses `motion` with `useReducedMotion()` gating the fallback column. Entry and exit transitions use `tw-animate-css` utilities gated by `motion-reduce:`. Easing references Tailwind v4 theme tokens; no raw `cubic-bezier` in JSX.

| Element | Trigger | Animation | Duration | Easing | reduced-motion fallback |
|---------|---------|-----------|----------|--------|------------------------|
| Cohort counts | On criterion toggle | `motion` numeric tween old → new value | 300ms | `--ease-out` | Final value rendered immediately |
| Changed count row | On recompute | Background highlight fade in then out | 600ms total | `--ease-in-out` | Static 2px left border marker for 2s, no fade |
| 77-patient gap indicator | On value change | `motion` numeric tween + scale 1 → 1.04 → 1 | 300ms | `--ease-out` | Numeric change only, no scale |
| Criterion switch | On toggle | Thumb `transform: translateX` | 150ms | `--ease-out` | `motion-reduce:transition-none` — immediate position change |
| Exclusion ledger row | On insert | `motion` fade in + height expand | 200ms | `--ease-out` | Immediate insert |
| Exclusion ledger row | On remove | `motion` fade out + height collapse | 150ms | `--ease-in` | Immediate removal |
| Cohort rail | On collapse / expand | Width transition | 200ms | `--ease-in-out` | Immediate width change |
| Detail panel | On open | `tw-animate-css` slide-in-from-right + fade (`vaul` drawer on mobile) | 200ms | `--ease-out` | `motion-reduce:` — opacity only, 100ms |
| Gate list item | On resolve | Strike-through then fade out | 250ms | `--ease-in-out` | Immediate removal |
| Launch button | On becoming enabled | `transition-colors` | 200ms | `--ease-in-out` | `motion-reduce:transition-none` — immediate colour change |

---

## 🔗 Requirement Traceability

| Annotation ID | Maps to Requirement |
|---------------|---------------------|
| ANN-F2-01 | @req FR-130 |
| ANN-F2-02 | @req FR-130 |
| ANN-F2-03 | @req FR-135 · Design Principle 13 |
| ANN-F2-04 | @req FR-130 |
| ANN-F2-05 | @req FR-130 |
| ANN-F2-06 | @req FR-135 |
| ANN-F2-07 | @req FR-135 |
| ANN-F2-08 | @req FR-135, FR-011 |
| ANN-F2-09 | @req FR-133 |
| ANN-F2-10 | @req FR-130 |
| ANN-F2-11 | @req FR-132 |
| ANN-F2-12 | @req FR-080, CR-04 |
| ANN-F2-13 | @req FR-008 |
| ANN-F2-14 | @req FR-119 |
| ANN-F2-15 | @req FR-020, FR-131 |
| ANN-F2-16 | @req FR-013 |
| ANN-F2-17 | @req FR-020 |
| ANN-F2-18 | @req FR-133 |
| ANN-F2-19 | @req FR-131 |
| ANN-F2-20 | @req FR-131, FR-132, CR-08 |
| ANN-F2-21 | @req FR-141, FR-142 |
| INT-F2-02 | @req FR-130 |
| INT-F2-08 | @req FR-080 |
| INT-F2-09 | @req FR-119 |
| INT-F2-11 | @req FR-020 |
| INT-F2-13 | @req FR-131 |
| ACC-F2-01 – ACC-F2-16 | @req FR-143 · Accessibility Guidelines WCAG 2.2 AA (staff surface) |

> ⚠️ **Gap:** FR-101 (research consent as a distinct scope from care communications) is implied by cohort count 3 but is not visibly evidenced on the frame. Add a consent-scope indicator, or confirm the frame is out of scope for that requirement — consultant review required.
