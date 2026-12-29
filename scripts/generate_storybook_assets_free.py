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
    ("village", "Vertical 9:16 richly detailed Indian village storybook background, Bengal-inspired rural village street, warm golden-hour sunlight, hand-painted professional animation concept art, layered depth, clay-tile houses, banyan tree, textured earth, beautiful foliage, cinematic composition, no people, no text, no logos"),
    ("market", "Vertical 9:16 richly detailed Indian village bazaar storybook background, colorful fabric awnings, wooden stalls, brass vessels, old tiled houses, warm late-afternoon cinematic sunlight, polished hand-painted animation film concept art, detailed textures and depth, no people, no text, no logos"),
    ("forest", "Vertical 9:16 richly detailed Indian forest storybook background, ancient banyan trees, dense layered foliage, winding earthy path, shafts of golden sunlight, atmospheric depth, polished hand-painted animation film concept art, no people, no text, no logos"),
    ("raja-sher-singh", "Full body original Indian folk hero character for a premium storybook animation, friendly confident middle-aged village king, expressive face, large readable eyes, thick neat moustache, saffron terracotta kurta with cream trim, mustard gold traditional turban with jewel, dark churidar trousers, brown mojari shoes, detailed fabric folds, polished hand-painted 2D animation concept art, complete silhouette visible, centered standing neutral pose, isolated on perfectly flat vivid magenta #ff00ff background, no shadow on background, no text, no watermark"),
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
    ext = ".png" if data.startswith(b"\x89PNG") else ".jpg"
    target = out_dir / (name + ext)
    target.write_bytes(data)
    print(f"[OK] {target} ({len(data)} bytes)", flush=True)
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
    p.add_argument("--max-images", type=int, default=4)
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
        if name == "raja-sher-singh":
            png = out / "raja-sher-singh.png"
            key_magenta(raw, png)
            if raw != png:
                raw.unlink()
    manifest = {
        "provider": "Pollinations classic anonymous route",
        "limitations": ["Sana model", "one image per 45 seconds per IP", "768x768-area cap", "visible provider wordmark on generated plates"],
        "assets": [name for name, _ in SCENES[:args.max_images]]
    }
    (out / "generation-report.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

if __name__ == "__main__":
    main()
