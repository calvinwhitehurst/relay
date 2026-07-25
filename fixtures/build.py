"""
Relay synthetic fixture pack — builder.

Run:  python3 build.py
Out:  ../out/*.json, ../out/csv/*.csv

Deterministic: same seed in, same bytes out.
"""
import json, csv, os, datetime as dt, collections
import part1_people as P
import part2_contacts as C
import part3_learn as L

rng = P.rng
T0 = P.T0
OUT = os.path.join(os.path.dirname(__file__), "..", "out")
os.makedirs(os.path.join(OUT, "csv"), exist_ok=True)

WEEKS = 12
WINDOW_START = T0 - dt.timedelta(days=7 * WEEKS)

patients = P.HERO_PATIENTS + P.build_background(320)
by_id = {p["id"]: p for p in patients}

threads, deliveries, responses, theme_obs, events = [], [], [], [], []
escalations, exceptions, findings = [], [], []
instrument_responses = []

seq = collections.Counter()

def nid(prefix):
    seq[prefix] += 1
    return f"{prefix}-{seq[prefix]:05d}"

def ev(name, at, **kw):
    events.append({"event": name, "at": P.iso(at), **kw})


# ---------------------------------------------------------------- channel ladder
def resolve_channel(p, payload_type):
    rec = p.get("needs_record")
    if not rec:
        # Cold start. The ladder falls back to the org default, which is exactly the
        # failure mode the product exists to make visible.
        return "letter", "org_default_fallback"
    for ch in rec["channel_preference"]:
        if payload_type == "ask_open" and ch in ("letter", "braille"):
            continue  # letter supports reply-by-code only
        if rec.get("deafblind") and ch == "video":
            continue
        return ch, "needs_record_preference"
    return rec["permitted_channels"][0], "permitted_fallback"


def response_probability(p, format_matched, lang_matched, channel):
    """Not a risk score. A synthetic generator parameter, used only to shape the pack
    so that response gaps by cohort are visible. It is not written to any record."""
    base = 0.30
    if format_matched: base += 0.22
    if lang_matched:   base += 0.20
    if channel in ("voice", "sms"): base += 0.08
    if p["cohort"].get("age_band") == "80+": base -= 0.07
    if p["cohort"].get("first_language_english") is False: base -= 0.16
    if p["cohort"].get("speech_condition") not in (None, "none") and channel == "voice":
        base -= 0.12
    if not p.get("needs_record"): base -= 0.18
    return max(0.03, min(0.92, base))


# Themes that are hand-seeded (§ seed_narratives) are excluded from random assignment,
# otherwise the noise swamps the cases the demo script depends on.
SEEDED_ONLY = {"TH-ANTICOAG-RESTART", "TH-WRONG-DOSE-TAKEN",
               "TH-QR-UNUSABLE", "TH-CARER-EXCLUDED", "TH-PHONE-MENU-STAMMER"}
THEME_POOL_MAPPED = [t["id"] for t in L.THEMES
                     if t["taxonomy_status"] == "mapped" and t["id"] not in SEEDED_ONLY]
THEME_POOL_NOVEL = [t["id"] for t in L.THEMES
                    if t["taxonomy_status"] != "mapped" and t["id"] not in SEEDED_ONLY]


def build_contacts():
    for p in patients:
        rec = p.get("needs_record")
        n_contacts = rng.randint(3, 9)
        for _ in range(n_contacts):
            payload = rng.choice(C.PAYLOAD_LIBRARY)
            if payload["pathway_id"] not in ("*", p["pathway_id"]):
                payload = rng.choice([q for q in C.PAYLOAD_LIBRARY if q["pathway_id"] == "*"])
            sent_at = WINDOW_START + dt.timedelta(
                days=rng.randint(0, 7 * WEEKS - 1), hours=rng.randint(8, 18), minutes=rng.choice([0, 15, 30, 45]))

            thread_id = nid("TH")
            need_fmt = rec["format"] if rec else None
            need_lang = rec["language"] if rec else None
            need_ver = rec["version"] if rec else None

            targets = C.RENDITION_TARGETS.get(need_fmt or "standard_print", ["plain_language"])
            rends = []
            for t in targets:
                rends.append(C.make_rendition(nid("RN"), t, need_fmt, need_lang, need_ver))

            released = [r for r in rends if r["released"]]
            blocked = [r for r in rends if r["gate"]["result"] == "blocked"]
            for b in blocked:
                exceptions.append({
                    "id": nid("EX"), "kind": "gate_block", "thread_id": thread_id,
                    "rendition_id": b["id"], "reason_code": b["gate"]["reason_code"],
                    "rule_version": b["gate"]["rule_version"], "routed_to": "SYN-S5",
                    "at": P.iso(sent_at), "auto_retried": False, "state": rng.choice(
                        ["open", "open", "resolved_reauthored", "resolved_human_authored"]),
                })
                ev("RENDITION_BLOCKED", sent_at, thread_id=thread_id,
                   rendition_id=b["id"], reason_code=b["gate"]["reason_code"])
            awaiting = [r for r in rends if r["human_review"]["status"] == "awaiting_approval"]
            for a in awaiting:
                exceptions.append({
                    "id": nid("EX"), "kind": "easy_read_review", "thread_id": thread_id,
                    "rendition_id": a["id"], "reason_code": "EASY_READ_AWAITING_APPROVAL",
                    "rule_version": None, "routed_to": "SYN-S6",
                    "at": P.iso(sent_at), "auto_retried": False, "state": "open",
                })

            channel, ladder_reason = resolve_channel(p, payload["type"])
            fmt_sent = need_fmt if released else "standard_print"
            lang_sent = need_lang if released else "en-GB"
            # bool() around `released` matters. It is a list, and Python's `and`
            # returns the last operand — so an empty list yields [] rather than
            # False, which serialises as [] in JSON and reads as *truthy* in
            # JavaScript. The result was a 100% format-match rate: the exact
            # flattering number this product exists to criticise.
            format_matched = bool(rec) and bool(released) and fmt_sent == need_fmt
            lang_matched = bool(rec) and lang_sent == need_lang

            if released:
                ev("RENDITION_VALIDATED", sent_at, thread_id=thread_id)

            attempts = []
            delivered = False
            for attempt in range(1, 4):
                at = sent_at + dt.timedelta(hours=(attempt - 1) * 26)
                ok = rng.random() < (0.88 if rec else 0.72)
                attempts.append({"attempt": attempt, "channel": channel, "at": P.iso(at),
                                 "receipt": "confirmed" if ok else rng.choice(["bounced", "no_receipt"])})
                if ok:
                    delivered = True
                    break

            d = {
                "id": nid("DL"), "thread_id": thread_id, "patient_id": p["id"],
                "payload_id": payload["id"], "payload_type": payload["type"],
                "pathway_id": p["pathway_id"],
                "channel": channel, "ladder_reason": ladder_reason,
                "lock_event": C.DELIVERY_LOCKS[channel]["lock_event"],
                "recall_window_h": C.DELIVERY_LOCKS[channel]["recall_window_h"],
                "correction_mode": C.DELIVERY_LOCKS[channel]["mode"],
                "marginal_cost": C.DELIVERY_LOCKS[channel]["cost"],
                "sent_at": P.iso(sent_at),
                "need_format": need_fmt, "need_language": need_lang,
                "sent_format": fmt_sent, "sent_language": lang_sent,
                "format_matched": None if not rec else format_matched,
                "language_matched": None if not rec else lang_matched,
                "reached_in_format": None if not rec else (delivered and format_matched and lang_matched),
                "delivered": delivered, "attempts": attempts,
            }
            deliveries.append(d)
            if d["reached_in_format"]:
                ev("REACHED_IN_FORMAT", sent_at, thread_id=thread_id, patient_id=p["id"])

            threads.append({
                "id": thread_id, "patient_id": p["id"], "pathway_id": p["pathway_id"],
                "payload_id": payload["id"], "opened_at": P.iso(sent_at),
                "renditions": rends, "delivery_id": d["id"], "state": "open",
            })

            # ---- inbound
            if payload["type"] == "inform":
                continue
            pr = response_probability(p, bool(format_matched), bool(lang_matched), channel)
            if rng.random() > pr:
                if len(attempts) >= 3 and not delivered:
                    ev("NON_RESPONSE", sent_at + dt.timedelta(days=3), thread_id=thread_id,
                       patient_id=p["id"], cohort_language=(rec or {}).get("language"))
                    responses.append(make_non_response(p, thread_id, payload, sent_at))
                continue
            responses.append(make_response(p, thread_id, payload, sent_at, channel, rec))


def make_non_response(p, thread_id, payload, sent_at):
    return {
        "id": nid("RS"), "thread_id": thread_id, "patient_id": p["id"],
        "payload_id": payload["id"], "channel": None,
        "at": P.iso(sent_at + dt.timedelta(days=3)),
        "transcript": None, "language_detected": None, "asr_confidence": None,
        "extracted_fields": [], "themes": [],
        "outcome": {"code": 0, "label": C.OUTCOMES[0], "owner_id": "SYN-S3",
                    "rule_version": C.RULESET["version"],
                    "note": "Three failed attempts across the ladder. Repeated non-response is a signal, not an absence of one."},
    }


def make_response(p, thread_id, payload, sent_at, channel, rec):
    at = sent_at + dt.timedelta(hours=rng.randint(1, 60))
    lang = (rec or {}).get("language", "en-GB")
    # A minority answer in a language other than the record. This is the correction trigger.
    detected = lang
    if rng.random() < 0.06 and lang != "sgn-gb":
        detected = rng.choice(["ur", "en-GB", "syl", "pa"])

    asr_conf = None
    if channel in ("voice", "video"):
        base = 0.93 if p["cohort"].get("first_language_english") else 0.84
        if p["cohort"].get("speech_condition") not in (None, "none"):
            base -= 0.09
        asr_conf = round(min(0.99, max(0.42, rng.gauss(base, 0.06))), 3)

    fields = []
    for f in payload.get("fields", []):
        conf = round(rng.uniform(0.55, 0.99), 2)
        written = conf >= 0.75
        fields.append({
            "field": f,
            "value": None if not written else synth_value(f),
            "confidence": conf,
            "written": written,
            "action": "written" if written else "re_asked",
            "provenance": {"source_channel": channel, "at": P.iso(at),
                           "attributed_as": "patient_reported",
                           "original_utterance_ref": nid("UT")},
        })
        if not written:
            exceptions.append({
                "id": nid("EX"), "kind": "low_confidence_extraction", "thread_id": thread_id,
                "rendition_id": None, "reason_code": "LOW_CONFIDENCE_EXTRACTION",
                "rule_version": None, "routed_to": "SYN-S1", "at": P.iso(at),
                "auto_retried": False, "state": "open", "field": f, "confidence": conf,
            })

    themes = []
    if payload["type"] == "ask_open" or rng.random() < 0.45:
        k = rng.choices([1, 2], weights=[75, 25])[0]
        pool = THEME_POOL_MAPPED if rng.random() < 0.82 else THEME_POOL_NOVEL
        themes = rng.sample(pool, min(k, len(pool)))

    # A minority of responses contain red-flag language. The lexicon is illustrative and
    # version-controlled; the match is deterministic, and the routing that follows is too.
    red_flag = None
    if rng.random() < 0.055:
        red_flag = rng.choice(C.RULESET["rules"])

    code = classify(payload, fields, themes, red_flag)
    outcome = build_outcome(code, p, thread_id, at, themes, red_flag)

    for t in themes:
        theme_obs.append({
            "id": nid("TO"), "theme_id": t, "thread_id": thread_id,
            "patient_id": p["id"], "pathway_id": p["pathway_id"],
            "at": P.iso(at), "channel": channel, "language": detected,
            "cohort": {k: v for k, v in p["cohort"].items()
                       if k in ("age_band", "first_language_english", "speech_condition", "visiting_frequency")},
            "consent_scope": "care_communications",
            "source_utterance_ref": nid("UT"),
        })

    ev("RESPONSE_CAPTURED", at, thread_id=thread_id, patient_id=p["id"])
    ev("OUTCOME_RESOLVED", at, thread_id=thread_id, outcome=code, owner_id=outcome["owner_id"])
    if detected != lang:
        ev("LANGUAGE_MISMATCH_DETECTED", at, thread_id=thread_id, patient_id=p["id"],
           detected=detected, on_record=lang, confidence=round(rng.uniform(0.61, 0.94), 2),
           source="inbound_utterance")
        ev("NEEDS_LANGUAGE_PROVISIONAL", at, patient_id=p["id"], detected=detected,
           mode="provisional", requires_assertion=True)

    return {
        "id": nid("RS"), "thread_id": thread_id, "patient_id": p["id"],
        "payload_id": payload["id"], "channel": channel, "at": P.iso(at),
        "transcript": "[synthetic transcript withheld from fixture — reference only]",
        "language_on_record": lang, "language_detected": detected,
        "asr_confidence": asr_conf,
        "extracted_fields": fields, "themes": themes, "outcome": outcome,
    }


def synth_value(f):
    return {
        "pain_score_0_10": rng.randint(0, 9),
        "wound_appearance": rng.choice(["clean_dry", "slightly_red", "weeping", "hot_and_swollen"]),
        "temperature_c": round(rng.choices([rng.uniform(36.2, 37.6), rng.uniform(37.6, 39.4)], weights=[76, 24])[0], 1),
        "medicines_taken_as_prescribed": rng.choice([True, True, True, False]),
        "repeat_ordered": rng.choice([True, False]),
        "tablets_remaining": rng.randint(0, 14),
    }.get(f, "unspecified")


def classify(payload, fields, themes, red_flag=None):
    if red_flag:
        return 1
    for f in fields:
        if f["field"] == "temperature_c" and isinstance(f["value"], float) and f["value"] > 38.5:
            return 1
        if f["field"] == "wound_appearance" and f["value"] == "hot_and_swollen":
            return 1
    if any(t in ("TH-WRONG-DOSE-TAKEN",) for t in themes):
        return 1
    if payload.get("instrument_id") == "INS-VAL-01":
        return 6
    if payload["type"] == "ask_open":
        return 5
    r = rng.random()
    if r < 0.06: return 2
    if r < 0.52: return 3
    if r < 0.80: return 4
    return 5


def build_outcome(code, p, thread_id, at, themes, red_flag=None):
    o = {"code": code, "label": C.OUTCOMES[code], "rule_version": C.RULESET["version"],
         "classification": "model_assisted", "routing": "deterministic"}
    if code == 1:
        band = red_flag["band"] if red_flag else \
            rng.choices(["band_1", "band_2", "band_3"], weights=[18, 52, 30])[0]
        rota = [r for r in P.ROTA if r["band"] == band][0]
        target = {"band_1": 15, "band_2": 120, "band_3": 1440}[band]
        ack = max(2, int(rng.gauss(target * 0.62, target * 0.28)))
        escalated = ack > target
        o.update({"owner_id": rota["owner_id"], "band": band,
                  "ack_minutes": ack, "ack_target_minutes": target,
                  "escalated_up_rota": escalated,
                  "escalated_to": rota["escalate_to"] if escalated else None,
                  "human_agreed_with_band": rng.random() < 0.83,
                  "patient_acknowledgement_sent": True,
                  "acknowledgement_format": (p.get("needs_record") or {}).get("format", "org_default"),
                  "emergency_instructions_returned_first": bool(red_flag and red_flag["band"] == "band_1"),
                  "platform_told_patient_symptoms_were_serious": False})
        escalations.append({
            "id": nid("ES"), "thread_id": thread_id, "patient_id": p["id"], "band": band,
            "rule_version": C.RULESET["version"], "rule_id": red_flag["id"] if red_flag else "RF-THRESHOLD-FIELD",
            "rule_match_type": red_flag["type"] if red_flag else "threshold",
            "raised_at": P.iso(at), "owner_id": rota["owner_id"],
            "ack_minutes": ack, "ack_target_minutes": target,
            "escalated_up_rota": escalated,
            "human_agreed_with_band": o["human_agreed_with_band"],
            "context_delivered": ["transcript", "extracted_fields", "thread_history", "needs_record"],
            "individual_risk_score": None,
            "note": "individual_risk_score is present as an explicit null. The field must never hold a value; PRD R9.3 excludes it by design.",
        })
    elif code == 2:
        o.update({"owner_id": "SYN-S1", "redirect_to": rng.choice(
            ["Northfield Urgent Care (SYNTHETIC)", "Community Pharmacy (SYNTHETIC)",
             "Northfield CMHT (SYNTHETIC)"]),
            "redirect_includes": ["service_name", "contact_method", "opening_hours"],
            "warm_transfer": rng.random() < 0.4,
            "misroute_recorded_as_finding": True})
    elif code == 3:
        o.update({"owner_id": "SYN-S1", "write_target": "health_profile",
                  "attributed_as": "patient_reported",
                  "overwrote_clinician_entry": False,
                  "patient_can_correct": True})
    elif code == 4:
        o.update({"owner_id": "SYN-S1", "action": rng.choice(
            ["rebooked", "cancelled", "callback_requested", "interpreter_requested"]),
            "needs_record_attached_to_callback": True,
            "wrote_to_source_scheduling_system": rng.random() < 0.94})
    elif code == 5:
        o.update({"owner_id": "SYN-S4", "themes": themes,
                  "aggregation_level": "cohort_only", "individual_score_produced": False})
    elif code == 6:
        o.update({"owner_id": "SYN-S4", "consent_scope": "research_use"})
    return o


# ------------------------------------------------------- narrative seeding
def seed_narratives():
    """Hand-placed cases the demo script depends on. These are not statistical noise;
    they are the specific things a viewer is meant to find."""
    # 1) The PRD exemplar: fourteen patients in one week, one pathway, one cause.
    week_start = T0 - dt.timedelta(days=7)
    anticoag = [p for p in patients if p["pathway_id"] == "PW-ANTICOAG"][:14]
    for i, p in enumerate(anticoag):
        theme_obs.append({
            "id": nid("TO"), "theme_id": "TH-ANTICOAG-RESTART", "thread_id": nid("TH"),
            "patient_id": p["id"], "pathway_id": "PW-ANTICOAG",
            "at": P.iso(week_start + dt.timedelta(hours=6 * i)),
            "channel": rng.choice(["voice", "sms"]), "language": (p.get("needs_record") or {}).get("language", "en-GB"),
            "cohort": {k: v for k, v in p["cohort"].items()
                       if k in ("age_band", "first_language_english", "speech_condition", "visiting_frequency")},
            "consent_scope": "care_communications", "source_utterance_ref": nid("UT"),
            "seeded": "PRD R6.5.1 exemplar",
        })

    # 1b) A background trickle in earlier weeks, so the headline week is a rise, not a first sighting.
    for i, p in enumerate([q for q in patients if q["pathway_id"] == "PW-ANTICOAG"][14:14 + 22]):
        theme_obs.append({
            "id": nid("TO"), "theme_id": "TH-ANTICOAG-RESTART", "thread_id": nid("TH"),
            "patient_id": p["id"], "pathway_id": "PW-ANTICOAG",
            "at": P.iso(WINDOW_START + dt.timedelta(days=rng.randint(0, 7 * WEEKS - 9))),
            "channel": rng.choice(["voice", "sms", "email"]),
            "language": (p.get("needs_record") or {}).get("language", "en-GB"),
            "cohort": {k: v for k, v in p["cohort"].items()
                       if k in ("age_band", "first_language_english", "speech_condition", "visiting_frequency")},
            "consent_scope": "care_communications", "source_utterance_ref": nid("UT"),
            "seeded": "background trickle",
        })

    # 2) Urgent safety: two wrong-dose reports within 24h on one pathway.
    ortho = [p for p in patients if p["pathway_id"] == "PW-ORTHO-DC"][:2]
    for i, p in enumerate(ortho):
        theme_obs.append({
            "id": nid("TO"), "theme_id": "TH-WRONG-DOSE-TAKEN", "thread_id": nid("TH"),
            "patient_id": p["id"], "pathway_id": "PW-ORTHO-DC",
            "at": P.iso(T0 - dt.timedelta(hours=20 - 9 * i)),
            "channel": "voice", "language": "en-GB",
            "cohort": {k: v for k, v in p["cohort"].items()
                       if k in ("age_band", "first_language_english", "speech_condition", "visiting_frequency")},
            "consent_scope": "care_communications", "source_utterance_ref": nid("UT"),
            "seeded": "urgent-safety escalation trigger",
        })

    # 3) Suppression boundary: n=3, n=4 and n=5 on three novel themes.
    for theme_id, n in [("TH-QR-UNUSABLE", 3), ("TH-CARER-EXCLUDED", 4), ("TH-PHONE-MENU-STAMMER", 5)]:
        pool = patients[10:10 + n] if theme_id != "TH-PHONE-MENU-STAMMER" else \
            [p for p in patients if p["cohort"].get("speech_condition") not in (None, "none")][:n]
        for i, p in enumerate(pool):
            theme_obs.append({
                "id": nid("TO"), "theme_id": theme_id, "thread_id": nid("TH"),
                "patient_id": p["id"], "pathway_id": p["pathway_id"],
                "at": P.iso(T0 - dt.timedelta(days=rng.randint(1, 6))),
                "channel": rng.choice(["sms", "voice", "email"]),
                "language": (p.get("needs_record") or {}).get("language", "en-GB"),
                "cohort": {k: v for k, v in p["cohort"].items()
                           if k in ("age_band", "first_language_english", "speech_condition", "visiting_frequency")},
                "consent_scope": "care_communications", "source_utterance_ref": nid("UT"),
                "seeded": f"suppression boundary case n={n}",
            })


# ------------------------------------------------------- correction fan-out
CORRECTION_CASE = {
    "id": "CORR-001",
    "narrative": "Rukhsana answers the day-3 call in Urdu. Her record says Bengali. Four contacts are in flight.",
    "trigger": {"event": "LANGUAGE_MISMATCH_DETECTED", "patient_id": "SYN-P1",
                "detected": "ur", "on_record": "bn", "confidence": 0.71,
                "source": "inbound_utterance",
                "at_offset_hours": 0},
    "in_flight": [
        {"contact_id": "SYN-CT-A", "channel": "voice", "state_at_t0": "in_session",
         "lock_event": "CALL_ENDED", "resolution": "corrected_in_session",
         "elapsed_seconds": 40, "marginal_cost": "medium",
         "note": "The only mode where the patient never receives the wrong version at all."},
        {"contact_id": "SYN-CT-B", "channel": "sms", "state_at_t0": "dispatched",
         "lock_event": "DELIVERY_DISPATCHED", "resolution": "superseded",
         "elapsed_seconds": 210, "marginal_cost": "low",
         "reconciliation_required": True,
         "note": "Cannot be unsent. The superseding message must open by stating that it replaces the earlier one."},
        {"contact_id": "SYN-CT-C", "channel": "letter", "state_at_t0": "queued_pre_batch",
         "lock_event": "PRINT_BATCH_CUTOFF", "recall_window_h": 18,
         "resolution_at_T_plus_0h": "recalled",
         "resolution_at_T_plus_4h": "unrecallable",
         "marginal_cost": "high", "arrival_lag_days": 3,
         "approver_required": True, "approver_id": "SYN-S3",
         "note": "Advance the demo clock four hours and the same code returns a different answer. This is the single most convincing interaction in the sandbox."},
        {"contact_id": "SYN-CT-D", "channel": "braille", "state_at_t0": "pre_dispatch",
         "lock_event": "PRODUCTION_START", "resolution": "held",
         "hold_reason": "language confidence 0.71 below threshold 0.85 and resolved channel cost is very_high",
         "marginal_cost": "very_high",
         "note": "The cheapest correction is the one that happens before dispatch. The hold policy is load-bearing, not decorative."},
        {"contact_id": "SYN-CT-E", "channel": "video", "state_at_t0": "interpreter_booked",
         "lock_event": "INTERPRETER_JOINED", "resolution": "rebooking_required",
         "marginal_cost": "very_high",
         "note": "A language error here is an interpreter change against constrained supply, not a rendition change. Counts toward wasted_interpreter_bookings."},
    ],
    "needs_record_outcome": {
        "track_a_rendition": "applied immediately on detection",
        "track_b_record": "written as provisional, awaiting_confirmation",
        "confirmed": False,
        "why": ("A daughter answering the phone in Urdu on behalf of a mother whose recorded language "
                "is correct is the common case. One utterance is weak evidence about a person. "
                "Re-rendering is reversible; rewriting the canonical record is not."),
    },
    "assertion_sources_that_would_confirm": ["patient", "proxy", "staff", "interpreter"],
}


# ------------------------------------------------------------ instrument runs
def build_instrument_responses():
    """Polls and instruments.

    Response propensity is driven by the language the patient actually speaks, not by the
    language on the record. That is the whole point: the cohorts the service cannot hear
    from are invisible in its own data.
    """
    rates = {"en-GB": 0.31, "bn": 0.04, "ur": 0.06, "pl": 0.11, "ro": 0.09,
             "so": 0.05, "ar": 0.07, "gu": 0.08, "pt": 0.12, "zh-Hans": 0.07, "sgn-gb": 0.03}

    def emit(p, inst_id, wave):
        rec = p.get("needs_record")
        spoken = p["cohort"].get("spoken_language", "en-GB")
        rec_lang = (rec or {}).get("language")
        ch = "letter_reply_slip" if (rec and rec["format"] == "braille") else \
             ("video" if spoken == "sgn-gb" else rng.choice(["sms", "voice", "voice", "email"]))
        if inst_id == "INS-POLL-01":
            answers = {"P1": rng.choices(["A", "B", "C", "D", "E"], weights=[34, 14, 28, 18, 6])[0]}
            if answers["P1"] == "E":
                answers["P2"] = "[synthetic free text]"
        else:
            answers = {"Q1": "[synthetic free text]"}
        instrument_responses.append({
            "id": nid("IR"), "instrument_id": inst_id, "wave": wave,
            "patient_id": p["id"], "answers": answers,
            "administration": {
                "channel": ch,
                "format": (rec or {}).get("format"),
                "language": rec_lang or spoken,
                "spoken_language": spoken,
                "rendering_version": f"{inst_id}@1.0.0/{rec_lang or spoken}",
                "reading_level_adjusted": True,
                "interpreted": spoken == "sgn-gb",
                "proxy_submitted": rng.random() < 0.06,
                "at": P.iso(T0 - dt.timedelta(days=rng.randint(1, 30))),
            },
            "consent_scope": "care_communications",
        })
        # A poll answer is evidence about a preference, not an assertion about a person.
        if inst_id == "INS-POLL-01" and answers["P1"] in ("A", "B", "C", "D"):
            ev("NEEDS_LANGUAGE_PROVISIONAL", T0, patient_id=p["id"],
               source="poll_INS-POLL-01", mode="provisional", requires_assertion=True)

    # Wave 1 — asked the way the service asks today.
    for p in patients:
        spoken = p["cohort"].get("spoken_language", "en-GB")
        base = rates.get(spoken, 0.10)
        if not p.get("needs_record"):
            base *= 0.55          # no recorded need means the ask rarely lands usably
        if rng.random() < base:
            emit(p, "INS-POLL-01", "wave_1")
        if rng.random() < base * 0.8:
            emit(p, "INS-OPEN-01", "wave_1")

    # Wave 2 — adaptive re-ask. Only the under-represented cohorts are contacted again,
    # on a different channel and in a different format. English is not re-asked.
    # People already heard from in wave 1 carry forward; the re-ask adds, it does not replace.
    wave1_responders = {ir["patient_id"] for ir in instrument_responses
                        if ir["wave"] == "wave_1" and not ir.get("blocked")}
    for p in patients:
        spoken = p["cohort"].get("spoken_language", "en-GB")
        if spoken == "en-GB":
            continue
        if spoken == "sgn-gb":
            # Deliberately left unimproved. Changing channel and format cannot manufacture
            # interpreter supply. PRD open question Q8 arrives here as a flat line, and a
            # flat line is the honest answer.
            if p["id"] in wave1_responders:
                emit(p, "INS-POLL-01", "wave_2_adaptive_reask")
            continue
        base = min(0.75, rates.get(spoken, 0.10) * 4.2)
        if p["id"] in wave1_responders or rng.random() < base:
            emit(p, "INS-POLL-01", "wave_2_adaptive_reask")

    # The locked instrument. Research consent only, and two deliberate blocks.
    for p in patients:
        rec = p.get("needs_record")
        if not rec:
            continue
        consented = any(c["scope"] == "research_use" and c["granted"] for c in rec["consent"])
        if not consented or rng.random() > 0.22:
            continue
        lang = rec["language"]
        if lang not in ("en-GB", "bn", "ur"):
            instrument_responses.append({
                "id": nid("IR"), "instrument_id": "INS-VAL-01", "wave": "wave_1",
                "patient_id": p["id"], "answers": None,
                "administration": {"channel": None, "format": rec["format"], "language": lang,
                                   "spoken_language": p["cohort"].get("spoken_language"),
                                   "rendering_version": None, "at": P.iso(T0 - dt.timedelta(days=9))},
                "blocked": True,
                "reason_code": "NO_APPROVED_TRANSLATION",
                "substitution_offered": "INS-POLL-01",
                "recorded_as": "access_limitation",
                "note": "Machine translation of a validated instrument is refused. The gap is recorded, not papered over.",
                "consent_scope": "research_use",
            })
            continue
        if rec["format"] == "easy_read":
            instrument_responses.append({
                "id": nid("IR"), "instrument_id": "INS-VAL-01", "wave": "wave_1",
                "patient_id": p["id"], "answers": None,
                "administration": {"channel": None, "format": "easy_read", "language": lang,
                                   "spoken_language": p["cohort"].get("spoken_language"),
                                   "rendering_version": None, "at": P.iso(T0 - dt.timedelta(days=9))},
                "blocked": True, "reason_code": "VALIDATED_INSTRUMENT_REWRITE_ATTEMPT",
                "substitution_offered": "INS-POLL-01",
                "recorded_as": "access_limitation",
                "consent_scope": "research_use",
            })
            continue
        answers = {f"V{i}": rng.choices(["Never", "Sometimes", "Often", "Always", "Does not apply"],
                                        weights=[8, 22, 34, 32, 4])[0] for i in range(1, 6)}
        answers["V6"] = "[synthetic free text]" if rng.random() < 0.45 else None
        instrument_responses.append({
            "id": nid("IR"), "instrument_id": "INS-VAL-01", "wave": "wave_1",
            "patient_id": p["id"], "answers": answers,
            "administration": {
                "channel": rng.choice(["sms", "voice", "email"]),
                "format": rec["format"], "language": lang,
                "spoken_language": p["cohort"].get("spoken_language"),
                "rendering_version": f"INS-VAL-01@1.0.0/{lang}-approved",
                "reading_level_adjusted": False,
                "verbatim": True,
                "interpreted": False,
                "at": P.iso(T0 - dt.timedelta(days=rng.randint(1, 30))),
            },
            "consent_scope": "research_use",
        })


# ------------------------------------------------------------------- metrics
def pct(a, b):
    return None if not b else round(100.0 * a / b, 1)


def build_metrics():
    m = {"generated": P.iso(T0), "window_weeks": WEEKS,
         "measurement_status": "SYNTHETIC — instrumentation demonstrated, no measured result claimed",
         "baseline_is_illustrative": True}

    # Reach, by cohort. Cold-start patients render as absent, never as zero.
    def cohort_key(p):
        rec = p.get("needs_record")
        if not rec:
            return ("no_need_recorded", "no_need_recorded")
        return (rec["language"], rec["format"])

    reach = collections.defaultdict(lambda: {"sends": 0, "format_matched": 0,
                                             "reached_in_format": 0, "delivered": 0})
    for d in deliveries:
        p = by_id[d["patient_id"]]
        lang, fmt = cohort_key(p)
        for key in (("language", lang), ("format", fmt)):
            k = f"{key[0]}:{key[1]}"
            reach[k]["sends"] += 1
            if d["format_matched"]: reach[k]["format_matched"] += 1
            if d["reached_in_format"]: reach[k]["reached_in_format"] += 1
            if d["delivered"]: reach[k]["delivered"] += 1

    m["reach_by_cohort"] = []
    for k, v in sorted(reach.items()):
        no_need = k.endswith("no_need_recorded")
        m["reach_by_cohort"].append({
            "cohort": k, "sends": v["sends"],
            "format_match_rate_pct": None if no_need else pct(v["format_matched"], v["sends"]),
            "reached_in_format_pct": None if no_need else pct(v["reached_in_format"], v["sends"]),
            "delivery_rate_pct": pct(v["delivered"], v["sends"]),
            "render_as": "absent" if no_need else "value",
            "note": ("No need is recorded for this cohort, so format match is undefined rather than zero. "
                     "Render the row as absent." if no_need else None),
        })

    # Fairness — instrumentation only.
    asr = collections.defaultdict(list)
    for r in responses:
        if r.get("asr_confidence") is None:
            continue
        p = by_id[r["patient_id"]]
        asr[p["cohort"].get("accent_group") or "unknown"].append(r["asr_confidence"])
        sc = p["cohort"].get("speech_condition")
        if sc and sc != "none":
            asr[f"speech:{sc}"].append(r["asr_confidence"])
    rows = []
    for k, vals in sorted(asr.items()):
        if not vals:
            continue
        rows.append({"cohort": k, "n": len(vals),
                     "mean_confidence": round(sum(vals) / len(vals), 3),
                     "suppressed": len(vals) < L.SUPPRESSION["threshold"]})
    published = [r for r in rows if not r["suppressed"]]
    gap = round(max(r["mean_confidence"] for r in published) -
                min(r["mean_confidence"] for r in published), 3) if published else None
    m["fairness"] = {
        "measurement_status": "SYNTHETIC — apparatus only. Claiming a measured fairness result off a synthetic cohort would be the single most damaging thing in this pack.",
        "metric": "mean per-utterance ASR confidence (proxy for word error rate in the fixture)",
        "threshold_pp": 5.0, "alert_owner_id": "SYN-S3",
        "observed_gap_pp": None if gap is None else round(gap * 100, 1),
        "alert_raised": bool(gap and gap * 100 > 5.0),
        "by_cohort": rows,
        "adaptive_action": "Where a cohort is served materially worse by one capture channel, the default capture channel changes for that cohort. The system adapts, not the patient.",
    }

    # Representativeness — the RACGP / CQC requirement made measurable.
    # Measured against the language the patient actually speaks, not the one on the record.
    THRESH = L.SUPPRESSION["threshold"]

    def wave_rates(wave):
        responded = {ir["patient_id"] for ir in instrument_responses
                     if ir["wave"] == wave and not ir.get("blocked")}
        inv = collections.defaultdict(lambda: {"eligible": 0, "responded": 0})
        for p in patients:
            lang = p["cohort"].get("spoken_language", "unknown")
            inv[lang]["eligible"] += 1
            if p["id"] in responded:
                inv[lang]["responded"] += 1
        return inv

    inv1 = wave_rates("wave_1")
    rr1 = {k: pct(v["responded"], v["eligible"]) for k, v in inv1.items()
           if v["eligible"] >= THRESH}
    suppressed1 = [k for k, v in inv1.items() if v["eligible"] < THRESH]

    inv2 = wave_rates("wave_2_adaptive_reask")
    rr2 = {k: pct(v["responded"], v["eligible"]) for k, v in inv2.items()
           if v["eligible"] >= THRESH and k != "en-GB"}

    # Cold start is reported alongside, never folded into the language gap.
    cold = [p for p in patients if not p.get("needs_record")]
    cold_responded = {ir["patient_id"] for ir in instrument_responses
                      if ir["wave"] == "wave_1" and not ir.get("blocked")}

    m["representativeness"] = {
        "measured_against": "cohort.spoken_language",
        "why": ("Measuring response rate against the language on the record hides the failure, "
                "because the record is wrong or empty for exactly the people who did not answer."),
        "wave_1_response_rate_pct_by_spoken_language": dict(sorted(rr1.items())),
        "suppressed_cohorts": sorted(suppressed1),
        "representativeness_gap_pp": (round(max(rr1.values()) - min(rr1.values()), 1) if rr1 else None),
        "finding_sentence": None,
        "cold_start": {
            "patients_with_no_needs_record": len(cold),
            "response_rate_pct": pct(sum(1 for p in cold if p["id"] in cold_responded), len(cold)),
            "render_as": "reported alongside, never folded into the language gap",
        },
        "adaptive_reask": {
            "wave": "wave_2_adaptive_reask",
            "action": "Channel and format changed for under-represented cohorts, then asked again. English was not re-asked.",
            "wave_2_response_rate_pct_by_spoken_language": dict(sorted(rr2.items())),
            "uplift_pp_by_cohort": {k: round((rr2[k] or 0) - (rr1.get(k) or 0), 1) for k in sorted(rr2)},
            "principle": "Report the gap and stop is a compliance behaviour. Change the channel and ask again is a product behaviour.",
            "known_limit": ("The BSL cohort does not improve between waves and is not meant to. "
                            "Changing channel and format cannot manufacture interpreter supply. "
                            "PRD open question Q8 shows up in this dataset as a flat line, which is the honest answer."),
        },
        "regulatory_hook": ("RACGP Standards 5th ed. require feedback from a representative sample across "
                            "age, cultural and linguistic background, gender, visiting frequency and education. "
                            "CQC increases scrutiny of feedback from people facing communication barriers."),
    }
    if rr1:
        lo = min(rr1, key=rr1.get)
        hi = max(rr1, key=rr1.get)
        m["representativeness"]["finding_sentence"] = (
            f"You have heard from {rr1[lo]}% of your {lo}-speaking patients and "
            f"{rr1[hi]}% of your {hi}-speaking patients.")

    # Themes, with suppression applied before publication.
    counts = collections.Counter(t["theme_id"] for t in theme_obs)
    week_cut = (T0 - dt.timedelta(days=7)).isoformat() + "Z"
    counts_7d = collections.Counter(t["theme_id"] for t in theme_obs if t["at"] >= week_cut)
    theme_rows = []
    for t in L.THEMES:
        n = counts.get(t["id"], 0)
        n7 = counts_7d.get(t["id"], 0)
        suppressed = 0 < n < L.SUPPRESSION["threshold"]
        sup7 = 0 < n7 < L.SUPPRESSION["threshold"]
        theme_rows.append({
            "theme_id": t["id"], "label": t["label"],
            "domain_id": t["domain_id"], "taxonomy_status": t["taxonomy_status"],
            "n_12_weeks": "suppressed" if suppressed else n,
            "n_last_7_days": "suppressed" if sup7 else n7,
            "suppressed": suppressed,
            "urgent_safety": t.get("urgent_safety", False),
            "publishable": (not suppressed) and n > 0,
            "headline": (f"{n7} patients this week: {t['label'].lower()}."
                         if n7 >= L.SUPPRESSION["threshold"] else None),
        })
    m["themes"] = {"suppression": L.SUPPRESSION, "rows": theme_rows}

    # Outcome distribution and operational metrics.
    oc = collections.Counter(r["outcome"]["code"] for r in responses)
    m["outcomes"] = {C.OUTCOMES[k]: v for k, v in sorted(oc.items())}
    acks = [e["ack_minutes"] for e in escalations if e["band"] == "band_1"]
    m["operational"] = {
        "escalations": len(escalations),
        "band_1_ack_median_minutes": sorted(acks)[len(acks) // 2] if acks else None,
        "band_1_within_15_min_pct": pct(sum(1 for a in acks if a <= 15), len(acks)),
        "band_agreement_pct": pct(sum(1 for e in escalations if e["human_agreed_with_band"]), len(escalations)),
        "gate_block_rate_pct": pct(sum(1 for e in exceptions if e["kind"] == "gate_block"),
                                   sum(len(t["renditions"]) for t in threads)),
        "low_confidence_extractions": sum(1 for e in exceptions if e["kind"] == "low_confidence_extraction"),
        "easy_read_awaiting_approval": sum(1 for e in exceptions if e["kind"] == "easy_read_review"),
        "non_response_events": sum(1 for r in responses if r["outcome"]["code"] == 0),
        "note": "gate_block_rate has no target. A zero block rate means the gate is not working.",
    }
    return m


# ------------------------------------------------------------------ findings
def build_findings():
    counts = collections.Counter(t["theme_id"] for t in theme_obs)
    for t in L.THEMES:
        n = counts.get(t["id"], 0)
        if n == 0:
            continue
        suppressed = n < L.SUPPRESSION["threshold"]
        owner = rng.choice(["SYN-S3", "SYN-S4", None])
        findings.append({
            "id": nid("FD"), "theme_id": t["id"], "n": n,
            "published": not suppressed,
            "suppressed_reason": "below small-number threshold" if suppressed else None,
            "statement": (f"{n} patients in the last {WEEKS} weeks: {t['label'].lower()}."
                          if not suppressed else "Suppressed — below threshold."),
            "owner_id": owner,
            "due_offset_days": 14 if owner else None,
            "governance_flag": None if owner else "finding_without_owner_is_a_governance_failure",
            "status": rng.choice(["open", "open", "actioned", "actioned_documented"]) if owner else "unowned",
            "urgent_safety": t.get("urgent_safety", False),
            "escalated_immediately": t.get("urgent_safety", False) and n >= 2,
            "evidence_trail": "finding -> theme_observations -> responses -> source_utterance_ref (inside consent scope)",
        })


# -------------------------------------------------------------------- output
def write():
    def dump(name, obj):
        with open(os.path.join(OUT, name), "w") as f:
            json.dump(obj, f, indent=2, ensure_ascii=False)

    dump("00-manifest.json", {
        "pack": "relay-synthetic-fixture-pack",
        "version": "1.0.0",
        "generated": P.iso(T0),
        "seed": P.SEED,
        "deterministic": True,
        "source_prd": "PRD-patient-comms-layer.md",
        "blueprint": "relay-service-blueprint.v1.json (1.2.0)",
        "org": P.ORG,
        "counts": {
            "patients": len(patients), "hero_patients": len(P.HERO_PATIENTS),
            "cold_start_patients": sum(1 for p in patients if not p.get("needs_record")),
            "threads": len(threads), "deliveries": len(deliveries),
            "renditions": sum(len(t["renditions"]) for t in threads),
            "responses": len(responses), "theme_observations": len(theme_obs),
            "instrument_responses": len(instrument_responses),
            "escalations": len(escalations), "exceptions": len(exceptions),
            "findings": len(findings), "events": len(events),
        },
        "integrity_rules_enforced": [
            "No plausible NHS number, no real organisation name, no licensed instrument reproduced.",
            "No Net Promoter or recommend-style score exists in any file.",
            "No individual risk score field holds a value; it appears only as an explicit null with a note.",
            "Fairness figures are labelled synthetic instrumentation, never a measured result.",
            "Illustrative baselines carry baseline_is_illustrative and must not be shown to a commissioner as measured.",
            "SYN-P5 has no needs record and must render as absent in every cohort report, never as zero.",
            "Small-number suppression is applied before publication, and suppressed cells say suppressed, not 0.",
            "No synthetic signing. Interpreters are recorded humans, labelled as stubs.",
        ],
    })
    dump("01-organisation.json", {"org": P.ORG, "pathways": P.PATHWAYS,
                                  "staff": P.STAFF, "interpreters": P.INTERPRETERS, "rota": P.ROTA})
    dump("02-patients.json", patients)
    dump("03-payloads.json", {"payload_library": C.PAYLOAD_LIBRARY,
                              "rendition_targets": C.RENDITION_TARGETS,
                              "channel_locks": C.DELIVERY_LOCKS})
    dump("04-threads-renditions.json", threads)
    dump("05-deliveries.json", deliveries)
    dump("06-responses-outcomes.json", responses)
    dump("07-escalations.json", {"ruleset": C.RULESET, "escalations": escalations})
    dump("08-exception-queue.json", exceptions)
    dump("09-themes.json", {"domains": L.DOMAINS, "themes": L.THEMES,
                            "suppression": L.SUPPRESSION, "observations": theme_obs})
    dump("10-findings.json", findings)
    dump("11-instruments.json", {"instruments": L.INSTRUMENTS,
                                 "administration_matrix": L.ADMINISTRATION_MATRIX})
    dump("12-instrument-responses.json", instrument_responses)
    dump("13-correction-case.json", CORRECTION_CASE)
    dump("14-metrics.json", build_metrics())
    with open(os.path.join(OUT, "15-events.jsonl"), "w") as f:
        for e in sorted(events, key=lambda x: x["at"]):
            f.write(json.dumps(e, ensure_ascii=False) + "\n")

    # ---- CSV exports, for pipelines that will not read JSON (PRD R6.6.4)
    cdir = os.path.join(OUT, "csv")

    with open(os.path.join(cdir, "patients.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["patient_id", "synthetic", "pathway_id", "has_needs_record", "format",
                    "language", "coded", "confidence", "recorded_offset_days", "age_band",
                    "gender", "first_language_english", "accent_group", "speech_condition",
                    "visiting_frequency", "education_proxy"])
        for p in patients:
            r = p.get("needs_record")
            c = p["cohort"]
            w.writerow([p["id"], True, p["pathway_id"], bool(r),
                        (r or {}).get("format", ""), (r or {}).get("language", ""),
                        (r or {}).get("provenance", {}).get("coded", ""),
                        (r or {}).get("provenance", {}).get("confidence", ""),
                        (r or {}).get("provenance", {}).get("recorded_offset_days", ""),
                        c.get("age_band", ""), c.get("gender", ""),
                        c.get("first_language_english", ""), c.get("accent_group", ""),
                        c.get("speech_condition", ""), c.get("visiting_frequency", ""),
                        c.get("education_proxy", "")])

    with open(os.path.join(cdir, "deliveries.csv"), "w", newline="") as f:
        w = csv.writer(f)
        cols = ["id", "patient_id", "pathway_id", "payload_id", "payload_type", "channel",
                "ladder_reason", "sent_at", "need_format", "need_language", "sent_format",
                "sent_language", "format_matched", "language_matched", "reached_in_format",
                "delivered", "correction_mode", "marginal_cost"]
        w.writerow(cols)
        for d in deliveries:
            w.writerow(["" if d.get(c) is None else d.get(c) for c in cols])

    with open(os.path.join(cdir, "theme_observations.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "theme_id", "pathway_id", "patient_id", "at", "channel", "language",
                    "age_band", "first_language_english", "speech_condition", "seeded"])
        for t in theme_obs:
            c = t["cohort"]
            w.writerow([t["id"], t["theme_id"], t["pathway_id"], t["patient_id"], t["at"],
                        t["channel"], t["language"], c.get("age_band", ""),
                        c.get("first_language_english", ""), c.get("speech_condition", ""),
                        t.get("seeded", "")])

    with open(os.path.join(cdir, "instrument_responses.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "instrument_id", "wave", "patient_id", "channel", "format", "language",
                    "rendering_version", "blocked", "reason_code", "at", "answers_json"])
        for ir in instrument_responses:
            a = ir["administration"]
            w.writerow([ir["id"], ir["instrument_id"], ir["wave"], ir["patient_id"],
                        a.get("channel") or "", a.get("format") or "", a.get("language") or "",
                        a.get("rendering_version") or "", ir.get("blocked", False),
                        ir.get("reason_code", ""), a.get("at", ""),
                        json.dumps(ir["answers"], ensure_ascii=False) if ir["answers"] else ""])

    with open(os.path.join(cdir, "escalations.csv"), "w", newline="") as f:
        w = csv.writer(f)
        cols = ["id", "patient_id", "band", "rule_id", "rule_version", "raised_at", "owner_id",
                "ack_minutes", "ack_target_minutes", "escalated_up_rota", "human_agreed_with_band"]
        w.writerow(cols)
        for e in escalations:
            w.writerow([e.get(c, "") for c in cols])


if __name__ == "__main__":
    build_contacts()
    seed_narratives()
    build_instrument_responses()
    build_findings()
    write()
    print("ok")
