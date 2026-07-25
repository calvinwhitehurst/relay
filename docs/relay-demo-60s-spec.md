## Relay — 60 second demo specification

**Purpose:** one minute, screen-recorded, to be shown to hackathon judges and reused in a funding conversation. **Version:** 1.0 · 25 July 2026 **Maps to:** relay-service-blueprint.v1.json (stages, KPIs, events referenced per screen)

### 1. The constraint, stated plainly

Sixty seconds is about 125 spoken words at a listenable pace, and eight screens before the cuts start reading as a montage. That budget does not cover the whole service. It covers one patient, one contact, and one argument.

Everything below is built around that. Where a decision was forced, the reasoning is stated so it can be reversed rather than re-derived.

**The argument this cut makes:** the format problem is nearly solved and the evidence problem is not. Relay closes the loop and can prove who was actually reached.

**What this cut deliberately does not claim:** that we generate signing, that we make clinical decisions, that the baselines are measured.

### 2. The forced choice

Three moments in the product are strong enough to anchor the film. Only one can be the longest beat.

| **Anchor** | **Argument it makes** | **Best audience** | **Cost of choosing it** |
| --- | --- | --- | --- |
| **Safety gate** | This is safe enough to put near a patient letter | Clinical safety officers, trusts | Defensive. Proves we are not reckless, not that we are valuable |
| **BSL routing** | We understood the hardest case and did not fake it | Deaf community, commissioners, anyone testing our seriousness | Needs 12+ seconds to land properly; compresses badly |
| **Language correction** | The system notices it was wrong and fixes what it still can | Investors, product judges | Requires the audience to already grasp that a contact was in flight |

**Chosen:** gate as the credibility beat (9s), correction as the payoff (10s), BSL as a 3s cutaway inside the delivery screen.

**Reasoning:** the gate is cheap to demonstrate and buys permission for everything after it. The correction is the newest and least replicable thing we have. BSL compressed to a cutaway is a real loss and is the first thing to restore if the runtime grows to 90 seconds.

**Alternate cuts** are in §8.

### 3. Hero patient

One patient. Following two in sixty seconds produces a film about neither.

**Hero — Rukhsana B. (synthetic).** Record says Bengali, easy read, phone preferred. Recorded in 2019 at registration, confidence 0.6, never acted on. She exercises translation, reading level, voice capture, and the correction path — four of the six stages in one person.

**Cutaway — Daniel O. (synthetic), Deaf BSL user.** Appears for three seconds in screen 5. He exercises the routing path rather than the rendering path, which is the thing the PRD identifies as proving the architecture. He is a cutaway here only because of runtime.

**Named in the cohort report but never followed:** blind English speaker, learning disability, no need recorded.

All names, dates and clinical content are synthetic and must be visibly so. No screen may contain anything that could be mistaken for real patient data.

### 4. Screen specification

#### S0 — Cold open, the failure

**0:00–0:06 · 6s · setup**

- **On screen:** hard split. Left, the needs record row: Bengali · easy read · phone. Right, the letter that actually went out — standard English PDF, dense, unformatted.
- **Motion:** none. Hold the split. The stillness is the point.
- **Superimposed text:** *The system already knew.*
- **Narration:** "The record said Bengali, easy read, phone. The letter went out in English, as a PDF."
- **Proves:** the failure is in acting, not asking. PRD §1.
- **Blueprint ref:** stage need_recorded, KPI format_match_rate.

#### S1 — The needs record

**0:06–0:14 · 8s · product**

- **On screen:** the record as a real table, not a settings panel. Version history visible. Provenance column visible: recorded 2019, confidence 0.6, last confirmed never.
- **Motion:** a change event fires and one downstream service list highlights.
- **Superimposed text:** *Versioned. Event-publishing. Never cached.*
- **Narration:** "Every service reads this record. Nothing caches it."
- **Proves:** this is architecture, not a preference toggle.
- **Blueprint ref:** stage need_recorded, event NEED_RECORDED, service needs-record.

#### S2 — Render fan-out

**0:14–0:22 · 8s · product**

- **On screen:** one source letter on the left. Five renditions build in on the right in sequence: plain English, Bengali, easy read, large print, audio waveform.
- **Motion:** staggered, roughly 300ms apart. Fast enough to feel like volume, slow enough to read the labels.
- **Superimposed text:** *One payload. Five renditions.*
- **Narration:** "One letter. Five renditions. Format, language and reading level, straight from the record."
- **Proves:** the economics changed. This used to be a human rewriting by hand.
- **Blueprint ref:** stage rendered_gated, service rendition.

#### S3 — The safety gate

**0:22–0:31 · 9s · proof — longest single beat**

- **On screen:** the gate runs across all five renditions. Four pass. One fails: the appointment time reads 2:00pm where the source says 2:30pm. The diff is highlighted on both sides. Block reason code shown. It lands in the exception queue with a human's name on it.
- **Motion:** the four passes resolve quickly, then hold hard on the failure.
- **Superimposed text:** *Rule-based. Never model-based.*
- **Narration:** "Generation is model-based. Validation never is. The time drifted by thirty minutes. The gate blocked it."
- **Proves:** we know where the risk is and it is contained by rules, not by a model checking a model.
- **Blueprint ref:** event RENDITION_BLOCKED, service safety-gate, PRD R7.2.1, R7.2.3.
- **Build note:** the failure must be genuinely planted in the source fixture, not faked in the UI. If a judge asks to see it again with a different date, it should still work.

#### S4 — Delivery and the ladder

**0:31–0:39 · 8s · product, contains the BSL cutaway**

- **On screen (0:31–0:36):** the ladder resolves for Rukhsana. Voice ranks above app. Consent and quiet hours visibly filter the list.
- **On screen (0:36–0:39):** hard cut to Daniel. language = BSL resolves to channel = video, communication_support = interpreter. The pre-brief generates live on screen — payload content, clinical terms likely to arise, appointment context.
- **Superimposed text:** *BSL is a language, not a format.*
- **Narration:** "A Deaf patient resolves to video, with the interpreter briefed before they join."
- **Proves:** we did not try to synthesise signing, and we understood why that matters.
- **Blueprint ref:** language_classes.signed, service interpreter-routing, PRD R5.2.1, R5.2.4.
- **Build note:** the video bridge is stubbed. Say so on the slide, not in the film.

#### S5 — She answers in the wrong language

**0:39–0:49 · 10s · proof — the payoff**

- **On screen (0:39–0:42):** the call connects. Rukhsana speaks Urdu, not Bengali. Detection fires: LANGUAGE_MISMATCH_DETECTED, confidence shown.
- **On screen (0:42–0:49):** the correction panel. Three rows resolve in sequence with distinct states — do not rely on colour alone, each row carries a word:
- SMS — **superseded**, corrected message sent, references the prior one
- Letter — **unrecallable**, print batch closed four hours ago, flagged and costed
- Needs record — **provisional**, awaiting confirmation, not overwritten
- **Superimposed text:** *What can change, changes.*
- **Narration:** "What can still change, changes. The letter had already printed — that is reported, not hidden. Her record is flagged, not rewritten."
- **Proves:** three things at once — the loop closes, the system is honest about what it cannot fix, and one utterance does not get to rewrite a person's record.
- **Blueprint ref:** flow language_correction, events CORRECTION_APPLIED, UNRECALLABLE_SEND, NEEDS_LANGUAGE_PROVISIONAL.
- **Build note:** the unrecallable row is the most important frame in the film. Every vendor demo hides its failures. Showing one, costed, is the differentiator.

#### S6 — The reach report

**0:49–0:57 · 8s · proof**

- **On screen:** format match rate and reach rate, disaggregated by cohort across the five synthetic patients. The join between the needs flag and the send log is visible as a join, not asserted as a number.
- **Motion:** the cohort with no recorded need renders visibly empty. Do not hide it.
- **Superimposed text:** *Illustrative baselines. Synthetic cohort.*
- **Narration:** "Format match and reach, by cohort. Nobody else produces this."
- **Proves:** the unclaimed position. PRD §14.2.
- **Blueprint ref:** KPIs format_match_rate, reach_by_cohort, service reporting.
- **Honesty rule:** the on-screen disclaimer is not optional. Every KPI on this screen has baseline_is_illustrative: true.

#### S7 — Close

**0:57–1:00 · 3s · close**

- **On screen:** name, one line, nothing else. No feature list, no logos, no URL crawl.
- **Narration:** "Relay. The evidence layer."

### 5. Narration script, continuous

Total: 123 words. At 150 words per minute that is 49 seconds of speech inside 60 seconds of film — the eleven seconds of silence are load-bearing, particularly on S3 and S5.

The record said Bengali, easy read, phone. The letter went out in English, as a PDF.

Every service reads this record. Nothing caches it.

One letter. Five renditions. Format, language and reading level, straight from the record.

Generation is model-based. Validation never is. The time drifted by thirty minutes. The gate blocked it.

A Deaf patient resolves to video, with the interpreter briefed before they join.

What can still change, changes. The letter had already printed — that is reported, not hidden. Her record is flagged, not rewritten.

Format match and reach, by cohort. Nobody else produces this.

Relay. The evidence layer.

### 6. Production parameters

| **Parameter** | **Value** | **Why** |
| --- | --- | --- |
| Runtime | 60s hard | Judging constraint |
| Aspect | 16:9, 1920×1080 | Projector safe |
| Capture | Screen recording at 60fps, no camera | Real product, not a mockup reel |
| Cursor | Hidden. Use focus states and highlights | A cursor hunting for a button reads as a bug |
| Narration | Recorded VO, not live | Live narration will overrun. It always does |
| Captions | **Burned in, not a sidecar track** | Non-negotiable. See §7 |
| Music | None, or a bed under −24dB | Nothing that competes with the VO |
| Colour | No state communicated by colour alone | See §7 |
| Text minimum | 24px equivalent at 1080p | Legible from the back of a room |
| Transitions | Hard cuts only | Sixty seconds has no room for dissolves |

### 7. Honesty and accessibility rules

These are not polish. For this product specifically, breaking them is a self-inflicted wound — the first thing an informed viewer will check is whether the accessibility demo is itself accessible.

- **Captions are burned in.** An accessibility product presenting an uncaptioned film will be noticed, and correctly held against us.
- **No state by colour alone.** Every status in S5 and S6 carries a word as well as a colour. Applies to the film, not only the product.
- **Baselines are labelled illustrative on screen** wherever they appear. They are PRD estimates. Presenting them as measured to a judge who may later become a customer is not worth the eight seconds it buys.
- **Synthetic data is visibly synthetic.** No plausible NHS number, no real trust name.
- **Nothing on screen implies a clinical decision.** The escalation, if shown at all, routes to a named human and stops there.
- **The stub list belongs on the accompanying slide, not in the VO.** Say what is stubbed — video bridge, EHR integration, print and braille production, real clinical rules — but do not spend film seconds on it.

### 8. Alternate cuts

**If the runtime grows to 90 seconds.** Restore BSL to a full 12-second screen of its own, placed between S4 and S5. It is the strongest single argument that we understood the problem domain, and it is the thing this cut most regrets losing.

**If the audience is clinical safety rather than product judges.** Swap the anchor. Give S3 fourteen seconds, show the exception queue with a named owner and a rule version, and cut S5 to five seconds showing only the provisional record write. The film becomes about containment rather than capability.

**If the audience is a commissioner.** Open on S6, not S0. Lead with the reach report, then tell the story backwards to explain how the number is produced. Less cinematic, far more persuasive to someone who has to sign something.

**If the demo breaks live.** Record the film. Do not demo live at sixty seconds. There is no recovery budget.

### 9. Build dependencies

Ordered by what blocks filming. Nothing here is new work beyond the hackathon scope in PRD §12.1 — the film is a view of what is already being built.

| **#** | **Needed for** | **Depends on** |
| --- | --- | --- |
| 1 | S1 | Needs record as a real table with version history and provenance visible |
| 2 | S2 | Five renditions from one fixture letter |
| 3 | S3 | Planted entity failure in the fixture, gate blocking it, reason code surfaced |
| 4 | S4 | Ladder resolution UI, BSL resolution path, pre-brief generation |
| 5 | S5 | Correction panel with three distinct terminal states, driven by channels[].mutability |
| 6 | S6 | Reach join across five synthetic patients |

**Highest risk:** S5. It is the payoff and it is the newest code. If it is not working twelve hours before filming, cut to the 90-second alternate structure with BSL as the payoff and correction reduced to the provisional record write alone.
