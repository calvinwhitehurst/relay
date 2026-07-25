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
