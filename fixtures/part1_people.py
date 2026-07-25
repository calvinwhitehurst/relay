"""
Relay synthetic fixture pack — people, organisation and the demo clock.

Reconstructed. The original module was lost; this one is rebuilt from the
interface `build.py` uses and from the pack's own surviving output.

The cohort is NOT regenerated. `02-patients.json` survived, it contains five
hand-authored hero patients that documents and screens reference by id, and
`11-instruments.json` pins specific patients into the administration matrix.
Generating a fresh cohort would silently invalidate all of that. So the patients
are loaded as ground truth and this module supplies only what was missing: the
organisation, pathways, staff, interpreters and the escalation rota.

Everything invented here is constrained by ids the surviving data already
references — SYN-S1/S3/S4/S5/S6, SYN-I1, and the six PW- pathways.
"""
import datetime as dt
import json
import os
import random

# ---------------------------------------------------------------- determinism
# Same seed in, same bytes out. The pack's README states this and validate.py
# depends on it.
SEED = 20260725
rng = random.Random(SEED)

# The demo clock's zero point, recovered from 14-metrics.json `generated`.
# Every date in the pack is relative to this so nothing goes stale on the shelf.
T0 = dt.datetime(2026, 7, 25, 9, 0, 0)

HERE = os.path.dirname(os.path.abspath(__file__))


def iso(when: dt.datetime) -> str:
    """Timestamps are Z-suffixed ISO 8601. build.py compares these as strings
    when it windows by week, so the format must stay lexicographically sortable."""
    return when.isoformat() + "Z"


# ---------------------------------------------------------------- organisation
# Visibly synthetic. No real trust name, no plausible ODS code. A pack that
# could be mistaken for a real organisation is a governance problem, not a
# realism win.
ORG = {
    "id": "SYN-ORG-01",
    "name": "Northfield Community Health (SYNTHETIC)",
    "ods_code": "SYN00",
    "synthetic": True,
    "note": "Wholly fictional. No relationship to any real provider, and the name carries SYNTHETIC so a screenshot cannot be mistaken for one.",
}

PATHWAYS = [
    {"id": "PW-ORTHO-DC", "label": "Orthopaedic day case discharge",
     "clinical_area": "surgery",
     "note": "Carries the wrong-dose urgent-safety seeding. Rukhsana's pathway."},
    {"id": "PW-DIAB-REV", "label": "Diabetes annual review",
     "clinical_area": "long_term_conditions",
     "note": "Daniel's pathway. Routine recall, which is what makes the BSL routing argument ordinary rather than exceptional."},
    {"id": "PW-ANTICOAG", "label": "Anticoagulation monitoring",
     "clinical_area": "medicines",
     "note": "Carries the PRD exemplar finding, seeded at n=14 in one week."},
    {"id": "PW-ENDO-PREP", "label": "Endoscopy preparation",
     "clinical_area": "diagnostics",
     "note": "Preparation instructions are the highest-consequence formatting failure in the pack: a misread fasting instruction cancels a list slot."},
    {"id": "PW-CMHT", "label": "Community mental health follow-up",
     "clinical_area": "mental_health",
     "note": "Alex R.'s pathway. Cold start on a pathway where non-response is least safe to ignore."},
    {"id": "PW-MAT-AN", "label": "Maternity antenatal contact",
     "clinical_area": "maternity",
     "note": "Included because language need is highest here and recording rates are lowest."},
]

# Staff ids are referenced directly by build.py's routing, so these are fixed
# rather than free. SYN-S5 owns gate blocks, SYN-S6 owns easy read approval,
# SYN-S1 owns the work inbox, SYN-S3 owns clinical escalation, SYN-S4 owns
# findings.
STAFF = [
    {"id": "SYN-S1", "display_name": "Booking clerk (SYNTHETIC)",
     "role": "patient_services_administrator",
     "surfaces": ["work_inbox", "exception_queue", "needs_record"]},
    {"id": "SYN-S2", "display_name": "Ward administrator (SYNTHETIC)",
     "role": "patient_services_administrator",
     "surfaces": ["work_inbox"]},
    {"id": "SYN-S3", "display_name": "On-call clinician (SYNTHETIC)",
     "role": "clinician",
     "surfaces": ["escalation_card"],
     "note": "Named owner for band 1. An escalation queued without a named human is a governance failure, so this id must always resolve."},
    {"id": "SYN-S4", "display_name": "Service manager (SYNTHETIC)",
     "role": "service_manager",
     "surfaces": ["evidence_view", "findings"]},
    {"id": "SYN-S5", "display_name": "Clinical safety officer (SYNTHETIC)",
     "role": "safety_owner",
     "surfaces": ["exception_queue", "gate_ruleset"],
     "note": "Every gate block routes here. Nothing auto-clears; the stuck state is the feature."},
    {"id": "SYN-S6", "display_name": "Easy read reviewer (SYNTHETIC)",
     "role": "review_queue_owner",
     "surfaces": ["review_queue"],
     "note": "Mandatory human approval before any easy read send. A correction re-enters this queue and never inherits a prior approval."},
]

INTERPRETERS = [
    {"id": "SYN-I1", "display_name": "Registered BSL interpreter (SYNTHETIC)",
     "languages": ["sgn-gb"],
     "register": "SYNTHETIC-REGISTER",
     "register_id": "SYN-REG-0001",
     "verified_at_routing_time": True,
     "modality": "video_or_in_person",
     "is_recorded_human_stub": True,
     "note": "A recorded human actor, visibly labelled as a stub. There is no avatar and no synthetic signing, not even as a placeholder."},
    {"id": "SYN-I2", "display_name": "Registered tactile interpreter (SYNTHETIC)",
     "languages": ["sgn-gb-tactile"],
     "register": "SYNTHETIC-REGISTER",
     "register_id": "SYN-REG-0002",
     "verified_at_routing_time": True,
     "modality": "in_person_only",
     "is_recorded_human_stub": True,
     "note": "Deafblind provision. Video is blocked for these patients, so this interpreter can never be booked onto a video session."},
    {"id": "SYN-I3", "display_name": "Spoken-language interpreter (SYNTHETIC)",
     "languages": ["ur", "bn", "syl", "pa"],
     "register": "SYNTHETIC-REGISTER",
     "register_id": "SYN-REG-0003",
     "verified_at_routing_time": True,
     "modality": "telephone_or_video",
     "is_recorded_human_stub": True},
]

# One row per band, and build.py indexes [0] on the match — so exactly one row
# per band is required, not merely conventional.
ROTA = [
    {"band": "band_1", "owner_id": "SYN-S3", "escalate_to": "SYN-S4",
     "ack_target_minutes": 15,
     "label": "Route to on-call within 15 minutes",
     "note": "Routing language, never severity language. The band names an action and a deadline; it does not characterise the patient."},
    {"band": "band_2", "owner_id": "SYN-S3", "escalate_to": "SYN-S4",
     "ack_target_minutes": 120,
     "label": "Clinician review within 2 hours"},
    {"band": "band_3", "owner_id": "SYN-S1", "escalate_to": "SYN-S3",
     "ack_target_minutes": 1440,
     "label": "Administrative follow-up within 1 working day"},
]


# ---------------------------------------------------------------- the cohort
def _load_cohort():
    """Load the canonical cohort from the pack's own output.

    Falls back to an empty list only if the file is missing, in which case
    build.py will fail loudly rather than silently produce a pack with no
    patients — which is the right failure, because a regenerated cohort would
    not match the hero ids the rest of the pack references.
    """
    path = os.path.join(HERE, "02-patients.json")
    if not os.path.exists(path):
        raise FileNotFoundError(
            f"{path} is missing. The cohort is ground truth, not regenerated — "
            "see docs/decisions.md N6. Restore it before building."
        )
    with open(path, encoding="utf-8") as f:
        return json.load(f)


_ALL_PATIENTS = _load_cohort()

# Tier 1. Hand-authored, and the only patients anyone should ever see as an
# individual. Identified by id prefix rather than by slicing, so a reordered
# file cannot silently promote a background patient into the console.
HERO_PATIENTS = [p for p in _ALL_PATIENTS if p["id"].startswith("SYN-P")]

# Tier 2. Exists only to give the aggregate views enough n to be real —
# suppression needs something to suppress and clustering needs something to
# cluster. Deliberately flat names, so a screen that shows one looks wrong
# immediately.
_BACKGROUND = [p for p in _ALL_PATIENTS if not p["id"].startswith("SYN-P")]


def build_background(n: int):
    """The background cohort, capped at n.

    Not generated. Returning a slice of the canonical file keeps every
    downstream reference — instrument responses, the administration matrix,
    theme observations — pointing at patients that actually exist.
    """
    if n > len(_BACKGROUND):
        raise ValueError(
            f"asked for {n} background patients, canonical file has {len(_BACKGROUND)}"
        )
    return _BACKGROUND[:n]
