#!/usr/bin/env python3
"""Generate reusable story assets with Cloudflare Workers AI FLUX.1 Schnell.

Accepts legacy {scenes:[...]} input or story_to_assets.py's {jobs:[...]} manifest.
Credentials are environment-only. No paid fallback, no overwrite, and a hard cap.
"""
import argparse
import base64
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

MODEL = "@cf/black-forest-labs/flux-1-schnell"
API_ROOT = "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/"


def safe_name(value):
    value = re.sub(r"[^a-zA-Z0-9_-]+", "-", str(value)).strip("-_").lower()
    return value[:64] or "asset"


def safe_relative_path(value):
    path = Path(str(value))
    if path.is_absolute() or ".." in path.parts or not path.parts:
        raise ValueError(f"Unsafe output_path: {value!r}")
    if path.suffix.lower() not in {".jpg", ".jpeg", ".png"}:
        raise ValueError(f"Unsupported image extension in output_path: {value!r}")
    return path


def request_image(prompt, account_id, token, steps=4, timeout=180):
    url = API_ROOT.format(account_id=account_id) + MODEL
    payload = json.dumps({"prompt": prompt, "steps": steps}).encode("utf-8")
    req = urllib.request.Request(url, data=payload, headers={
        "Authorization": f"Bearer {token}", "Content-Type": "application/json",
        "Accept": "application/json", "User-Agent": "ai-insta-image-engine/0.2"
    }, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as response:
            body = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:1200]
        raise RuntimeError(f"Cloudflare HTTP {exc.code}: {detail}") from exc
    except (urllib.error.URLError, TimeoutError) as exc:
        raise RuntimeError(f"Cloudflare request failed or timed out: {exc}") from exc
    result = body.get("result") or {}
    image_b64 = result.get("image")
    if not body.get("success", False) or not image_b64:
        errors = body.get("errors") or body.get("messages") or body
        raise RuntimeError("Cloudflare returned no image: " + json.dumps(errors, ensure_ascii=False)[:1200])
    try:
        return base64.b64decode(image_b64, validate=True)
    except Exception as exc:
        raise RuntimeError("Cloudflare returned invalid base64 image data") from exc


def load_jobs(args):
    if args.prompt:
        return [{"id": args.name or "test-image", "visual_prompt": args.prompt}]
    data = json.loads(Path(args.input).read_text(encoding="utf-8"))
    if isinstance(data, list):
        entries, mode = data, "scenes"
    elif isinstance(data, dict) and isinstance(data.get("jobs"), list):
        entries, mode = data["jobs"], "jobs"
    elif isinstance(data, dict) and isinstance(data.get("scenes"), list):
        entries, mode = data["scenes"], "scenes"
    else:
        raise SystemExit("Input must be an array, or an object containing 'jobs' or 'scenes'.")
    jobs = []
    for index, entry in enumerate(entries, 1):
        if not isinstance(entry, dict):
            raise SystemExit(f"Entry {index} must be an object.")
        prompt = str(entry.get("visual_prompt") or entry.get("image_prompt") or "").strip()
        if not prompt:
            raise SystemExit(f"Entry {index} is missing visual_prompt/image_prompt.")
        if entry.get("output_path"):
            relative = safe_relative_path(entry["output_path"])
        elif mode == "jobs":
            relative = Path("assets") / f"{safe_name(entry.get('id') or f'asset-{index:02d}')}.jpg"
        else:
            relative = Path(f"{index:02d}-{safe_name(entry.get('id') or entry.get('scene_id') or f'scene-{index:02d}')}.jpg")
        jobs.append((entry, prompt, relative))
    return jobs


def main():
    parser = argparse.ArgumentParser(description="Generate story and scene images with Cloudflare FLUX.")
    parser.add_argument("--input", help="JSON scene list or story image-jobs manifest")
    parser.add_argument("--prompt", help="Generate one image from this prompt")
    parser.add_argument("--name", help="Filename for a single --prompt image")
    parser.add_argument("--out", default="assets", help="Output root directory")
    parser.add_argument("--max-images", type=int, default=3, help="Hard cap per run (default 3, maximum 10)")
    parser.add_argument("--steps", type=int, default=4, choices=range(1, 9))
    parser.add_argument("--timeout", type=int, default=180)
    args = parser.parse_args()
    if bool(args.prompt) == bool(args.input):
        parser.error("Use exactly one of --prompt or --input.")
    if not 1 <= args.max_images <= 10:
        parser.error("--max-images must be between 1 and 10.")
    account_id, token = os.getenv("CLOUDFLARE_ACCOUNT_ID"), os.getenv("CLOUDFLARE_API_TOKEN")
    if not account_id or not token:
        raise SystemExit("Missing CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN environment variables.")
    jobs = load_jobs(args)
    if not jobs:
        raise SystemExit("No image jobs found.")
    root = Path(args.out)
    missing = [(entry, prompt, relative) for entry, prompt, relative in jobs if not (root / relative).exists()]
    reused = len(jobs) - len(missing)
    if len(missing) > args.max_images:
        raise SystemExit(f"Manifest has {len(missing)} missing assets to generate; run cap is {args.max_images} (maximum 10). Existing assets ({reused}) will be reused automatically.")
    for entry, prompt, relative in jobs:
        target = root / relative
        if target.exists():
            print(f"[REUSE] {target} already exists; not overwriting.")
    failures = 0
    for index, (entry, prompt, relative) in enumerate(missing, 1):
        target = root / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        print(f"[{index}/{len(jobs)}] Generating {entry.get('id', relative.stem)} -> {target}", flush=True)
        try:
            target.write_bytes(request_image(prompt, account_id, token, args.steps, args.timeout))
            print(f"[OK] {target} ({target.stat().st_size:,} bytes)", flush=True)
            time.sleep(0.25)
        except RuntimeError as exc:
            failures += 1
            print(f"[FAIL] {entry.get('id', relative.stem)}: {exc}", file=sys.stderr)
    print(f"Finished: {len(missing) - failures} generated, {reused} reused, {len(jobs)} total.")
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
