# Design Principles — Relay

**Domain:** Multi-channel patient communications and lived experience · regulated healthcare · UK, US, AU
**Applies to:** Every surface — patient-facing renditions, staff console, clinical escalation, evidence reporting, and the demo sandbox
**Version:** v1.0 · 25 July 2026
**Companion documents:** Content Guidelines · Accessibility Guidelines · Personas · Global Requirements

**How to use these.** Each principle resolves a specific design argument that will otherwise be relitigated on every screen. When two principles conflict, the lower number wins. Principle 01 wins against everything.

---

## 01 — The record decides. Nothing else does.

Format, language, reading level and channel are resolved from the needs record at the moment of use, by every service, with no caching and no local default. A designer, an administrator or a model may not override it, and neither may a convenient fallback.

**Resolves:** whether "we couldn't produce easy read so we sent standard print" is acceptable. It is not. Fail closed and queue the exception.
**Test:** if any screen offers a control that changes the format of an outbound contact without changing the record, that control is a defect.

---

## 02 — Generation is model-based. Validation never is.

Content may be produced by a model. Whether it is allowed to leave the building is decided by rules. Dates, times, locations, dosages, quantities and named contacts are byte-identical to source or the send is blocked, logged with a reason code, and surfaced to a person.

**Resolves:** every argument about model accuracy. The accuracy argument is irrelevant if the gate is deterministic.
**Test:** the blocked-send count is visible on the operational view. If a demo cannot show the gate catching a planted failure, the demo is not showing the product.

---

## 03 — The platform routes. A named human decides.

The platform renders, delivers, captures, classifies and routes. It does not diagnose, triage, prioritise clinically, or score an individual. Severity banding exists to select a recipient, not to describe a patient.

**Resolves:** the regulatory classification of the entire platform. This is not a value statement; it is the argument that keeps the product outside UKCA Class IIa, and interface language is part of that argument.
**Test:** no screen in the product contains an individual risk score, a clinical characterisation of a symptom, or a band described as a clinical priority.

---

## 04 — Never queue without an owner.

Every escalation, exception, finding and queued item resolves to a named individual before it becomes visible. Where no owner resolves, escalate up the rota and alert the service manager. A queue visible to a group is a queue nobody owns.

**Resolves:** the most common way a patient gets missed, in this product and in every product like it.
**Test:** every list item in the product displays an owner, or is on a screen whose only action is to assign one.

---

## 05 — Format is a language question, and some languages are not formats.

BSL is a language with its own grammar, not a rendering of English. A signed-language mismatch cannot be corrected by re-rendering — the channel class itself must change. The platform never synthesises signing; it routes to a registered human and briefs them.

**Resolves:** where BSL sits in the architecture, which was wrong in the first draft and is the difference between a product the Deaf community endorses and one it rejects.
**Test:** no signing avatar exists anywhere in the product, including placeholders, loading states and demo stubs.

---

## 06 — Evidence is a join, not a number.

Reach is proven by joining the needs flag to the send log to the delivery receipt. Present the counts — flagged, sent, matched, reached — not a single percentage. A percentage that cannot be walked back to the contacts that produced it is a compliance fiction.

**Resolves:** what the product actually sells. Every incumbent produces formats; none produces evidence of who was reached.
**Test:** every number on every report is a link, and every link terminates at a source contact within consent scope.

---

## 07 — Show the empty row.

A cohort with no recorded need renders as a visible empty row. A suppressed small number is shown as suppressed. An unrecallable send is reported as unrecallable, with its cost. The product's credibility rests on displaying its own failures more prominently than its successes.

**Resolves:** the single largest ethical risk in the product — that it generates fabricated compliance evidence more efficiently than the manual process it replaces.
**Test:** open any report and find the failure before you find the achievement.

---

## 08 — The correction that costs least is the one before dispatch.

"Can this be changed?" has two answers per channel: when does it lock, and what does correction mean afterwards. Hold before you supersede; supersede before you reissue. Where confidence is low and the channel is expensive, hold and confirm cheaply first.

**Resolves:** the design of every correction interaction, and stops the product treating an unrecallable braille reissue as equivalent to a second SMS.
**Test:** every correction surface shows the lock event, the remaining window, and the marginal cost of the correction being offered.

---

## 09 — One utterance is weak evidence about a person.

Model-assisted detection is sufficient to re-render an in-flight contact. It is not sufficient to overwrite the canonical record. Re-rendering is reversible and local; rewriting the record is neither, and it propagates to every future contact. The record moves to `provisional` and waits for an assertion.

**Resolves:** the daughter-answers-the-phone problem, which is common, mundane and would otherwise corrupt records at scale.
**Test:** the UI distinguishes provisional from confirmed record state everywhere the record appears, and names what assertion is being waited for.

---

## 10 — Invisible to the sender, transformative to the recipient.

The administrator's send path gains zero steps. Everything the product does well is invisible to staff; only exceptions surface, and each is resolvable in one screen without leaving the queue. Adoption in an overloaded service is won by not existing.

**Resolves:** the tension between demonstrating capability and being deployable. Feature visibility to staff is a cost, not a benefit.
**Test:** count the clicks in the happy path before and after Relay. The number must be identical.

---

## 11 — Friction is an instrument. Aim it deliberately.

Speed is a virtue on the exception queue and a hazard on the easy read approval. Where a decision carries safety or dignity consequences, remove the bulk action, show the diff, enumerate the change, name the approver, and make routing to a qualified human a first-class blameless action.

**Resolves:** where to spend friction. Uniform speed produces rubber-stamping exactly where it is most damaging.
**Test:** no screen offers a bulk action on a rendition that requires human approval.

---

## 12 — State the process, never the prognosis.

Every acknowledgement to a patient states what will happen, who will do it and by when. It states nothing about whether their symptoms are or are not serious. Acknowledgement copy is templated and gated, not generated free-form.

**Resolves:** the single most likely path from this product to a patient safety incident.
**Test:** search every patient-facing string for a clause that could be read as reassurance. There should be none to find.

---

## 13 — Independence is the outcome. Comprehension is the means.

The measure of a successful patient contact is that the patient completed it without recruiting a family member, a support worker or an interpreter they did not choose. No inbound flow may require reading, writing, or entering a reference number where the record indicates it should not.

**Resolves:** what "accessible" means operationally, and why translation without audio is insufficient for a patient with low literacy in both languages.
**Test:** trace every inbound path for the five cohort profiles. Any path requiring a capability the profile lacks is a defect, not an edge case.

---

## 14 — The demo is the product in a different mode.

Demo mode swaps edge adapters — print, telephony, video bridge, EHR write, interpreter supply, scheduling. Nothing else changes. Every stub is labelled as a stub on the screen where it appears, synthetic data is visibly synthetic, and the sandbox meets the product's own accessibility standard.

**Resolves:** the temptation to build a separate demo, which rots, lies, and exercises code nobody ships.
**Test:** an inaccessible demo of an accessibility product is an argument against the product. It has to pass its own bar.

---

## Applying these to screen generation

| Design argument you will have | Principle that settles it |
|---|---|
| "Can we default to English if translation fails?" | 01 — no. Fail closed. |
| "How accurate does the model need to be?" | 02 — irrelevant. The gate is deterministic. |
| "Should the band be labelled 'high risk'?" | 03 — no. It labels a route, not a patient. |
| "Can escalations go to the on-call team inbox?" | 04 — no. A named person, resolved before display. |
| "Can we send Daniel a plain-English letter?" | 05 — no. It is a translation failure, not a format one. |
| "Can the dashboard show 92% compliance?" | 06 — no. Show the four counts. |
| "Should we hide the cohort with no data?" | 07 — no. That row is the most informative one. |
| "Can we just send a second letter?" | 08 — only after checking the lock event and cost. |
| "She said she speaks Urdu — update the record?" | 09 — provisional, pending assertion. |
| "Can we add an approval step to every send?" | 10 — no. Exceptions only. |
| "Can we add bulk approve to the easy read queue?" | 11 — no. Never. |
| "Can the acknowledgement be a bit warmer?" | 12 — warmer, yes. Reassuring, never. |
| "Can we ask for a booking reference on the IVR?" | 13 — not for a patient whose record says otherwise. |
| "Can we fake the video call for the demo?" | 14 — stub it, label it, never simulate signing. |
