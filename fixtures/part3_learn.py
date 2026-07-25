"""
Relay synthetic fixture pack — themes, domains, suppression and instruments.

Reconstructed. Almost all of this survived in the pack's own output:
`09-themes.json` holds domains, themes and the suppression rule, and
`11-instruments.json` holds the instruments and the administration matrix.

They are loaded rather than rewritten. The theme set is hand-authored — three
themes are seeded at exactly n=3, n=4 and n=5 against a threshold of 5 so the
boundary can be watched holding and crossing, and one of them indicts Relay's
own large-print output. Retyping that from memory would lose the parts that
were chosen deliberately.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(filename, *keys):
    path = os.path.join(HERE, filename)
    if not os.path.exists(path):
        raise FileNotFoundError(
            f"{path} is missing. Themes and instruments are hand-authored ground "
            "truth, not regenerated — see docs/decisions.md N6."
        )
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    return tuple(data[k] for k in keys)


DOMAINS, THEMES, SUPPRESSION = _load(
    "09-themes.json", "domains", "themes", "suppression"
)

INSTRUMENTS, ADMINISTRATION_MATRIX = _load(
    "11-instruments.json", "instruments", "administration_matrix"
)


# ---------------------------------------------------------------- guardrails
# These assert the properties the pack's argument depends on. They run at import
# so a corrupted or well-meaningly "tidied" source file fails the build rather
# than quietly producing a pack that proves nothing.

_seeded_boundaries = {
    "TH-QR-UNUSABLE": 3,
    "TH-CARER-EXCLUDED": 4,
    "TH-PHONE-MENU-STAMMER": 5,
}

_theme_ids = {t["id"] for t in THEMES}
_missing = sorted(set(_seeded_boundaries) - _theme_ids)
if _missing:
    raise ValueError(
        f"themes {_missing} are seeded by build.py at the suppression boundary "
        "but are absent from 09-themes.json. The suppression demo depends on them."
    )

if SUPPRESSION["threshold"] != 5:
    raise ValueError(
        f"suppression threshold is {SUPPRESSION['threshold']}, but the pack seeds "
        "themes at n=3, n=4 and n=5 specifically to straddle a threshold of 5. "
        "Changing the threshold without re-seeding makes the boundary invisible."
    )

_domain_ids = {d["id"] for d in DOMAINS}

# Only mapped themes must resolve to a domain. A novel theme carries
# domain_id: None *by design* — it is one the existing taxonomy has no home
# for, which is precisely the kind the survey incumbents structurally cannot
# find. Forcing every theme into a domain would erase the finding.
_orphans = sorted(
    t["id"]
    for t in THEMES
    if t["taxonomy_status"] == "mapped" and t["domain_id"] not in _domain_ids
)
if _orphans:
    raise ValueError(f"mapped themes reference unknown domains: {_orphans}")

if not any(t["taxonomy_status"] != "mapped" for t in THEMES):
    raise ValueError(
        "every theme maps to an existing domain. The pack needs at least one "
        "novel theme, because finding causes the taxonomy has no name for is "
        "the argument."
    )

# A findings system that never indicts the product it ships inside is not
# credible. This theme is a defect in Relay's own large-print output and is
# meant to stay.
if "TH-QR-UNUSABLE" not in _theme_ids:
    raise ValueError("TH-QR-UNUSABLE was removed. Keep it — see the pack README §4.")

# No recommend-style or Net Promoter scoring, anywhere.
for _inst in INSTRUMENTS:
    _blob = json.dumps(_inst).lower()
    for _banned in ("net promoter", "nps", "how likely are you to recommend"):
        if _banned in _blob:
            raise ValueError(
                f"instrument {_inst['id']} contains recommend-style scoring "
                f"({_banned!r}). The moment one appears the argument collapses "
                "into the incumbent category."
            )
