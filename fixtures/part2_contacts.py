"""
Relay synthetic fixture pack — payloads, renditions, channel locks, the
illustrative red-flag ruleset and the outcome vocabulary.

Reconstructed. Unlike part1 and part3, nothing here survived in the pack's
output — `03-payloads.json` and `07-escalations.json` are both among the ten
missing files — so this module is authored against the interface `build.py`
uses and against the channel mutability model in the blueprint.

Where a value had to be chosen, it is chosen to match
`docs/relay-service-blueprint.v1.json` rather than invented independently. The
blueprint is canonical; a fixture pack that disagrees with it about when a
letter locks is worse than no fixture pack.
"""
import part1_people as P

rng = P.rng

# ---------------------------------------------------------------- outcomes
# Index-addressed: build.py does C.OUTCOMES[code] with code 0..6, and
# 14-metrics.json pins these exact labels. Order is load-bearing.
OUTCOMES = [
    "non_response",                 # 0 — three failed ladder attempts. A signal, not an absence.
    "immediate_concern_clinician",  # 1 — routed to a named human, never assessed by the platform
    "wrong_service_redirect",       # 2 — recorded as a finding, because a misroute is a service defect
    "add_to_record",                # 3 — patient-reported, never overwriting a clinician entry
    "connect_to_service",           # 4 — rebook, cancel, callback, interpreter
    "service_learning",             # 5 — cohort-level only, never an individual score
    "research_or_trial",            # 6 — research consent scope, separate from care
]

# ---------------------------------------------------------------- ruleset
# Illustrative, versioned and clinically owned in the real system. The match is
# deterministic and the routing that follows is too — no model decides a band.
#
# `band` and `type` are read directly by build.py. Phrases are indicative only;
# a real lexicon is clinical authoring work, not a fixture concern.
RULESET = {
    "id": "red-flag-lexicon",
    "version": "rf-lexicon-v0.3.1-illustrative",
    "status": "illustrative",
    "clinical_owner": "SYN-S5",
    "match": "deterministic",
    "note": (
        "ILLUSTRATIVE ONLY. Not a validated clinical rule set and must never be "
        "presented as one. Its purpose in the pack is to show that banding is "
        "rule-based, versioned and auditable — not to be clinically correct."
    ),
    "rules": [
        {"id": "RF-BLEED-01", "type": "phrase", "band": "band_1",
         "phrase": "bleeding that will not stop",
         "action": "Route to on-call within 15 minutes"},
        {"id": "RF-BREATH-01", "type": "phrase", "band": "band_1",
         "phrase": "cannot catch my breath",
         "action": "Route to on-call within 15 minutes"},
        {"id": "RF-DOSE-01", "type": "phrase", "band": "band_1",
         "phrase": "took double the dose",
         "action": "Route to on-call within 15 minutes"},
        {"id": "RF-WOUND-01", "type": "phrase", "band": "band_2",
         "phrase": "wound is hot and swollen",
         "action": "Clinician review within 2 hours"},
        {"id": "RF-TEMP-01", "type": "threshold", "band": "band_2",
         "field": "temperature_c", "operator": ">", "value": 38.5,
         "action": "Clinician review within 2 hours"},
        {"id": "RF-PAIN-01", "type": "threshold", "band": "band_2",
         "field": "pain_score_0_10", "operator": ">=", "value": 8,
         "action": "Clinician review within 2 hours"},
        {"id": "RF-CONFUSED-01", "type": "phrase", "band": "band_2",
         "phrase": "confused since yesterday",
         "action": "Clinician review within 2 hours"},
        {"id": "RF-SUPPLY-01", "type": "phrase", "band": "band_3",
         "phrase": "ran out of tablets",
         "action": "Administrative follow-up within 1 working day"},
        {"id": "RF-MISSED-01", "type": "phrase", "band": "band_3",
         "phrase": "missed my appointment",
         "action": "Administrative follow-up within 1 working day"},
    ],
    "excluded_by_design": [
        "individual_risk_score",
        "deterioration_prediction",
        "clinical_prioritisation",
        "triage_decision",
    ],
}

# ---------------------------------------------------------------- channel locks
# Mirrors channels[].mutability in the blueprint. recall_window_h is the
# blueprint's ISO 8601 duration expressed in hours, because build.py does
# arithmetic with it.
#
# The letter's 18 hours is the number the whole correction demo turns on:
# advance the clock four hours and the same code returns a different answer.
DELIVERY_LOCKS = {
    "sms": {
        "lock_event": "DELIVERY_DISPATCHED", "recall_window_h": 0,
        "mode": "supersede", "cost": "low", "recallable": False,
        "note": "Cannot be unsent. A corrected message is cheap and immediate, but the patient now holds two — which is why reconciliation is a guard and not a nicety.",
    },
    "email": {
        "lock_event": "DELIVERY_DISPATCHED", "recall_window_h": 0,
        "mode": "supersede", "cost": "low", "recallable": False,
        "note": "Same thread, superseding message.",
    },
    "letter": {
        "lock_event": "PRINT_BATCH_CUTOFF", "recall_window_h": 18,
        "mode": "recall_then_reissue", "cost": "high", "recallable": True,
        "arrival_lag_days": 3,
        "note": "Correctable only before the print partner batch closes. After handoff it is unrecallable and carries a cost and an arrival lag.",
    },
    "braille": {
        "lock_event": "BRAILLE_PRODUCTION_START", "recall_window_h": 4,
        "mode": "recall_then_reissue", "cost": "very_high", "recallable": True,
        "arrival_lag_days": 6,
        "note": "Externally provisioned and slow. The hold policy exists mostly for this channel.",
    },
    "voice": {
        "lock_event": "CALL_ENDED", "recall_window_h": None,
        "mode": "switch_in_session", "cost": "medium", "recallable": True,
        "note": "The only channel where a language error is corrected without the patient ever receiving the wrong version.",
    },
    "video": {
        "lock_event": "INTERPRETER_SESSION_START", "recall_window_h": None,
        "mode": "rebook_interpreter", "cost": "very_high", "recallable": True,
        "note": "A language error here is an interpreter change against constrained supply, not a rendition change.",
    },
    "in_person": {
        "lock_event": "INTERPRETER_SESSION_START", "recall_window_h": None,
        "mode": "rebook_interpreter", "cost": "very_high", "recallable": True,
        "note": "Tactile and hands-on interpreting. Rebooking runs on days rather than minutes.",
    },
}

# ---------------------------------------------------------------- renditions
# What gets produced for a given recorded format. Every list includes
# plain_language because the plain-language rendition is the source the others
# derive from — and it is what the audio is voiced from.
RENDITION_TARGETS = {
    "standard_print": ["plain_language"],
    "easy_read": ["plain_language", "easy_read"],
    "large_print": ["plain_language", "large_print"],
    "braille": ["plain_language", "braille"],
    "audio": ["plain_language", "audio"],
    "digital": ["plain_language"],
}

# Which targets are a translation, and which cannot be translated at all.
_TRANSLATABLE = {"plain_language", "easy_read", "large_print", "braille", "audio"}

# Gate reason codes are a fixed enumerated list, not free text. A block a human
# cannot act on is a block that gets cleared to make the queue go down.
REASON_CODES = [
    "ENTITY_TIME_DRIFT",
    "ENTITY_DATE_DRIFT",
    "ENTITY_DOSE_MISMATCH",
    "ENTITY_PHONE_MISMATCH",
    "ENTITY_LOCATION_MISSING",
    "GLOSSARY_TERM_FREE_TRANSLATED",
]

GATE_RULESET_VERSION = "gate-entity-rules-v1.4.0"


def make_rendition(rid, target, need_fmt, need_lang, need_ver):
    """One rendition with its safety-gate result.

    Two things here are deliberate rather than incidental.

    The gate blocks at a low but non-zero rate. A pack with a zero block rate
    would be a pack in which the gate is not working — 14-metrics.json says
    exactly that about gate_block_rate having no target.

    Easy read never releases without human approval. A corrected easy read
    re-enters review and does not inherit a prior approval, so `human_review`
    is a state on the rendition rather than a flag on the payload.
    """
    is_easy_read = target == "easy_read"
    translated = bool(need_lang) and need_lang not in ("en-GB", "sgn-gb") and target in _TRANSLATABLE

    # Entity drift is more likely where a translation happened, because that is
    # where the numerals change script. An Urdu rendition writes 2:30pm as
    # ۲:۳۰ — no shared characters, so a string comparison would either block
    # everything or nothing. The gate compares normalised semantic values.
    block_p = 0.055 if translated else 0.02
    blocked = rng.random() < block_p

    gate = {
        "result": "blocked" if blocked else "passed",
        "rule_version": GATE_RULESET_VERSION,
        "reason_code": rng.choice(REASON_CODES) if blocked else None,
        "rule_id": None,
        "checked": ["date", "time", "location", "dose", "quantity", "phone", "named_contact"],
        "comparison": "normalised_semantic_value",
        "model_used": False,
        "note": None if blocked else "Entity values matched on normalised semantic value, not on string equality.",
    }
    if blocked:
        gate["rule_id"] = {
            "ENTITY_TIME_DRIFT": "GATE-TIME-01",
            "ENTITY_DATE_DRIFT": "GATE-DATE-01",
            "ENTITY_DOSE_MISMATCH": "GATE-DOSE-01",
            "ENTITY_PHONE_MISMATCH": "GATE-PHONE-01",
            "ENTITY_LOCATION_MISSING": "GATE-LOC-01",
            "GLOSSARY_TERM_FREE_TRANSLATED": "GATE-GLOSS-01",
        }[gate["reason_code"]]
        gate["routed_to"] = "SYN-S5"
        gate["auto_retried"] = False

    if is_easy_read:
        # Mandatory human review. Most are still waiting, which is honest: easy
        # read approval is the slowest step in the whole pipeline.
        status = rng.choices(
            ["awaiting_approval", "approved", "returned_to_author"],
            weights=[52, 40, 8],
        )[0]
    else:
        status = "not_required"

    approved = status in ("approved", "not_required")

    return {
        "id": rid,
        "target": target,
        "format": need_fmt,
        "language": need_lang if translated else "en-GB",
        "needs_record_version": need_ver,
        "translated": translated,
        # Perso-Arabic script renders digits differently. Recorded so a re-gate
        # reproduces the same bytes.
        "numeral_system": "arab" if need_lang == "ur" else "latn",
        "direction": "rtl" if need_lang in ("ur", "ar") else "ltr",
        "slots_sent_to_translation_provider": False,
        "gate": gate,
        "human_review": {
            "required": is_easy_read,
            "status": status,
            "owner_id": "SYN-S6" if is_easy_read else None,
            "inherits_prior_approval": False,
        },
        # A rendition is released only if it passed the gate AND cleared review.
        "released": (not blocked) and approved,
        "model_id": "synthetic-render-v1" if target != "braille" else None,
        "voice_id": "synthetic-voice-01" if target == "audio" else None,
        "seed": P.SEED if target == "audio" else None,
    }


# ---------------------------------------------------------------- payloads
# Channel-neutral content. `type` drives the ladder (ask_open cannot go by
# letter, which supports reply-by-code only) and `fields` drives extraction.
PAYLOAD_LIBRARY = [
    {"id": "PL-APPT-01", "type": "inform", "pathway_id": "*",
     "title": "Appointment confirmation",
     "entities": ["date", "time", "location", "phone"],
     "note": "The v0 fixture letter. Carries every entity class the gate checks."},
    {"id": "PL-PREP-01", "type": "inform", "pathway_id": "PW-ENDO-PREP",
     "title": "Preparation instructions",
     "entities": ["date", "time", "dose", "phone"]},
    {"id": "PL-CONFIRM-01", "type": "ask_structured", "pathway_id": "*",
     "title": "Can you attend?",
     "fields": ["attendance_confirmed"],
     "entities": ["date", "time"]},
    {"id": "PL-WOUND-01", "type": "ask_structured", "pathway_id": "PW-ORTHO-DC",
     "title": "How is your wound?",
     "fields": ["pain_score_0_10", "wound_appearance", "temperature_c"]},
    {"id": "PL-MEDS-01", "type": "ask_structured", "pathway_id": "PW-ANTICOAG",
     "title": "Are you taking your medicines as prescribed?",
     "fields": ["medicines_taken_as_prescribed", "tablets_remaining", "repeat_ordered"]},
    {"id": "PL-DIAB-01", "type": "ask_structured", "pathway_id": "PW-DIAB-REV",
     "title": "Before your annual review",
     "fields": ["medicines_taken_as_prescribed", "repeat_ordered"]},
    {"id": "PL-MAT-01", "type": "ask_structured", "pathway_id": "PW-MAT-AN",
     "title": "Before your antenatal appointment",
     "fields": ["attendance_confirmed"],
     "entities": ["date", "time", "location"]},
    {"id": "PL-CMHT-01", "type": "ask_open", "pathway_id": "PW-CMHT",
     "title": "How have things been since we last spoke?"},
    {"id": "PL-EXP-01", "type": "ask_open", "pathway_id": "*",
     "title": "What happened, and how was it?",
     "instrument_id": "INS-OPEN-01",
     "note": "One open question. No scale, no stars, no recommend score anywhere in this pack."},
    {"id": "PL-POLL-01", "type": "ask_structured", "pathway_id": "*",
     "title": "What would help most next time?",
     "instrument_id": "INS-POLL-01",
     "fields": [],
     "note": "The cheap ask. Runs on a letter reply slip, which is how it reaches cohorts an open question misses."},
    {"id": "PL-VAL-01", "type": "ask_structured", "pathway_id": "*",
     "title": "Experience instrument",
     "instrument_id": "INS-VAL-01",
     "fields": [],
     "note": "Validated and locked. Never reworded, never machine-translated."},
]
