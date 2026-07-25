# First messages — awaiting native-speaker sign-off

The designer's inbox equivalent for voice. Every automated-service disclosure
below is machine-drafted and **must not reach a patient in that state**.

Build-readiness §5 is explicit: verify with a native speaker, not by listening
yourself. Persona P1's trust profile is why — neutral if declared, actively
hostile if discovered, and being misled once ends the channel permanently. A
clumsy disclosure is worse than a plain one, because it signals the service did
not care enough to check.

Source: `src/lib/voice/first-messages.ts`. Flip `verified: true` and record who
signed it off.

| Language | Status | Needs |
| --- | --- | --- |
| `en` | unverified | Plain-English review against the content guidelines |
| `ur` | unverified | Native speaker. Also check the org name transliteration |
| `pl` | unverified | Native speaker |
| `so` | unverified | Native speaker |
| `pa` | unverified | Native speaker. Gurmukhi script — confirm this is the right script for the reader, not just the right language |
| `bn` | unverified | Native speaker |

## Not drafted, deliberately

`syl` Sylheti. No practical written form and no synthesis support, so there is
no agent path and no audio path. It resolves to a live interpreter. Drafting a
Sylheti disclosure would imply a route that must not exist.
