# Deployment

Two targets, deliberately. `CLAUDE.md`'s portability rule says the deployment
target is not settled and nothing may depend on a host-specific primitive, so
the app is verified against both rather than one.

All host-specific configuration lives in `vercel.json` and `firebase.json` and
nowhere else. `next.config.ts` carries no adapter, and
`tests/invariants/portability.test.ts` fails the build if an edge runtime
export, a `@vercel/*` import, a `firebase-functions` import or a `waitUntil`
appears in app code.

Both regions are UK — `lhr1` and `europe-west2`. Patient data stays in the UK
even when it is synthetic, because the moment it is not synthetic that becomes
a data protection question and a region is an awkward thing to move later.

## Cache headers

`/demo/*` is `no-store` on both hosts.

This is belt and braces over the framework-level controls, and it exists
because the failure is silent. The needs record must never be served from a
cache: a cached record sends a letter in the wrong language, which is the exact
failure the product exists to prevent, caused by infrastructure rather than by
anyone's decision. Route-level opt-outs get forgotten in a refactor; a CDN
header does not.

The load-bearing defence is neither of those. It is the version check at the
safety gate — a rendition records the needs-record version it read, and the
gate rejects any rendition whose version is not current at send. That fails
loudly. See `docs/decisions.md` Q11.

## Environment

Copy `.env.example` to `.env.local` and fill it. Required to build:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy anon key)
- `SUPABASE_SECRET_KEY` (or the legacy service role key)

Required to run the live provider path, which is off by default:

- `ELEVENLABS_API_KEY`, and `RELAY_MODE=live`

`SUPABASE_DB_PASSWORD` is needed only by `db:migrate` and `db:seed`, which are
operator commands rather than runtime.

## First run

```
npm ci
npm run fixtures      # generate the synthetic pack, 998 integrity checks
npm run db:migrate    # apply migrations, once each, in a transaction
npm run db:seed       # seed one demo session
npm run check         # blueprint, tokens, typecheck, tests, fixtures
npm run build
npm start
```

Then `/demo`.

## What is not configured

No cron, no queue, no background worker. `CLAUDE.md` requires all background
and queued work to run in Supabase Edge Functions under `supabase/functions/`,
and none exists yet — the rendition fan-out runs inline, which is fine at
fixture scale and will not be at real volume. That is the first thing to build
if this goes past a sandbox.

## Accessibility audit

```
npm start &
npm run audit:a11y
```

Eleven routes, structural checks only: landmarks, one `<h1>`, heading order,
accessible names on buttons and links, labels on controls, `alt` on images,
captions and scoped headers on data tables, and a `lang` attribute wherever
non-Latin script appears.

Not in `npm run check`, because it needs a running server. Run it before a
demo and before a deploy.

**It is not a substitute for a screen reader or a person**, and the gap is the
important part. It cannot tell you whether a heading says anything useful,
whether focus order matches reading order, or whether the Urdu is any good. It
catches the failures that are cheap to introduce and invisible in a browser.

Two findings came out of the first run. One was real — the rendition screen
skipped from `h1` to `h3` and then `h2` to `h4`, so the outline was broken for
anyone navigating by heading, which is how most screen reader users navigate.
The other was the audit crying wolf on a checkbox correctly wrapped in its own
`<label>`, which needs no `for`. Both fixed.

## Before a demo

```
npm run verify
```

Starts its own server, checks every route renders, checks the seeded data is
actually reaching the screens, exercises all five fault injections, runs the
accessibility audit, and restores the session it borrowed.

That last part matters more than it sounds. A verification run that leaves a
fault injected is a verification run that breaks the next demo.

It covers what `npm run check` cannot: `check` runs without a server and
without the database, so it can prove the engines are right and nothing about
whether the screens show it.

Two findings came out of the first run. One was real — the illustrative
baseline label had been on my version of the admin screen and went with it when
the designer's replaced it, which quietly dropped invariant 7 from the evidence
view. The other was the verification's own assertion being wrong: it expected
`gate_block` to introduce the first block, when the planted easy-read failure
means a block is always present and the fault changes how many.
