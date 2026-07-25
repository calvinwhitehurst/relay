## Relay — the fragmentation map

**Purpose:** why the patient communication loop is owned in pieces, where the seams are, and the honest reason they have stayed empty. **Version:** 1.0 · 25 July 2026 **Companion to:** relay-regulatory-adoption-map.md

### 1. The argument in one paragraph

Every capability in the ASK → TELL → LISTEN → LEARN loop has a competent supplier. No supplier spans more than three, and the joins between them are owned by nobody. A trust does not have a gap in capability; it has a gap in continuity. The needs flag sits in the EPR, the accessible format is produced by a middleware vendor, the translation is bought against a framework by purchase order, the message goes out through a national gateway, the feedback comes back through a survey contract, and none of these five systems knows what the other four did. **The product opportunity is not a missing segment. It is five missing joins.**

### 2. The eight capabilities and who holds them

| **#** | **Capability** | **Who holds it** | **Genuinely good at it** |
| --- | --- | --- | --- |
| 1 | **Ask the need** | Reception staff, at registration, verbally | Nobody. This is a training and workflow problem with no product |
| 2 | **Record and flag** | EPR and PAS — Epic, Oracle Health, System C, EMIS, TPP SystmOne | Yes, structurally. DAPB4019 gives them the flag standard |
| 3 | **Author once** | Trust comms teams, letter template libraries | Partially. Templates exist; channel-neutral authoring largely does not |
| 4 | **Render formats** | Outbound middleware (Synertec, DrDoctor, Healthcare Communications); dedicated tools (Clarowrite, Patiently) | Yes. This layer is genuinely served and improving fast |
| 5 | **Translate and interpret** | Language service providers on framework — LanguageLine, thebigword, Word360, DA Languages; signed-language specialists — Sign Solutions, SignVideo, SignHealth | Yes, as a service. Not as an integration |
| 6 | **Deliver multichannel** | NHS Notify nationally; middleware vendors locally; voice agents (Hippocratic AI, Hyro) for outbound calls | Yes, and increasingly consolidated |
| 7 | **Capture inbound** | Survey vendors (Press Ganey, Qualtrics, Medallia, NRC); voice agents; eCOA platforms for trials | Partially. Capture is channel-narrow and instrument-shaped |
| 8 | **Learn and evidence** | Survey vendors, patient experience teams, Healthwatch | Weakly. Score-oriented, slow, and disconnected from who was reached |

**Read the table honestly.** Five of the eight are well served. Our render layer is not a differentiator; the middleware vendors already claim automated accessible output driven by a flagged need. Our delivery layer in England is redundant against NHS Notify. This is not a market with a hole in the middle. It is a market with good parts and no wiring.

### 3. The five seams

#### Seam 1 — Record → Render. The flag never reaches the renderer.

The need is coded in the EPR under DAPB4019. The letter is produced by a middleware vendor holding a separate contract. Where the integration exists it is usually a flag passed once, at send time, with no version, no confidence and no provenance. Nothing tells the renderer that the record is six years old and was never confirmed.

**Consequence:** format production runs on stale input and nobody can tell, because the render succeeded.

#### Seam 2 — Translate → Deliver. Language is a purchase order, not an API.

This is the sharpest of the five. NHS language services are procured through a genuinely fractured landscape — the Association of Translation Companies notes that trusts buy interpreting and translation via NHS SBS, NOE CPC, NHS Commercial Solutions, CCS, ESPO, Health Trust Europe, YPO, NEPO and direct procurement, rather than through any single route. The NHS SBS framework alone runs to dozens of suppliers across spoken interpreting, BSL, telephone interpreting and translation.

Each is a service relationship with a fill rate and an SLA. None is a system that a send pipeline can call at the moment a rendition is being produced.

**Consequence:** translation happens by request, in advance, for documents somebody remembered to send. It cannot happen at contact time, which is the only time it is needed for the majority of contacts.

#### Seam 3 — Deliver → Capture. Outbound and inbound are different vendors.

The appointment letter comes from one supplier. The feedback request comes from another. They are not the same thread, do not share an identifier, and the patient experiences them as two unrelated organisations. A patient who replies to the wrong one is lost.

**Consequence:** there is no conversation, only a series of unrelated broadcasts and a separate series of unrelated surveys.

#### Seam 4 — Capture → Record. Nothing writes back.

Every vendor in the chain treats the needs record as static input. A patient who answers a call in Urdu, or tells a survey they could not read the letter, changes nothing. The next letter is identical to the last one.

**Consequence:** the binding constraint on the entire category — capture rate — is nobody's responsibility. And the AIS 2025 "review" stage, which now requires proactive re-confirmation that needs are current, has no supplier at all.

#### Seam 5 — Learn → Ask. There is no loop.

Findings go to a board paper. The board paper does not change the next contact. Attribution from a theme back to a pathway crosses service boundaries that nobody owns.

**Consequence:** aggregate patient experience is measured and published and does not act on anything.

### 4. What the buyer actually experiences

A director of patient experience at a mid-sized trust, asked to evidence AIS compliance for the March 2027 self-assessment, has to:

- Export flag data from the EPR
- Export send data from the outbound middleware vendor
- Join them by hand, in a spreadsheet, on patient identifier
- Discover the join is impossible because the send log records format produced, not format matched to a recorded need
- Report a proxy metric instead, and know it is a proxy

Meanwhile their commissioner is required to seek assurance across all six stages, and the standard says a formal incident should be recorded every time an individual's needs are not met — which requires knowing when they were not met, which requires the join in step 3.

**That is the sale.** Not a better letter. The join.

### 5. Why the seams have stayed empty — the uncomfortable version

The seams are not empty because nobody noticed. They are empty for three structural reasons, and two of them are also risks to this business.

**Reason 1 — Until recently the economics did not work.** Producing six renditions of every letter meant paying humans at a volume of hundreds of millions of documents a year. The obligation was real and compliance was theatre. This one genuinely changed, roughly eighteen months ago, and is the reason to build now.

**Reason 2 — Fragmented procurement means a cross-seam product has no single buyer.** This is the serious risk. Each segment is bought by a different budget holder against a different framework on a different cycle: the EPR by IT, the middleware by operations, language services by procurement against a national framework, the survey by the patient experience team. A product that spans four segments has to be bought by someone who does not currently exist as a budget holder. The ICB is the closest thing, which is why the go-to-market should probably start there rather than at trust level.

**Reason 3 — The seams are low-status work.** Nobody's career is made on a join. Format production is visible and demonstrable; a reach report is a spreadsheet that makes the numbers look worse than the ones currently reported. Expect internal resistance from the people whose current numbers the join would revise downward.

**The counter-argument we should take seriously.** If the seams were valuable, an incumbent would have crossed one by now — the outbound middleware vendors are closest and have both the customer relationships and the data. That they have not may mean the join is worth less than we think, or that it is unsellable at trust level. The AIS review stage and the March 2027 self-assessment deadline are the reasons to believe that changed in June 2025 rather than a reason to believe it was always true.

### 6. Position

**Sit above the pipeline, not across it.**

Do not build a delivery gateway for England; NHS Notify is the delivery layer and integrating is faster and less contested than competing. Do not build translation or interpreting supply; that is a framework-procured service relationship and displacing it means fighting dozens of incumbents for a business we do not want. Do not build an EPR flag store; DAPB4019 exists and we should read from it.

Build the four things nobody owns:

- The **needs record as a live, versioned, event-publishing spine** that every other system reads and that inbound contact keeps current — seam 4, and the AIS review stage
- The **correction layer** that knows which in-flight contacts can still be changed — seams 1 and 2
- The **single thread** across outbound and inbound, per patient, across channels — seam 3
- The **reach join and the evidence trail** back to source utterances — seams 4 and 5

**The one-line position:** the connective tissue for a market that has good parts and no wiring. Sold to whoever is accountable for the March 2027 self-assessment, which today is usually an ICB rather than a trust.

### 7. Competitive watch list

Ranked by who would hurt most if they crossed a seam.

| **Threat** | **Why** | **Signal to watch** |
| --- | --- | --- |
| **Outbound middleware crossing into capture** | They have the render layer, the trust relationships and the send log. Adding inbound closes seams 1 and 3 in one move | Any of them shipping two-way messaging or a feedback module |
| **NHS Notify adding a needs-record join** | It is national, free at the point of use, and already selects channel. If it reports reach by cohort, our UK position narrows to correction and capture | Notify roadmap mentioning accessible-format reporting or AIS evidence |
| **Survey incumbents adding accessible administration** | Press Ganey or Qualtrics rendering instruments per format and language would take the research module | Any accessibility or multilingual administration announcement |
| **Voice agents expanding upstream** | Hippocratic and Hyro already hold capture and outbound voice at scale. Adding the needs record is plausible | FHIR write-back to communication preference fields |
| **A language service provider platformising** | LanguageLine or thebigword turning framework supply into an API would close seam 2 | Any of them publishing a developer API rather than a booking portal |

### 8. Sources

Regulatory citations are in relay-regulatory-adoption-map.md §5. Market-structure claims here rest on:

- Association of Translation Companies, *Public Sector News*, September 2025 — fractured NHS language procurement across multiple frameworks. [https://atc.org.uk/atc-public-sector-news-september/](https://atc.org.uk/atc-public-sector-news-september/)
- NHS Shared Business Services, *Interpretation and Translation Services Framework SBS10519*. [https://www.sbs.nhs.uk/services/framework-agreements/interpretation-and-translation-services/](https://www.sbs.nhs.uk/services/framework-agreements/interpretation-and-translation-services/)
- NHS Commercial Solutions, *Language Services* framework supplier list. [https://www.commercialsolutions-sec.nhs.uk/frameworks/language-services](https://www.commercialsolutions-sec.nhs.uk/frameworks/language-services)
- NHS England Digital, *Our digital-first approach to patient communications* — NHS Notify scope and App-first planning guidance. [https://digital.nhs.uk/about-nhs-digital/digital-first-messaging](https://digital.nhs.uk/about-nhs-digital/digital-first-messaging)
- CGI, *NHS England embraces unified messaging* — NHS Notify volumes by channel. [https://www.cgi.com/uk/en-gb/case-study/health/new-era-patient-communications-nhs-england-embraces-unified-messaging](https://www.cgi.com/uk/en-gb/case-study/health/new-era-patient-communications-nhs-england-embraces-unified-messaging)
- NHS England, *Accessible Information Standard – implementation guidance* — commissioner assurance and incident recording. [https://www.england.nhs.uk/long-read/accessible-information-standard-implementation-guidance/](https://www.england.nhs.uk/long-read/accessible-information-standard-implementation-guidance/)
- Vendor capability claims are taken from the suppliers' own public marketing and have not been independently verified. Treat the coverage matrix as a map of claims, not of demonstrated capability.
