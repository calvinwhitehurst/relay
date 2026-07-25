"""
Relay fixture pack — integrity tests.

These are the rules that are easy to drop under time pressure and expensive to drop in
public. Run this in CI against the generated pack, not just at authoring time.

Run: python3 validate.py
"""
import json, os, sys, re, collections

OUT = os.path.join(os.path.dirname(__file__), "..", "out")
def load(n): return json.load(open(os.path.join(OUT, n)))

fails, checks = [], 0
def check(name, ok, detail=""):
    global checks
    checks += 1
    if not ok:
        fails.append(f"{name} — {detail}")

blob = ""
for fn in sorted(os.listdir(OUT)):
    if fn.endswith((".json", ".jsonl")):
        blob += open(os.path.join(OUT, fn)).read()

patients = load("02-patients.json")
metrics = load("14-metrics.json")
escalations = load("07-escalations.json")["escalations"]
themes = load("09-themes.json")
instruments = load("11-instruments.json")["instruments"]
irs = load("12-instrument-responses.json")
deliveries = load("05-deliveries.json")
findings = load("10-findings.json")

NEGATION = re.compile(r"\b(no|not|never|without|refus\w*|prohibit\w*|block\w*|exclud\w*|forbid\w*)\b", re.I)

def forbidden(pattern):
    """True if the pattern appears somewhere that is not a statement of its own prohibition."""
    for m in re.finditer(pattern, blob, re.I):
        window = blob[max(0, m.start() - 60):m.start()]
        if not NEGATION.search(window):
            return True
    return False

# 1. No recommend-style or Net Promoter score anywhere.
check("no NPS", not forbidden(r"net promoter|\bnps\b|how likely.{0,20}recommend"),
      "a recommend-style score appears in the pack")

# 2. No individual risk score holds a value.
for e in escalations:
    check("no individual risk score", e.get("individual_risk_score") is None, e["id"])
check("no risk score field with a value",
      not re.search(r'"(individual_)?risk_score"\s*:\s*(?!null)\S', blob), "risk score field is populated")

# 3. Cold start renders as absent, never zero.
p5 = [p for p in patients if p["id"] == "SYN-P5"][0]
check("SYN-P5 has no needs record", p5.get("needs_record") is None)
cold_rows = [r for r in metrics["reach_by_cohort"] if r["render_as"] == "absent"]
check("cold-start cohort present in reach report", len(cold_rows) > 0)
for r in cold_rows:
    check("cold-start format match is null not zero", r["format_match_rate_pct"] is None, r["cohort"])

# 4. Small-number suppression applied before publication.
thr = themes["suppression"]["threshold"]
for row in metrics["themes"]["rows"]:
    n = row["n_12_weeks"]
    if isinstance(n, int):
        check("published theme meets threshold", n == 0 or n >= thr, row["theme_id"])
    else:
        check("suppressed cell says suppressed", n == "suppressed", row["theme_id"])
check("suppression boundary is exercised",
      any(r["n_12_weeks"] == "suppressed" for r in metrics["themes"]["rows"]) and
      any(isinstance(r["n_12_weeks"], int) and r["n_12_weeks"] >= thr for r in metrics["themes"]["rows"]))

# 5. Validated instruments are locked and never machine translated.
val = [i for i in instruments if i.get("validated")]
check("a validated instrument exists", len(val) == 1)
for i in val:
    check("validated instrument is locked", i.get("locked") is True, i["id"])
    check("validated instrument is not reading-level adjustable",
          i.get("reading_level_adjustable") is False, i["id"])
    check("machine translation refused", i.get("machine_translation_permitted") is False, i["id"])
    check("validated instrument is labelled illustrative, not licensed",
          i.get("illustrative") and i.get("licensed") is False, i["id"])
for ir in irs:
    if ir["instrument_id"] != "INS-VAL-01":
        continue
    lang = ir["administration"]["language"]
    if ir.get("blocked"):
        continue
    check("no unapproved-language administration of a locked instrument",
          lang in ("en-GB", "bn", "ur"), f"{ir['id']} language={lang}")
    check("locked instrument not reworded",
          ir["administration"].get("reading_level_adjusted") is False, ir["id"])
check("blocks are recorded as access limitations, not hidden",
      any(ir.get("blocked") and ir.get("recorded_as") == "access_limitation" for ir in irs))

# 6. Every administration carries full metadata (PRD R6.6.3).
for ir in irs:
    a = ir["administration"]
    check("administration metadata complete",
          all(k in a for k in ("channel", "format", "language", "rendering_version", "at")), ir["id"])

# 7. Gate blocks are never auto-retried and always route to a human.
for ex in load("08-exception-queue.json"):
    check("no silent retry", ex.get("auto_retried") is False, ex["id"])
    check("exception has an owner", ex.get("routed_to"), ex["id"])

# 8. Escalations record the rule version that fired and never queue without an owner.
for e in escalations:
    check("escalation records rule version", e.get("rule_version"), e["id"])
    check("escalation has a named owner", e.get("owner_id"), e["id"])

# 9. Findings without an owner are flagged as a governance failure, not hidden.
for f in findings:
    if not f.get("owner_id"):
        check("unowned finding flagged", f.get("governance_flag") ==
              "finding_without_owner_is_a_governance_failure", f["id"])

# 10. Fairness figures are labelled synthetic.
check("fairness labelled synthetic", "SYNTHETIC" in metrics["fairness"]["measurement_status"])
check("illustrative baselines flagged", metrics.get("baseline_is_illustrative") is True)

# 11. No plausible NHS number, no real organisation name.
check("no NHS-number-shaped string", not re.search(r"\b\d{3}[ -]?\d{3}[ -]?\d{4}\b", blob),
      "a 10-digit NHS-number-shaped string appears")
check("organisation is visibly synthetic", "SYNTHETIC" in json.dumps(load("01-organisation.json")))

# 12. BSL is routed, never generated.
check("no synthetic signing", not forbidden(r"signing avatar|generated bsl|synthetic sign"))
for p in patients:
    rec = p.get("needs_record")
    if rec and rec.get("language") == "sgn-gb":
        check("BSL patient routes to video", "video" in rec["permitted_channels"], p["id"])
    if rec and rec.get("deafblind"):
        check("deafblind blocks video routing", "video" not in rec["permitted_channels"], p["id"])

# 13. Patient-reported writes never overwrite clinician entries.
for r in load("06-responses-outcomes.json"):
    o = r["outcome"]
    if o["code"] == 3:
        check("no clinician overwrite", o.get("overwrote_clinician_entry") is False, r["id"])
        check("write attributed as patient-reported", o.get("attributed_as") == "patient_reported", r["id"])

# 14. Two-track rule: a detected language never confirms the record on its own.
corr = load("13-correction-case.json")
check("record write is provisional", corr["needs_record_outcome"]["confirmed"] is False)
check("assertion required before confirmation",
      len(corr["needs_record_outcome_assertion_sources"] if
          "needs_record_outcome_assertion_sources" in corr else
          corr["assertion_sources_that_would_confirm"]) >= 1)

# 15. The platform never tells a patient their symptoms are or are not serious.
for e in load("06-responses-outcomes.json"):
    if e["outcome"]["code"] == 1:
        check("no clinical reassurance to patient",
              e["outcome"].get("platform_told_patient_symptoms_were_serious") is False, e["id"])

print(f"{checks} checks run")
if fails:
    print(f"\n{len(fails)} FAILED:")
    for f in fails[:40]:
        print("  -", f)
    sys.exit(1)
print("all integrity rules hold")
