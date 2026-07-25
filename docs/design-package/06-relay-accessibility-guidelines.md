# Accessibility Guidelines — Relay

**Version:** 1.0 · 25 July 2026
**Produced by:** Accessibility Skill v1.0, configured for Relay
**Standard:** **WCAG 2.2 AA as an absolute floor on every surface.** Patient-facing surfaces target AAA for contrast (1.4.6), reading level (3.1.5) and enhanced text spacing.
**Precedence:** These rules outrank the Content Guidelines, the Design Principles and the design system. Where a rule cannot be met, surface the conflict — never approximate.

> ⚠️ **Accessibility conflict:** [rule ID] — [what the conflict is] — designer review required.

**Why AA is the floor and not the ceiling.** This product's entire commercial argument is that it reaches people other systems fail to reach. An inaccessible surface is not a defect to be triaged; it is a release blocker and an argument against the product — including in the demo sandbox.

---

## Section 0 — Product-specific access rules

These have no WCAG equivalent. They are specific to a product whose subject matter *is* access, and they are the ones most likely to be lost under time pressure.

**PA1 — Format equivalence.** Every piece of information available in any rendition is available in every other rendition of the same payload. A QR code, a link or a phone number is never the only route to content.

**PA2 — Never the sole channel.** Video is always additive, never sole — it requires bandwidth, a device and a private space. Every video contact has a stated non-video fallback, and failure to connect descends the ladder rather than terminating the contact.

**PA3 — No synthesised signing, anywhere.** No signing avatar in the product, the marketing, the demo or a loading state. BSL is delivered by a registered human over video — CR-04.

**PA4 — Deafblind never routes to video.** `deafblind = true` routes to in-person tactile or hands-on interpreting. This is a hard block, not a preference.

**PA5 — No sense-dependent questions.** An instrument item requiring a sense the patient does not have is suppressed and substituted, and the substitution is recorded in administration metadata. Never asked and left blank.

**PA6 — No capability-dependent flows.** No inbound path requires reading, writing or numeric entry where the needs record indicates the patient cannot use it. Identity resolves by callback number plus one spoken confirmation.

**PA7 — Speech recognition is measured by cohort, and the system adapts.** ASR accuracy is reported by accent, first language, age band and recorded speech condition. Where accuracy is materially worse for a cohort, that cohort's default capture channel changes to the better-performing one. **The system adapts; the patient does not.**

**PA8 — Easy read is always human-approved.** No bulk approval, no exception, no time-pressure override. UKAAF standards apply.

**PA9 — Audio is authored, not converted.** Segmented, paced, one instruction per segment. Text-to-speech applied to a letter is not an audio rendition.

**PA10 — Low bandwidth is an accessibility requirement.** Every patient-facing surface must be usable on a 3G connection and on a five-year-old device. Rural, low-income and older patients are the same people the product claims to serve — Q10.

**PA11 — The demo meets the standard.** Fixture adapters do not exempt a screen. FR-143.

---

## Section 1 — Colour and visual hierarchy

**C1.** Normal text (under 18px regular / under 14px bold): **4.5:1 minimum**. Patient-facing surfaces: **7:1**.
**C2.** Large text (18px+ regular / 14px+ bold): **3:1 minimum**. Patient-facing: **4.5:1**.
**C3.** UI components and graphical objects — icons, chart axes, input borders, focus rings: **3:1 against adjacent colours**.
**C4.** **Never colour alone.** Every band, RAG state, confidence level, delivery status and cohort indicator carries a text label and an icon or pattern. This applies to the escalation card, the reach report and every chart.
**C5.** Status pairings are defined in the design token set before build, not approximated. Pairings to define: band 1–4, delivery status (sent / descended / failed / non-response), gate result (passed / blocked), record state (confirmed / provisional / not recorded), confidence (high / low).
**C6.** Placeholder text never labels an input. Visible persistent labels on every field.
**C7.** Focus indicators: minimum 2px solid, 3:1 against surroundings, never suppressed. WCAG 2.2 SC 2.4.11 — focus must not be obscured by sticky headers, toasts or the correction banner.
**C8.** Hierarchy through size, weight and spacing. Heading levels in logical order, never skipped for visual reasons.
**C9.** Large print renditions must survive at the recorded type size without loss of content or meaning — no truncation, no reflow that separates an instruction from its date.

---

## Section 2 — Screen reader and assistive technology

**S1.** Every interactive element has a programmatic accessible name: native `<label>`, then `aria-labelledby`, then `aria-label`. Never `title` alone.
**S2.** Every image, icon and chart has a text alternative. Decorative: `alt=""`. Informative: descriptive. Charts in the reach report: a text summary adjacent in the DOM, not only `aria-describedby` — Claire will quote it.
**S3.** Semantic HTML before ARIA. `<button>`, not `<div role="button">`. `<table>`, not a grid of divs — this matters specifically for the reach report, which is a real table of real numbers.
**S4.** `role="status"` for polite updates (rendition complete, item saved). `role="alert"` for urgent (escalation received, send blocked). Never `role="alert"` for routine updates.
**S5.** Dynamic content in an `aria-live` region. `polite` by default. `assertive` only for a new escalation or a blocked send.
**S6.** Modals trap focus, return focus on close, use `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.
**S7.** Data tables use `<th scope="col|row">`. Complex tables use `id`/`headers`. Never a table for layout.
**S8.** Validation errors associated via `aria-describedby`; the error element stays in the DOM (use `visibility`/`opacity`, never `display:none`).
**S9.** **Exported artefacts carry structure.** PDF and document exports preserve heading levels, reading order, alt text and table headers. Claire's CQC export is an accessibility surface, not a file.
**S10.** Audio players expose transcript, playback rate and position to assistive technology. A patient using both a screen reader and audio rendition is a normal case, not an edge one.
**S11.** Live captions on every video session, and caption presence is verified before the session is offered — not a setting the patient has to find.

---

## Section 3 — Keyboard

**K1.** All functionality keyboard-operable. No action requires a pointer.
**K2.** Tab order follows visual reading order. No positive `tabindex`.
**K3.** Skip link as the first focusable element on every view.
**K4.** APG keyboard patterns for menus, tabs, dialogs, comboboxes, disclosure and tree.
**K5.** Any drag interaction has a keyboard equivalent with announced position — WCAG 2.2 SC 2.5.7 dragging movements.
**K6.** Shortcuts do not conflict with browser or OS; single-key shortcuts remappable or disableable.
**K7.** Focus never trapped outside an intentional modal.
**K8.** **The escalation acknowledge action is reachable in one keystroke from the card.** Yemi is one-handed on a ward at 03:00.
**K9.** Drill-down from a number in the reach report returns focus to the originating number on close.

---

## Section 4 — Cognitive load and plain language

**L1.** One clear primary action per screen, unambiguous without reading every option.
**L2.** Errors state what happened, what it affects, and what to do. No error codes alone, no technical language in patient-facing errors.
**L3.** Progressive disclosure on every dense surface — escalation card, finding card, evidence trail. Summary first, detail on demand.
**L4.** Confirmation dialogs state the consequence, not the action. "This will send 46 letters that cannot be recalled after 18:00." Never "Are you sure?"
**L5.** Help available inline without navigating away. UKAAF criteria available in the easy read review without leaving the queue. Tooltips are supplementary only and keyboard-focusable.
**L6.** No more than seven (±2) ungrouped items without filtering, grouping or progressive loading. The exception queue groups by reason code.
**L7.** **Reading level: resolved from the needs record.** Default interface copy targets Grade 9 (Flesch–Kincaid) or below. Patient renditions target the recorded level. Technical terms defined on first use per view.
**L8.** WCAG 2.2 SC 3.3.7 — **redundant entry.** Never ask a patient for information they have already given, in this session or a previous contact. This is the whole product thesis expressed as a success criterion.
**L9.** WCAG 2.2 SC 3.3.8 — **accessible authentication.** No cognitive function test. No reference numbers, no memorised codes, no puzzles for patient identity resolution.
**L10.** WCAG 2.2 SC 3.2.6 — consistent help. The route to a human is in the same place on every patient surface and every voice flow.

---

## Section 5 — Motion

**M1.** Respect `prefers-reduced-motion` globally.
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
**M2.** No animation is essential to understanding. State change is always also conveyed by text or icon.
**M3.** Looping animations stop after load. No indeterminate spinners on interpreter availability — PC11 requires a concrete time.
**M4.** Nothing flashes more than three times per second. Absolute.
**M5.** Transitions 200ms or under unless justified.

---

## Section 6 — Touch, mobile and low bandwidth

**T1.** Touch targets minimum 44×44px. WCAG 2.2 SC 2.5.8 sets 24×24 as the AA minimum — we hold 44 because the escalation card is used one-handed under pressure.
**T2.** Minimum 8px spacing between adjacent targets.
**T3.** All desktop functionality available on touch without hover.
**T4.** Swipe always has a visible alternative.
**T5.** Viewport allows user scaling. Never `user-scalable=no`.
**T6.** Content reflows at 320px with no horizontal page scroll — SC 1.4.10.
**T7.** Input `font-size` minimum 16px to prevent iOS zoom.
**T8.** **Escalation card renders decision-critical fields within 1s on 3G**, and is legible on a locked-screen notification without opening the app.
**T9.** Video sessions degrade gracefully: audio-only is not an acceptable fallback for a BSL user — the fallback is a different contact mode, not a degraded one.

---

## Section 7 — Video and interpreted sessions

**V1.** The interpreter can be pinned and sized independently of the clinician. Signing space must never be cropped by responsive layout — a signer's hands leaving frame is a translation failure.
**V2.** Minimum frame rate and resolution thresholds are checked before a session is offered, not discovered during it.
**V3.** Registration status of the interpreter is displayed as text — register name and verification date — not as a badge or an icon.
**V4.** Session controls (mute, pin, request repeat, leave) are keyboard operable and reachable without a mouse.
**V5.** Connection loss offers the fallback within the same surface; the patient never has to start again.
**V6.** No signing avatar. See PA3. This is repeated because it is the rule most likely to be broken by someone trying to be helpful.

---

## Section 8 — Voice and telephony

**VO1.** Automated disclosure in the first sentence, in the patient's language, every call.
**VO2.** No DTMF-only paths. Every menu is answerable by speech; every speech path has a fallback to a person.
**VO3.** Barge-in supported. Patients interrupt; the system must not punish it.
**VO4.** Adjustable pace and repeat available by voice command in-language ("say that again").
**VO5.** No time-limited response windows without an extension offered — SC 2.2.1 applied to voice.
**VO6.** Transcripts available to the patient on request, in their format.
**VO7.** ASR performance monitored by cohort; underperformance changes the default channel for that cohort — PA7.

---

## Section 9 — Testing requirements

No component ships until these pass.

| ID | Check | Method |
|---|---|---|
| T1 | Automated scan | axe-core or equivalent. Zero critical or serious violations. |
| T2 | Keyboard | Tab through every interactive element. Logical order, visible focus, no traps, focus not obscured. |
| T3 | Screen reader | VoiceOver (macOS/iOS) and NVDA (Windows). Dynamic content announced. Escalation arrival announced. |
| T4 | Contrast | Every text and UI component pairing verified against the configured level. |
| T5 | Zoom | 400% browser zoom. No content loss, no horizontal page scroll. |
| T6 | Reduced motion | All animation suppressed. |
| T7 | Mobile reflow | 320px width. Reflow correct, targets ≥ 44px. |
| T8 | **Low bandwidth** | Throttled 3G. Escalation card decision fields within 1s. Video session degrades to a stated fallback. |
| T9 | **Rendition equivalence** | For one payload, confirm every rendition carries the same information set. No content exists only in one format. |
| T10 | **Cohort path trace** | For each of the five cohort profiles, trace every inbound path. Any path requiring an absent capability fails. |
| T11 | **Export structure** | Exported PDF and CSV retain headings, reading order, alt text, table headers and illustrative-baseline labels. |
| T12 | **Assistive tech on the patient surface** | Patient thread and audio player tested with screen reader + magnification + audio simultaneously. |

---

## Section 10 — Where this configuration must be completed

Items that cannot be resolved from the PRD and need a decision before build.

| Ref | Gap | Blocks |
|---|---|---|
| A-01 | Status colour pairings not defined for band, delivery, gate, record state and confidence | Design token set (Epic 1), every status component |
| A-02 | Reading-level targets per recorded level not enumerated (what does "easy read" mean numerically here?) | Rendition engine acceptance criteria |
| A-03 | UKAAF conformance criteria for the easy read reviewer checklist not supplied | J6 step 4 |
| A-04 | Minimum video quality thresholds for legible signing not specified | V2, interpreter session screen |
| A-05 | Cohort labels lawfully holdable for fairness measurement not determined (Q6) | PA7, the entire fairness claim |
| A-06 | Whether the product's own staff console must meet AAA or AA | Token contrast decisions |

> ⚠️ **Accessibility conflict — A-05.** PA7 requires per-cohort measurement; Q6 questions whether the platform may lawfully hold the characteristics that measurement needs. The fairness claim and the data-minimisation obligation are in genuine tension. This needs an information governance decision, not a design one, and it should be resolved before the fairness feature is demonstrated to a buyer.
