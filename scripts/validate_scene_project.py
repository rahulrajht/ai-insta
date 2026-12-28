#!/usr/bin/env python3
"""Preflight validation for a reusable cinematic project directory."""
import json, re, sys
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
script_path = root / "script.json"
shots_path = root / "src" / "shots.js"
mixer_path = root / "tools" / "mix.py"
errors = []
for p in (script_path, shots_path, mixer_path):
    if not p.is_file():
        errors.append(f"Missing required file: {p.relative_to(root)}")
if errors:
    print("\n".join("ERROR: " + e for e in errors))
    raise SystemExit(1)

script = json.loads(script_path.read_text(encoding="utf-8"))
lines = script.get("lines")
if not isinstance(lines, list) or not lines:
    errors.append("script.json must contain a non-empty lines array")
else:
    for i, line in enumerate(lines, 1):
        spoken = line.get("text", "") if isinstance(line, dict) else ""
        if not spoken.strip():
            errors.append(f"line {i}: missing spoken text")
        if re.search(r"[\u0900-\u097F]", spoken):
            errors.append(f"line {i}: Devanagari found; use Roman Hinglish")

source = shots_path.read_text(encoding="utf-8")
mixer = mixer_path.read_text(encoding="utf-8")
fx_match = re.search(r"FX\s*=\s*dict\((.*?)\)\s*\nLEVEL", mixer, re.S)
if not fx_match:
    errors.append("Could not read FX registry from tools/mix.py")
else:
    supported = set(re.findall(r"([a-zA-Z_][a-zA-Z0-9_]*)\s*=", fx_match.group(1)))
    cues = set(re.findall(r"cue\([^,]+,\s*['\"]([a-zA-Z0-9_-]+)['\"]", source))
    for cue in sorted(cues - supported):
        errors.append(f"Unsupported cue '{cue}' in shots.js; add its synthesizer to mix.py")
    print(f"Audio preflight: {len(cues)} cue types referenced; {len(cues & supported)} supported")

if errors:
    print("\n".join("ERROR: " + e for e in errors))
    raise SystemExit(1)
print(f"PROJECT PREFLIGHT OK: {script.get('title', 'Untitled')} · {len(lines)} Hinglish lines")
