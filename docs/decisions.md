# Decisions and open questions

Resolved rulings and unresolved blockers, in one place, so neither gets
re-litigated. The blueprint stays canonical; this file records decisions *about*
it and conflicts between `CLAUDE.md`, the specs in `docs/`, and the design
package in `docs/design-package/`.

Errors marked **(validator)** are caught by `npm run validate:blueprint` and
fail CI.

---

## Resolved

### D1 — Bengali is a recorded value, not a demo-set language

**Superseded twice, final ruling 25 July 2026.** The distinction that matters is
between a language the demo set is *designed to exercise* and a language that
merely *appears in the data*.

The demo language set stays as `CLAUDE.md` has it — `pl`, `ur`, `pa`, `syl`,
`so`, plus BSL. Those are the five chosen because each breaks a different
assumption, and none may be quietly dropped to simplify a code path.

Bengali (`bn`) is not in that set, but it **is** in the fixture pack as
`SYN-P1`'s recorded language, and it stays there. In the data Bengali is never
a language the service renders correctly *into* by choice — it is the incorrect
value somebody wrote down in 2019, and the entire demo is the system discovering
that and correcting to Urdu.

**So the Bengali rendition does get built**, because the wrong letter genuinely
goes out before it is corrected. Earlier drafts of this entry said no Bengali
rendition is built; that was wrong and is corrected here.

Thirteen other patients in the pack share the same record-versus-spoken split,
which is what gives the aggregate views something to measure. Do not
hand-normalise them.

### D2 — Hero patient language pair: recorded `bn`, spoken `ur`

From `02-patients.json`, `SYN-P1`:

- `needs_record.language` = `bn`, version 3, recorded 2019, confidence 0.6
- `cohort.spoken_language` = `ur`

The detection is a **proxy speaking** — `01-relay-personas.md` P1 failure mode
"proxy drift": "Shirin answers the phone; the system hears Urdu; the record is
overwritten." Shirin is P9, the daughter. That is precisely the two-track rule's
stated rationale rather than a contrived demo: one utterance from a family
member is weak evidence about the patient.

The fixture pack's own framing of this split, from its README §3: measure
response rates against the record and the failure disappears, because the record
is wrong or empty for exactly the people who did not answer. `14-metrics.json`
measures against `spoken_language` and says so in a `measured_against` field.
Any consumer that quietly switches to the record language produces a flattering
number and will not know why.

### D3 — BSL and interpreter routing stay in v0

**Ruling (25 July 2026):** Phase 2 keeps BSL → video + interpreter, as the
kickoff prompt has it. This overrides `relay-build-readiness.md` §2, which cuts
video and interpreter routing from v0.

It is the routing path rather than the rendering path, and it is what proves the
architecture is right rather than merely productive. Video bridge stays stubbed
and labelled; the pre-brief generation is the part that carries the argument.
Per the walkthrough's cut line, cut the video stub before cutting the pre-brief,
and cut screen 10 before screen 11.

### D4 — Run the accented-speech experiment before building the voice path

**Ruling (25 July 2026):** five to eight speakers, one short script, word error
rate per speaker, before any voice code. Per `07` §4 hours 0–1 and
`relay-build-readiness.md` §8.

If accuracy is poor, SMS becomes the primary capture channel and voice becomes
the accessibility option — a defensible design choice made while it is still
cheap, rather than a retreat discovered at hour twenty.

This produces the one genuine measurement in the specification set. Note that
the fairness *panel* still shows instrumentation labelled synthetic — one WER
number across eight speakers is not a per-cohort accuracy result, and presenting
it as one would be the single most damaging claim in the demo.

### D5 — The clinical escalation surface is out of demo scope

**Ruling (25 July 2026):** `CL-01` to `CL-04` are not built. The demo runs
record → render → gate → deliver → capture → correct → evidence.

Escalation remains a routing destination in the data model and in the outcome
router; it has no screen. The design package should stop naming `CL-01` as the
first artefact to generate — see `00` and `08` §7, both of which lead with it.

Consequence: `05-relay-content-guidelines.md` band copy ("Band 1 — route to
on-call within 15 minutes") and the clinical language boundary still govern any
string that names an outcome, even with no clinical screen present.

### D6 — Staff surface uses Radix primitives with a Tailwind token layer

**Ruling (25 July 2026):** the dual-surface strategy from `08` §3 is accepted.
NHS design system patterns for the patient surface, extended with GOV.UK
patterns where NHS has no equivalent. Radix + Tailwind for the staff surface.
One shared token layer in Design Tokens Community Group format.

Two things this commits us to:

- The Tailwind theme is **generated from the token file**, never hand-configured.
  Otherwise `CLAUDE.md`'s "no Tailwind colour literals" rule is unenforceable.
- Radix gives primitives, not accessibility. Every staff component passes
  Section 9 of `06-relay-accessibility-guidelines.md` on its own merits.

### D7 — Urdu renditions use Eastern Arabic numerals

**Ruling (25 July 2026):** an Urdu rendition shows ۲:۳۰, not 2:30.

This settles Q9 by making the easy answer impossible. String comparison in the
safety gate is not merely fragile, it cannot work: the source says "2:30pm" and
a correct rendition says "۲:۳۰"; those share no characters. The gate must parse
both sides to a normalised semantic value — a datetime, a quantity, a phone
number — and compare *that*.

Three consequences that need building in from the start:

- **Entity identity, not string matching.** Screen 4's "hover any entity and it
  highlights in every rendition" cannot match on text. Entities carry stable ids
  assigned at authoring, and every rendition records which id each span came
  from.
- **The font stack must render Perso-Arabic digits**, not just Perso-Arabic
  letters. Verify with an actual rendering test rather than assuming Noto
  covers it.
- **Locale digit rendering is a rendition parameter**, recorded on the rendition
  row alongside model and voice settings, so a re-gate reproduces the same
  output.

### D8 — NHS is the brand on the patient surface

**Ruling (25 July 2026):** the patient surface carries NHS branding, resolving
`08` open decision D6.

This also resolves how tokens get made. `design/design-tokens.json` does not
exist and no designer export is coming — confirmed 25 July 2026. Rather than
inventing a visual language, which `CLAUDE.md` forbids, tokens are built from
the **published NHS design system palette**, which is a documented public
standard with known contrast behaviour. That is adoption, not invention, and it
is what `08` §3 recommends anyway.

A-01 — the contrast-compliant pairings for band, delivery state, gate result,
record state, confidence, suppression and illustrative — gets derived from the
NHS palette and every derived pairing is logged in `docs/palette.md`
for review. The file stays the inbox it was always meant to be; it just has no
designer on the other end yet.

### D9 — The v0 fixture is an appointment letter

**Ruling (25 July 2026):** an appointment and preparation letter, not a
discharge bundle. Resolves `relay-build-readiness.md` open decision 4.

It carries the entity classes the gate needs — date, time, location, a fasting
instruction, a phone number — and both the persona set and the 60-second film
already put the hero patient on a pre-operative pathway. The planted failure is
the appointment time drifting by thirty minutes.

### D10 — Epic structure approval is deferred

**Ruling (25 July 2026):** ignore `07` §6 unless it becomes necessary. The build
follows the kickoff prompt's Phase 0–5, which is broadly compatible with the
nine-epic structure. Revisit only if story-level tracking is wanted.

---

## Open — blocks Phase 0

### ~~Q2 — Five lock events referenced but never declared~~ — FIXED

`channels[].mutability.lock_event` names five events absent from `events[]`:

`DELIVERY_DISPATCHED`, `PRINT_BATCH_CUTOFF`, `BRAILLE_PRODUCTION_START`,
`CALL_ENDED`, `INTERPRETER_SESSION_START`

`CLAUDE.md` requires blueprint events be emitted by name into the append-only
audit log, and the kickoff prompt requires nothing hardcode a lock event. As it
stands the loader exposes five event names with no definition and no
`emitted_by`. Screen 6 (windows closing) and Screen 11 (T+0 recalls, T+4h does
not) both depend on these firing *and* being auditable.

**Applied.** All five declared in `events[]` with `stage: "delivered"` and
`emitted_by: "delivery-gateway"`, except `INTERPRETER_SESSION_START`
(`interpreter-routing`). Blueprint is now `1.1.1`.

### ~~Q3 — `in_person` resolves to a channel that does not exist~~ — FIXED

`language_classes.tactile.resolves_to.channel` is `in_person`. There are six
channels and `in_person` is not among them. Screen 6 requires a deafblind flag
to block video and resolve to in person; the ladder resolver would resolve to a
channel with no capabilities and no mutability to reason about.

**Applied.** Added as `live_session_supply_constrained`, `marginal_cost:
very_high`, `correction_mode: rebook_interpreter`, locking on
`INTERPRETER_SESSION_START`. Its `correction_latency_target` is `PT24H` rather
than video's `PT15M`: rebooking a physically-present tactile interpreter runs on
days, not minutes.

### Q4 — Screen numbering: three inventories, no mapping

Three schemes are in play and none maps to the others:

| Source | Scheme |
| --- | --- |
| `relay-demo-environment-walkthrough.md` | 14 screens, numbered 1–14, MoSCoW priority |
| `relay-claude-code-prompt.md` | phases reference screens 4, 5, 6, 7, 9, 11, 14 |
| `design-package/08-relay-design-system-brief.md` | 36 screens, IDs `PT-`/`ST-`/`CL-`/`IN-`/`EV-`/`DM-` |

The design system brief flags this as open decision **D5** and states plainly:
"I have not assumed a mapping." A proposed reconciliation is in
[`screen-map.md`](./screen-map.md) — it needs review, not adoption on sight.

The material finding is that the 14-screen scheme collapses distinctions the
36-screen scheme makes. Walkthrough screen 5 is *both* `ST-04` (gate result) and
`ST-05`/`ST-06` (exception queue and blocked-send detail), and screen 11 is
`ST-10` alone. That matters because `ST-10` is marked **V1, not hackathon**,
while the kickoff prompt makes it Phase 4 — the payoff beat of the film.

### Q5 — Screen 2 / `ST-01` has no phase

The walkthrough puts screens 2, 4, 5, 7, 14 in the Must tier. The kickoff
prompt's phases cover 4 and 5 (Phase 1), 6 and 7 (Phase 2), 9 (Phase 3), 11
(Phase 4), 14 (Phase 5). **Screen 2, the needs record, is in no phase.** Phase 0
builds its tables but no interface.

The design package agrees it comes first — `ST-01` is "the primitive", and the
24-hour build plan gives hours 1–3 to "needs record as a real table", marked
never cut. The kickoff prompt is the outlier.

**Proposed fix:** add it to the end of Phase 0, after the migration.

---

### Q9 — Semantic normalisation for the safety gate

`relay-build-readiness.md` §3.3 names this decision #1 of the three that block
code, and it is not addressed anywhere else in the specification set.

The gate compares entity values between source and rendition. Across a language
change the comparison **cannot be on the string**. "2:30pm" rendered in Urdu is
not byte-identical to "2:30pm" in English — Perso-Arabic script may render the
digits as ۲:۳۰, and the meridiem marker is a different word entirely. The check
must parse both sides and compare the normalised semantic value.

Get it wrong in one direction and the gate blocks every translation; wrong in
the other and it catches nothing. Either outcome destroys the credibility beat
the whole demo is built on.

This needs deciding before Phase 1 writes a line of gate code. It also sets the
entity class list (dates, times, locations, dosages, quantities, named contacts,
phone numbers, NHS/MRN numbers) and a fixed enumerated reason-code list.

### Q10 — v0 scope is smaller than the kickoff prompt's phases

`relay-build-readiness.md` §2 makes two calls the kickoff prompt does not:

**"Build one app, not 21 services."** The blueprint's 21 services become
modules — directories in a single Next.js application with clean internal
boundaries. The service boundaries are about ownership and regulatory scope,
not deployment units. Compatible with `CLAUDE.md`, but worth stating before
someone reads `services[]` as a deployment topology.

**v0 is six surfaces**, and explicitly cuts video and interpreter routing,
braille, the researcher workspace, the admin work inbox, the clinical phrase
library, the discharge bundle and instruments.

That collides with the kickoff prompt, whose Phase 2 builds BSL → video +
interpreter and whose Phase 3 builds the full voice screen. It also collides
with the demo walkthrough, which puts the BSL cutaway in the film. The
walkthrough's own cut line agrees with build-readiness — "cut screen 10 before
screen 11" — so the conflict is really about whether interpreter routing is v0
or a fast-follow.

Needs a ruling. The BSL routing path is the strongest proof that the
architecture is right, and it is also the thing build-readiness cuts first.

### Q11 — The Next.js caching trap

`relay-admin-researcher-screens.md` §1 identifies a framework-level hazard that
directly attacks the product's central claim.

The consumption contract says every service reads the needs record and nothing
caches it. The App Router's default behaviour is the opposite: fetches are
cached, segments are statically rendered where they can be, and the full route
cache will serve a patient's communication needs from a build six hours ago. A
cached needs record sends a letter in the wrong language — the exact failure the
product exists to prevent, caused by the framework.

The prescribed rule, and the reason the last line matters most:

- Every route, server action and data path reading a needs record opts out —
  `noStore()` / `cache: 'no-store'` / `export const dynamic = 'force-dynamic'`
- The needs record is never fetched in a statically rendered segment
- **Rendering a rendition records the needs-record version it read, and the
  safety gate rejects any rendition whose version is not current at send time**

Opt-outs get forgotten in a refactor; the version check at the gate fails loudly
instead of silently. This should be an invariant with a test in
`tests/invariants/`, not a convention — it is not currently in `CLAUDE.md`'s
list of nine.

Second-order: ISR revalidation on any reach or evidence report (a commissioner
must never see yesterday's number presented as today's), and the client Router
Cache holding a stale correction console while a lock window closes underneath
it.

### Q12 — Hour-zero accented-speech experiment

Both `07-relay-epics-and-build-plan.md` §4 and `relay-build-readiness.md` §8
open with the same instruction, and the kickoff prompt has no equivalent step:

Record five to eight people with different first languages reading the same
short script. Compute word error rate per speaker. If accuracy is poor, SMS
becomes the primary capture channel and voice becomes the accessibility option.

Two reasons it is not optional. It is the only real measurement in a
specification set otherwise made entirely of claims, and the fairness argument
rests on it. And the fallback it protects is a design change that gets far more
expensive after the voice screen exists.

Build-readiness §5 also notes you cannot compute word error rate without ground
truth transcripts, which five synthetic patients do not provide — so the demo
either shows instrumentation only and labels every number synthetic, or spends
an afternoon producing one genuine defensible number.

---

## Open — blocks design token work

These come from the design package and were not visible in `CLAUDE.md`.

### Q6 — A-01, status colour pairings are undefined

`08` §4.1 calls this "the single largest blocker to screen generation", and `00`
repeats it as the largest blocker to Epic 1. Eight semantic token groups need
contrast-compliant pairings: brand, band, delivery state, gate result, record
state, confidence, suppression, illustrative.

This collides directly with `CLAUDE.md`'s design system section, which says the
designer's `design/design-tokens.json` export is the source of truth and must
never be edited. **That export does not exist yet.** Until it does, Phase 1 runs
on placeholder tokens, and every missing semantic role goes in
`docs/palette.md` — which is exactly what that file is for. A-01 is its
first eight entries.

### Q7 — D1/D2, dual-surface and staff component library

`08` §3 recommends: NHS design system patterns for the patient surface, Radix
primitives plus a Tailwind token layer for the staff surface, one shared token
file in Design Tokens Community Group format feeding both Figma and CSS.

`CLAUDE.md` does not mention a dual-surface split, and its rule "no Tailwind
colour literals" is compatible with Radix + Tailwind only if the Tailwind theme
is generated from the token file rather than hand-configured. Worth stating
explicitly before any component is written.

If the recommendation is accepted, the only remaining choice is Radix or Carbon
for the staff surface.

### Q8 — Epic structure approval

`07` §6 is marked ⛔ **awaiting approval**, and `00` states stories cannot be
written until it is fixed. Nine epics plus a cross-cutting Epic 0 for demo mode.

Note the 24-hour build plan in `07` §4 is described as "not negotiable" and
derives from PRD §12.1. It is broadly compatible with the kickoff prompt's
Phase 0–5, with one difference worth naming: it opens with **hours 0–1,
"de-risk first, build nothing"** — test speech-to-structured-field extraction on
non-native accented speech before committing to voice as the primary capture
channel. The kickoff prompt has no equivalent step, and the fallback it protects
(SMS-primary capture) is a design change that gets much more expensive after
hour 10.

---

### D12–D14 — Palette decisions are now owned here

**26 July 2026.** The designer's work is finished. The palette questions that
were held open for her ruling are settled in [`palette.md`](./palette.md):

- **D12** — AAA is the contrast target, holding the line her first export drew.
  Twelve inks corrected along their own hue; zero failures across 16 inks by
  four surfaces.
- **D13** — `grey-500` and `grey-700` collapse into one usable step, so
  secondary-text hierarchy comes from size and weight rather than a second grey.
  `--border-color-strong` repointed to `grey-300`.
- **D14** — the four clinical bands share one ink, reverting V2's severity ramp
  to the position her first export argued for.

The overlay pattern stays, because it means a re-export still drops straight in
without a merge. What has gone is the framing that these are provisional.

### D15 — Translations ship unverified, and say so

**Ruling (26 July 2026).** The void statements and the per-language automated
disclosures stay machine-drafted. No native speaker will review them before the
demo.

This is defensible only because of what surrounds it. Everything in the sandbox
is synthetic, no real patient receives any of it, and the strings are labelled
as unverified on the screens where they appear. Under those three conditions an
unverified translation is a stub like any other.

It stops being defensible the moment any of the three fails. Specifically:

- **Not for a pilot.** `relay-build-readiness.md` §1 is clear that the moment
  one real patient's data touches this, the full governance column applies.
  An unverified disclosure reaching a real patient is the failure mode persona
  P1 describes — *neutral if declared, actively hostile if discovered* — and
  being misled once ends the channel permanently.
- **Not unlabelled.** A demo that shows an Urdu disclosure without marking it
  machine-drafted is doing the thing this product exists to criticise: treating
  a plausible-looking rendition as a served need.
- **Not quotable.** These strings must not be lifted into a deck, a pitch or a
  screenshot as evidence that Relay speaks these languages. It does not yet.

The list and its status stay in `docs/first-messages.requested.md`, which is now
a record rather than a request.

### D16 — A fault changes an input, never an outcome

**Ruling (26 July 2026).** Fault injection modifies what the system is given,
and the system then reaches its own conclusion. No fault stamps a result.

This is the difference between demonstrating the gate and faking it. A fault
that wrote "blocked" onto a gate result would be indistinguishable from the gate
working, and a sceptic who suspected that would be right. So:

| Fault | What it changes |
| --- | --- |
| `gate_block` | Every rendition goes through the drifting rewriter, so the gate blocks on genuinely wrong text |
| `interpreter_unavailable` | Interpreter supply is exhausted, so the ladder filters those rungs and may resolve to nothing |
| `low_asr_confidence` | The inbound reply arrives below threshold, so extraction re-asks rather than guessing |
| `language_mismatch` | The reply arrives in an unexpected language, so detection fires for real |
| `delivery_bounce` | The SMS fails, so the ladder descends and the letter carries the same payload with an explanation |

Verified: `gate_block` takes the rendition screen from 2 blocked to 10,
`interpreter_unavailable` takes the BSL ladder from *video selected* to
*nothing resolves*, and `delivery_bounce` puts a letter in the thread that says
why it arrived by a route the patient did not expect.

**Descent has three causes and three strings**, which is the point of splitting
them. Format-unavailable is the service failing to produce something. Consent is
the service doing as it was asked, and is coloured *confirmed* rather than
provisional because it is not a shortfall. A bounce is neither — the contact was
right and the channel did not carry it, and it is the only one of the three
where retrying the same channel would be reasonable.

That last one is the honest answer rather than a fallback to a channel the
patient cannot use. Risk Q8 asks whether better interpreter routing improves
access or merely redistributes a shortage; silently downgrading a BSL user to
SMS would answer it dishonestly.

## Noted, not blocking

### N8 — Three design systems now exist; V2 is canonical for branding

**Ruling (26 July 2026):** `Figma Build V2` is the branding source. The token
pipeline reads it directly.

Three artefacts arrived in sequence and they do not agree:

| Source | Brand | Typeface |
| --- | --- | --- |
| `design/Relay Tokens.dc.html` | Olive, acid, sky | Atkinson Hyperlegible Next |
| `Figma Build` (V1) | NHS-ish, via an iOS kit | Plus Jakarta Sans |
| `Figma Build V2` | Official NHS palette | Plus Jakarta Sans |

`scripts/build-tokens.ts` now reads **both** V2 and the original export, because
each holds something the other does not. V2 has the colours and the type scale;
the original export is still the only place the A-01 status mapping exists —
twenty-four states with the exact word each must carry. V2 has no strings.

**Three consequences:**

- The typeface changed from Atkinson Hyperlegible Next, which is a
  legibility-first face designed with the Braille Institute, to Plus Jakarta
  Sans. For an accessibility product that is a real trade and was probably not
  a deliberate one — it looks like a side effect of the rebrand.
- AAA is gone. The original export settled A-06 as "AAA everywhere, patient and
  staff alike". The NHS palette reaches AA at best, and two pairings fail AA.
  See `docs/palette.md`.
- The annotations describe V1, not V2. They specify an `@theme` block in
  `src/index.css` and flag `src/styles/global.css` as non-existent — but V2 puts
  the tokens exactly there. Several annotation "gaps" are resolved in V2 and
  several new ones are introduced.

### N1 — `cross_cutting` is used as a stage but is not one

Six correction events and four correction KPIs carry `stage: "cross_cutting"`,
which is not in `stages[]`. Deliberate; the validator treats it as a
pseudo-stage. Anything grouping by stage must handle it explicitly.

### N2 — Persona names differ between the cohort and the persona set

The demo walkthrough's cohort and `01-relay-personas.md` use different names for
what appear to be the same people:

| Walkthrough | Persona set | Same person? |
| --- | --- | --- |
| Rukhsana B. | P1 Rukhsana Begum | Yes |
| Daniel O. | P2 Daniel Whitfield | Yes |
| Margaret V. (blind) | P3 Maureen Doyle (blind) | Almost certainly |
| Tomas L. (learning disability) | P7 Jordan Ellis (learning disability) | Almost certainly |
| Alex R. (nothing recorded) | P10 Alex Reed (nothing recorded) | Yes |

Pick one set of names before seeding fixtures. The persona set is the more
developed artefact and has surnames throughout.

### N3 — Language coverage for TTS is a fourth, different set

`relay-build-readiness.md` §5 says to verify ElevenLabs voice coverage for
"Bengali, Urdu, Polish, Somali, Gujarati". That is a fourth language set —
Gujarati appears nowhere else, Punjabi and Sylheti are absent, and Bengali is
excluded by D1.

Per D1 and D2 the set is `pl`, `ur`, `pa`, `syl`, `so`, plus BSL. Verify
ElevenLabs coverage against **that** list, and note that Sylheti is the one most
likely to have no voice at all — which, if true, is a finding rather than a
problem, because it forces the interpreter path that P1's profile already
demands. Verify quality with a native speaker rather than by listening yourself.

### N4 — Sandbox, not pilot

`relay-build-readiness.md` §1 draws a line worth recording: the moment one real
patient's data touches this, the full governance column applies — DPIA, DSPT,
data processing agreement, DCB0129 hazard log, a named Clinical Safety Officer,
IG approval. There is no partial version.

Everything currently planned assumes sandbox with a synthetic cohort. Do not
describe it as a pilot to anyone, because the first informed question is "under
what information governance?" and there is no good answer.

### D11 — An Urdu speaker gets a live interpreter, not a Hindi agent

**Ruling (26 July 2026), resolving the question left open in N7.**

Hindi is supported by the agent platform and Urdu is not, and the two are
mutually intelligible in casual speech. Using a Hindi agent for Urdu speakers
would work, in the sense that the patient would broadly understand it.

It is still the wrong answer, for a reason specific to this product rather
than a general principle.

Hindi and Urdu diverge most sharply exactly where this product operates. In
everyday register they are one spoken language; in **clinical and formal
register** Hindi draws its vocabulary from Sanskrit and Urdu from Perso-Arabic,
and they stop being interchangeable. "Anticoagulant", "fasting from midnight",
"day unit", "consent" — the words in an appointment letter are the words that
differ. A patient would understand the greeting and lose the instruction.

And the product's entire argument is against this substitution. Relay exists
because services record Bengali for a Sylheti speaker and send Hindi to an Urdu
speaker and count both as reached. Doing it ourselves, in the demo, to save an
interpreter booking, would be indefensible the first time anyone asked.

So Urdu, Punjabi, Somali and Bengali resolve to a **live interpreter** — a
channel class change, structurally identical to BSL. The ladder already
implements this and needs no change.

The demo is stronger for it. A system that says "I cannot hold this
conversation, here is a human who can" is making a claim it can support.

### ~~N7~~ — The voice agent cannot speak four of the five demo languages

**Discovered 26 July 2026, from the live API rather than the docs.**

The ElevenLabs Agents platform rejects any language preset outside this list:

    en zh es hi pt fr de ja ar ko id it nl tr pl ru sv tl ms ro uk el cs da
    fi bg hr sk ta vi no hu pt-br fil

From the demo set that leaves **English and Polish**. Urdu, Punjabi, Somali,
Bengali and Sylheti are all rejected outright — this is a platform limit, not a
quality band.

**The distinction that saves the demo:** one-way synthesis is unaffected.
`eleven_v3` covers all 74 languages including ur, pa, so and bn, and is
available for direct text-to-speech on the Creator tier. Verified by generating
Urdu audio successfully.

So:

| Capability | Urdu, Punjabi, Somali, Bengali |
| --- | --- |
| Audio rendition of a letter (one-way TTS) | **Works** — `eleven_v3` |
| Two-way conversational agent | **Not available** at any tier setting we can reach |

**Consequence, and it is the honest one:** a patient whose recorded language is
Urdu cannot be served by the voice agent. That resolves to a **live
interpreter** — a channel class change, structurally identical to BSL.
Re-rendering cannot fix it, because the problem is not the format of the
message but the absence of a machine that can hold the conversation.

This is uncomfortable and it is also the product's own argument. Routing an
Urdu speaker to an English agent and hoping is precisely the failure Relay
exists to make visible. The demo is stronger for showing the boundary than it
would be for hiding it.

**Two further platform constraints found the same way:**

- `eleven_v3` is blocked for agents on Creator tier (`feature_not_available`,
  "Expressive TTS is not allowed"), though it works for direct TTS.
- An English-language agent is *required* to use `eleven_turbo_v2` or
  `eleven_flash_v2`. Non-English presets override to `eleven_flash_v2_5`.

**Not yet decided:** Hindi (`hi`) *is* supported by the agent platform, and
`CLAUDE.md` itself notes Urdu is spoken-identical to Hindi. A Hindi agent would
be spoken-intelligible to an Urdu speaker. That is a real option and also
exactly the conflation the product criticises. It needs a ruling rather than a
quiet workaround.

### ~~N6 — The fixture pack is incomplete and cannot regenerate~~ — FIXED

**Resolved 25 July 2026.** The three missing generator modules were rebuilt and
the pack now regenerates in full: all sixteen files plus the CSV exports, from
`npm run fixtures`.

**How they were rebuilt matters**, because it determines what is trustworthy:

- `part3_learn.py` — **recovered, not invented.** Domains, themes, the
  suppression rule, instruments and the administration matrix all survived
  inside `09-themes.json` and `11-instruments.json`, which are the original
  generator's own output. The module loads them and asserts the properties the
  pack's argument depends on: the threshold is 5, the boundary themes exist,
  at least one theme is novel, and no instrument contains recommend-style
  scoring.
- `part1_people.py` — **cohort recovered, organisation invented.** The 325
  patients load from `02-patients.json` as ground truth rather than being
  regenerated, because five are hand-authored, documents reference them by id,
  and the administration matrix pins specific patients. The organisation,
  pathways, staff, interpreters and escalation rota were authored fresh,
  constrained by the ids the surviving data already references.
- `part2_contacts.py` — **authored fresh.** Nothing survived; `03-payloads.json`
  and `07-escalations.json` were both missing. Channel locks mirror the
  blueprint's mutability model rather than being chosen independently.

**Verified:** byte-identical across three consecutive runs, and 998 integrity
checks pass. Every narrative beat the pack README claims now holds in the
generated output — suppression holding at n=3 and n=4 and crossing at n=5, the
PRD exemplar sentence at 14 in one week, cold start rendering absent rather than
zero, the BSL cohort flat between waves, `individual_risk_score` null across all
31 escalations, and the letter recalling at T+0h and unrecallable at T+4h.

**Still outstanding:** blueprint 1.2.0 does not exist. The string appears in the
pack's README and in `build.py`'s manifest, but there is no such file and
probably never was. Our blueprint is 1.1.1 and the pack validates against it.
Treat the 1.2.0 reference as spurious unless it turns up.

The pack is regenerated in CI rather than committed. `out/` is gitignored.

### ~~N6a — original text, retained for context~~

`fixtures/` holds the synthetic pack. Its README describes sixteen files; six
are present.

**Missing:** `00-manifest`, `01-organisation`, `03-payloads`,
`04-threads-renditions`, `05-deliveries`, `06-responses-outcomes`,
`07-escalations`, `08-exception-queue`, `10-findings`, `15-events.jsonl`, and
the `csv/` directory.

Two of those are load-bearing. `05-deliveries.json` is the reach join —
`need_format`, `sent_format`, `format_matched`, `reached_in_format` per row —
which is the product's central claim and all of Phase 5.
`04-threads-renditions.json` is every rendition with its gate result, which is
Phase 1.

**The generator cannot rebuild them.** `build.py` imports `part1_people`,
`part2_contacts` and `part3_learn`. None exists in the pack or anywhere on the
machine. `validate.py` has no such dependency and runs standalone — its 788
assertions are worth wiring into CI once there are files to assert against.

**Version drift.** The pack states it is shaped to blueprint **1.2.0**; ours is
**1.1.1**. There is a newer blueprint somewhere that we do not have. Our version
was deliberately not bumped to 1.2.0, so the gap stays visible rather than two
different 1.2.0s colliding.

**Ask for:** the three `part*.py` modules, the ten missing files, and blueprint
1.2.0. With the modules the pack regenerates deterministically from seed
20260725. Without them, either the missing files arrive as data or the generator
gets rewritten.

**Also note** the pack carries eleven spoken languages — `en-GB`, `ur`, `bn`,
`so`, `pl`, `gu`, `ar`, `ro`, `zh-Hans`, `pt`, `sgn-gb` — against the demo set's
five plus BSL. The extras exist to give the aggregate views enough n and should
not be normalised away. Only the five need full rendition support.

### N5 — AIS is not "legally binding since August 2016"

`relay-regulatory-adoption-map.md` §2.1 records that the PRD's claim is wrong:
the 2025 AIS requires "due regard" and is enforceable mainly where an individual
does not receive accessible information, rather than being a fully mandatory
information standard. Correct in the pitch before it reaches a commissioner who
knows otherwise. Not a code change.
