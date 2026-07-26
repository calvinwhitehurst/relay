# Relay — Figma Make prompts

**Version:** 1.0 · 25 July 2026
**Purpose:** paste-ready prompts for Figma Make. Translated from `09-relay-key-screens-brief.md` into plain generation language — no internal requirement IDs, no design system named.
**Visual direction:** intentionally left open. Each prompt asks for a healthcare-appropriate, trustworthy visual treatment rather than naming a system, so Figma Make (or a designer) has room to propose one before `08`'s system decision is locked.

**How to use this:** paste the shared context once at the start of a Figma Make session, then paste each screen prompt one at a time. Screens marked "same payload" should be generated in the same session so the content stays consistent across them.

---

## Shared context — paste this first

> I'm designing a product called Relay: a health service communications platform. It sends appointment letters, reminders and check-in messages to patients, automatically adapting language, reading level, and format (text, audio, video, print) to each patient's recorded communication needs. It also lets clinical and administrative staff manage responses, escalations, and interpreter-supported video calls, and lets service managers see evidence of who was actually reached.
>
> Two very different audiences use this product:
> - **Patients**, often under stress, sometimes with low literacy, low vision, deafness, or limited English. These screens need to feel calm, plain, and trustworthy — like official health correspondence, not like a tech product. Nothing clever, nothing playful.
> - **Staff** — nurses, administrators, service managers — working fast, under time pressure, in busy queues. These screens need to be dense, scannable, and fast to act on. Never precious, never decorative.
>
> Some hard rules that apply across every screen, regardless of visual style:
> - Never show a status, priority level, or urgency using colour alone — always pair colour with a text label and an icon.
> - Never invent or simulate sign language interpretation with an avatar, animation, or AI character. If a screen involves a sign language interpreter, that's always a real human on video, or a clearly labelled placeholder if this is just a mockup.
> - Never let the product sound falsely reassuring. It never tells a patient their symptoms are or aren't serious — only what will happen next and when.
> - Never show a single "compliance percentage" without also showing the underlying counts it's built from.
> - Empty states matter as much as full ones — an empty list or an empty data row is often the most important thing on the screen, and should look intentional and explained, not broken.
> - Don't lock this to any particular design system yet. Propose a clean, accessible, calm visual direction appropriate to healthcare — I'll decide on a system separately.

---

## 1. Nurse escalation queue and backlog

> Design a screen for a hospital nurse checking on patient escalations during a shift — cases where an automated check-in call or message flagged a concerning symptom and needs a clinician's attention.
>
> Show a list of open escalations, grouped by urgency level (use 3–4 levels, e.g. "Band 1" through "Band 4" rather than words like "high risk" — the level describes how fast someone needs to respond, not how sick the patient is). Each row needs: the urgency level, how long it's been waiting, the patient's name, a one-line reason it was flagged (e.g. "Wound warmth reported, over 24 hours"), who it's assigned to, and a quick "acknowledge" action reachable without opening the row.
>
> Include a state where an item has gone unacknowledged past its target time and has auto-escalated to someone else — show clearly who it went to and when, in a way that's noticeable but not alarming.
>
> Below the main list, include a smaller, collapsed "backlog" section for escalations that have been dealt with but still need their outcome logged — collapsed by default with just a count shown.
>
> Include an empty state for when there are no open escalations — it should still show useful information, like "Last closed: 14:32, acknowledged in 4 minutes," rather than just being blank.
>
> This is a screen a nurse will glance at on a phone, possibly one-handed, so keep the most important information (urgency, wait time, one-line reason, who it's assigned to) visible without scrolling or tapping into detail.

---

## 2. Escalation detail card

> Design the detail view a clinician sees when they open one escalation from a queue (this pairs with the previous screen — build them so the queue row is clearly a summary of this card).
>
> At the top, show the urgency level, how long it's been waiting, the patient, and the reason — the same information from the list, now with room to breathe.
>
> Below that, show:
> - The patient's own words, exactly as captured (a quote, or a playable audio clip if this were a voice interaction), shown prominently — before any interpreted or summarised version.
> - Any structured information pulled from what the patient said (for example: "Symptom: warmth around wound. Duration: since yesterday."), clearly labelled as extracted from the patient's own statement, not as a clinical assessment.
> - Which rule caused this to be flagged (e.g. "Triggered by: post-surgical wound check, rule 14 — warmth reported for over 24 hours") — this should read like a transparent, inspectable reason, not a black-box score.
> - The full recent conversation history with this patient.
> - Any recorded communication needs for this patient (e.g. preferred language, how they should be contacted back).
>
> Include a clear "acknowledge and take ownership" action, and a "reassign" action. Once acknowledged, show who acknowledged it and when.
>
> Keep the tone clinical and neutral throughout — this should never read as an alarm or a diagnosis, only as organised information for a human to act on.

---

## 3. Feedback and evidence dashboard

> Design a dashboard for a hospital administrator (a patient experience or compliance lead) who needs to prove to an external auditor or regulator that patients are actually being reached in the format and language they need — not just that letters were sent.
>
> The centrepiece is not a single percentage. Show it as a chain of counts, like: "1,204 patients flagged with a communication need → 1,204 sent in that format → 1,061 confirmed matching → 946 confirmed reached." Make this chain visually clear as a sequence, not a stat card.
>
> Below that, break the same numbers down by patient group (for example: by language, by disability, by age band). Critically — include at least one group with no data recorded at all, and show that row explicitly rather than omitting it, with copy like "No recorded need for this group — this doesn't mean zero patients, it means zero information."
>
> On the same screen (not a separate tab), include a section showing measurement quality by group — for example, how accurately an automated system understood different accents or speech patterns, so any gaps in service quality by group are visible in the same place as the reach numbers, not hidden elsewhere.
>
> Also on the same screen, include a "findings" section: real, specific issues discovered from patient feedback, written as plain statements of what went wrong (e.g. "14 patients didn't understand when to restart their medication after surgery") rather than as a score or rating. Each finding should show who's responsible for fixing it and by when — and if a finding has no owner assigned yet, show that gap explicitly rather than hiding it.
>
> Every number on this screen should feel clickable — allow drilling from a summary number down to the individual records behind it.
>
> Small groups (under 5 people) should show as "suppressed — too few to display" rather than a blank space, to protect privacy without looking broken.
>
> This is a desktop-first screen for someone building a report, not a phone screen.

---

## 4. Instrument builder (research questionnaire tool)

> Design a tool for a research coordinator building a patient questionnaire (like a health outcomes survey) that needs to be delivered consistently across text, audio, easy-read, and translated formats — while staying scientifically valid, meaning the actual wording can't drift between versions.
>
> Include an authoring area where a researcher writes each question once.
>
> Include a "lock" state: once a questionnaire is finalised and validated, it becomes uneditable — attempting to edit a locked question should show a clear, calm block message like "This question is locked and validated. It can't be edited or auto-translated. Request an official translation instead." — similar in spirit to how you might handle "someone tried to edit a legally reviewed document."
>
> Include a live preview panel showing the same question rendered side-by-side in multiple formats (plain text, easy-read, audio transcript, and a translated language) so the researcher can see all versions at once.
>
> If a question depends on a sense a patient might not have (for example, a question that requires seeing something), show a visible flag that this question gets substituted for those patients, and that the substitution is recorded.
>
> Include a simple response summary view showing collected answers along with metadata about how each was delivered (which format, language, and version).
>
> Label this screen clearly as an upcoming feature, not something live today — treat it visually as a "coming soon" or "in development" concept rather than a finished tool.

---

## 5. Content comparison view (internal QA tool)

> Design an internal tool for a content reviewer whose job is to check that all the different versions of a single patient message — plain text, easy-read, large print, translated, and an audio version — actually say the same thing before they're approved for wider use. This is different from a quick approval checklist; this person is checking for subtle differences in meaning or tone across versions, not just checking facts are correct.
>
> Show all five versions of one message side by side in columns, each clearly labelled (e.g. "Plain language," "Easy read," "Large print," "Bengali translation," "Audio — transcript").
>
> Include a small confirmation note stating that critical details (dates, times, locations) have already been automatically verified as identical across all versions — so the reviewer knows their job is to focus on tone, warmth, and clarity, not fact-checking.
>
> If a back-translation is available (translating the Bengali version back into English so an English-speaking reviewer can sanity-check it), show it as a clearly labelled aid next to the translated column.
>
> Include a "flag for review" action on any individual version, with a short comment field, that would route back to whoever produces that version — distinguish this from a simple approve/reject, since the goal here is improving the content, not blocking a send.
>
> This is a desktop tool for careful side-by-side reading, not a mobile screen. On smaller screens it can stack instead of showing columns, but each version should show the same full content either way.

---

## 6. Patient SMS conversation (phone mockup)

> Design a realistic phone mockup showing a text message conversation between a health service and a patient about an upcoming appointment.
>
> Show the health service's messages as short, plain, and action-first — leading with what the patient needs to know and do, not with a greeting or preamble. For example: "Your eye operation is Tue 12 Aug. Do not eat after midnight Mon. Reply YES to confirm or CALL to speak to someone." Avoid long paragraphs; each message should be short and clear.
>
> Include a second scenario in the same phone frame (or as a second screen) showing a correction message — a previous message turned out to be wrong, and this new message needs to clearly say so before giving the correct information. For example: "CORRECTION: ignore the message sent Tuesday about your operation. Correct info: Tue 12 Aug, 7:30am. Do not eat after midnight Monday."
>
> Show the sender as a clearly named, recognisable contact (not a generic short code or unnamed number) — trust and recognition matter here, since patients are more likely to respond to a number or name they've seen before.
>
> Include the patient's reply in the thread, and always include an easy way to reach a real person, shown directly in the message thread (e.g. "Reply CALL to speak to someone.").
>
> Keep this warm but plain — no exclamation marks, no cheerful tone, just clear and respectful.

---

## 7. Patient video call with sign language interpreter (phone or tablet mockup)

> Design a mockup of a video call screen for a Deaf patient having an appointment-related conversation with the help of a professional sign language interpreter.
>
> Include a "waiting to connect" state that shows a specific, concrete estimate — like "Interpreter joining — about 3 minutes" — never a vague "Connecting…" spinner.
>
> Include an in-call state with three tiles or areas: the patient, the clinician, and the interpreter. The interpreter's video should be shown at least as large as the clinician's — sized so their hands and signing space are never cropped, since the interpreter is the main way the conversation actually happens.
>
> Show the interpreter's name and professional registration status as plain visible text near their video tile (e.g. "Nadia F. · Registered interpreter · Verified today") rather than just a badge icon.
>
> Include a connection-lost state that offers a clear fallback (e.g. continuing by text with the same interpreter) rather than simply ending the call.
>
> **Important constraint:** do not generate, animate, or imply any kind of AI or avatar-based sign language interpretation anywhere on this screen. The interpreter must always be a real person on video. If you need a placeholder because there's no real video available, use a simple labelled static image or card that says something like "Interpreter session — placeholder for demo," never an animated figure or avatar.
>
> Keep the interface calm and uncluttered — standard call controls (mute, end call, captions) should be present but not dominate the screen.

---

## 8. Translated appointment letter (patient-facing document)

> Design a printed appointment letter for a patient who reads Bengali and needs large print and plain language — this should look like a real piece of official health correspondence, not a product screen or app interface.
>
> The letter should open immediately with the key information — what the appointment is for and when — before any letterhead-style preamble. For example, the first visible line of content should be something like: "Your eye operation is on Tuesday 12 August at 7:30am. Do not eat after midnight on Monday." Everything else (further instructions, contact details, hospital information) follows after that.
>
> Write the content in Bengali script, in a large, clear typeface appropriate for low-vision reading, with generous line spacing.
>
> Include a small, clearly visible way to access an audio version of the same letter (for example, a QR code or short instructions to call a number) — but make sure it's clearly presented as an additional option, not the only way to get the information, since a phone call offering the same content should also exist.
>
> Also design a second version of this same letter as a correction notice: it must open by clearly stating that a previous letter (sent on a specific date, about a specific appointment) was incorrect and should be ignored, before presenting the correct information. For example: "The letter you received on Tuesday about your eye operation was wrong. Please ignore it. Here is the correct information: your operation is Tuesday 12 August at 7:30am..."
>
> This should look and feel like trustworthy official correspondence — the goal is that the letter itself, not any app or brand, is what the patient notices.

---

## Notes for whoever runs these through Figma Make

- **Screens 6, 7 and 8 should be generated using the same appointment scenario** (same patient name if you use one, same date, same procedure) so they visibly read as three outputs of one underlying message — that consistency is part of what the demo needs to prove.
- **Screen 4 is intentionally the least polished ask** — it's a future feature, so a rougher or more conceptual output from Figma Make is fine and arguably more honest than a fully finished screen.
- If Figma Make proposes a visual direction you like for the patient screens (6, 7, 8) that's warmer or more "official document" feeling, and a different, denser direction for the staff screens (1, 2, 3, 5), that split is expected and correct — don't ask it to unify them into one visual system yet.