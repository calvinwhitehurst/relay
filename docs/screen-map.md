# Screen map — proposed reconciliation

**Status: proposed, not adopted.** `08-relay-design-system-brief.md` lists this
as open decision **D5** and states "I have not assumed a mapping." This is a
proposal to review, not a ruling.

Three inventories are in play:

- **Demo walkthrough** — 14 screens, numbered 1–14, MoSCoW priority
- **Kickoff prompt** — phases referencing walkthrough numbers 4, 5, 6, 7, 9, 11, 14
- **Design system brief** — 36 screens, IDs `PT-`/`ST-`/`CL-`/`IN-`/`EV-`/`DM-`,
  plus `A1`–`A5` and `R1`–`R7` in `relay-admin-researcher-screens.md`

---

## Walkthrough number → design-package IDs

| # | Walkthrough screen | Design IDs | Phase | Notes |
|---|---|---|---|---|
| 1 | Console and cohort picker | `DM-01`, `DM-02` | — | Cohort switcher plus the guided tour shell |
| 2 | Needs record | `ST-01` | **unassigned** | See decisions Q5. "The primitive" |
| 3 | Compose and payload authoring | `ST-11` | — | Later tier in both schemes |
| 4 | Rendition viewer | `PT-01`, `PT-02`, `PT-09`, `ST-03` | 1 | One walkthrough screen, four design screens — see below |
| 5 | Safety gate and exception queue | `ST-04`, `ST-05`, `ST-06` | 1 | Gate result, queue and blocked-send detail are three surfaces |
| 6 | Channel ladder resolver | `ST-02` | 2 | Clean one-to-one |
| 7 | Phone simulator, SMS thread | `PT-04`, `ST-09` | 2 | Patient thread and staff thread view |
| 8 | Accessible letter viewer | `PT-01`, `PT-09` | — | Overlaps screen 4; not a distinct design screen |
| 9 | Voice call simulator | `PT-03`, `ST-08` | 3 | Capture plus extraction review |
| 10 | Video call and interpreter | `PT-07`, `PT-08`, `IN-01` | 2 | First cut line in every scheme |
| 11 | Correction console | `ST-10`, `PT-06` | 4 | Staff console plus the patient-facing superseding contact |
| 12 | Feedback capture | *no design ID* | — | Gap — see below |
| 13 | Trial and instrument | `R1`–`R7` | — | Researcher flow, separate document |
| 14 | Service and evidence view | `EV-01`, `EV-02`, `EV-03`, `EV-04` | 5 | Reach, fairness, findings, drill-down |

---

## What the mapping exposes

### The escalation card has no walkthrough screen

`CL-01` is described in `08` as "the highest-stakes screen in the product" and
in `00` as the one to generate first — it stresses every token group, the
no-colour-alone rule, the 400% zoom requirement and the clinical language
boundary at once. `CL-02`, `CL-03` and `CL-04` follow it.

**None of them appears in the 14-screen walkthrough, in the kickoff prompt's
phases, or in the 60-second film.** The clinical surface is entirely absent from
the demo, while the design package treats it as the priority artefact.

This is the largest discrepancy between the two planning tracks and it needs a
ruling. Either the escalation path is out of demo scope and the design package
should stop leading with it, or it is in and needs a phase.

### `ST-10` is V1 in one scheme and the payoff in another

The design brief marks the correction console **V1, not hackathon**. The kickoff
prompt makes it Phase 4, the demo walkthrough puts it in the Should tier, and
the 60-second film makes it the 10-second payoff beat. Build-readiness §2 puts
it in v0 and calls it the riskiest item.

Three documents say build it, one says defer it. Treat the design brief as the
outlier unless there is a reason not to.

### Walkthrough screen 4 is four design screens

The walkthrough's "rendition viewer" collapses the patient-facing rendition
(`PT-01`), the audio player (`PT-02`), the easy read rendition (`PT-09`) and the
staff renditions panel (`ST-03`) into one screen. They have different users and
different accessibility bars — `08` §1 puts the patient surface at AAA on
contrast and reading level, the staff surface at an AA floor.

Building screen 4 as one component will need splitting later. Build it as four
from the start.

### Screens with no home in the other direction

Design-package screens with no walkthrough equivalent: `CL-01`–`CL-04`,
`PT-05` (confirmation), `PT-10` (consent and proxy scope), `PT-11` (emergency
instruction interstitial), `ST-07` (easy read review), `DM-03` (stub labelling
overlay), and `A1`–`A5` (the admin workspace).

`A4` — the provisional record confirmations queue — is worth naming separately.
It is the missing screen from the two-track rule: the place where a provisional
language write is confirmed by an asserted source. Build-readiness §2 calls it
"the one I would argue about" and notes it is cheap. Without it, invariant 4
writes provisional records that nothing can ever confirm.

### Walkthrough screen 12 has no design ID

Feedback capture is specified in the walkthrough with a strong argument attached
(themes with named owners, never a score) and appears nowhere in the 36-screen
inventory. Either it was dropped or it was missed. `EV-03` covers the staff view
of findings but not the patient-facing capture.
