# Relay — Demo PRD

**Version:** 1.0 · 25 July 2026
**Scope:** the subset of `relay-prd-v2-full-service.md` that is built, running and showable
**Constraint:** no recorded audio or video of real people
**Platform:** Next.js on Vercel, deployed from GitHub, preview URL per branch

---

## 1. What this demo has to do

Convince someone in under five minutes that three things are true:

1. A recorded communication need can drive every outbound contact automatically
2. The system knows when it got something wrong and fixes what it still can
3. Nobody else can tell you who was actually reached

Everything that does not serve one of those three is out.

**The audience walks the app themselves.** This is not a slide deck with screenshots. Preview
deployments mean a judge, an investor and a clinical safety officer can each be sent a live URL
with a seeded synthetic cohort and a reset button.

---

## 2. The recording constraint, and what it changes

No recorded audio or video of real people. That rules out three things and forces one honest
decision.

| Wanted | Status | What we do instead |
|---|---|---|
| Recorded interpreter for the BSL session | **Out** | Show the *routing and pre-brief*, not the session. The session frame is visibly stubbed |
| Recorded patient voice responses | **Out** | Synthesised illustrative response, labelled |
| Recorded speech for fairness measurement | **Out** | Show the apparatus, never a result. Every fairness figure labelled synthetic |
| Audio format renditions | **In** | Text to speech is synthesis, not recording. This is the product genuinely working |

### 2.1 The line on synthetic depictions

**Do not generate a signing avatar. Not as a placeholder, not as an illustration, not with a
label.** It is the one asset that would hand a critic the entire argument, and the product's
position on BSL is the strongest signal we understand the domain. The stubbed session frame,
which says plainly that an interpreted session is not simulated, makes a better impression than
a fake one.

**Everything else synthetic gets a persistent label**, not a footnote:

- AI-generated depiction of a person responding → labelled *illustrative depiction*
- Synthesised patient voice → labelled *illustrative response*
- Any fairness or reach number → labelled *synthetic cohort*

**One distinction to hold, because it is doing real work:** outbound audio renditions are the
product working. Inbound synthetic audio is a stand-in. Do not let the two blur, because the
first is a capability and the second is a prop.

### 2.2 Multi-modality without recording

Three showable inbound modes:

- **Photo.** The patient photographs the letter they received and replies *"I can't read this."*
  Needs no recording, and it is the single most legible frame in the demo — the failure and the
  capture in one image.
- **Text.** A live SMS thread in the phone frame. Real, typed, in any language, captured for real.
- **Voice.** Transcript plus waveform plus playback of a synthesised illustrative response,
  labelled. If a live browser-based voice agent is within your constraint, the judge speaking
  into it is stronger than any recording would have been.

---

## 3. Screens

Eight. Two workspaces plus the patient side.

### Patient side

**P1 — Phone frame with live SMS thread.** Messages arrive on a timer with delivery ticks. The
visitor can type a reply in any language and it is captured. Links are live and open P2.

**P2 — Rendition viewer.** The same letter as each of the five synthetic patients receives it:
plain English, Bengali, easy read with its awaiting-approval banner, large print as a real
downloadable PDF, audio with a player and visible transcript. Side-by-side toggle against the
original dense English PDF.

*This viewer must itself pass WCAG 2.2 AA. An inaccessible viewer for accessible documents is
the first thing a knowledgeable visitor will test.*

### Admin workspace

**A1 — Work inbox.** Issues grouped by work type, ordered by consequence rather than age. Four
types with four different clocks: approve before send, resolve an exception, confirm a record
change, read the evidence. Unassigned work past threshold displays as a governance failure.

**A2 — Exception detail, with the safety gate catch.** The planted failure: the appointment time
reads 2:00pm where the source says 2:30pm. Source beside rendered, difference marked in text,
reason code, rule version, named owner. The four passing renditions collapse; the failure holds
the screen.

*Do not let the demo auto-clear this. The stuck state is the feature.*

**A3 — Provisional confirmations.** The two-track queue. What the record says and since when,
what was detected and with what confidence, and the original utterance in full. Three actions,
of which **ask the patient** is the most prominent.

### Researcher workspace

**R1 — Cohort builder.** Define a population, immediately see its composition by language and
format need. The argument makes itself: 22% have a recorded communication need, 9% a language
other than English.

**R2 — Flow builder.** Trigger, wait, send, branch on response. Canvas with a list view at full
editing parity. The trigger list includes *needs record unconfirmed for 12 months*, which is the
AIS review stage as an automated flow.

**R3 — Rendition matrix.** Formats down, languages across, every cell a state carrying a word:
ready, needs approval, not started, blocked, not applicable, interpreter required. The BSL column
is structurally different and looks it.

**R4 — Pre-launch gate.** Launch stays disabled until every format and language is covered or
explicitly excluded with a reason from a fixed list. The exclusion dialogue states that the
exclusion will appear in the instrument's published record.

### Evidence

**E1 — Reach and representativeness.** Format match and reach by cohort. Response rates by
language against the RACGP dimensions. The empty cohort renders visibly empty. Every baseline
labelled illustrative, every fairness figure labelled synthetic.

---

## 4. The walkthrough

Twelve minutes if someone explores. Four if you drive.

1. **P2** — the same letter, five ways. The product in one screen
2. **A2** — the gate catches the planted failure. Credibility
3. **P1** — the SMS thread. She photographs the letter and replies that she cannot read it
4. **Correction** — SMS supersedes, the letter is past the print batch and flagged unrecallable,
   the record is marked provisional
5. **A3** — someone has to decide whether that record change is real. Ask the patient
6. **R3** — the rendition matrix. Author once, every form, gaps visible before launch
7. **R4** — try to launch without Bengali. It will not let you
8. **E1** — who was actually reached

**Steps 4 and 7 are the two nobody else can show.** If time collapses, keep those.

---

## 5. Demo mode

Baked into the build, not a separate app. Same code paths, fixture adapters at the edges.

| Control | Why it earns its place |
|---|---|
| **Reset** | Someone will break it. Let them, cheaply |
| **Clock** | Advance four hours and the letter becomes unrecallable in front of you. The most convincing interaction in the sandbox, and nearly free given the mutability model already exists |
| **Persona switch** | Patient, admin, researcher, clinician |
| **Fault injection** | Force a gate block, a bounce, a low-confidence extraction, a language mismatch. Lets a sceptic try to break it on purpose |

---

## 6. Synthetic cohort

| ID | Persona | Need on record | Exercises |
|---|---|---|---|
| P1 | Rukhsana B. | Bengali · easy read · phone · confidence 0.6, recorded 2019 | Translation, reading level, voice capture, correction |
| P2 | Daniel O. | BSL · video · interpreter | Routing path, pre-brief, channel class change |
| P3 | Margaret V. | Blind · audio and braille | Braille lock point, audio rendition, proxy scope |
| P4 | Tomas L. | Learning disability · easy read · advocate | Mandatory human approval, advocate permissions |
| P5 | Alex R. | **Nothing recorded** | The cold start. Renders visibly empty in every report |

**P5 is the most important patient in the demo** and the one everyone will want to fill in. An
empty row is the honest picture of every trust today.

All names, dates and clinical content visibly synthetic. No plausible NHS number, no real trust,
no licensed instrument.

---

## 7. What we claim, and what we do not

**Claim:** the loop works, the correction works, and the reach join produces a figure that does
not currently exist anywhere.

**Do not claim:**
- Compliance with anything. Compliance belongs to the provider
- Any measured performance. Every number is illustrative or synthetic and labelled as such
- Any causal effect on missed appointments, readmissions or outcomes
- Fairness. We show the apparatus. Without recorded speech across cohorts there is no result,
  and saying otherwise would undermine the exact claim the product rests on

---

## 8. Build order

| Priority | Screens | Why |
|---|---|---|
| **Must** | P2, A2, P1, correction console, E1 | The four steps of the walkthrough plus the payoff |
| **Should** | R3, R4 | The researcher argument, and R3 is the screen people screenshot |
| **Could** | A1, A3, R1, R2 | Depth. A3 fills a real gap and is cheap |

**Riskiest:** the correction console. It is the payoff and the newest code. If it is not working
48 hours out, promote the safety gate to the payoff and ship.

---

## 9. Non-negotiables

Collected because these are what get dropped under time pressure.

1. No signing avatar. Not as a placeholder.
2. Every synthetic depiction carries a persistent label, not a footnote.
3. Fairness numbers are apparatus, never result.
4. Illustrative baselines labelled on screen, driven by the blueprint flag.
5. No individual risk score anywhere. Visual capture routed, never assessed, with the empty
   analysis panel saying so.
6. No recommend-style or NPS score anywhere.
7. No "campaign" language in the researcher workspace.
8. The sandbox meets WCAG 2.2 AA. An inaccessible demo of an accessibility product is an
   argument against the product.
