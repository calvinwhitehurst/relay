# Relay — synthetic fixture pack v1.0.0

Test and demonstration data for the patient communications layer described in
`PRD-patient-comms-layer.md`, shaped to the objects in §10 and the KPI ids in
`relay-service-blueprint.v1.json` (1.2.0).

**Generated:** 25 July 2026 · **Seed:** 20260725 · **Deterministic:** same seed in, same bytes out.

---

## 1. Read this before you show anyone a number

Every figure in this pack is **manufactured to make a mechanism visible**. None of it is
measured, and none of it should be quoted to a commissioner, an auditor, a funder or a
journalist. The pack exists so you can watch suppression hold, watch a lock window close,
watch a validated instrument refuse to be reworded — not so you can produce a chart.

Three claims would be actively damaging if made from this data, and the pack is built so
that making them is awkward:

1. **A measured fairness result.** `14-metrics.json → fairness` is instrumentation only:
   cohort labels attached, a metric computed, a threshold configured, an owner named. The
   numbers are synthetic and say so in the object itself.
2. **A measured reach or format-match rate.** `baseline_is_illustrative` is set on the pack
   and on the blueprint KPIs. The PRD's 74% and 66% baselines are flagged in the blueprint as
   *unusable* — published evidence points much lower — so the honest position is to measure
   from zero at first deployment.
3. **Anything about an individual.** No individual risk score exists in this pack. The field
   appears on every escalation as an explicit `null` with a note, so that its absence is
   visible rather than assumed.

---

## 2. What is in the box

| File | Contents |
|---|---|
| `00-manifest.json` | Counts, seed, and the integrity rules the pack enforces |
| `01-organisation.json` | Synthetic org, pathways, staff, interpreters, escalation rota |
| `02-patients.json` | 325 patients: the 5 hand-authored heroes plus a 320-patient background cohort, with needs records and cohort labels |
| `03-payloads.json` | Payload library, rendition targets, channel lock and correction model |
| `04-threads-renditions.json` | 1,985 threads with every rendition and its safety-gate result |
| `05-deliveries.json` | The send log, with the join to the needs flag |
| `06-responses-outcomes.json` | Inbound responses, extracted fields with confidence, outcome routing |
| `07-escalations.json` | The illustrative red-flag ruleset and every escalation that fired |
| `08-exception-queue.json` | Gate blocks, low-confidence extractions, easy read awaiting approval |
| `09-themes.json` | Domain taxonomy, theme definitions, and 455 observations |
| `10-findings.json` | Published and suppressed findings, with owners and governance flags |
| `11-instruments.json` | The open question, the poll, and one locked illustrative instrument |
| `12-instrument-responses.json` | Two survey waves plus the deliberate blocks |
| `13-correction-case.json` | The language-correction fan-out across five in-flight channels |
| `14-metrics.json` | Reach, fairness, representativeness, themes, outcomes, operations |
| `15-events.jsonl` | 4,131 events using the blueprint's exact event names |
| `csv/` | Flat exports for pipelines that will not read JSON (PRD R6.6.4) |

---

## 3. Why 325 patients and not 5

The demo cohort in the environment spec is five people, and it should stay five people —
they are a script, not a sample. But **five patients cannot demonstrate the three things the
product is actually sold on**: small-number suppression has nothing to suppress, theme
clustering has nothing to cluster, and a representativeness gap between language cohorts
cannot exist.

So the pack is two tiers:

- **Tier 1 — the five heroes** (`SYN-P1` to `SYN-P5`), hand-authored, unchanged from the
  environment spec. Rukhsana, Daniel, Margaret, Tomas, and Alex R. with nothing recorded.
- **Tier 2 — 320 background patients**, generated, existing only to give the aggregate views
  enough n to be real.

The console shows tier 1. The evidence view shows tier 1 and 2 together. Nobody should ever
see a tier-2 patient as an individual, and the pack gives them deliberately flat names so
that a screen which does show one looks wrong immediately.

### The one modelling decision worth arguing about

Every patient carries **two** language fields: `cohort.spoken_language` (what they actually
use) and `needs_record.language` (what the service wrote down). They disagree for about one
patient in eight, and for `SYN-P1` they disagree by design.

That split is the whole product. Measure response rates against the record and the failure
disappears, because the record is wrong or empty for exactly the people who did not answer.
Measure against spoken language and the gap appears. `14-metrics.json` measures against
spoken language and says so in a `measured_against` field, because a consumer that quietly
switches to the record language will produce a flattering number and not know why.

`SYN-P5` speaks Somali and has no record at all. That is not a flourish; it is the cold-start
problem with a face on it.

---

## 4. The things this pack is built to let you prove

Each of these is a specific thing to click on, not a claim in a deck.

**The reach join.** `05-deliveries.json` carries `need_format`, `sent_format`,
`format_matched` and `reached_in_format` on every row. `format_matched` is `null` — never
`false`, never `0` — for patients with no recorded need, and `14-metrics.json` marks those
rows `render_as: "absent"`. An empty row is the honest picture. A zero is a lie that reads
as a low score.

**Suppression holding, and crossing.** Three novel themes are seeded at exactly n=3, n=4 and
n=5 against a threshold of 5. Two publish as `suppressed`; one crosses and produces a
headline. Add one observation to `TH-CARER-EXCLUDED` and watch it become publishable.

**Causes, not scores.** `TH-ANTICOAG-RESTART` is seeded at exactly 14 observations in the
last seven days on one pathway, over a background trickle in earlier weeks, so the report
renders the PRD's own exemplar sentence: *fourteen patients this week did not understand when
to restart anticoagulants.* Not a decile.

**Novel themes the incumbents structurally cannot find.** `TH-QR-UNUSABLE` is a defect in
Relay's own large-print output. Keep it. A findings system that never indicts the product it
ships inside is not credible, and the first person to notice it is missing will be someone
who has run one before.

**The urgent-safety break.** Two `TH-WRONG-DOSE-TAKEN` observations land within 24 hours on
one pathway. That breaks the reporting cycle and escalates immediately rather than waiting.

**The lock.** `INS-VAL-01` is a self-authored placeholder carrying `validated: true`. It has
approved translations for Bengali and Urdu only. Requests to render it in Polish, or as easy
read, appear in `12-instrument-responses.json` as blocked rows with a reason code, a
substitution offer, and `recorded_as: "access_limitation"`. The gap is recorded, not papered
over — which is the difference between a safety boundary and a silent degradation.

**The poll as the cheap ask.** `INS-POLL-01` is the instrument that reaches cohorts an open
question misses, because it runs on a letter reply slip. Its answers write back to the needs
record as `provisional` and require an assertion before confirmation. A poll answer is
evidence about a preference; it is not a person telling you who they are.

**The correction fan-out.** `13-correction-case.json` holds five in-flight contacts at the
moment a language mismatch is detected: corrected in session, superseded, recalled *or*
unrecallable depending on the clock, held before dispatch, and rebooking required. The letter
row carries both answers — `resolution_at_T_plus_0h` and `resolution_at_T_plus_4h` — so the
same code returns a different result when you advance the clock.

**The re-ask that works, and the one that does not.** Wave 2 changes channel and format for
under-represented cohorts and lifts most of them substantially. The BSL cohort stays flat at
zero, deliberately. Changing channel cannot manufacture interpreter supply. PRD open question
Q8 shows up in this dataset as a flat line, and a flat line is the honest answer — leaving it
in is worth more than the uplift chart it spoils.

---

## 5. Regenerating and validating

```
python3 gen/build.py        # writes out/
python3 gen/validate.py     # 788 assertions over the generated pack
```

`validate.py` is the part worth keeping in CI. It asserts, against the generated files rather
than against intent:

- no recommend-style or Net Promoter score exists anywhere
- no `individual_risk_score` field holds a value
- cold-start cohorts render as absent, not zero
- every published count meets the suppression threshold, and suppressed cells say *suppressed*
- validated instruments are locked, never reading-level adjusted, never machine translated
- every instrument administration carries channel, format, language, rendering version and timestamp
- no gate block is auto-retried, and every exception has a named owner
- every escalation records the rule version that fired and resolves to a named human
- unowned findings are flagged as a governance failure rather than dropped
- deafblind records block video routing, and BSL records route to video
- patient-reported writes never overwrite a clinician entry
- no NHS-number-shaped string, and the organisation name is visibly synthetic

If you change the generator and a check fails, the check is probably right.

---

## 6. Known limits of the pack

- **The numbers are shaped, not simulated.** Response propensity is a generator parameter with
  cohort terms in it. It is not a model of behaviour and must not be presented as one.
- **ASR confidence is a stand-in for word error rate.** Real fairness measurement needs
  transcribed reference audio, which no fixture can supply.
- **Cohort labels assume consent this pack does not model.** PRD open question Q6 —
  whether per-cohort measurement is achievable without collecting characteristics patients
  have not agreed to share — is unresolved, and the pack sidesteps rather than answers it.
- **Free text is a placeholder.** Every transcript and open answer reads
  `[synthetic free text]`. Writing plausible patient words at volume would produce a corpus
  that looks like evidence, and someone would eventually quote it.
- **No instrument in this pack is real.** Do not substitute AHPEQS, FFT or HCAHPS wording
  into `INS-VAL-01` for a demo. The point is to test the lock, not to reproduce a licensed
  instrument.
