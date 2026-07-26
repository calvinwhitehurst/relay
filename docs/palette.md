# Palette

**Owned here.** The designer's work finished on 26 July 2026, so the decisions
below are settled rather than proposed. Her `global.css` is still never edited
— a re-export would drop straight in — but nothing here is waiting on a ruling.

Applied by `scripts/build-tokens.ts`, which carries the reasoning per entry and
prints what is in force on every run.

---

## D12 — AAA is the contrast target

Her first token export settled A-06 explicitly: *"AAA everywhere. Patient and
staff alike. Settles A-06 in favour of one rule instead of two."*

The V2 NHS palette reaches AA at best and two pairings failed even that. Every
ink is darkened along its own hue until it clears **7:1 against its own tint and
all three page surfaces**. Nothing is re-hued — `#005EB8` → `#00519E` is a shade
of the same blue.

| Token | Source | Now | Was | Now |
| --- | --- | --- | --- | --- |
| `red` | `#DA291C` | `#991D14` | 4.13 ✗ | 8.27 on white |
| `amber` | `#D5821A` | `#75480E` | 2.72 ✗ | 7.81 |
| `yellow` | `#FFB81C` | `#6B4D0C` | 1.63 ✗ | 7.80 |
| `green` | `#007F3B` | `#005E2C` | 4.56 | 7.96 |
| `nhs-blue` | `#005EB8` | `#00519E` | 6.38 | 7.86 |
| `nhs-bright-blue` | `#0072CE` | `#005396` | 4.68 | 7.84 |
| `grey-500` | `#768692` | `#49535B` | 3.75 ✗ | 7.86 |
| `grey-700` | `#425563` | `#415462` | 6.99 | 7.87 |

Unchanged, already clearing AAA: `purple`, `nhs-dark-blue`, `black`, `grey-900`.

**Verified:** 16 inks against their tint and three surfaces, zero failures,
asserted in `tests/invariants/tokens.test.ts`.

## D13 — Two greys become one, and hierarchy moves to size and weight

`grey-500` is used 93 times across her screens, almost all as secondary text,
and at `#768692` it failed even AA. Darkened rather than demoted, because the
alternative was rewriting ninety-three call sites.

The cost: `grey-500` and `grey-700` now measure 7.86 and 7.87 on white. They are
the same colour to a reader, because there is no room for two greys above 7:1 on
a light surface.

**So secondary-text hierarchy comes from size and weight, not from a second
grey.** That is the better mechanism regardless — it survives greyscale, low
vision and a printed page, none of which a 0.01 contrast difference does.

`--border-color-strong` pointed at `grey-500` and now points at `grey-300`. A
divider drawn in a 7.86:1 ink reads as a rule rather than a hairline, and
borders need 3:1 against the adjacent surface rather than 7:1.

## D14 — The four clinical bands share one ink

V2 gave them four — red, amber, blue, grey. Her first export ruled the opposite
and argued it: *"four bands in four colours is a severity ramp, which Principle
03 forbids and which no amount of labelling undoes."*

That reasoning stands and the reversal came with none. It arrived alongside a
wholesale rebrand, which is where defaults get picked up rather than chosen.

All four now use `#75480E` on `#FEF3E0` — the attention pairing. The band number
carries the timeframe, the required word carries the routing instruction
("Band 1 — route to on-call within 15 minutes"), and the colour says only *this
needs a named human*.

The cost is real and small: `NurseQueue` looks flatter. It is a placeholder
screen and decision D5 puts the clinical surface outside demo scope. If a
clinical surface ever ships, this is the entry to revisit — with evidence, not
with a palette refresh.

## Not a text colour

`nhs-light-blue` measures 2.32:1 on white. It is the nav accent and the section
dots, which is what it is for. It must never be reached for as type, or as an
icon carrying meaning on its own. Pinned below 4.5 by a test so nobody promotes
it by accident.

---

# Earlier proposals, superseded

Kept for the reasoning, not as instructions.

# V2 palette — AAA corrections

The whole set, computed rather than eyeballed. Every value is the original
darkened **along its own hue** until it clears **7:1 against its own tint and
all three page surfaces** — the pill, and anywhere the ink might land as text.

Nothing is re-hued. NHS blue moves `#005EB8` → `#00519E`, which is a shade of
the same colour, not a different one.

## Why AAA and not AA

Your earlier token export settled A-06 explicitly: *"AAA everywhere. Patient
and staff alike. Settles A-06 in favour of one rule instead of two."* The V2
NHS palette reaches AA at best and two pairings failed even that, so meeting
the commitment already made takes a correction rather than a new decision.

## The set

| Token | Now | AAA | Was | Now measures |
| --- | --- | --- | --- | --- |
| `--color-red` | `#DA291C` | **`#991D14`** | 4.13 ✗ | 7.02 on tint, 8.27 on white |
| `--color-band-1` | `#DA291C` | **`#991D14`** | 4.13 ✗ | 7.02 / 8.27 |
| `--color-amber` | `#D5821A` | **`#75480E`** | 2.72 ✗ | 7.11 / 7.81 |
| `--color-band-2` | `#D5821A` | **`#75480E`** | 2.72 ✗ | 7.11 / 7.81 |
| `--color-yellow` | `#FFB81C` | **`#6B4D0C`** | 1.63 ✗ | 7.34 / 7.80 |
| `--color-green` | `#007F3B` | **`#005E2C`** | 4.56 (AA) | 7.09 / 7.96 |
| `--color-band-3` | `#005EB8` | **`#004F9B`** | 5.55 (AA) | 7.05 / 8.10 |
| `--color-band-4` | `#425563` | **`#3E505D`** | 6.56 (AA) | 7.08 / 8.37 |
| `--color-nhs-blue` | `#005EB8` | **`#00519E`** | 6.38 (AA) | 7.86 on white |
| `--color-nhs-bright-blue` | `#0072CE` | **`#005396`** | 4.68 (AA) | 7.84 on white |
| `--color-grey-500` | `#768692` | **`#49535B`** | 3.75 ✗ | 7.86 on white |
| `--color-grey-700` | `#425563` | **`#415462`** | 6.99 | 7.87 on white |

Unchanged, because they already clear AAA: `purple`, `nhs-dark-blue`, `black`,
`grey-900`, and every `-bg` tint.

**Verified:** 16 inks × their tint and three surfaces, zero failures.

## Two things this surfaces

**The palette has one grey too many.** `grey-500` at AAA lands on `#49535B`,
which is all but indistinguishable from `grey-700` at `#415462`. They read as
one colour because at AAA on a light surface there is not much room between
them. Either collapse them, or keep `grey-500` as a **non-text** token for
borders and dividers and stop using it for metadata — several of your
components currently set body and meta copy in it.

**`nhs-light-blue` is not a text colour.** 2.32:1 on white. It works as the nav
accent and the section dots, which is what it is doing, and it must not be
reached for as type or as an icon carrying meaning alone. Left untouched.

## How this is applied

`scripts/build-tokens.ts` overlays these onto your file at build time. Your
`global.css` is never edited. Each correction applies **only while the source
still carries the failing value**, so the moment you change one the overlay
becomes a no-op — and every build prints which are still in force.

---

# Superseded — the earlier AA-only proposal

# V2 build — contrast blockers

Measured from `Figma Build V2/src/styles/global.css`, ink against its own
`-bg` tint, which is how a status pill renders. Two pairings fall below the
**AA floor of 4.5:1** — `CLAUDE.md` calls AA a hard requirement, and annotation
ACC-F1-09 specifies ≥ 4.5:1 for pill text on its background.

`npm run generate:tokens` fails on these rather than emitting them.

| Pairing | Now | Measured | Minimum for AA | For AAA |
| --- | --- | --- | --- | --- |
| `band-1` / `red` on its tint | `#DA291C` | **4.13** | `#CF271B` (4.50) | `#991D14` (7.02) |
| `band-2` / `amber` on its tint | `#D5821A` | **2.72** | `#9E6013` (4.62) | `#75480E` (7.11) |
| `yellow` on its tint | `#FFB81C` | **1.63** | `#946B10` (4.52) | `#6E4F0C` (7.09) |

Suggested values darken toward black along the same hue, so the palette still
reads as NHS. They are a starting point, not a prescription.

Passing but worth knowing, since the earlier token export settled A-06 at AAA
everywhere and V2 does not reach it:

| Pairing | Measured | Verdict |
| --- | --- | --- |
| `green` | 4.56 | AA, not AAA |
| `band-3` | 5.55 | AA, not AAA |
| `band-4` | 6.56 | AA, not AAA |

## Not usable as text on a page surface

These clear no threshold against white, `surface` or `grey-50`, so they are
fills and borders only — never type, never an icon carrying meaning alone:

`nhs-light-blue` (2.32), `yellow` (1.73), `amber` (2.98), `grey-500` (3.75).

`grey-500` is the one most likely to be reached for by habit, since a mid-grey
reads as "secondary text" in most systems. Here it is not.

## The four bands now carry four colours

`band-1` red, `band-2` amber, `band-3` blue, `band-4` grey.

The earlier token export ruled the opposite way, explicitly: *"The four clinical
bands share one colour. Four bands in four colours is a severity ramp, which
Principle 03 forbids and which no amount of labelling undoes."*

V2 reintroduces the ramp. This is a genuine reversal rather than a detail, and
it needs a decision. Note it only affects `NurseQueue`, which decision D5 puts
outside demo scope — so it may cost nothing to defer.
