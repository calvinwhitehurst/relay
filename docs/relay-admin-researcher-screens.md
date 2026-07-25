# Relay — admin review and researcher flow screens

**Purpose:** the two workspaces not yet specified — an administrator reviewing data, and a
researcher designing an instrument that goes out in every format at once.
**Version:** 1.0 · 25 July 2026
**Platform:** Next.js on Vercel
**Companion to:** `relay-demo-environment-walkthrough.md`, `relay-design-system.md`,
`relay-service-blueprint.v1.json`

---

## 1. Vercel: one trap, and four things it makes easier

### The trap

**Next.js caches aggressively by default. The needs record must never be cached.**

Our own consumption contract says every service reads the needs record and nothing caches it,
because a stale communication preference is the exact failure the product exists to prevent.
The App Router's default behaviour is the opposite: fetches are cached, route segments are
statically rendered where they can be, and a full route cache will happily serve a patient's
communication needs from a build six hours ago.

This is not a performance tuning question. A cached needs record sends a letter in the wrong
language, and the correction model then has to clean up a failure the framework caused.

**The rule, applied without exception:**

- Every route, server action and data access path that reads a needs record opts out —
  `noStore()` / `cache: 'no-store'` / `export const dynamic = 'force-dynamic'`
- The needs record is never fetched in a statically rendered segment
- Rendering a rendition records the needs-record **version** it read, and the safety gate
  rejects any rendition whose recorded version is not current at send time

That last rule is the real defence. Opt-outs get forgotten during a refactor; a version check at
the gate fails loudly instead of silently.

**Second-order caching risks worth naming now:** the ISR revalidation window on any reach or
evidence report (a commissioner must never see yesterday's number presented as today's), and
the client-side Router Cache holding a stale correction console while a lock window closes
underneath it.

### What the platform genuinely makes easier

**Preview deployments make the demo argument real.** Every pull request gets its own URL with a
seeded synthetic cohort. That is the "bake the demo into the build" decision from the
environment spec, delivered by the platform rather than by us. A judge, an investor and a
clinical safety officer can each be sent a live branch.

**Cron handles the timed work.** The staleness sweep, ladder retries, and the discharge day-3
and day-5 medicine reminders are all scheduled jobs rather than infrastructure we build.

**Streaming suits the rendition fan-out.** Renditions arrive progressively rather than as one
blocking wait, which matches both the interaction design and the motion system.

**Server actions fit the approval queues.** Approve, block, confirm and supersede are mutations
with immediate revalidation, and they keep the mutation logic on the server where the audit
write belongs.

### Two things that will not fit in a serverless function

Be honest about these before they surprise someone in week three.

1. **Rendition generation across six formats and multiple languages** will exceed function
   duration on any realistic payload set. Queue it. The UI streams progress; the work happens
   elsewhere.
2. **PDF, audio and braille production** are memory- and time-heavy, and braille is a partner
   integration regardless. Treat all three as external jobs writing to blob storage, with the
   function orchestrating rather than producing.

Verify current limits and queue options against Vercel's documentation before committing to an
architecture — these ceilings move.

---

## 2. Administrator — reviewing data

### The framing decision

An administrator "reviewing data" is doing four different jobs with four different clocks. Most
products merge them into a dashboard, and the result is that the urgent work drowns in the
analytical work.

| Job | Clock | Cognitive mode | Consequence of delay |
|---|---|---|---|
| **Approve before send** | Minutes to hours | Careful, gated | Contact does not go out |
| **Resolve an exception** | Hours | Diagnostic | A patient was not reached and nobody knows |
| **Confirm a record change** | Days | Evidentiary judgement | Every future contact stays wrong |
| **Read the evidence** | Weeks | Analytical | Nothing immediate |

**So: an inbox with explicit work-type separation, not a dashboard with widgets.** The default
view is work assigned to you, ordered by clock. Analysis lives somewhere else and is never
mixed in.

---

### A1 — Work inbox

**Who:** administrative staff, service manager, clinical safety owner.

**Layout.** The design system's fixed left rail holds the record when a patient is in context;
here it holds work-type filters. Main area is a single list, not a grid of cards.

Each row: what needs doing, which patient, the clock, and the one action that resolves it.
Four columns maximum at 19px, per the design system.

**Ordering is by consequence, not by age.** A held send with a closing recall window outranks a
three-day-old low-confidence extraction, even though the extraction is older.

**States:** assigned to you, assigned to your team, unassigned. Unassigned work older than a
configured threshold is a governance failure and is displayed as one — the same rule as findings
without an owner.

**Empty state.** "No work assigned to you. 14 items are unassigned across the service." Never a
congratulatory empty state. An empty personal queue with unassigned work in the service is not
success.

**Vercel note.** Server component with `dynamic = 'force-dynamic'`. The list must never be
statically rendered.

---

### A2 — Approval queue, pre-send

**Who:** administrative staff for easy read; clinical safety owner for held clinical content.

**Layout.** Source on the left, the rendition awaiting approval on the right, differences
marked in text as well as visually. Approve, request changes, or reject with a reason.

**The two things that land here:**
- Easy read renditions, which always require human approval before send
- Sends held by the hold policy — low language confidence resolving to an expensive channel

**Interactions:**
- Approve → the send proceeds and the approval is attributed to the named reviewer
- Request changes → returns to the rendition service with the reviewer's note attached
- Reject → the contact does not go, and a reason code is recorded

**Do not add bulk approve.** A queue that can be cleared in one click will be, and the human
approval requirement becomes a checkbox. If the volume makes per-item approval impossible, the
answer is fewer items needing approval — the clinical phrase library — not faster approval.

**Vercel note.** Server action per decision, with the audit write in the same transaction as the
state change. An approval that succeeds while its audit entry fails is worse than a failure.

---

### A3 — Exception detail

**Who:** administrative staff.

Three exception types, one layout, because the diagnostic question is always the same: what was
supposed to happen, what happened instead, and what are my options.

| Type | What is shown | Options |
|---|---|---|
| **Blocked rendition** | Source value beside rendered value, difference marked, reason code, rule version | Re-render, edit source, route to human, cancel |
| **Failed delivery** | Attempt sequence down the ladder, failure reason per rung, current lock states | Retry, descend, change channel, raise non-response |
| **Low-confidence extraction** | The utterance, the field it was meant to populate, the confidence score | Re-ask the patient, enter manually with attribution, discard |

**The rule that shapes all three:** the exception is never auto-cleared and never silently
retried. Something stays visible until a person decides.

---

### A4 — Provisional record confirmations

**The screen that does not exist anywhere in our specs yet, and the one that most needs to.**

The two-track rule says model-assisted detection re-renders the contact but writes to the
record as provisional, awaiting an assertion. Nothing in any spec so far describes who looks at
that queue, or what they see when they do.

**Who:** administrative staff, or clinical staff where the change is safety-relevant.

**Layout.** One provisional change per row, expanding to:
- What is currently on the record, and since when, with what provenance
- What was detected, on what channel, with what confidence
- **The original utterance**, in full, because the judgement is unmakeable without it
- Who else was on the call or in the thread, where known

**The judgement being made is genuinely difficult and the UI must not pretend otherwise.** A
daughter answering in Urdu on her mother's behalf looks identical, in the data, to a mother
whose recorded language was always wrong. The screen's job is to show enough for a human to tell
the difference, and to make "I cannot tell from this" a first-class outcome.

**Three actions, and the third is the important one:**
1. **Confirm** — the record changes, attributed to the confirming person
2. **Reject** — the record stands, and the detection is recorded so the same signal does not
   re-queue indefinitely
3. **Ask the patient** — generates a contact, in the current recorded format, asking directly.
   This should be the most prominent action on the screen

**Why option three is the default.** The patient is the authority on their own communication
needs. Every other route is inference. Making "ask them" the easiest action is the whole ethic
of the product expressed as a button.

---

### A5 — Evidence review

**Who:** service manager, researcher.

Deliberately separated from the work inbox. Reach, fairness and findings, per the demo
environment spec screen 14. Analytical, not urgent, never mixed with the queues.

**Vercel note.** This is the one surface where caching is appropriate and revalidation windows
must be explicit and visible. A report shown to a commissioner carries the time it was generated,
on the face, not in a tooltip.

---

## 3. Researcher — designing an instrument that goes out in every form

### The opinionated decision

The evidence on trial exclusion is that it happens by **omission**, not by decision. Of 4,982 US
paediatric trials registered 2019–2022, 70% said nothing at all about language, 23.4% had an
explicit English requirement, and only 6.6% accommodated another language. The stated reasons
for exclusion are pragmatic — translation cost, no language-concordant staff.

Nobody sat down and decided to exclude Bengali speakers. The tooling never asked.

**So the tool asks, and will not let the question go unanswered.**

> A researcher cannot launch an instrument without either (a) approved renditions for every
> format and language present in the target population, or (b) an explicitly recorded exclusion
> with a stated reason, logged and reportable.

Exclusion becomes an act rather than a default. That single constraint is, I think, the most
consequential design decision in the product, because it converts an invisible systemic failure
into a visible individual choice that someone has to sign their name to.

**The honest counter-argument.** Some researchers will select "excluded: budget" every time and
carry on. That is fine and it is still an improvement, because the exclusion is now countable —
a funder, an ethics committee or a regulator can ask how many instruments excluded which
languages and why. Today that number does not exist anywhere.

---

### R1 — Flow builder

**Who:** researcher, trial coordinator, service improvement lead.

**Layout.** A canvas. Questions as nodes, branching logic as edges, with a linear list view
alongside for anyone who finds canvases hostile — including, notably, screen reader users.

**The accessibility problem to solve rather than dodge.** A drag-and-drop flow canvas is one of
the least accessible interaction patterns in software, and building an inaccessible authoring
tool for an accessibility product is an obvious embarrassment. The list view is not a fallback;
it is a peer view with full editing parity, and the canvas is the alternative. Keyboard
reordering with announced position, per the design system.

**Node types:** question (typed field), open question, branch, message, end. Instrument metadata
sits on the canvas, not in a settings panel: validated or not, source, version, licence.

**The validated lock is visible from the first interaction.** Import AHPEQS and the twelve
question nodes appear locked, with the reason stated on the node: *validated instrument —
wording cannot change; format, language and channel can*. The researcher can reorder nothing and
reword nothing. They can wrap it in their own preamble and their own follow-up.

---

### R2 — Audience and cohort

**Who:** researcher.

**Layout.** Define the target population; the screen immediately shows its composition by
language, format need and channel capability, drawn from the needs records.

**This is where the argument gets made without a word of persuasion.** A researcher defining
"patients discharged from orthopaedics in the last 90 days" sees that 22% have a recorded
communication need and 9% have a language other than English. Then they see the format and
language columns they will have to fill.

**Small-number suppression applies here too**, and cohorts below threshold are shown as
suppressed rather than hidden — the researcher needs to know they exist.

---

### R3 — The rendition matrix

**The signature screen of this workspace.**

**Layout.** A grid. Formats down, languages across. Every cell is a rendition of the same
instrument.

| | English | Bengali | Urdu | Polish | BSL |
|---|---|---|---|---|---|
| **Standard print** | ready | ready | needs approval | not started | n/a |
| **Large print** | ready | ready | needs approval | not started | n/a |
| **Easy read** | needs approval | not started | not started | not started | n/a |
| **Audio** | ready | ready | not started | not started | n/a |
| **SMS** | ready | ready | needs approval | not started | n/a |
| **Video, interpreted** | n/a | n/a | n/a | n/a | interpreter required |

**Every cell carries a word, never a colour alone.** Ready, needs approval, not started,
blocked, not applicable, interpreter required.

**Interactions:**
- Click any cell → that rendition, full size, with its provenance and its gate result
- The BSL column is structurally different and looks it: it resolves to interpreter routing, not
  to a document. Re-rendering cannot produce it
- Validated instruments show approved-translation status per language, and a language with no
  approved translation is **blocked**, not generated

**What this screen proves.** Author once, deliver in every form, with the gaps visible before
launch rather than discovered afterwards. It is also the screen that makes the exclusion gate
comprehensible — the blanks are the exclusions, drawn.

---

### R4 — Consent and scope

**Who:** researcher, with ethics oversight.

Research consent is a distinct scope from consent for care communications. This screen makes
that separation explicit rather than assumed.

- Which consent scope this instrument runs under
- What happens to a patient who has consented to care contact but not research contact — they
  are excluded, visibly, with a count
- Retention, withdrawal and the route by which a participant withdraws
- Whether responses feed the service-improvement themes as well as the research dataset, which
  is a second consent question and is asked as one

**The return contact.** EUPATI's guidance on patient involvement addresses compensation of
patient experts. We are not compensating survey respondents, but the adjacent obligation holds:
a participant should be told what their contribution changed. This screen configures the "you
said, we did" return contact, in their format, and defaults it to on.

---

### R5 — Pre-launch gate

**The screen that implements the opinionated decision.**

A single checklist, and launch stays disabled until every line resolves:

- [ ] Every format and language in the target population has an approved rendition, **or** an
      explicitly recorded exclusion with a reason
- [ ] Validated instruments have approved translations for every included language
- [ ] Easy read renditions have passed human approval
- [ ] Consent scope is set and the excluded count is acknowledged
- [ ] A named owner is assigned to the findings this will produce
- [ ] Return contact is configured or explicitly declined

**The exclusion dialogue is deliberately not frictionless.** Recording an exclusion asks for the
reason from a fixed list — no approved translation available, budget, clinically inappropriate,
population not present, other with free text — and states plainly that the exclusion will appear
in the instrument's published record. Not a warning modal. A form field with consequences.

---

### R6 — Live monitor

**Who:** researcher, during collection.

Response rates **by cohort**, against the RACGP representativeness dimensions: age, cultural and
linguistic background, gender, visiting frequency, education proxy.

**The primary number is the gap, not the total.** "412 responses" is the vanity metric.
"English 31%, Bengali 4%" is the finding, and it is the one that fails an accreditation visit.

**Adaptive re-ask, offered rather than automatic.** Where a cohort is under-represented, the
system proposes a channel and format change and asks the researcher to approve it. Automatic
would be faster; approval keeps a human accountable for a change to a research administration
mid-collection, which matters for the integrity of the dataset.

---

### R7 — Export

CSV and FHIR QuestionnaireResponse, with full administration metadata on every response:
channel, format, language, rendering version, timestamp.

**The administration metadata is the research contribution.** It lets an analyst ask whether
responses collected by voice in Bengali differ systematically from responses collected by SMS in
English — an administration effect that is currently invisible because nobody records it. That
is a publishable finding in its own right and a reason for an academic partner to want this.

---

## 4. Build order

| Priority | Screens | Why |
|---|---|---|
| **First** | A1, A4, R3 | The work inbox, the provisional confirmations, and the rendition matrix. A4 fills a real gap; R3 is the screen that sells the researcher workspace |
| **Second** | A2, A3, R5 | Approval, exceptions, and the pre-launch gate |
| **Third** | R1, R2, R6 | Flow builder, cohort, monitor |
| **Later** | A5, R4, R7 | Evidence review exists already; consent and export are necessary but not demonstrative |

**Prototype R3 first if you only build one thing.** The rendition matrix is comprehensible in
four seconds, contains the entire product argument, and is the screen a researcher will
screenshot for their colleagues.

---

## 5. Open questions

1. **Who owns the provisional confirmation queue?** Administrative staff can judge a language
   change. A format change driven by a reported comprehension failure may be clinical. Needs a
   decision before A4 is built.
2. **Does the exclusion gate survive contact with a researcher on a deadline?** It is the right
   design and it will be resented. Worth testing with a real trial coordinator before it is load
   bearing.
3. **Is the flow canvas worth building at all**, given that the list view must have full parity?
   A well-designed list may be the whole answer, and the canvas may be a costly second
   implementation of the same thing.
4. **Where does instrument licensing sit?** Many validated instruments are licensed and cannot be
   reproduced or translated without permission. The registry needs a licence field and the
   builder needs to respect it. Not scoped anywhere yet.
