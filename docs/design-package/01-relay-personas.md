# Relay — Persona set

**Version:** 1.0 · 25 July 2026
**Produced by:** Persona Skill v1.0 (stage 01.05)
**Source:** Constructed from `PRD-patient-comms-layer.md`, `relay-blueprint.schema.json` and the demo cohort. **Not from user research.** Every persona below is an informed hypothesis and must be tested — see §4 for the research questions that matter most.
**Consumers:** User Journey doc · UX Requirements · Content Guidelines · Accessibility Guidelines · screen generation

> ⚠️ **Standing caveat.** Four of these personas describe disabled and minority-language patients. Designing for them from a document is exactly the failure mode the product exists to correct. These personas are scaffolding for a hackathon build and a v1 pilot, not a substitute for co-design. Q9 in the PRD (Deaf community as co-designers, not end users) applies to every patient persona here.

---

## Persona index

| # | Name | Role | Type | Depth | Primary surfaces |
|---|---|---|---|---|---|
| P1 | Rukhsana Begum | Patient — Bengali speaker, low literacy in both languages | Primary | Full | Voice, SMS, letter, correction |
| P2 | Daniel Whitfield | Patient — Deaf, BSL first language | Primary | Full | Video + interpreter, SMS |
| P3 | Maureen Doyle | Patient — blind, audio and screen reader | Primary | Full | Audio, voice capture, escalation |
| P4 | Sam Okafor | Patient services administrator | Primary | Full | Console, exception queue, review queue |
| P5 | Dr Yemi Adesanya | On-call clinician receiving escalations | Primary | Full | Escalation card |
| P6 | Claire Hutton | AIS / patient experience lead — the buyer | Primary | Full | Evidence and reach view |
| P7 | Jordan Ellis | Patient — learning disability, easy read | Secondary | Condensed | Easy read, supported response |
| P8 | Nadia Farouk | Registered BSL interpreter | Secondary | Condensed | Pre-brief, session |
| P9 | Shirin Begum | Daughter and proxy for P1 | Secondary | Condensed | Voice, consent scope |
| P10 | Alex Reed | Patient — no need recorded | Secondary | Condensed | Everything, badly |
| P11 | Dr Priya Kanagaratnam | Improvement lead / researcher | Secondary | Condensed | Findings, themes |
| P12 | Marcus Bell | Trial coordinator | Tertiary (v2) | Card | Instrument builder |

---

# P1 — Rukhsana Begum

**Role:** Patient · 61 · Cataract surgery pathway, pre-operative preparation
**Product context:** Receives appointment and preparation letters; confirms attendance; reports post-op symptoms
**Persona type:** Primary — the rendering *and* correction case
**Languages:** Sylheti/Bengali first language. Limited English. **Also limited written Bengali literacy** — translation alone does not solve her problem; audio does.

### 1. Cognitive load profile

| Dimension | Profile |
|---|---|
| Context at point of use | A letter arrives while she is at home, usually alone. She recognises the NHS logo and knows it is important before she knows what it says. |
| Notification sensitivity | An unrecognised number is not answered. A recognised, previously-used number is answered immediately. First contact must therefore be a channel she already trusts. |
| Information processing style | Sequential and aural. She holds one instruction at a time. A letter containing date, time, location, fasting rules and a phone number is five instructions. |
| Time pressure | None at the point of reading; extreme at the point of realising she may have missed something. |
| Interruption tolerance | High — she will wait on a call. Low for anything requiring her to hold a reference number in memory. |
| Peak load moment | The moment she must decide whether the letter requires action *today*. This is where a missed appointment is decided, two weeks before it happens. |

**Tool implication:** The first thing any rendition must communicate is *do I need to do something, and when*. Date and action come before explanation, before letterhead, before reference numbers. Audio rendition is the default output for this needs profile, not a fallback. Never require a reference number to be spoken back.

### 2. AI literacy and trust calibration

| Dimension | Profile |
|---|---|
| Understanding of agent behaviour | Low and not the point. She does not need to understand the system; she needs to know whether she is speaking to a person. |
| Trust in an automated voice | Neutral if declared, actively hostile if discovered. Being misled once ends the channel permanently. |
| Trust in translated text | Moderate. She recognises when a translation is machine-stilted and reads it as carelessness by the hospital, not by a vendor. |
| Trust in written English | None — she will seek a family member, introducing delay and a privacy loss she did not choose. |
| Key trust risk | That she treats an automated acknowledgement as clinical reassurance. "We have your message" must never sound like "you are fine." |

**Tool implication:** Every voice contact opens by identifying itself as automated, in her language, in the first sentence, every time. Every acknowledgement states what will happen and when a human is involved. The product never characterises her symptoms.

### 3. Decision-making style under uncertainty

| Dimension | Profile |
|---|---|
| Default tendency | Defers to family. Shirin is called before the hospital is. |
| Response to ambiguity | Waits. An unclear letter produces no action, not a phone call. Silence is her default failure mode and it is invisible to the service. |
| Risk tolerance | Low. She will not guess at a fasting instruction; she will attend without following it and say nothing. |
| Response to missing information | Assumes the omission is her fault for not understanding. |
| Time pressure effect | Increases deferral, not action. |

**Tool implication:** Non-response from this profile is a signal, not an absence — PRD R6.7.1. The interface must never rely on the patient initiating contact to resolve ambiguity. Where confidence in comprehension is low, the system asks; it does not wait.

### 4. Failure modes

| Failure mode | Trigger | Design fix |
|---|---|---|
| Silent non-attendance | English PDF arrives; she cannot read it; nothing happens | Format resolution at send time, never at complaint time. Non-response event after three ladder attempts, surfaced to the service with her cohort attached. |
| Proxy drift | Shirin answers the phone; the system hears Urdu; the record is overwritten | Two-track rule. Detection re-renders the in-flight contact; the record is written **provisional** and waits for an assertion. |
| Double-contact confusion | A corrected letter arrives after the wrong one | Reconciliation guard: the superseding contact must open by naming and voiding the earlier one, in her language, before saying anything new. |
| Reference-number dead end | IVR asks her to key a booking reference | No numeric entry paths. Identity resolution by callback number plus one spoken confirmation. |

**Most critical failure mode:** Silent non-attendance. It is the one the current system already produces at scale, it is invisible in every existing dashboard, and it is the specific thing the reach report exists to make visible.

### 5. Success signals

| Signal | Design requirement |
|---|---|
| "I knew straight away it was about my eye operation and what day." | Subject and date in the first five seconds of audio, first line of any rendition. |
| "It spoke to me in Sylheti and it told me it was a machine." | Language resolution from the record; automated disclosure in-language, first sentence. |
| "I answered it myself. I did not have to ask my daughter." | No step in any inbound flow requires reading, writing or numeric entry. |
| "When it was wrong, they told me it was wrong." | Correction contact explicitly voids the superseded one. |

**Most significant:** *"I answered it myself."* Independence, not comprehension, is the outcome she values. Comprehension is instrumental. The whole product should be measured against how often a patient completes a contact without recruiting a family member.

### 6. Language and copy calibration

| Principle | Example |
|---|---|
| Action before explanation | "Your eye operation is on Tuesday 12 August. Do not eat after midnight on Monday." — not "We are writing to confirm your forthcoming procedure…" |
| Name the machine | "This is an automatic call from City Hospital." — not "Hello, thanks for picking up!" |
| One instruction per utterance | Separate audio segments per instruction, with pauses — not a paragraph read aloud. |
| Never reassure | "A nurse will call you before six o'clock today." — not "It sounds like nothing to worry about." |

---

# P2 — Daniel Whitfield

**Role:** Patient · 34 · Deaf from birth, BSL first language, English second language
**Product context:** Routine and urgent contacts; the case that proves the architecture
**Persona type:** Primary — the **routing** case, not the rendering case

> BSL is a language with its own grammar, not a format. Nothing in the rendering pipeline serves Daniel. Everything in the routing pipeline does. PRD §5.2.

### 1. Cognitive load profile

| Dimension | Profile |
|---|---|
| Context at point of use | Working; phone in hand; entirely comfortable with video calling as a primary medium, unlike most patient-engagement product assumptions. |
| Notification sensitivity | High responsiveness to text-based alerts *as alerts*. Low tolerance for text as the substance of a clinical conversation. |
| Information processing style | Visual-spatial and fluent. He is not cognitively loaded — he is linguistically excluded. Do not conflate the two. |
| Time pressure | The wait for an interpreter is the load, not the content. Booked interpreting is one to two weeks; on-demand relay is minutes. He has learned to expect the former. |
| Peak load moment | The gap between being told an interpreter is needed and knowing when one will be there. |

**Tool implication:** Never simplify English for Daniel — that is a category error and reads as condescension. Do show interpreter availability as a concrete time, not a status. "Interpreter joining, about 3 minutes" beats "Connecting…" by a wide margin.

### 2. AI literacy and trust calibration

| Dimension | Profile |
|---|---|
| Understanding of agent behaviour | High. He has watched signing avatars be proposed and withdrawn for a decade. |
| Trust in synthesised signing | **Zero, and correctly so.** Any avatar, even labelled as a placeholder, ends the relationship with the product and with the organisation deploying it. |
| Trust in written English from health services | Low — not because of comprehension alone, but because it signals the service did not check the record. |
| Trust in interpreter provision | Conditional on registration. He asks. |
| Key trust risk | That the platform's ability to route is mistaken by the *service* for an ability to supply. Routing does not create interpreters. |

**Tool implication:** Registration status is displayed, not assumed — R5.2.3. Never render a signing avatar anywhere in the product, including demo placeholders. Where supply fails, say so and offer the fallback; do not spin.

### 3. Decision-making style under uncertainty

| Dimension | Profile |
|---|---|
| Default tendency | Assertive. He will ask for what he is entitled to and escalate when refused. |
| Response to ambiguity | Requests clarification through his preferred channel and expects a same-channel answer. |
| Risk tolerance | Low for clinical content delivered in English. He will decline to proceed rather than half-understand. |
| Response to blocked provision | Complains, formally and effectively. |

**Tool implication:** Every video contact needs a stated non-video fallback that is not "we will write to you." Deferral of a clinical conversation is an outcome and must be recorded as one.

### 4. Failure modes

| Failure mode | Trigger | Design fix |
|---|---|---|
| The letter that should never have been sent | `language = BSL` treated as a translation target | `channel_class_change` correction scope. A BSL mismatch can never be fixed by re-rendering — the ladder must refuse to resolve BSL to any text channel. |
| Unbriefed interpreter | Session starts cold; clinical terms are negotiated live | Pre-brief generated and confirmed delivered before connection — R5.2.4. Interpreter joins with payload, terminology and appointment context. |
| Bandwidth exclusion | Video assumed available | Connection test before commit; ladder descent on failure, never termination. |
| Deafblind misroute | `deafblind` flag ignored | Hard block: `deafblind = true` never resolves to video — R5.2.6. |

**Most critical failure mode:** Unbriefed interpreting. Interpreter minutes are the scarce, expensive resource; the pre-brief is where the platform creates value that no incumbent creates. It is also the only part of the BSL story the platform can honestly claim to improve.

### 5. Success signals

| Signal | Design requirement |
|---|---|
| "It knew, without me telling anyone again." | BSL resolves to video + interpreter with no per-contact configuration. |
| "She already knew what the appointment was about." | Pre-brief delivered and acknowledged before connection. |
| "It told me she was registered." | Registration verified at routing time and shown. |
| "When it couldn't get one, it said so and told me when." | Honest supply failure with a concrete next step. |

**Most significant:** *"It knew, without me telling anyone again."* The recurring indignity is re-declaration. Every Deaf patient has explained their access needs to the same organisation dozens of times.

### 6. Language and copy calibration

| Principle | Example |
|---|---|
| Never simplify for a fluent adult | Standard register English in text alerts. Plain, not easy read. |
| Concrete times, not statuses | "Interpreter joining — about 3 minutes" — not "Connecting…" |
| Name the provision | "Nadia F., registered interpreter (NRCPD, verified today)" — not "Your interpreter." |
| Never say we cannot | "No registered interpreter available before 14:00. Options: 14:15 today with Nadia F., or 09:00 tomorrow." — not "No interpreters available." |

---

# P3 — Maureen Doyle

**Role:** Patient · 78 · Blind since her fifties · Post-operative follow-up after hip replacement
**Product context:** Receives audio renditions and post-op check-ins; the escalation case
**Persona type:** Primary — the **capture and escalation** case

### 1. Cognitive load profile

| Dimension | Profile |
|---|---|
| Context at point of use | At home, recovering, tired, and in a degree of pain that fluctuates. Post-surgical fog is real and under-designed-for. |
| Notification sensitivity | Very high — she answers everything. Her risk is over-contact fatigue, not under-response. |
| Information processing style | Expert screen reader user at speed; expert audio listener. Do not slow content down for her. |
| Time pressure | Low. Willing to spend eight minutes on a call if it resolves something. |
| Peak load moment | Describing a symptom she cannot see. "Is the wound red?" is an unanswerable question. |

**Tool implication:** Structured post-op questions must be answerable without sight. Any field requiring visual self-assessment must be flagged as unanswerable for this needs profile and routed to a different mode of assessment — not asked and left blank.

### 2. AI literacy and trust calibration

| Dimension | Profile |
|---|---|
| Understanding of agent behaviour | Moderate. She uses voice assistants daily and has calibrated expectations. |
| Trust in automated voice | Good, conditionally. She expects to be able to reach a person by saying so. |
| Trust in transcription | Sceptical, correctly — her accent and age band are both under-represented in ASR training data. |
| Key trust risk | That a mis-transcription of a symptom is written to her record as fact. |

**Tool implication:** Confidence-gated extraction — R6.3.2. Anything written to her record is read back in the same session, attributed as patient-reported, and correctable. Low confidence is re-asked, never written silently.

### 3. Decision-making style under uncertainty

| Dimension | Profile |
|---|---|
| Default tendency | Under-reports. A generation that does not want to be a nuisance. |
| Response to ambiguity | Minimises. "It's probably nothing" precedes most genuine escalations. |
| Risk tolerance | Dangerously high for her own symptoms. |
| Response to a direct question | Answers honestly. She will not volunteer; she will confirm. |

**Tool implication:** Structured asks outperform open asks for this profile. The red-flag lexicon must catch minimising language ("a bit warm", "only when I stand") as reliably as explicit language. This is a clinically-authored rules problem, not a model problem — R6.1.1.

### 4. Failure modes

| Failure mode | Trigger | Design fix |
|---|---|---|
| Minimised escalation | She under-describes a wound infection; the lexicon misses it | Clinically-authored rules covering minimising register; conservative banding; human agreement rate tracked as a metric. |
| ASR failure by cohort | Her speech is transcribed at materially lower accuracy | R7.3.4 — her cohort's default capture channel changes to the better-performing one. The system adapts, she does not. |
| Reassurance harm | An acknowledgement implies she is fine | R6.1.4 — the platform never characterises symptoms. Acknowledgements state process only. |
| Unanswerable visual question | "Is it red?" asked of a blind patient | Needs-aware instrument rendering: visual-assessment items are suppressed and substituted, and the substitution is recorded in administration metadata. |

**Most critical failure mode:** Reassurance harm. It is the single behaviour most likely to convert this product from low clinical risk to a patient safety incident, and it is the one an LLM will produce by default.

### 5. Success signals

| Signal | Design requirement |
|---|---|
| "It asked me the right question. I wouldn't have rung up." | Structured post-op asks with clinically-authored prompts. |
| "It repeated back what it had written down." | Read-back of every extracted field before write. |
| "A nurse rang within the hour, and she already knew." | Escalation carries transcript, fields, thread and needs record. |
| "It never told me I was fine." | No symptom characterisation anywhere. |

**Most significant:** *"It never told me I was fine."* The restraint is the feature. Everything the product declines to say is what keeps it on the right side of §9.

### 6. Language and copy calibration

| Principle | Example |
|---|---|
| Structured over open | "Is the skin around the wound warmer than the other leg?" — not "How are you feeling?" |
| Process, not prognosis | "A nurse will call you before 6pm today." — not "That doesn't sound serious." |
| Read back, don't summarise | "I've written down: warmth around the wound, since yesterday. Is that right?" |
| No visual assumptions | Never "does it look…". Always temperature, pain, movement, smell, discharge. |

---

# P4 — Sam Okafor

**Role:** Patient services administrator · Outpatient booking team · Sends 300–600 contacts a day
**Product context:** The person whose extra step this product must not become
**Persona type:** Primary — adoption depends entirely on him

### 1. Cognitive load profile

| Dimension | Profile |
|---|---|
| Context at point of use | Queue-driven, interrupted constantly, measured on throughput. Relay is one of nine systems open. |
| Notification sensitivity | Ignores anything that fires more than a few times a day without consequence. Alert fatigue is his baseline state, not a risk. |
| Information processing style | Scanning. Reads status colour and count; reads text only on exception. |
| Time pressure | Severe and continuous. |
| Peak load moment | Clearing the exception queue at the end of a shift, when the cost of a wrong decision is highest and attention is lowest. |

**Tool implication:** The happy path must be **zero additional clicks** versus his current process — PRD §3. Everything Relay does well should be invisible to Sam. Only exceptions surface, and each exception must be resolvable in one screen without leaving the queue.

### 2. AI literacy and trust calibration

| Dimension | Profile |
|---|---|
| Understanding of agent behaviour | Moderate; sceptical by disposition and by experience of previous trust rollouts. |
| Trust in generated renditions | Low initially. He assumes it will get something wrong and that he will be blamed. |
| Trust in the safety gate | High **once he has seen it block something.** A visible catch is worth more than any accuracy claim. |
| Key trust risk | Rubber-stamping the easy read review queue under time pressure — the exact failure R7.2.2 and the Learning Disability community would judge hardest. |

**Tool implication:** Surface the blocked-send count prominently — the gate's catches are the trust-building artefact, not its passes. The easy read review queue must resist speed: diff view against source, mandatory confirmation of the specific changed items, and a per-reviewer approval-rate metric visible to his manager.

### 3. Decision-making style under uncertainty

| Dimension | Profile |
|---|---|
| Default tendency | Action-first. Clears the queue. |
| Response to ambiguity | Picks the option that closes the item. |
| Risk tolerance | High for administrative items, low for anything labelled clinical — he will escalate rather than decide. |
| Peer pressure | Considerable. Team throughput is visible. |

**Tool implication:** Never offer "dismiss" as the fastest path out of an exception. The lowest-friction action must always be the correct one. Where an item genuinely cannot be resolved by an administrator, the only available actions are route-onward — no local override.

### 4. Failure modes

| Failure mode | Trigger | Design fix |
|---|---|---|
| Rubber-stamped easy read | Bulk approve available in the review queue | No bulk approve on easy read. One item, one decision, diff shown. |
| Exception queue abandonment | Queue exceeds ~20 items and stops being cleared | Queue is capped and aged; items older than the SLA escalate to a named supervisor rather than accumulating. |
| Silent fallback acceptance | A send descends the ladder unnoticed and he assumes it arrived | Ladder descent is an event, visible in the thread and counted in the reach report. |
| Wrong-format send during outage | Render service unavailable; the default English PDF goes out | Fail closed. No send occurs in the wrong format; the item queues as an exception with a stated reason. |

**Most critical failure mode:** Silent fallback acceptance. It reproduces the exact defect the product exists to fix, while generating compliance evidence that says otherwise. Fabricated evidence is worse than no evidence.

### 5. Success signals

| Signal | Design requirement |
|---|---|
| "I send letters the same way I did last week." | No new step in the send path. |
| "It stopped one going out with the wrong time." | Gate blocks are visible, attributed and counted. |
| "I know exactly which eleven need me." | Exception queue with count, reason code and single-screen resolution. |
| "I've never had to explain it to my manager." | Every automated action is attributable and defensible in the audit trail. |

**Most significant:** *"I send letters the same way I did last week."* Adoption in an NHS administrative team is won by not existing.

### 6. Language and copy calibration

| Principle | Example |
|---|---|
| Reason codes, not apologies | "Blocked — appointment time changed during rendering (GATE-DATE-01)." — not "Something went wrong." |
| Count then detail | "11 need you — 6 easy read approvals, 3 blocked sends, 2 low-confidence extractions." |
| Name the next owner | "Route to Clinical Safety Officer" — not "Escalate." |
| Never celebrate | "412 sent, 401 in recorded format." — not "Great work today!" |

---

# P5 — Dr Yemi Adesanya

**Role:** Registrar, on-call rota · Receives Outcome 1 escalations
**Product context:** Two to fifteen escalations per shift, alongside everything else
**Persona type:** Primary — the highest-consequence, lowest-tolerance user

### 1. Cognitive load profile

| Dimension | Profile |
|---|---|
| Context at point of use | On a ward, on a phone, mid-task, often at 03:00. |
| Notification sensitivity | Extremely high stakes, extremely low patience. A false positive rate above roughly one in five and she stops reading the detail. |
| Information processing style | Triage-first: who, what, how bad, how long has it been waiting. In that order, in under five seconds. |
| Time pressure | Absolute. Fifteen-minute acknowledgement target — R6.1.3. |
| Peak load moment | Deciding whether *this* escalation displaces what she is currently doing. |

**Tool implication:** The escalation card is the single highest-stakes screen in the product. Band, age, patient, one-line reason, and the acknowledgement action must all be legible on a locked phone screen without scrolling. Everything else is drill-down.

### 2. AI literacy and trust calibration

| Dimension | Profile |
|---|---|
| Understanding of agent behaviour | Good, and professionally sceptical. |
| Trust in the band | Conditional entirely on it being rule-based. She will ask, and the answer must be visible in the UI, not in a datasheet. |
| Trust in transcripts | Moderate; wants the original utterance, not a summary. |
| Key trust risk | That a model-generated summary is read as clinical assessment — the exact boundary in PRD §9. |

**Tool implication:** Show which rule version fired, by name, on the card — R6.1.2. Show the verbatim patient utterance above any extracted field. Never present a model summary in the primary decision area; if it appears at all, it is drill-down, labelled, and visually subordinate.

### 3. Decision-making style under uncertainty

| Dimension | Profile |
|---|---|
| Default tendency | Errs toward contact. She would rather ring a patient unnecessarily than not. |
| Response to ambiguity | Wants the raw material fast; makes her own judgement. |
| Risk tolerance | Low for missed deterioration, high for her own time. |
| Response to a queue with no owner | Assumes someone else has it. This is how patients get missed. |

**Tool implication:** **Never queue without an owner** — PRD §6.1. Ownership is resolved before the escalation is visible, and the card names the owner. Unacknowledged escalations escalate up the rota automatically and alert the service manager.

### 4. Failure modes

| Failure mode | Trigger | Design fix |
|---|---|---|
| Alert fatigue | Over-banding by conservative rules | Human agreement rate with assigned band tracked as a first-class metric (≥ 80% target); rule versions are change-controlled by the Clinical Safety Officer. |
| Ownership diffusion | Escalation visible to a group | Named individual on the card, rota-resolved, with an acknowledgement clock. |
| Context starvation | Card links out to four systems | Full context inline: transcript, fields, thread history, needs record — including what language to call back in (R6.4.1). |
| Boundary creep | A severity band starts being used as a triage decision | Band is labelled as a routing band, never a clinical priority. This is the Q4 regulatory risk expressed as an interface decision. |

**Most critical failure mode:** Boundary creep. It is the failure that reclassifies the whole platform as a medical device. The interface language is part of the regulatory argument, not a description of it.

### 5. Success signals

| Signal | Design requirement |
|---|---|
| "I knew in four seconds whether to move." | Band, age, one-line reason above the fold, no scroll. |
| "I could see exactly why it fired." | Named rule version on the card. |
| "I heard what she actually said." | Verbatim utterance, playable audio, above extracted fields. |
| "It's mine, and it says so." | Named owner, acknowledgement clock, auto-escalation on breach. |

**Most significant:** *"I could see exactly why it fired."* Determinism is only a safety property if it is visible. An auditable rule the clinician cannot see is indistinguishable from a model.

### 6. Language and copy calibration

| Principle | Example |
|---|---|
| Routing language, never clinical | "Band 1 — route to on-call within 15 minutes." — not "High risk patient." |
| Rule attribution inline | "Fired: post-op-wound v3.2, rule 14 (warmth + duration ≥ 24h)." |
| Verbatim before extraction | "'It's a bit warm, only when I stand up.'" then the parsed fields. |
| Named accountability | "Owner: Dr Y. Adesanya · acknowledged 02:14 · 3 min" |

---

# P6 — Claire Hutton

**Role:** Head of Patient Experience and AIS lead · Accountable for annual compliance publication
**Product context:** The buyer. Signs the business case, faces the CQC, owns the number.
**Persona type:** Primary — commercially decisive

### 1. Cognitive load profile

| Dimension | Profile |
|---|---|
| Context at point of use | Preparing board papers, CQC evidence packs, or answering a complaint. Always assembling an argument for someone else. |
| Notification sensitivity | Low volume, high consequence. She wants monthly, not real-time — except for a fairness disparity alert. |
| Information processing style | Top-down. Headline number, then cohort breakdown, then the underlying contacts. She will drill all the way to a single utterance if challenged. |
| Time pressure | Deadline-shaped: March 2027 annual publication, CQC assessment windows, board cycles. |
| Peak load moment | Being asked "how do you know?" in a room where she cannot check. |

**Tool implication:** Every number must be walkable back to its evidence in-session. The evidence trail is the product she is buying — the renditions are how it gets generated. Design the report as an argument with citations, not a dashboard.

### 2. AI literacy and trust calibration

| Dimension | Profile |
|---|---|
| Understanding of agent behaviour | Moderate; her concern is defensibility, not mechanism. |
| Trust in generated content | Low without a governance story. High once she can name the Clinical Safety Officer and see the hazard log. |
| Trust in reported numbers | The critical dependency. A single number she cannot defend costs her personally. |
| Key trust risk | Presenting an illustrative baseline to a regulator as a measurement. |

**Tool implication:** `baseline_is_illustrative` must be read by the UI and rendered as an on-screen label — never left to whoever builds the slide. This is a schema contract, not a styling choice. Exports carry the label into the exported artefact.

### 3. Decision-making style under uncertainty

| Dimension | Profile |
|---|---|
| Default tendency | Deliberate; seeks precedent and named accountability. |
| Response to ambiguity | Escalates to information governance or clinical safety rather than deciding alone. |
| Risk tolerance | Very low for anything with a regulatory surface. |
| Response to a bad number | Wants the cause, not the score. Would rather see 66% with a reason than 92% she cannot explain. |

**Tool implication:** R6.5.1 is a content rule with teeth — reports name causes, not scores. "Fourteen patients this week did not understand when to restart anticoagulants" is the unit of output. No NPS, no composite index, no recommend-style score anywhere in the product.

### 4. Failure modes

| Failure mode | Trigger | Design fix |
|---|---|---|
| Fabricated compliance | Format-match reported from the flag, not the send log | The reach number is a **join** and must be visibly presented as one: flagged, sent, matched, reached — four counts, not one percentage. |
| Ownerless findings | Themes surfaced with no assigned owner | R6.5.3 — findings without an owner are reported as a governance failure, on the same screen, in the same list. |
| Small-number disclosure | Cohort report identifies an individual | Suppression applied before render and visibly indicated, not silently blanked. |
| Fairness theatre | Fairness metrics shown in a separate tab nobody opens | R7.3.5 — fairness metrics appear in the same report as reach metrics. Not a tab. |

**Most critical failure mode:** Fabricated compliance. It is the failure that turns the product into the thing it was built to replace, and it is the easiest one to build by accident.

### 5. Success signals

| Signal | Design requirement |
|---|---|
| "I can show the CQC how I know." | Every number drills to source contacts, within consent scope. |
| "It told me where we're failing, by cohort." | Disaggregation is the default view, not a filter. |
| "The empty row was the useful one." | Cohorts with no recorded need render visibly empty rather than being excluded. |
| "Every finding has a name and a date against it." | Owner and date mandatory on every finding. |

**Most significant:** *"I can show the CQC how I know."* She is not buying communication. She is buying evidence.

### 6. Language and copy calibration

| Principle | Example |
|---|---|
| Causes, not scores | "14 patients did not understand when to restart anticoagulants." — never "Communication score: 3rd decile." |
| Show the join | "1,204 flagged · 1,204 sent · 1,061 matched · 946 reached in format." |
| Label the illustrative | "Baseline illustrative — not a measured value." Rendered from the flag, always. |
| Name the owner | "Owner: Anticoagulation Service lead · due 12 Aug" — never "Action required." |

---

## Condensed personas

### P7 — Jordan Ellis · Patient, mild learning disability, 27
Easy read is a craft with its own standards and a community that will judge unaided LLM output harshly. Jordan reads easy read fluently and reads standard NHS correspondence not at all. He is supported by a paid support worker two days a week; the other five he manages alone and prefers to.
**Cognitive:** one idea per page, one image per idea, no metaphor, no conditionals. Peak load: any sentence containing "unless" or "if".
**Trust:** does not distinguish automated from human and should not have to; the disclosure exists for other reasons.
**Decision style:** literal compliance. If the letter says do not eat, he does not drink either. **Design fix:** state inclusions explicitly, never rely on inference.
**Critical failure mode:** AI-drafted easy read sent without human approval. R7.2 — easy read is **always** human-reviewed before send, no exception, no bulk approve.
**Success signal:** *"I did it on my own."*
**Copy:** short sentences, active voice, one instruction per sentence, no idiom, familiar words, images that carry meaning rather than decorate. UKAAF standards apply — Q3 in the PRD is unresolved and remains a gating risk.

### P8 — Nadia Farouk · Registered BSL interpreter (NRCPD)
The most overlooked user in the system and the one the product most measurably helps.
**Cognitive:** arrives cold to most assignments. Peak load is the first ninety seconds, guessing the domain from context while already interpreting.
**Trust:** high in a pre-brief that is accurate, zero after one that was wrong. An incorrect terminology list is worse than none.
**Decision style:** will decline an assignment she is not competent for — a professional obligation, and the system must make declining cheap and fast rather than penalising it.
**Critical failure mode:** pre-brief treated as optional under time pressure. Delivery *and acknowledgement* of the pre-brief is a precondition of connection, not a nicety.
**Success signal:** *"I knew the terminology before I joined."*
**Copy:** clinical terminology list, appointment context, payload content, patient's stated preferences. No patient clinical history beyond what the contact requires — minimum necessary, always.

### P9 — Shirin Begum · Daughter and proxy, 33
The reason the two-track rule exists. She answers her mother's phone, speaks Urdu, and is the person who will discover a wrong-language letter.
**Critical failure mode:** her utterance overwrites her mother's needs record. Detection re-renders (Track A); the record writes provisional and waits for an assertion (Track B).
**Design requirement:** proxy scope is explicit, expiring and visible to both parties. Shirin must be able to see exactly what she is and is not permitted to receive, and Rukhsana must be able to withdraw it in one step, by voice.
**Success signal:** *"I helped without taking over."*

### P10 — Alex Reed · Patient, no need recorded, 44
The cold-start persona and the honest one. Most patients look like Alex, which is why Q1 is the highest-impact open question in the PRD.
**Design requirement:** the reach report renders Alex's cohort **visibly empty** rather than excluding it. An empty row is the truthful representation of "we do not know", and hiding it is the fabrication risk in miniature.
**Success signal:** *"It asked me once, and then it knew."* Capture-to-record is the loop that closes the cold start — PRD §14.2.2.

### P11 — Dr Priya Kanagaratnam · Improvement lead
Wants themes attributed to pathways with an evidence trail; distrusts anything resembling a satisfaction score. Critical failure mode: theme clusters that are actually shared vocabulary in a patient community (Q5). Design fix: cluster provenance is inspectable — show the underlying utterances, always, within consent scope.

### P12 — Marcus Bell · Trial coordinator (v2)
One instrument, all channels, comparable data. Critical requirement: validated instruments are locked, render verbatim, and use approved translations only — R6.6.1, R6.6.2. Every response records the exact rendering administered so administration effects are analysable. Do not build this before v2, and do not put a licensed instrument in a demo.

---

## Cross-persona comparison

**Shared surfaces:** the thread (patients + Sam + Yemi), the needs record (all staff), the evidence view (Claire + Priya), the escalation card (Yemi + Sam's queue).

| Dimension | Rukhsana (P1) | Daniel (P2) | Sam (P4) | Yemi (P5) | Claire (P6) |
|---|---|---|---|---|---|
| Cognitive load at entry | High, aural | Low cognitively, high linguistically | Severe, fragmented | Extreme, momentary | Moderate, deadline-shaped |
| AI trust | Neutral if declared | Zero for synthesis | Low until gate visibly catches | Conditional on determinism | Conditional on governance |
| Decision style | Defers, waits | Assertive, escalates | Action-first, clears | Errs toward contact | Deliberate, seeks precedent |
| Primary failure mode | Silent non-attendance | Unbriefed interpreting | Silent fallback acceptance | Alert fatigue → boundary creep | Fabricated compliance |
| Success feeling | Independence | Not re-declaring | Invisibility | Certainty in 4 seconds | Defensibility |
| Copy register | Simple, aural, in-language | Standard English, concrete times | Reason codes, counts | Routing language, verbatim | Causes, joins, labels |
| Information density | Minimal, sequential | Standard | Scannable, count-led | Minimal then deep | Layered, drillable |

### Tensions on shared surfaces

**1. The thread — Sam's density vs Rukhsana's.** Sam needs the full history at a glance; Rukhsana needs one thing at a time. *Resolution:* one thread object, two renderings, driven by the needs record. The patient view is not a simplified staff view — it is generated from the same payloads through the same rendering pipeline the outbound contacts use. If the patient thread view cannot be produced by the render engine, the render engine is incomplete.

**2. The escalation card — Yemi's speed vs Claire's auditability.** Yemi needs four fields; Claire needs every field forever. *Resolution:* the card is the decision surface, the audit entry is the record. Design them separately — Design Principle 07 in the verification-tool set applies directly: explainability and auditability are not the same thing and must not share a surface.

**3. Easy read approval — Sam's throughput vs Jordan's safety.** Sam is measured on clearing queues; Jordan's letter must not be rubber-stamped. *Resolution:* friction is intentional and asymmetric. No bulk approve, diff view mandatory, per-reviewer approval rate visible. This will make Sam slower and that is the correct trade. **Flag for the consultant:** this needs an operational agreement with the service before pilot, or it will be circumvented.

**4. Correction — Rukhsana's clarity vs the service's cost.** A superseding letter may confuse more than the original error (Q11). *Resolution:* unresolved from a spec. The reconciliation guard is a mitigation, not evidence. Needs patient testing before v1.

### Priority list

**Critical — the product fails without these**
- Escalation card legible in four seconds with named owner and named rule version — P5, R6.1.2
- No symptom characterisation anywhere in any patient-facing output — P3, R6.1.4
- Easy read always human-approved, no bulk action — P7, R7.2
- No signing avatar anywhere, including placeholders — P2, PRD §5.2
- Reach reported as a visible join, illustrative baselines labelled from the flag — P6

**High — significantly weakened without these**
- Zero added steps in Sam's send path — P4
- Two-track rule visible in the UI: provisional vs confirmed record state — P9
- Pre-brief acknowledged before interpreter connection — P8
- Read-back of extracted fields before write — P3
- Fairness metrics in the same report as reach metrics — P6, R7.3.5

**Important — strengthens the product story**
- Empty cohort rows rendered, never hidden — P10
- Concrete interpreter times rather than statuses — P2
- Ladder descent visible as an event in the thread — P4

### Open research questions

- **Does a superseding contact reduce or create confusion?** (Q11) — blocks the correction UX. Test with patients before v1, not after.
- **Will the Learning Disability community accept AI-drafted easy read at all, even as draft-for-approval?** (Q3) — blocks P7's entire journey. Reputational, not just functional.
- **Is the Deaf community engaged as co-designer?** (Q9) — blocks P2 and P8. Nothing in this document should be built for Daniel without Deaf leadership.
- **What false-positive rate does Yemi actually tolerate before she stops reading?** — determines the banding threshold, which is a clinical safety parameter, not a UX one.
- **Can per-cohort fairness be measured without holding characteristics patients did not consent to share?** (Q6) — the fairness claim depends on data the platform may not be entitled to hold.
