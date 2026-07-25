# Content Guidelines — Relay

**Version:** 1.0 · 25 July 2026
**Produced by:** Content Design Skill v1.0, configured for Relay
**Load order:** Accessibility Guidelines → Design Principles → this file
**Precedence:** Accessibility always wins. Where this file conflicts with Design Principles, surface the conflict — never resolve it silently.
**Applies to:** every string in the product — patient renditions, voice scripts, staff console, escalation cards, error states, exports, and the demo sandbox.

**Regulatory inputs:** NHS Accessible Information Standard (DAPB1605) · GOV.UK content design and NHS digital service manual conventions · UK GDPR and the Data Protection Act 2018 · HIPAA (US) · Section 1557 and ADA language-access obligations · TCPA (US outbound) · Australian NSQHS Partnering with Consumers.

> **Verification flag.** Regulatory positions cited here are carried from the PRD and were checked in July 2026. Verify against the primary instrument before any figure or obligation is used in a procurement, funding or compliance context.

---

## Section 1 — Two audiences, one system

Relay generates content for two fundamentally different readers, and most content failures come from applying one register to the other.

| | **Patient-facing** | **Staff-facing** |
|---|---|---|
| Reader | A person receiving health information, often under stress, often not in their first language | A professional under time pressure, in a queue |
| Register | Plain, warm, direct, in-language, in-format | Precise, count-led, reason-coded, unemotional |
| Reading level target | Resolved from the needs record; default Grade 9 or lower | Domain terminology permitted |
| Failure cost | Missed care | Missed exception |
| Governing convention | GDS / NHS service manual plain English | Enterprise operational clarity |
| Generated? | Yes, through the rendition engine, gated | No — staff copy is authored, not generated |

**Rule C-01.** Staff-facing copy is authored by humans and versioned. Only patient-facing renditions pass through the generative pipeline. A staff error message is never model-generated at runtime.

**Rule C-02.** The patient thread view is produced by the same rendition engine as outbound contacts. It is not a simplified staff view. If the engine cannot render it, it is not shippable.

---

## Section 2 — Content hierarchy

Identify the tier before writing anything.

**Tier 1 — Decision content.** Escalation cards, gate decisions, risk acceptance, reach reports read for a compliance decision. Maximum clarity, minimum words, no ambiguity, every claim traceable to a source contact.

**Tier 2 — Operational content.** Exception queue items, review prompts, handoff notifications, needs record panels. Action-first, role-specific, plain.

**Tier 3 — Reference content.** Audit entries, evidence trails, help, onboarding, method notes on reports. Informative not instructional, scannable, layered.

**Tier 4 — System content.** Loading, empty, error, integration status, agent execution updates. Honest, specific, non-technical, always says what to do next.

**Tier 0 — Patient content.** Unique to this product and outranked only by the Accessibility Guidelines. Everything a patient receives or hears. Rules in Section 4.

---

## Section 3 — Voice

**Voice, constant across every surface:** a senior colleague who is careful with facts and unafraid of bad news. Precise without being cold, direct without being blunt, calm under pressure. It does not perform enthusiasm. It does not hedge. It says what it means and names who is responsible.

Voice attributes: **Precise · Direct · Calm · Accountable · Honest**
Voice is never: casual, enthusiastic, congratulatory, evasive, over-qualified, bureaucratic, passive, alarmist, or reassuring about a symptom.

**Tone by context**

| Context | Tone |
|---|---|
| Patient information (inform) | Warm, plain, immediate — action before explanation |
| Patient acknowledgement after a symptom report | Steady, procedural, never consoling |
| Emergency instruction | Imperative, unambiguous, first, before anything else |
| Escalation card (clinician) | Neutral, clinical, routing language only |
| Exception queue (admin) | Factual, reason-coded, non-blaming |
| Reach and evidence report | Measured, disaggregated, self-critical |
| Interpreter pre-brief | Professional peer-to-peer, minimum necessary |
| Error states | Direct, names the component, gives one action |
| Successful outcomes | Confirmatory, never celebratory |

**Anti-patterns — never generate, on any surface**

- "Everything looks good!" — vague, unverifiable
- "Unfortunately, an error has occurred." — apologetic and content-free
- "Please wait while we process your request." — passive, says nothing
- "Something went wrong." — meaningless
- "You're all set!" / "Great!" / "Awesome!" — performative
- "This action cannot be undone." — incomplete; always state the action and its consequence
- "That doesn't sound serious." — **prohibited by CR-03. Build blocker.**
- "Don't worry." — same. Any variant. Any language.
- "Your feedback matters to us." — the product measures causes, not sentiment

---

## Section 4 — Patient content rules (Tier 0)

These are the rules with clinical and legal consequences.

**PC1 — Action before explanation.** Every rendition opens with the subject and the required action, then the date, then the detail. Never with letterhead, salutation or "We are writing to confirm…".
> "Your eye operation is on Tuesday 12 August at 7:30am. Do not eat after midnight on Monday."

**PC2 — One instruction per sentence.** In audio, one instruction per segment with a pause between. A paragraph read aloud is not an audio rendition.

**PC3 — The invariants are byte-identical.** Dates, times, locations, dosages, quantities, named contacts and phone numbers pass through unchanged in every rendition and every language. Rewording around them is permitted; changing them blocks the send.

**PC4 — Never characterise a symptom.** The product states process, never prognosis. Permitted: who will do what, by when, and what to do meanwhile. Prohibited: any evaluation of severity, seriousness, likelihood or normality.
> Use: "A nurse will call you before 6pm today. If it gets worse before then, call 999."
> Never: "This is probably normal after surgery."

**PC5 — Emergency instruction comes first.** If emergency language appears on any channel, emergency service instructions are returned immediately, before classification, routing, acknowledgement or anything else — R6.1.5.

**PC6 — Declare the machine.** Every automated voice contact identifies itself as automated in its first sentence, in the patient's language, every time. Not on first contact only. Every time.

**PC7 — Offer the human.** Every automated interaction states, in-language, how to reach a person, and honours the request without requiring the patient to complete the flow first.

**PC8 — Void before you correct.** A superseding contact names and voids the earlier one before conveying anything new, and identifies it by date and subject.
> "The letter you received on Tuesday about your eye operation was wrong. Please ignore it. Here is the correct information."

**PC9 — No numeric entry, no reference numbers** where the needs record indicates the patient cannot use them. Identify by callback number plus one spoken confirmation.

**PC10 — Never simplify for a fluent adult.** Reading level is resolved from the record. Simplifying English for a Deaf BSL user, or for anyone whose record does not request it, is condescension and will be read as such.

**PC11 — Concrete times, not statuses.** "Interpreter joining — about 3 minutes." "Next available 14:15 today, Nadia F." Never "Connecting…", "Please hold", or "Unavailable".

**PC12 — Read back before you write.** Anything extracted from a patient's words is read back in the same session before it is written to a record, attributed as patient-reported.
> "I've written down: warmth around the wound, since yesterday. Is that right?"

**PC13 — No score, no rating, no sentiment.** No NPS, no recommend question, no star rating, no satisfaction scale anywhere in the product — CR-07. The unit of feedback is what happened, in the patient's words.

**PC14 — Name the redirect fully.** A redirect states the service, the contact method and the opening hours, in plain language, in the patient's format. Never a bare signpost.

**PC15 — Easy read.** Short sentences. Active voice. One idea per page. Familiar words. No idiom, no metaphor, no conditionals where avoidable. Images carry meaning rather than decorate. Inclusions stated explicitly — a literal reader who is told not to eat may also stop drinking. **All easy read is human-approved before send, without exception.**

---

## Section 5 — Data, privacy and consent language

Content is where data protection becomes visible to a person. These rules apply in every jurisdiction; the strictest applies where they differ.

**DP1 — Say what you hold, in the sentence where you use it.** When a call is recorded, say so before recording. When a transcript is retained, say for how long. Never bury this in a privacy policy the patient cannot read.

**DP2 — Consent is scoped and named.** Never ask for consent to "communications". Ask for consent to a purpose: appointment contact, post-operative follow-up, research participation. Research consent is a separate scope from care consent — R6.6.5.

**DP3 — Withdrawal is one step and is honoured immediately.** The copy that offers withdrawal must be as prominent as the copy that requested consent, available on every channel the patient uses, and must not require completing a flow first. US outbound revocation is immediate under TCPA — there is no processing window to describe.

**DP4 — Proxy scope is visible to both parties.** State exactly what the proxy can receive and for how long, to the proxy and to the patient. The patient can revoke in one step, by voice, without explanation.

**DP5 — Minimum necessary.** Interpreter pre-briefs, callbacks and redirects carry what the contact requires and nothing more. Never a clinical history where an appointment context suffices. This is a HIPAA minimum-necessary obligation and a UK data-minimisation one, and it is also just correct.

**DP6 — Attribute patient-reported data, always.** Anything written from a patient's words is visibly labelled as patient-reported with its source channel and timestamp, and is never presented as clinician-entered.

**DP7 — Never expose identifiers in a URL, a subject line, or an SMS preview.** No name plus condition, no appointment reason on a lock screen, no NHS number in a query string.

**DP8 — Suppression is stated, not silent.** "Suppressed — fewer than five patients" is the copy. A blank cell is a bug.

**DP9 — Synthetic data is labelled synthetic.** In every demo, sandbox and screenshot. No plausible NHS number, no real organisation, no licensed instrument — FR-141.

---

## Section 6 — Staff decision content (Tier 1)

**DC1 — Escalation card field order is fixed:** band · time waiting · patient · one-line reason · named owner · acknowledge. In that order, above the fold, on a phone, without scrolling.

**DC2 — Routing language only.** "Band 1 — route to on-call within 15 minutes." Never "High risk patient", "Urgent case", "Deteriorating".

**DC3 — Name the rule that fired.**
> "Fired: post-op-wound v3.2, rule 14 (warmth + duration ≥ 24h)"

Determinism is only a safety property if it is visible.

**DC4 — Verbatim before extraction.** The patient's own words appear above any parsed field, playable where audio exists.

**DC5 — Actions describe the action and its consequence.** "Acknowledge and take ownership", "Reassign to on-call registrar", "Route to easy read author". Never single words. Never "Submit".

**DC6 — Legends inline on first appearance** in a session, not tooltip-only. Band meanings, RAG states, confidence bands.

---

## Section 7 — Staff operational content (Tier 2)

**OC1 — Count then detail.**
> "11 need you — 6 easy read approvals, 3 blocked sends, 2 low-confidence extractions."

**OC2 — Reason codes on every exception.**
> "Blocked — appointment time changed during rendering (GATE-DATE-01)"

Never a generic failure string. A block a person cannot explain is a block they will stop reading.

**OC3 — Action-first phrasing.** "Review the changed items before approving." Not "Before approving, there are changed items to review."

**OC4 — Handoffs name sender, receiver and task.** "Render service: easy read draft ready for Sub-editor review — 3 items." Never "Awaiting review."

**OC5 — Ladder descent is an event with copy.** "SMS failed (no route) → letter queued for tonight's batch." Not a silent status change.

**OC6 — Never offer dismiss as the fastest exit.** The lowest-friction action is always the correct one.

---

## Section 8 — Reference and evidence content (Tier 3)

**RC1 — Audit entry structure, every field required:**
`[Timestamp with timezone] | [Actor: role, name or service] | [Action] | [Object] | [Outcome]`
> `14:32 BST | Render service | Generated | Easy read draft, payload P-4471 | Awaiting human approval`

**RC2 — Reports name causes, not scores.**
> "Fourteen patients this week did not understand when to restart anticoagulants."
> Never: "Communication score in the third decile."

**RC3 — Reach is expressed as a join, in four counts.**
> "1,204 flagged · 1,204 sent · 1,061 matched · 946 reached in format"

**RC4 — Illustrative baselines are labelled from the flag.** The UI reads `baseline_is_illustrative` and renders "Baseline illustrative — not a measured value". The label survives export into PDF, CSV and any slide generated from the data. Never left to whoever builds the deck.

**RC5 — Findings carry an owner and a date, or are listed as a governance failure** on the same screen, in the same list.

**RC6 — Canonical terminology.** Use exactly these terms across the product:

| Use | Not |
|---|---|
| Needs record | Preferences / profile / flags |
| Rendition | Version / variant / format output |
| Safety gate | Validation / QA check |
| Channel ladder | Fallback chain / waterfall |
| Outcome | Disposition / resolution type |
| Non-response | No reply / failed contact |
| Reached in format | Delivered |
| Finding | Insight / issue |
| Provisional | Unconfirmed / pending |
| Pre-brief | Briefing pack / context |
| Registered interpreter | Interpreter (alone) |
| Patient-reported | Self-reported / user-entered |
| Band | Priority / severity / risk level |

---

## Section 9 — System content (Tier 4)

**SC1 — Loading names what is loading, with step progress where multi-step.**
> "Step 2 of 5 — checking dates and dosages survived rendering…"
> Never "Loading…"

**SC2 — Empty states explain why the state is empty and what it means.**
> "No blocked sends today — 412 renditions passed the gate."
> "No recorded need for this cohort. This is not zero patients; it is zero information."

**SC3 — Errors: what failed, what it affects, what to do.**
> "Interpreter registry unavailable — BSL routing cannot verify registration. Book through the interpreting service directly, or retry in Settings › Integrations."

**SC4 — Integration status names the integration and its impact.**
> "Print partner: connected · last batch 18:00"
> "Scheduling: stale — last synced 6 hours ago" with an inline reconnect action.
> Never "Integration error."

**SC5 — Execution updates describe the work.**
> "Rendering easy read draft from payload P-4471…"
> "Verifying interpreter registration with NRCPD…"

**SC6 — Confirmations are factual.**
> "412 sent · 401 in recorded format · 11 exceptions."
> Never "Success!"

---

## Section 10 — Multilingual and rendition content rules

**ML1 — Translation is glossary-constrained.** Clinical and service terminology comes from a maintained glossary, not from free translation.

**ML2 — Validated instruments use approved translations only.** Never machine translation — R6.6.2. Any rewriting attempt is blocked and logged.

**ML3 — Machine translation is labelled where it is used**, in the target language, and never applied to clinical content.

**ML4 — Reading-level adjustment applies to non-validated administrative content only.** Clinical content is blocked from generative rewriting in v1 — R7.2.2.

**ML5 — Audio is authored for the ear.** Segmented, paced, one instruction per segment, no reading of reference numbers, no reading of URLs. It is not text-to-speech applied to a letter.

**ML6 — Right-to-left and script support is a layout requirement, not a font substitution.** Numerals, dates and phone numbers must remain unambiguous in every script.

**ML7 — Every rendition records what was administered** — format, language, model version, validation result — so that administration effects are analysable later.

---

## Section 11 — Anti-patterns table

| Anti-pattern | Never | Always |
|---|---|---|
| Reassurance | "That doesn't sound serious." | "A nurse will call before 6pm today." |
| Sentiment measurement | "How likely are you to recommend…" | "What happened, in your words." |
| Passive outcomes | "The escalation has been acknowledged." | "Dr Y. Adesanya acknowledged at 02:14." |
| Unattributed findings | "An issue was found." | "Anticoagulation pathway — 14 patients did not understand restart timing." |
| Generic errors | "An error occurred." | Follow SC3. |
| Hidden failure | Clean green status after a ladder descent | "SMS failed → letter queued." |
| Single-number compliance | "92% AIS compliant" | The four-count join. |
| Celebrating neutral outcomes | "Great work — all sent!" | "412 sent · 401 in recorded format." |
| Status words for scarce supply | "Interpreter unavailable" | "Next available 14:15 today, Nadia F." |
| Orphaned acronyms | AIS, BSL, DNA, PROM without definition on first use per view | Spell out on first use per view |
| Clinical framing of a routing band | "High risk patient" | "Band 1 — route to on-call within 15 minutes." |
| Silent suppression | Blank cell | "Suppressed — fewer than five patients." |

---

## Content generation checklist

Before any string ships:

- [ ] Audience identified — patient (Tier 0) or staff (Tiers 1–4)
- [ ] Tier rules applied
- [ ] Voice attributes present: precise, direct, calm, accountable, honest
- [ ] No prohibited reassurance, prognosis or symptom characterisation anywhere
- [ ] Invariants byte-identical to source
- [ ] Automated disclosure present on every voice contact
- [ ] Route to a human offered and honourable at any point
- [ ] Canonical terminology used (Section 8 RC6)
- [ ] Reason code present on every exception and block
- [ ] Named owner present on every escalation, finding and queue item
- [ ] Illustrative baselines labelled from the flag, including in exports
- [ ] Consent, retention and proxy scope stated at the point of use
- [ ] Accessibility Guidelines satisfied — they outrank this file
