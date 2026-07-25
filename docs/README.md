## Relay service blueprint — consumption contract

relay-service-blueprint.v1.json is the canonical description of the patient contact lifecycle. It is data, not documentation. Services read it; nobody hand-maintains a second copy.

Validate with relay-blueprint.schema.json (JSON Schema draft 2020-12) in CI. A change that breaks the schema is a breaking change to every consumer below.

### Who consumes what

| **Consumer** | **Reads** | **Purpose** |
| --- | --- | --- |
| Blueprint renderer | stages, lanes, dividers, cells, kpis | Draws the swim-lane map |
| Channel Ladder Resolver | channels[].capabilities, channels[].mutability | Orders permitted channels and knows the lock point of each |
| Correction Orchestrator | channels[].mutability, correction_policy, language_classes, flows | Decides what can still be changed and how |
| Analytics / KPI registry | kpis, events | Event names, formulas, targets, data sources |
| Service catalogue | services, endpoints | Ownership and API surface |
| Governance / DCB0129 | clinical_safety_boundary, risks | Hazard log inputs |
| Agent or workflow spec | flows, events, endpoints | Executable step sequences |

### Contracts consumers must honour

- **kpis[].baseline_is_illustrative.** Where true, the baseline is a PRD estimate, not a measurement. Do not render it as a measured value in any report that reaches a commissioner, an auditor or a funder.
- **cells[].empty.** Means the lane genuinely has nothing at that stage, not that data is missing. Render it as absent, not as a gap to be filled.
- **clinical_safety_boundary.** Anything on the outside list is out of scope by design. A consumer that adds it is changing the regulatory classification of the platform, not adding a feature.
- **language_classes[].correction_scope.** channel_class_change means a re-render can never fix the problem. A consumer that treats a signed language as a translation target has misread the spec.

### The channel mutability model

The addition in 1.1.0. "Can this be changed?" is two separate questions, and every channel answers them differently.

**When does it lock?** mutability.lock_event plus mutability.recall_window. A letter is correctable until the print batch closes, roughly eighteen hours. Braille locks at production start. A call locks when it ends. A video session locks when the interpreter joins. SMS and email lock at dispatch, which is immediate.

**What does correction mean once it has locked?** mutability.correction_mode:

- switch_in_session — voice. The only mode where the patient never receives the wrong version at all.
- recall_then_reissue — post and braille. Pull it before the lock event, or accept a new physical send with its own cost and its own arrival lag.
- supersede — SMS, email. Nothing can be unsent, but a corrected message is cheap and immediate. The patient now holds two contacts, which is why guards.reconciliation_required exists.
- rebook_interpreter — video. A language error here is an interpreter change against constrained supply, not a rendition change.

marginal_cost is what makes the hold policy load-bearing. The cheapest correction is the one that happens before dispatch, so where language confidence is below threshold and the resolved channel is expensive, correction_policy.hold_policy holds the send and confirms on a cheap channel first.

### The two-track rule

Model-assisted language detection is enough to re-render an in-flight contact. It is not enough to overwrite the needs record.

The reason is mundane and common: a daughter answers the phone in Urdu on behalf of a mother whose recorded language is correct. One utterance is weak evidence about a person. Re-rendering is reversible; rewriting the canonical record is not, and it propagates to every future contact.

So track_a_rendition runs on detection. track_b_record writes as provisional and waits for an assertion — from the patient, a proxy, staff or an interpreter — before it is confirmed.

### Two open questions this model created

Both are in risks and neither is answerable from a spec.

**Q11.** Does a superseding contact reduce confusion or create it? Two appointment letters in two languages may be worse than one wrong letter. This needs testing with patients. The reconciliation guard is a mitigation, not evidence.

**Q12.** Who approves a high-cost reissue, and how fast can they be reached out of hours? A budget guard with no reachable approver is a send-nothing policy wearing a governance costume.

### Changelog

- **1.1.0** — channel mutability model, language classes, correction policy, correction orchestrator service, correction flow, four cross-cutting KPIs, six correction events, risks Q11 and Q12.
- **1.0.0** — contact lifecycle, eight lanes, six stages, KPI and journey lanes.
