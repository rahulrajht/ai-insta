#!/usr/bin/env python3
"""Generate zero-key concept plates via Pollinations' legacy free image route.

Important: this route is rate-limited to roughly one image per 45 seconds,
uses the Sana model, returns at most a 768x768-area image, and burns in a
Pollinations wordmark. These are review assets, not final clean production art.
"""
import argparse
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ENDPOINT = "https://image.pollinations.ai/prompt/{}"

SCENES = [
    ("S01", "Vertical 9:16 complete cinematic Indian storybook illustration, a dignified friendly middle-aged Indian village king Raja Sher Singh in saffron kurta and mustard turban standing beside his old bicycle in a beautiful Bengal-inspired village lane, clay-tile houses, banyan tree, warm golden morning light, expressive readable face, detailed hand-painted 2D animation film art, rich layered composition, character integrated naturally into the environment, no border, no frame, no text"),
    ("S02", "Vertical 9:16 complete cinematic Indian storybook illustration, same Raja Sher Singh in saffron kurta and mustard turban searching for his missing bicycle in a lively Indian village bazaar, surprised expressive face, colorful fabric awnings, wooden stalls, brass vessels, villagers in background, warm late afternoon light, detailed polished hand-painted 2D animation film art, character integrated naturally into environment, no border, no frame, no text"),
    ("S03", "Vertical 9:16 complete cinematic Indian storybook illustration, same Raja Sher Singh in saffron kurta and mustard turban listening carefully beside a mysterious dense Indian forest path, one hand raised near ear, curious expressive face, ancient banyan roots, layered foliage, golden sunbeams, atmospheric depth, polished hand-painted 2D animation film art, character naturally integrated into environment, no border, no frame, no text"),
    ("S04", "Vertical 9:16 complete cinematic Indian storybook illustration, same Raja Sher Singh reacting in astonishment as an old bicycle mysteriously rolls toward him along a forest path, dynamic composition, expressive acting, banyan trees and shafts of golden light, detailed polished hand-painted 2D animation film art, clear bicycle silhouette, character and bicycle integrated into environment, no border, no frame, no text"),
    ("S05", "Vertical 9:16 complete cinematic Indian storybook illustration, same Raja Sher Singh in saffron kurta and mustard turban standing in a village lane looking back with a playful mysterious expression, a small unknown silhouette seated on his bicycle in the distant background, beautiful Indian village, warm sunset, detailed polished hand-painted 2D animation film art, character integrated naturally into environment, no border, no frame, no text"),
]

def fetch(name, prompt, out_dir, width, height, timeout):
    url = ENDPOINT.format(urllib.parse.quote(prompt, safe="")) + f"?width={width}&height={height}&seed=27122026"
    req = urllib.request.Request(url, headers={"Accept": "image/jpeg,image/png", "User-Agent": "ai-insta-storybook/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as response:
            data = response.read()
            ctype = response.headers.get("Content-Type", "").lower()
            if response.status != 200 or not ctype.startswith("image/"):
                raise RuntimeError(f"unexpected response: HTTP {response.status}, {ctype}")
    except urllib.error.HTTPError as exc:
        detail = exc.read(800).decode("utf-8", "replace")
        raise RuntimeError(f"HTTP {exc.code}: {detail}") from exc
    if not (data.startswith(b"\xff\xd8\xff") or data.startswith(b"\x89PNG\r\n\x1a\n")):
        raise RuntimeError("endpoint response was not a valid JPEG/PNG image")
    target = out_dir / (name + ".jpg")
    if data.startswith(b"\x89PNG"):
        from PIL import Image
        import io
        Image.open(io.BytesIO(data)).convert("RGB").save(target, "JPEG", quality=92, optimize=True)
    else:
        target.write_bytes(data)
    print(f"[OK] {target} ({target.stat().st_size} bytes)", flush=True)
    return target

def key_magenta(source, target):
    try:
        from PIL import Image
    except ImportError as exc:
        raise RuntimeError("Pillow is required to key the character background") from exc
    im = Image.open(source).convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            # Remove the flat magenta field and anti-aliased edge contamination.
            if r > 150 and b > 125 and g < 115 and r > g * 1.45 and b > g * 1.35:
                strength = min((r - 150) / 70, (b - 125) / 80, (115 - g) / 70)
                if strength >= 0.85:
                    px[x, y] = (r, g, b, 0)
                else:
                    px[x, y] = (r, g, b, int(a * max(0, 1 - strength)))
    im.save(target, "PNG", optimize=True)
    print(f"[OK] keyed character sprite: {target}", flush=True)

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--out", default="assets/scenes")
    p.add_argument("--width", type=int, default=432)
    p.add_argument("--height", type=int, default=768)
    p.add_argument("--timeout", type=int, default=240)
    p.add_argument("--max-images", type=int, default=5)
    p.add_argument("--wait-seconds", type=int, default=50)
    args = p.parse_args()
    if not 1 <= args.max_images <= len(SCENES):
        p.error("--max-images must be 1..4")
    if args.width * args.height > 768 * 768:
        p.error("free endpoint limits output area to 768x768")
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    for i, (name, prompt) in enumerate(SCENES[:args.max_images]):
        if i:
            print(f"Waiting {args.wait_seconds}s for anonymous free endpoint limit...", flush=True)
            time.sleep(args.wait_seconds)
        raw = fetch(name, prompt, out, args.width, args.height, args.timeout)
    manifest = {
        "provider": "Pollinations classic anonymous route",
        "limitations": ["Sana model", "one image per 45 seconds per IP", "768x768-area cap", "visible provider wordmark on generated plates"],
        "assets": [name for name, _ in SCENES[:args.max_images]],
        "mode": "full-scene composite plates; no chroma-key character overlay",
    }
    (out / "generation-report.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

if __name__ == "__main__":
    main()
