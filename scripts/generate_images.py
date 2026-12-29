#!/usr/bin/env python3
"""Generate scene stills with Cloudflare Workers AI FLUX.1 Schnell.

Input JSON:
{
  "scenes": [
    {"id": "scene-01", "visual_prompt": "A photorealistic ..."}
  ]
}
Or pass --prompt for a single image.

Required environment:
  CLOUDFLARE_ACCOUNT_ID
  CLOUDFLARE_API_TOKEN

The script deliberately has a per-run image cap and never enables paid billing.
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
    return value[:64] or "scene"


def request_image(prompt, account_id, token, steps=4, timeout=180):
    url = API_ROOT.format(account_id=account_id) + MODEL
    payload = json.dumps({"prompt": prompt, "steps": steps}).encode("utf-8")
    req = urllib.request.Request(
        url, data=payload,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "ai-insta-image-engine/0.1",
        },
        method="POST",
    )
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


def load_scenes(args):
    if args.prompt:
        return [{"id": args.name or "test-image", "visual_prompt": args.prompt}]
    if not args.input:
        raise SystemExit("Provide --prompt or --input scenes.json")
    data = json.loads(Path(args.input).read_text(encoding="utf-8"))
    scenes = data.get("scenes") if isinstance(data, dict) else data
    if not isinstance(scenes, list):
        raise SystemExit("Input must be a JSON array or an object containing a 'scenes' array.")
    return scenes


def main():
    parser = argparse.ArgumentParser(description="Generate AI still images for AI-Insta scenes.")
    parser.add_argument("--input", help="JSON file containing scenes[].visual_prompt")
    parser.add_argument("--prompt", help="Generate one image from this prompt")
    parser.add_argument("--name", help="Filename for a single --prompt image")
    parser.add_argument("--out", default="assets/scenes", help="Output directory (default: assets/scenes)")
    parser.add_argument("--max-images", type=int, default=3, help="Hard cap per run (default: 3, max: 10)")
    parser.add_argument("--steps", type=int, default=4, choices=range(1, 9), help="FLUX Schnell steps (default: 4; max: 8)")
    parser.add_argument("--timeout", type=int, default=180)
    args = parser.parse_args()

    if bool(args.prompt) == bool(args.input):
        parser.error("Use exactly one of --prompt or --input.")
    if not 1 <= args.max_images <= 10:
        parser.error("--max-images must be between 1 and 10.")

    account_id = os.getenv("CLOUDFLARE_ACCOUNT_ID")
    token = os.getenv("CLOUDFLARE_API_TOKEN")
    if not account_id or not token:
        raise SystemExit(
            "Missing credentials. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN "
            "as environment variables. Never commit these values to Git."
        )

    scenes = load_scenes(args)
    if not scenes:
        raise SystemExit("No scenes found.")
    if len(scenes) > args.max_images:
        raise SystemExit(
            f"Input contains {len(scenes)} scenes, exceeding the per-run cap of {args.max_images}. "
            "Use --max-images explicitly (maximum 10) if you intend to generate more."
        )

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    failures = 0
    for index, scene in enumerate(scenes, 1):
        if not isinstance(scene, dict):
            print(f"[SKIP] Scene {index}: expected an object", file=sys.stderr)
            failures += 1
            continue
        prompt = str(scene.get("visual_prompt") or scene.get("image_prompt") or "").strip()
        if not prompt:
            print(f"[SKIP] Scene {index}: missing visual_prompt/image_prompt", file=sys.stderr)
            failures += 1
            continue
        scene_id = safe_name(scene.get("id") or scene.get("scene_id") or f"scene-{index:02d}")
        target = out_dir / f"{index:02d}-{scene_id}.jpg"
        if target.exists():
            print(f"[SKIP] {target} already exists (won't overwrite).")
            continue
        print(f"[{index}/{len(scenes)}] Generating {scene_id} ...", flush=True)
        try:
            image_bytes = request_image(prompt, account_id, token, args.steps, args.timeout)
            target.write_bytes(image_bytes)
            print(f"[OK] {target} ({len(image_bytes):,} bytes)", flush=True)
            time.sleep(0.25)
        except RuntimeError as exc:
            failures += 1
            print(f"[FAIL] {scene_id}: {exc}", file=sys.stderr)
    print(f"Finished: {len(scenes) - failures}/{len(scenes)} scene(s) generated in {out_dir}")
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
