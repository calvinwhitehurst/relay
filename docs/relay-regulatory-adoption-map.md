## Relay — who mandates this, who would spread it

**Purpose:** the cited evidence base for the pitch. Which real bodies already require the ASK / TELL / LEARN loop, what instrument compels them, and who would carry the product across practices. **Version:** 1.0 · 25 July 2026 **Verified:** 25 July 2026 against primary and near-primary sources. Every claim below has a source in §5.

**How to read this.** The argument is not that these organisations want a product. It is that they are already obliged to do this and are doing it with committees, spreadsheets and disconnected suppliers. The obligation exists; the tooling does not.

### 1. The loop, in their language

| **Our term** | **UK — Accessible Information Standard** | **Australia — NSQHS** | **US — Section 1557 / CMS** |
| --- | --- | --- | --- |
| **ASK** | Identify, record, flag, share | Partnering with Consumers, in their own care | Meaningful access, reasonable steps |
| **TELL** | Meet | Health literacy, communicating for safety | Language assistance, auxiliary aids |
| **LEARN** | **Review** *(new in 2025)* | Partnering in governance and design | HCAHPS, Person and Community Engagement |

The UK column is the one that changed, and it changed in our favour.

### 2. United Kingdom

#### 2.1 The Accessible Information Standard gained a sixth stage in June 2025

NHS England published an updated AIS (DAPB1605) on 30 June 2025, version 1.1.0, currently active. The update added a sixth stage to the original five. The standard now requires organisations to **identify, record, flag, share, meet and review** — where review means proactively checking that recorded needs are still current and are actually being met.

**This is the single most important fact in this document.** The 2016 standard required capture and delivery. The 2025 standard requires a loop. Nobody has tooling for the review stage, because until eighteen months ago continuous re-confirmation at population scale was not economically possible. Relay's capture-to-record loop is not a differentiator we invented; it is a requirement that arrived and has no supplier.

**Supporting mechanics that matter commercially:**

- A **provider self-assessment tool** exists, and first assessments are expected by **March 2027**. That is a dated procurement window.
- **Commissioners are required to seek assurance** from providers, with evidence across all six stages. Assurance requires evidence; evidence requires the join between the flag and the send log.
- **A formal incident should be recorded every time a person's needs are not met.** This is extraordinary and largely unimplemented. It is also exactly what our unrecallable-send and non-response events produce automatically.
- **Legacy IT is explicitly not an acceptable justification** for non-compliance. Systems lacking the functionality must have an improvement plan that commissioners monitor.

**The honest caveat, and it corrects our PRD.** The updated AIS is *not* fully mandatory. Organisations must have "due regard" to it, and it is enforceable mainly where an individual does not receive accessible information, rather than organisations being legally required to follow every clause. NHS England has launched a **national call for evidence** to build the case for making it a mandatory information standard — inviting audits, research and data on impacts such as missed appointments. Healthwatch England has written to the Secretary of State pressing for exactly that.

**How to use this rather than hide it.** A call for evidence on missed appointments and patient outcomes is a request for precisely the dataset Relay generates. The pitch is not "you must comply". It is: *the evidence being asked for nationally does not currently exist, and we produce it as a by-product*.

The PRD's claim that AIS has been "legally binding since August 2016" should be corrected before it reaches a commissioner who knows otherwise.

#### 2.2 The reasonable adjustment flag

DAPB4019, the Reasonable Adjustment Digital Flag, sets the requirements for digital flagging. It is the record-side standard our needs record must interoperate with rather than replace.

#### 2.3 NHS Notify is a national delivery layer that already exists

This materially changes our go-to-market and answers open question Q2 in the PRD.

NHS Notify is NHS England's unified messaging platform, built with CGI. It sends NHS App messages, emails, texts and letters including accessible formats, and selects channel — app first, then email, SMS or paper. Over 257 million messages have been processed through it: roughly 88 million to the NHS App, 87 million by SMS, 59 million email, 22 million letters. NHS England's operational planning guidance now directs providers to offer NHS App-first communications **by default through NHS Notify**, with due regard to digital inclusion, and targets 270 million NHS App messages.

**Three consequences:**

- **Do not build an outbound gateway for England.** Notify is the delivery layer. Relay integrates above it. This removes a large chunk of v1 engineering and a large chunk of competitive risk.
- **"Due regard to digital inclusion" is an unfilled obligation.** App-first by default sits in direct tension with a channel ladder that must put voice and post above app for patients with a recorded need. Relay is the mechanism that resolves the tension and, crucially, evidences that it was resolved. That is a specific, procurable gap.
- **Notify does not close the loop.** It delivers. It does not capture inbound, does not write back to the needs record, does not join the flag to the send log by cohort, and does not correct an in-flight contact. Our position sits precisely in what it does not do.

#### 2.4 Language need is already required in the record

NHS England's May 2025 improvement framework for community language translation and interpreting services directs primary care to record language need in the electronic patient record at the earliest opportunity, include it in referrals, and maximise recording across the practice population. It also calls for clear escalation pathways for incidents where language rights are not met.

That is the ASK step, in national guidance, with no tooling attached.

#### 2.5 Friends and Family Test — the LEARN mandate that already runs

The FFT has been a requirement across NHS-funded services since 2013–2015, covering acute, mental health, community, ambulance, GP and dental. Around two million responses arrive each month, submitted through the Strategic Data Collection Service and published monthly. NHS England describes it as the largest source of patient opinion in the world.

It is also single-question, score-oriented, and structurally biased toward people who can respond in English, in writing, unaided. Everything §6.5 of the PRD says about naming causes rather than scores is an argument aimed directly at this.

**There is live demand.** Lewisham and Greenwich NHS Trust with NHS South East London ICB are running a procurement for an FFT solution specifying multi-channel feedback collection, automated analysis, robust reporting and integration with existing trust systems. That is our Outcome 5 module, being tendered, now.

#### 2.6 Who would spread it in the UK

| **Body** | **Why them** | **Route** |
| --- | --- | --- |
| **Healthwatch England and local Healthwatch** | Triggered the AIS review, campaigning for mandatory status, hold the evidence relationship with patients | Evidence partner first, not a customer. Contribute to the call for evidence |
| **NHS England Accessible Information team** | Own the standard and the self-assessment framework | The call for evidence is an open door |
| **ICBs** | Required to seek assurance from providers | Buyer of the evidence layer across a system, not a single trust |
| **RNIB, SignHealth, British Deaf Association, Mencap** | Community authority; will be asked whether this is acceptable | Co-design, and a veto we should invite early |
| **NIHR and CRNs** | Trial recruitment among under-served groups is a standing failure | Route for the research module |

### 3. Australia

The strongest mandate of the three markets, via two separate levers.

**Hospitals — accreditation-critical.** The NSQHS Standards, second edition, published by the Australian Commission on Safety and Quality in Health Care, comprise eight standards and 148 actions, assessed at action level. Accreditation against the second edition began 1 January 2019 on a three-year cycle. Clinical Governance and Partnering with Consumers together form the overarching clinical governance framework for the remaining six clinical standards. Failure is not a fine — a service that fails can lose accreditation, and with it the right to operate as a recognised health service.

**Aged care — statutory.** The strengthened Aged Care Quality Standards took effect 1 November 2025 under the Aged Care Act 2024, assessed directly by the Aged Care Quality and Safety Commission rather than by external accrediting agencies, with conditions on registration, civil penalties or revocation available for serious findings.

**Mental health — structural.** Victoria's Mental Health and Wellbeing Commission includes Lived Experience Commissioners and embeds lived experience in planning, design, delivery, evaluation and governance.

**Research — a funding condition.** The NHMRC Statement on Consumer and Community Involvement in Health and Medical Research.

**Why Australia may be the better second market than the US.** A clear mandate, a named auditor, a three-year cycle, and no incumbent purpose-built for evidencing consumer partnership. Australian providers currently discharge this through committees, representative panels and periodic surveys — slow, small-n, and structurally biased toward consumers who can already participate in English, in writing, in meetings. Continuous capture in any language and format, with an attributable evidence trail, answers an audit question they are already being asked.

**Who would spread it:** ACSQHC, the Aged Care Quality and Safety Commission, state health departments, and the accrediting agencies themselves.

### 4. United States

**Section 1557 of the Affordable Care Act.** The 2024 final rule took effect 5 July 2024. Covered entities are those conducting or administering health programmes that receive federal financial assistance from HHS, which in practice includes most providers through Medicare and Medicaid participation. Requirements include: taking reasonable steps to provide meaningful access to people with limited English proficiency; free interpreting and translation of important documents; and auxiliary aids and services including braille, large print, captioning, plain-language explanations, qualified sign language interpreters, qualified readers and speech-to-speech transliterators.

By 5 July 2025, covered entities had to provide an annual Notice of Availability of language assistance, displayed prominently in physical locations and online, in English and at least the fifteen languages most commonly spoken by people with limited English proficiency in each state where they operate. Entities with fifteen or more employees must designate a Section 1557 Coordinator. OCR issued a Dear Colleague letter in December 2024 restating these obligations, noting that roughly 68 million people in the United States speak a language other than English at home and 8.2% of them speak English less than very well.

**HCAHPS and value-based purchasing.** HCAHPS constitutes the Person and Community Engagement domain, 25% of the Hospital Value-Based Purchasing Total Performance Score, redistributing a 2% withhold of base operating DRG payments.

**Caveat.** US federal civil-rights enforcement posture is more volatile than the UK or Australian instruments. Build the US case on the statutory obligation and the HCAHPS payment mechanism, both of which are more durable than any single rule's enforcement priority. Verify current enforcement guidance before any US procurement conversation.

**Who would spread it:** health systems with large LEP populations, Federally Qualified Health Centers, Medicaid managed care plans, and the language service providers already holding those contracts — who are potential channel partners rather than only competitors.

### 5. Sources

All accessed 25 July 2026.

**United Kingdom**

- NHS England, *Accessible Information Standard – requirements (DAPB1605)*. [https://www.england.nhs.uk/long-read/accessible-information-standard-requirements-dapb1605/](https://www.england.nhs.uk/long-read/accessible-information-standard-requirements-dapb1605/)
- NHS England, *Accessible Information Standard – implementation guidance* (commissioner assurance, formal incident recording, legacy IT). [https://www.england.nhs.uk/long-read/accessible-information-standard-implementation-guidance/](https://www.england.nhs.uk/long-read/accessible-information-standard-implementation-guidance/)
- NHS Standards Directory, *Accessible Information*, DAPB1605 Amd 30/2025, v1.1.0, published 3 July 2025, status active. [https://standards.nhs.uk/published-standards/accessible-information](https://standards.nhs.uk/published-standards/accessible-information)
- NHS England, *Accessible Information Standard – accessible versions* (national call for evidence on mandatory status; page updated 7 January 2026). [https://www.england.nhs.uk/publication/accessible-information-standard-accessible-versions/](https://www.england.nhs.uk/publication/accessible-information-standard-accessible-versions/)
- Healthwatch England, response to the updated AIS (sixth "review" stage; self-assessment; March 2027; letter to the Secretary of State). [https://www.healthwatch.co.uk/news/2025-07-18/updated-accessible-information-standard-now-available](https://www.healthwatch.co.uk/news/2025-07-18/updated-accessible-information-standard-now-available)
- RNIB, *NHS Accessible Information Standard FAQs* (AIS 2025 not fully mandatory). [https://www.rnib.org.uk/campaign-with-us/support-a-campaign/my-info-my-way/nhs-accessible-information-standard-frequently-asked-questions/](https://www.rnib.org.uk/campaign-with-us/support-a-campaign/my-info-my-way/nhs-accessible-information-standard-frequently-asked-questions/)
- NHS England Digital, *DAPB1605: Accessible Information*. [https://digital.nhs.uk/data-and-information/information-standards/governance/latest-activity/standards-and-collections/dapb1605-accessible-information](https://digital.nhs.uk/data-and-information/information-standards/governance/latest-activity/standards-and-collections/dapb1605-accessible-information)
- NHS England Digital, *Our digital-first approach to patient communications* (NHS Notify, App-first planning guidance, 270 million target). [https://digital.nhs.uk/about-nhs-digital/digital-first-messaging](https://digital.nhs.uk/about-nhs-digital/digital-first-messaging)
- NHS England Digital, *NHS Notify*. [https://digital.nhs.uk/services/nhs-notify](https://digital.nhs.uk/services/nhs-notify)
- CGI, *A new era of patient communications: NHS England embraces unified messaging* (257 million messages, channel split). [https://www.cgi.com/uk/en-gb/case-study/health/new-era-patient-communications-nhs-england-embraces-unified-messaging](https://www.cgi.com/uk/en-gb/case-study/health/new-era-patient-communications-nhs-england-embraces-unified-messaging)
- NHS England, *Improvement framework: community language translation and interpreting services*, May 2025 (record language need in the EPR; escalation pathways). [https://www.england.nhs.uk/long-read/improvement-framework-community-language-translation-and-interpreting-services/](https://www.england.nhs.uk/long-read/improvement-framework-community-language-translation-and-interpreting-services/)
- NHS England, *Friends and Family Test*. [https://www.england.nhs.uk/fft/](https://www.england.nhs.uk/fft/)
- NHS England Digital, *Friends and Family Test (FFT) data collection* (mandatory scope and dates). [https://digital.nhs.uk/data-and-information/data-collections-and-data-sets/data-collections/friends-and-family-test-fft-data-collection](https://digital.nhs.uk/data-and-information/data-collections-and-data-sets/data-collections/friends-and-family-test-fft-data-collection)
- Find a Tender, *Provision of NHS Friends and Family Test Solution*, Lewisham and Greenwich NHS Trust with NHS South East London ICB. [https://www.find-tender.service.gov.uk/procurement/ocds-h6vhtk-064ab9](https://www.find-tender.service.gov.uk/procurement/ocds-h6vhtk-064ab9)
- NHS Shared Business Services, *Interpretation and Translation Services Framework Agreement SBS10519*, 6 November 2025 to 5 November 2027, extendable to 2029. [https://www.sbs.nhs.uk/services/framework-agreements/interpretation-and-translation-services/](https://www.sbs.nhs.uk/services/framework-agreements/interpretation-and-translation-services/)
- NHS Commercial Solutions, *Language Services* framework supplier list. [https://www.commercialsolutions-sec.nhs.uk/frameworks/language-services](https://www.commercialsolutions-sec.nhs.uk/frameworks/language-services)
- Association of Translation Companies, *Public Sector News*, September 2025 (fractured NHS language procurement across multiple frameworks). [https://atc.org.uk/atc-public-sector-news-september/](https://atc.org.uk/atc-public-sector-news-september/)
- NHS digital service manual, *Writing NHS messages*. [https://service-manual.nhs.uk/content/writing-nhs-messages](https://service-manual.nhs.uk/content/writing-nhs-messages)

**Australia** 19. Australian Commission on Safety and Quality in Health Care, *FAQs about partnering with consumers in the NSQHS Standards (second edition)*. [https://www.safetyandquality.gov.au/faqs-about-partnering-consumers-nsqhs-standards-second-edition](https://www.safetyandquality.gov.au/faqs-about-partnering-consumers-nsqhs-standards-second-edition) 20. ACSQHC, *NSQHS Standards (second edition)*. [https://www.safetyandquality.gov.au/topics/nsqhs-standards-second-edition](https://www.safetyandquality.gov.au/topics/nsqhs-standards-second-edition) 21. ACSQHC, *Introduction to the NSQHS Standards* fact sheet (eight standards, 151 actions). [https://www.safetyandquality.gov.au/sites/default/files/resources/attachments/Fact-sheet-1-Intro-to-the-National-Safety-and-Quality-in-Health-Service-Standards-2nd-ed.pdf](https://www.safetyandquality.gov.au/sites/default/files/resources/attachments/Fact-sheet-1-Intro-to-the-National-Safety-and-Quality-in-Health-Service-Standards-2nd-ed.pdf) 22. QIP, *NSQHS Standards* (accreditation from 1 January 2019; clinical governance framework). [https://www.qip.com.au/standards/national-safety-and-quality-health-service-nsqhs-standards/](https://www.qip.com.au/standards/national-safety-and-quality-health-service-nsqhs-standards/) 23. TalentMed, *NSQHS Standards explained*, 2026 (three-year cycle, enforceability). [https://talentmed.edu.au/quality-auditing/nsqhs-standards-explained-plain-english/](https://talentmed.edu.au/quality-auditing/nsqhs-standards-explained-plain-english/) 24. TalentMed, *Aged Care Quality Standards explained* (strengthened Standards from 1 November 2025, Aged Care Act 2024, ACQSC). [https://talentmed.edu.au/quality-auditing/aged-care-quality-standards-explained/](https://talentmed.edu.au/quality-auditing/aged-care-quality-standards-explained/) 25. Victorian Department of Health, *Lived experience*. [https://www.health.vic.gov.au/mental-health-reform/lived-experience](https://www.health.vic.gov.au/mental-health-reform/lived-experience) 26. NHMRC, *Statement on Consumer and Community Involvement in Health and Medical Research*. [https://www.nhmrc.gov.au/about-us/publications/statement-consumer-and-community-involvement-health-medical-research](https://www.nhmrc.gov.au/about-us/publications/statement-consumer-and-community-involvement-health-medical-research)

**United States** 27. HHS Office for Civil Rights, *Dear Colleague letter on the language access provisions of the Section 1557 final rule*, 5 December 2024. [https://www.hhs.gov/sites/default/files/ocr-dcl-section-1557-language-access.pdf](https://www.hhs.gov/sites/default/files/ocr-dcl-section-1557-language-access.pdf) 28. Morgan Lewis, *ACA Section 1557: new language accessibility requirements* (Notice of Availability, 5 July 2025, fifteen languages, 45 CFR §92.11(b)). [https://www.morganlewis.com/blogs/healthlawscan/2025/01/affordable-care-act-section-1557-new-language-accessibility-requirements](https://www.morganlewis.com/blogs/healthlawscan/2025/01/affordable-care-act-section-1557-new-language-accessibility-requirements) 29. American Hospital Association, *HHS clarifies language access requirements* (auxiliary aids and services enumerated). [https://www.aha.org/news/headline/2024-12-06-ocr-clarifies-language-access-requirements-certain-individuals](https://www.aha.org/news/headline/2024-12-06-ocr-clarifies-language-access-requirements-certain-individuals) 30. National Health Law Program, *What is required under Title VI and Section 1557 to ensure language access for individuals with limited English proficiency*, 2025 update. [https://healthlaw.org/resource/what-is-required-under-title-vi-and-section-1557-to-ensure-language-access-for-individuals-with-limited-english-proficiency/](https://healthlaw.org/resource/what-is-required-under-title-vi-and-section-1557-to-ensure-language-access-for-individuals-with-limited-english-proficiency/) 31. American Translators Association, *Section 1557 and language access: who, what, how* (1557 Coordinator requirement). [https://www.atanet.org/client-assistance/blog-section-1557-of-the-affordable-care-act-and-language-access-who-what-how/](https://www.atanet.org/client-assistance/blog-section-1557-of-the-affordable-care-act-and-language-access-who-what-how/)

**Note on secondary sources.** Items 5, 6, 10, 17, 22, 23, 24, 28 and 29 are commentary or vendor sources summarising primary instruments. Verify against the primary document — the standard itself, the NSQHS Standards, the Aged Care Act 2024 and Rules 2025, and 45 CFR Part 92 — before using any figure in a funding or procurement submission.
