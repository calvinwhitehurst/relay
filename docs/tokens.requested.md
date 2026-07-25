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
