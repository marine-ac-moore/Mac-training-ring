#!/usr/bin/env python3
"""Mine the MarineAC 2019-2026 calendar job corpus for troubleshooting signal.

Reads the plain-text corpus (one block per event), tallies symptom themes,
parts frequency, and pulls representative real "found / replaced / fixed"
lines as evidence. Writes data/corpus-stats.json for the guide build.

Usage:
    python3 scripts/analyze-corpus.py [path-to-corpus.txt]
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

DEFAULT_CORPUS = (
    Path.home()
    / "Documents"
    / "BoogieVault"
    / "boogie"
    / "parts_calendar_corpus_2019-2026.txt"
)
OUT_PATH = Path(__file__).resolve().parent.parent / "data" / "corpus-stats.json"

# Symptom themes: theme key -> list of regex patterns (case-insensitive).
SYMPTOM_THEMES: dict[str, list[str]] = {
    "no_or_weak_cooling": [
        r"not? cool", r"won.?t cool", r"weak cool", r"poor cool",
        r"not cold", r"warm air", r"high (head )?pressure", r"short cycl",
    ],
    "raw_water_flow": [
        r"raw water", r"sea ?water", r"no (water )?flow", r"low flow",
        r"strainer", r"sea ?strainer", r"clog", r"barnacle", r"growth",
        r"thru.?hull", r"seacock",
    ],
    "pump_failure": [
        r"\bpump\b", r"impeller", r"oberdorfer", r"march pump", r"circulation pump",
    ],
    "refrigerant_charging": [
        r"refrigerant", r"r-?410", r"r-?422", r"r-?454", r"r-?417",
        r"\bcharg", r"\bleak", r"low on gas", r"recover", r"evacuat", r"nitrogen",
    ],
    "electrical_controls": [
        r"display", r"control", r"\bfault\b", r"\berror\b", r"\balarm\b",
        r"breaker", r"contactor", r"capacitor", r"relay", r"\bwir", r"voltage",
        r"\breset\b", r"q.?logic", r"smx", r"elite", r"twlc", r"vmd",
    ],
    "sensor_issues": [
        r"sensor", r"thermistor", r"probe", r"temp sensor", r"air sensor",
    ],
    "compressor": [
        r"compressor", r"locked rotor", r"seized", r"hard start",
    ],
    "drain_water_intrusion": [
        r"drain", r"condensate", r"\bpan\b", r"water (in|on)", r"overflow",
        r"leak.* (cabin|floor|carpet)", r"flood",
    ],
    "heat_mode": [
        r"heat mode", r"reversing valve", r"not heat", r"won.?t heat", r"heat pump",
    ],
    "noise_vibration": [
        r"noise", r"noisy", r"vibrat", r"rattl", r"loud", r"squeal",
    ],
}

# Parts of interest -> matching patterns.
PARTS: dict[str, list[str]] = {
    "Raw water pump": [r"raw water pump", r"\bpump\b", r"impeller", r"oberdorfer"],
    "Hose / plumbing": [r"\bhose", r"\bplumb", r"\bmanifold", r"fitting"],
    "Display / control head": [r"display", r"control head", r"q.?logic", r"keypad"],
    "Temperature sensor": [r"sensor", r"thermistor"],
    "Capacitor": [r"capacitor", r"\bcap\b"],
    "Contactor / relay": [r"contactor", r"relay"],
    "Compressor": [r"compressor"],
    "Reversing valve": [r"reversing valve"],
    "Refrigerant": [r"r-?410", r"r-?422", r"r-?454", r"r-?417", r"refrigerant"],
    "Sea strainer": [r"strainer", r"sea ?strainer"],
}

# Lines that signal a real finding / resolution worth quoting.
EVIDENCE_LINE = re.compile(
    r"^\s*[-*]?\s*(found|replaced|installed|repaired|diagnos|tested|cleaned|"
    r"rebuilt|recovered|charged|cleared|reset)\b",
    re.I,
)

# Events to ignore (admin / non-field).
SKIP_TITLE = re.compile(
    r"^(corporate office|office|to ?do|shop supplies|oil change|staycation|"
    r"vacation|holiday|lunch|meeting|payroll|invoice)\b",
    re.I,
)


def parse_events(text: str) -> list[tuple[str, str, str]]:
    """Return list of (iso_date, title, body)."""
    events = []
    for block in re.split(r"(?m)^=== ", text):
        block = block.strip("\n")
        if not block.strip():
            continue
        head, _, body = block.partition("\n")
        head = head.strip()
        date, _, title = head.partition(" | ")
        events.append((date.strip(), title.strip(), body.strip()))
    return events


def compile_themes(themes: dict[str, list[str]]) -> dict[str, re.Pattern]:
    return {
        key: re.compile("|".join(f"(?:{p})" for p in pats), re.I)
        for key, pats in themes.items()
    }


def main() -> None:
    corpus_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_CORPUS
    text = corpus_path.read_text(encoding="utf-8", errors="replace")
    events = parse_events(text)

    theme_re = compile_themes(SYMPTOM_THEMES)
    parts_re = compile_themes(PARTS)

    theme_counts: Counter = Counter()
    theme_evidence: dict[str, list[dict]] = {k: [] for k in SYMPTOM_THEMES}
    parts_counts: Counter = Counter()
    field_events = 0

    for date, title, body in events:
        if not body or SKIP_TITLE.match(title):
            continue
        if len(body) < 40:
            continue
        field_events += 1
        blob = f"{title}\n{body}"

        for theme, rx in theme_re.items():
            if rx.search(blob):
                theme_counts[theme] += 1
                if len(theme_evidence[theme]) < 6:
                    quote = next(
                        (
                            ln.strip(" -*\t")
                            for ln in body.splitlines()
                            if EVIDENCE_LINE.match(ln)
                        ),
                        None,
                    )
                    if quote and 15 < len(quote) < 220:
                        theme_evidence[theme].append(
                            {"date": date[:10], "vessel": title, "quote": quote}
                        )

        for part, rx in parts_re.items():
            if rx.search(blob):
                parts_counts[part] += 1

    stats = {
        "source": str(corpus_path),
        "total_events": len(events),
        "field_events_analyzed": field_events,
        "symptom_themes": [
            {
                "key": key,
                "count": theme_counts.get(key, 0),
                "evidence": theme_evidence[key],
            }
            for key in sorted(
                SYMPTOM_THEMES, key=lambda k: theme_counts.get(k, 0), reverse=True
            )
        ],
        "parts_frequency": [
            {"part": p, "count": c} for p, c in parts_counts.most_common()
        ],
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(stats, indent=2), encoding="utf-8")

    print(f"Analyzed {field_events} field events of {len(events)} total")
    print("\nTop symptom themes:")
    for t in stats["symptom_themes"]:
        print(f"  {t['count']:5d}  {t['key']}")
    print("\nTop parts:")
    for p in stats["parts_frequency"][:10]:
        print(f"  {p['count']:5d}  {p['part']}")
    print(f"\nWrote {OUT_PATH}")


if __name__ == "__main__":
    main()
