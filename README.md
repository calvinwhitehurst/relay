# Relay

Patient communications platform for a health institution. Renders one authored
message into every format and language a patient can actually use, delivers it
across the right channel, captures the response, and proves who was reached.

**Everything in this repository is synthetic.** Every patient, letter, figure
and organisation is fabricated. No real person or service is described anywhere
in it.

## Run it

```bash
npm ci
cp .env.example .env.local     # fill in Supabase; ElevenLabs is optional
npm run fixtures               # generate the synthetic pack
npm run db:migrate             # apply migrations
npm run db:seed                # seed one demo session
npm run build && npm start
```

Then open `/demo`.

## What is worth looking at

| Route | What it shows |
| --- | --- |
| `/demo/renditions` | One payload, eight renditions. The easy read blocks at 2:00pm against a 2:30pm source; the Urdu passes with ۲:۳۰. Same gate, opposite conclusions |
| `/demo/correction` | Advance the clock. At T+0 the letter recalls, at T+19h it is unrecallable, costed, and needs a named approver. Same code path |
| `/demo/ladder` | How a channel is chosen from a recorded need, including the rungs ruled out and why |
| `/demo/admin` | Reach as a join rather than a percentage: 325 → 147 → 122, with the 178 who have no recorded need visible as a loss |

The control bar on every screen advances the clock, switches persona and
injects faults. Each fault changes a real input; none fakes an outcome.

## The parts that are load-bearing

**The safety gate compares normalised semantic values, never strings.** An Urdu
rendition writes 2:30pm as ۲:۳۰ and shares no digit with its source, so string
comparison cannot work. Generation is model-based; validation never is.

**Nine invariants are enforced rather than documented.** Five are database
constraints — signed languages cannot have an audio rendition, a model-assisted
detection cannot write a confirmed language to the needs record, `no_verbatim`
cannot be set. The rest are tests that fail the build.

**Absence is not zero.** A cohort with no recorded need reports `null` and
renders as absent. A zero reads as a low score; there is nothing to score.

## Commands

```
npm run check        blueprint, types, tests, fixture integrity
npm run verify       every route, every fault, accessibility — needs a server
npm run audit:a11y   structural accessibility across all routes
npm run demo:gate    the safety gate, in the terminal
npm run demo:roundtrip   real ElevenLabs synthesis and transcription
```

## Documentation

- `docs/decisions.md` — every ruling made and why, including the ones reversed
- `docs/palette.md` — the contrast corrections and what they cost
- `docs/stubbed.md` — what is not built, kept current
- `docs/deployment.md` — both deploy targets, and what is deliberately absent

Built against `docs/relay-service-blueprint.v1.json`, which is read at runtime
rather than duplicated into constants.
