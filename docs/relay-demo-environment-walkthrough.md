## Relay — demo environment and screen walkthrough

**Purpose:** the explorable sandbox that lives *inside* the build, used after the 60-second film when someone wants to poke at it themselves. **Version:** 1.0 · 25 July 2026 **Companion to:** relay-demo-60s-spec.md, relay-service-blueprint.v1.json

### 1. The one architectural decision

**Demo mode is a mode of the real build, not a separate demo app.**

RELAY_MODE=live   → real adapters

RELAY_MODE=demo   → fixture adapters, seeded cohort, deterministic clock

Every screen, every service, every event is the same code in both modes. What swaps is the adapter layer at the edges: print partner, telephony, video bridge, EHR write, interpreter supply, scheduling.

**Why this matters more than it sounds.** A separate demo app rots within a fortnight and starts lying about the product. Worse, it means every investor session exercises code nobody ships. Baked in, the demo becomes a permanent integration test: if the sandbox breaks, the product is broken. Judges playing with it are running your real routing logic.

**The cost, stated honestly.** Fixture adapters are real work and they compete with building features during a 24-hour hackathon. The mitigation is that six of the eight adapters are already stubbed in the hackathon scope — the demo mode is mostly wiring plus a seeded database and a clock.

#### Demo-mode controls

Four controls, visible in a persistent bar. These are what make it playable rather than watchable.

| **Control** | **What it does** | **Why it earns its place** |
| --- | --- | --- |
| **Reset** | Reseeds the cohort, clears threads, resets the clock | Someone will break it. Let them, cheaply |
| **Clock** | Advance time by 1h / 4h / 24h | The only way to *see* a lock event fire. Advance four hours and the letter becomes unrecallable in front of you |
| **Persona switch** | Jump between patient, admin, clinician, manager, researcher, interpreter | The service has seven user types. Showing one is showing a feature |
| **Fault injection** | Force: gate block, delivery bounce, low ASR confidence, interpreter unavailable, language mismatch | Lets a sceptic try to break it on purpose, which is what a good sceptic does |

Every screen is reachable by URL. Sessions are shareable. Nothing requires a login in demo mode.

### 2. The synthetic cohort

Five patients plus two staff and one interpreter. Names are deliberately not plausible-real; dates are relative to the demo clock so nothing goes stale.

| **ID** | **Persona** | **Need on record** | **Exercises** |
| --- | --- | --- | --- |
| P1 | **Rukhsana B.** | Bengali · easy read · phone preferred · confidence 0.6, recorded 2019 | Translation, reading level, voice capture, the language correction path |
| P2 | **Daniel O.** | BSL · video · interpreter required | Routing path, interpreter pre-brief, the channel-class-change rule |
| P3 | **Margaret V.** | Blind · audio and braille · large print for carer | Braille lock point, audio rendition, proxy scoping |
| P4 | **Tomas L.** | Learning disability · easy read · extra time · advocate present | Mandatory human review before send, advocate permissions |
| P5 | **Alex R.** | *Nothing recorded* | The cold-start problem. Renders as visibly empty in every cohort report |
| S1 | Booking clerk | — | ASK screens, exception queue |
| S2 | On-call clinician | — | Escalation with full context |
| I1 | Registered BSL interpreter | Register ID, verified at routing time | Pre-brief receipt, supply constraint |

**P5 is the most important patient in the demo** and the one everyone will want to delete. An empty row in the reach report is the honest picture of every trust today, and it is the thing the product exists to fix. Do not seed her with a need.

### 3. Screen inventory

Fourteen screens, grouped by the ASK / TELL / LISTEN / LEARN loop.

| **#** | **Screen** | **Phase** | **Primary user** |
| --- | --- | --- | --- |
| 1 | Console and cohort picker | — | Anyone |
| 2 | Needs record | ASK | Booking clerk, patient |
| 3 | Compose and payload authoring | TELL | Admin staff |
| 4 | Rendition viewer | TELL | Admin staff |
| 5 | Safety gate and exception queue | TELL | Admin staff, safety owner |
| 6 | Channel ladder resolver | TELL | System-facing, shown to everyone |
| 7 | Phone simulator — SMS thread | TELL / LISTEN | Patient |
| 8 | Accessible letter viewer | TELL | Patient, carer |
| 9 | Voice call simulator | TELL / LISTEN | Patient |
| 10 | Video call and interpreter | TELL / LISTEN | Patient, interpreter |
| 11 | Correction console | Cross-cutting | System-facing |
| 12 | Feedback capture | LISTEN | Patient |
| 13 | Trial and instrument screen | LISTEN | Patient, trial coordinator |
| 14 | Service and evidence view | LEARN | Service manager, researcher |

### 4. Screen specifications

#### Screen 1 — Console and cohort picker

**Who:** everyone. This is the front door.

**Layout.** Five patient cards across the top, each showing name, recorded need (or the absence of one), last contact and current thread state. Below, four large entry points: *Send something* / *Be the patient* / *Be the clinician* / *See the evidence*.

**Why four doors rather than a menu.** People arriving at a sandbox do not know what they want to look at. Naming the four things the product does, as verbs, gets them into a screen in one click. The menu can exist underneath.

**States:** each patient card shows a live thread badge — none, in flight, awaiting response, escalated, corrected.

**Stubbed:** nothing.

#### Screen 2 — Needs record (ASK)

**Who:** booking clerk. Patient view available via persona switch.

**Layout.** The record as a table with version history down the side, not a settings form. Fields: format, language (BCP-47), reading level, ordered channel preference, permitted channels, communication support, deafblind flag, interpreter preference, consent scope with expiry, proxy permissions.

**Provenance is a first-class column, not a tooltip.** Recorded by, when, confidence, last confirmed. Rukhsana's row reads *2019 · confidence 0.6 · never confirmed* and that staleness is rendered as a warning, because a six-year-old unconfirmed preference is not evidence about a person today.

**Interactions:**

- Edit a field → a new version is written, a change event fires, and the downstream service list visibly lights up. This is the "nothing caches it" claim made visible.
- Click a version → diff against the previous one.
- Toggle a consent scope → watch permitted channels shrink in real time.

**What it proves:** the record is the spine, versioned and event-publishing, not a preferences panel bolted to a profile.

**Stubbed:** the EHR write-back. Show the outbound FHIR payload rather than pretending it landed.

**Blueprint ref:** stage need_recorded, service needs-record, event NEED_RECORDED.

#### Screen 3 — Compose and payload authoring (TELL)

**Who:** admin staff.

**Layout.** A single content box, a payload-type selector (inform / ask structured / ask open / instrument), and an audience selector. No format controls anywhere on this screen — their absence is the argument.

**Interactions:**

- Type once. Choose a type. Send.
- Selecting *instrument* switches to the registry picker and locks the content box, with a visible reason: validated instruments render verbatim.
- Pasting clinical content trips the classifier and routes to human authoring, visibly.

**What it proves:** author once, format-agnostic. The person sending has no reformatting step and no opportunity to get it wrong.

**Design note.** Resist the temptation to add a preview here. The preview belongs on screen 4 and splitting them is what makes the fan-out land.

#### Screen 4 — Rendition viewer (TELL)

**Who:** admin staff, and the screen most people will linger on.

**Layout.** Source on the left, renditions as a horizontal strip on the right: plain English, easy read, large print, Bengali, audio, braille preview. Each opens full-bleed.

**The accessible letter.** This is the artefact people ask to see. It must be a real rendered document, not a screenshot:

- **Large print** — 18pt minimum, sans-serif, left-aligned, no justification, generous leading. Render as an actual PDF the visitor can download.
- **Easy read** — one idea per line, short sentences, image placeholders in the correct positions, and a visible *awaiting human approval* banner. Never present an unapproved easy read as finished.
- **Bengali** — full translation with the glossary-constrained clinical terms highlighted on hover, so a visitor can see the terminology was not free-translated.
- **Audio** — a player, generated by text-to-speech from the plain-language rendition, with the transcript visible alongside.
- **Braille** — a BRF preview with a plain-text gloss. Label it clearly as a preview: production is a partner integration and the demo does not emboss anything.

**Interactions:** hover any entity — date, time, dose, location, phone number — and it highlights simultaneously in every rendition. That single interaction is the safety argument made tangible before the gate screen even loads.

**Stubbed:** braille production, print handoff.

#### Screen 5 — Safety gate and exception queue (TELL)

**Who:** admin staff and the clinical safety owner.

**Layout.** Gate results per rendition. Passes collapse. The failure expands: source value beside rendered value, the diff highlighted, reason code, rule version, and the named owner it routed to.

**Interactions:**

- Fault injection → force a block on any rendition and watch it route.
- Click the rule version → the versioned ruleset, with its change history and its clinical owner.
- Approve or reject from the queue as the safety owner persona.

**What it proves:** generation is model-based; validation is not. And blocks are surfaced to a human queue, never silently retried.

**Do not** let the demo auto-clear a block. The stuck state is the feature.

#### Screen 6 — Channel ladder resolver (TELL)

**Who:** system-facing, but shown to everyone because it is where the logic is legible.

**Layout.** The permitted channels as a vertical ladder for the selected patient. Each rung shows: permitted or filtered (with the reason — consent, quiet hours, regulation), lock event, recall window, marginal cost.

**Interactions:**

- Advance the clock and watch recall windows count down and then close. Letters go amber then red.
- Switch to Daniel and watch language = BSL resolve to video plus interpreter, with the text path visibly greyed out and labelled *re-rendering cannot fix this*.
- Switch to a deafblind flag and watch video get blocked and in-person resolve instead.

**What it proves:** channel is derived from need, not from a marketing preference for digital. Voice and post ranking above app is deliberate and visible.

**Note on national policy.** NHS England's operational planning guidance now pushes NHS App-first by default through NHS Notify, with due regard to digital inclusion. This screen is the mechanism by which "due regard" becomes something you can evidence rather than assert. Say that out loud when demoing to anyone from a trust.

#### Screen 7 — Phone simulator, SMS thread (TELL / LISTEN)

**Who:** the patient. The screen people find most fun and therefore the one that carries the most argument per second.

**Layout.** A phone frame, centred, with a real SMS thread. Messages arrive on a timer with a delivery tick. Outbound from the service on the left, patient replies on the right.

**Interactions:**

- Messages genuinely arrive while you watch. Do not require a click to advance.
- The visitor can type a reply, in any language, and it is captured for real.
- Links in the message are live and open screen 13.
- A superseding message, when a correction fires, arrives in the same thread and explicitly references the message it replaces.

**Content of the seeded thread for Rukhsana:**

- Appointment confirmation, in Bengali, with a reply-by-code
- Preparation instructions, plain language, day before
- *(after correction)* corrected message in Urdu, opening with a plain statement that it replaces the earlier one
- Post-appointment: a short link to the experience question
- Separately: a trial invitation with its own link, consent-scoped differently

**What it proves:** the patient side is real, multilingual, and threaded. And it is the delivery mechanism for both the feedback and the trial screens, which is how those become discoverable rather than menu items.

**Stubbed:** the SMS gateway. Nothing leaves the machine.

#### Screen 8 — Accessible letter viewer (TELL)

**Who:** patient and carer.

**Layout.** A full-page document viewer with a format switcher. The point is to let someone read the same letter as each of the five patients would receive it.

**Interactions:**

- Switch format and watch the same content restructure.
- A side-by-side toggle against the original PDF, which is the cold-open image from the film and lands just as hard here.
- Download any rendition.

**Accessibility rule, non-negotiable.** This viewer itself must pass WCAG 2.2 AA. An inaccessible viewer for accessible documents will be the first thing a knowledgeable visitor tests, and failing it costs more credibility than the screen earns.

#### Screen 9 — Voice call simulator (TELL / LISTEN)

**Who:** the patient.

**Layout.** Call UI on the left, live transcript in the centre, extraction panel on the right showing fields populating with confidence scores as the conversation proceeds.

**Voice stack.** A conversational voice agent — ElevenLabs or equivalent — for the outbound agent and for the audio rendition TTS. Speech-to-text for inbound with per-utterance confidence exposed.

**Three integrity rules for the voice screen:**

- **The agent identifies itself as an automated service in its first sentence**, in the patient's language. Every time. There is no version of this product where a patient is left to work out they are talking to a machine.
- **Low confidence re-asks rather than guesses.** Show this: a deliberately mumbled field should visibly trigger a re-ask, not a low-confidence write. The extraction panel shows the field staying empty.
- **The fairness panel shows instrumentation, not results.** With five synthetic patients you cannot measure a real accuracy disparity between accents. Show the measurement apparatus — cohort labels attached, word error rate computed, threshold configured, alert owner named — with the numbers explicitly marked synthetic. Claiming a measured fairness result off a synthetic cohort would be the single most damaging thing in this demo, because it is the exact claim the product's credibility rests on.

**Interactions:** speak into it. Answer in a different language than the record says and watch screen 11 fire.

**Stubbed:** telephony carrier. The call runs in the browser.

#### Screen 10 — Video call and interpreter (TELL / LISTEN)

**Who:** patient and interpreter. Daniel's screen.

**Layout, three panes:** patient video, interpreter video, and the pre-brief document that was generated and sent to the interpreter before connection.

**The pre-brief is the point of this screen, not the video.** It shows: payload content, clinical terminology likely to arise with agreed sign equivalents flagged as *to be confirmed with the interpreter*, appointment context, and the patient's stored interpreter preference. Interpreter time is the scarce resource; briefing it well is where the product creates value.

**Integrity rules:**

- **The interpreter is a recorded human actor, visibly labelled as a stub.** No avatar, no synthetic signing, not even as a placeholder. The PRD's position on this is a commitment, and a demo that fudges it hands a critic the only weapon they need.
- **Register verification is shown as a live step**, with the register ID and the check timestamp. Not assumed.
- **Supply constraint is visible.** Show the booking queue and an unavailable slot. A demo where an interpreter is always instantly available misrepresents the constraint that actually governs this market.

**Visual capture:** a *show me* control that lets the patient turn the camera to a wound. The captured image goes to a clinician queue with no assessment, no classification, no score. Label the empty analysis panel explicitly: *routed only, not assessed*.

**Stubbed:** the video bridge and the interpreter supply integration.

#### Screen 11 — Correction console (cross-cutting)

**Who:** system-facing. The screen that carries the newest argument.

**Layout.** Detected mismatch at the top with its source and confidence. Below, every in-flight contact as a row: channel, lock state, time remaining in the recall window, correction mode, marginal cost, resolved outcome.

**States each row can reach — each labelled with a word, never colour alone:**

- **Corrected in session** (voice)
- **Recalled** (letter, inside the window)
- **Superseded** (SMS, email)
- **Unrecallable** (letter, past batch cutoff) — with cost and arrival lag shown
- **Rebooking required** (video interpreter)
- **Held** (braille, blocked before dispatch by the hold policy)

Beside them, the needs record row: **provisional, awaiting confirmation** — explicitly not overwritten.

**Interactions:** advance the clock before triggering the correction and watch outcomes change. At T+0 the letter recalls. At T+4h it does not. Same code, different answer. That is the single most convincing interaction in the whole sandbox and it costs almost nothing to build, because the mutability model is already in the blueprint.

**What it proves:** the system knows what it can and cannot fix, is honest about the difference, and does not let one utterance rewrite a person.

#### Screen 12 — Feedback capture (LISTEN)

**Who:** the patient, arriving from an SMS link or a call.

**Layout.** One open question in the patient's format and language: *what happened, and how was it?* Answer by typing, speaking, or on a call. No scale, no star rating anywhere on the screen.

**Then, and this is the part that matters,** the visitor switches to the service-manager persona and sees what happened to their words: theme extracted, mapped to a measurement domain, aggregated with others, small-number suppression applied, routed to a named owner with a date.

**Interactions:**

- Answer as several patients and watch a theme cross the suppression threshold and become publishable.
- Include a medication-error phrase and watch it break the reporting cycle and escalate immediately.
- Follow a published finding back to the source utterances, inside consent scope.

**What it proves:** experience data becomes a named cause with an owner, not a score in a decile. This is the difference from every survey incumbent and it needs to be shown, not claimed.

**Design rule:** never render a Net Promoter or recommend-style score anywhere in this product. The moment one appears, the argument collapses into the incumbent category.

#### Screen 13 — Trial and instrument screen (LISTEN)

**Who:** patient, arriving by following the SMS link. Trial coordinator via persona switch.

**The discovery path is the design.** The visitor taps a link inside the phone simulator on screen 7 and lands here. Nobody navigates to a trial screen from a menu; that is not how a participant encounters one, and building it as a menu item loses the whole point.

**Patient flow:**

- **Plain-language explanation** of what the trial is, in their format and language
- **Consent, scoped separately from care communications** — with the distinction stated in plain language, not buried. Declining does not affect their care and the screen says so
- **The instrument**, rendered in their channel and format. If validated, verbatim, with a visible lock indicator and an approved translation — never machine-translated
- **Submission**, then confirmation in their format

**The comparison that makes the point.** Offer a control that shows the same instrument as Rukhsana receives it on SMS in Bengali, as Margaret receives it by voice, and as Tomas receives it as easy read — with a banner clarifying that the easy read version is a non-validated instrument, because a validated one may not be reworded. Same instrument definition, four administrations, one comparable dataset.

**Coordinator view:** responses with full administration metadata — channel, format, language, rendering version, timestamp — and export as CSV and FHIR QuestionnaireResponse.

**What it proves:** the research module is the same machinery, not a second product. And that reaching diverse participants is a rendering-and-routing problem the platform already solved for care communications.

**Stubbed:** no real instrument. Use a public-domain or self-authored questionnaire and label it as illustrative. Do not reproduce a licensed instrument in a demo.

#### Screen 14 — Service and evidence view (LEARN)

**Who:** service manager and researcher.

**Three panels, deliberately in one report rather than three tabs:**

- **Reach.** Format match rate and reached-in-format rate, by cohort. The join between the needs flag and the send log, shown as a join. Alex R.'s row renders empty.
- **Fairness.** ASR accuracy, drop-off and non-response by cohort, with the disparity threshold and the named alert owner. Marked synthetic.
- **Findings.** Themes by pathway with owners and dates, small-number suppression applied and visible.

**Interactions:** click any number and walk back to the underlying contacts, then to the source utterances, inside consent scope. The evidence trail is the product.

**Honesty rule:** every illustrative baseline carries an on-screen label. The blueprint already flags them with baseline_is_illustrative; the UI must read that flag rather than relying on someone remembering.

### 5. Two guided tours

Free play is for the curious. Most visitors want a path.

**Tour A — "One patient, one letter" (4 minutes).** Screens 2 → 4 → 5 → 6 → 7 → 9 → 11 → 14. Follows Rukhsana end to end including the correction. This is the default.

**Tour B — "The hardest case" (3 minutes).** Screens 2 → 6 → 10 → 14, as Daniel. Shorter, and the one to run for anyone who works in accessibility, disability or the Deaf community. It makes the routing argument rather than the rendering argument.

Both tours are URL sequences with a next control, not a modal walkthrough overlay. Someone should be able to step off the tour at any point and keep playing.

### 6. Build order and cut lines

| **Priority** | **Screens** | **Rationale** |
| --- | --- | --- |
| **Must** | 2, 4, 5, 7, 14 | Needs record, renditions, gate, phone, evidence. Without these there is no demo |
| **Should** | 6, 11, 9 | Ladder, correction, voice. This is where the differentiation lives |
| **Could** | 12, 13, 10 | Feedback, trial, video. Each is a separate pitch conversation |
| **Later** | 1, 3, 8 | Console, compose, letter viewer are polish over existing capability |

**If time runs out**, cut screen 10 before screen 11. Video is the most expensive to fake convincingly and the least honest when faked. Cut screen 13 before screen 12: the trial story is a v2 conversation and the feedback story is a v1 one.

### 7. Integrity rules, collected

These are scattered through the screens above and collected here because they are the ones most likely to be quietly dropped under time pressure.

- No synthetic signing, no signing avatar, not even as a placeholder. Interpreters are recorded humans, visibly labelled as stubs.
- The voice agent identifies itself as automated in its first sentence, every time.
- Fairness numbers are labelled synthetic. The demo shows instrumentation, never a measured result.
- Illustrative baselines are labelled on screen, driven by the blueprint flag.
- No individual risk score exists anywhere, including in the demo. Visual capture is routed, never assessed, and the empty analysis panel says so.
- No recommend-style or NPS score anywhere in the product.
- Synthetic data is visibly synthetic: no plausible NHS number, no real trust name, no licensed instrument.
- The sandbox itself meets WCAG 2.2 AA. An inaccessible demo of an accessibility product is an argument against the product.
