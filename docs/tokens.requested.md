# Token and string requests

The designer's inbox. Things the build needed before her export had them.
She adopts, reworks or overrules each one; nothing here is permanent.

Source of the additions: `src/lib/design/status-additions.ts`.

## Status strings

### Delivery — split `descended` into two

Her export flags this as open, and it is: descent has two causes that read
identically under one string, and only one of them is a failure.

| Value | Proposed word | Colour |
| --- | --- | --- |
| `descended-format` | Sent by SMS instead — easy read was not ready | `--state-provisional` |
| `descended-consent` | Sent by SMS — you asked us not to call | `--state-confirmed` |

The second is deliberately **confirmed**, not provisional. A channel filtered by
consent is the service doing as it was asked. Colouring it as a near-miss
teaches staff to read a consent boundary as a defect to clear.

### Tactile — `held` stays one string

No addition requested. "Held — blocked before dispatch" is accurate as both a
delivery state and a correction outcome, and a second phrase for the same fact
is how a product ends up with six words for one thing.

## Not yet needed

Nothing else. Anything the ladder or correction console turns out to need will
be added here rather than invented in a component.

## Ladder exclusion reasons

New strings — the export's status map covers delivery, gate, record, confidence,
band, correction, suppression and illustrative, but not the reasons a channel
ladder rules a rung out. These are shown next to a greyed rung on screen 6.

| Reason | Proposed word |
| --- | --- |
| `not_permitted` | Not permitted on this record |
| `consent_withdrawn` | You asked us not to use this |
| `consent_expired` | Consent has expired |
| `quiet_hours` | Outside the hours you agreed |
| `capability_missing` | This channel cannot carry this message |
| `blocked_by_language_class` | Blocked — video cannot be used for hands-on interpreting |
| `requires_sight` | Blocked — this cannot be read without sight |
| `requires_hearing` | Blocked — this cannot be heard |
| `requires_channel_class_change` | Re-rendering cannot fix this |

The last three matter most. They are the difference between "we did not send
this" and "this could never have worked", and a patient-facing surface should
never make a sensory boundary read like a service failure.

## Void statements — superseding contacts

`guards.reconciliation_required` says a superseding contact must state, in the
corrected language, that it replaces a previous one and which. These are the
strings that do it, and they are prepended before any new content — a patient
who stops reading after the first line must still learn the earlier message is
void.

Machine-drafted, none verified. Source: `src/lib/thread/thread.ts`.

| Language | Status |
| --- | --- |
| `en` | unverified |
| `ur` | unverified — native speaker |
| `pl` | unverified — native speaker |
| `so` | unverified — native speaker |
| `pa` | unverified — native speaker, Gurmukhi |
| `bn` | unverified — native speaker |

No Sylheti statement, deliberately. `supersede()` throws for a language with no
void statement rather than sending one the patient cannot read, which would be
a second confusing contact rather than a correction.

---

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
