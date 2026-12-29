#!/usr/bin/env python3
"""Build a no-key storybook concept: clean environment plates + one reusable Raja sprite.

Pollinations' legacy anonymous route is best-effort: rate-limited, low-resolution,
and may add a provider mark. These assets are for a free prototype, not final art.
"""
import argparse, json, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image
import io

ENDPOINT = "https://image.pollinations.ai/prompt/{}"
SCENES = [
 ("S01", "Vertical 9:16 hand-painted Indian storybook animation background, empty Bengal-inspired village lane at golden morning, clay-tile homes, banyan tree, old bicycle parked near a wall, warm sunlight, layered depth, rich detailed 2D animated feature-film environment, beautiful composition, absolutely no people, no characters, no lettering, no border"),
 ("S02", "Vertical 9:16 hand-painted Indian storybook animation background, lively but empty Indian village bazaar street, colorful fabric awnings, wooden stalls, brass vessels, baskets and market details, warm afternoon sunlight, layered depth, rich detailed 2D animated feature-film environment, absolutely no people, no characters, no lettering, no border"),
 ("S03", "Vertical 9:16 hand-painted Indian storybook animation background, mysterious dense Indian forest path, ancient banyan roots, layered lush foliage, shafts of golden sunbeams, atmospheric depth, rich detailed 2D animated feature-film environment, absolutely no people, no characters, no lettering, no border"),
 ("S04", "Vertical 9:16 hand-painted Indian storybook animation background, winding forest path opening into a small clearing, old bicycle leaning near the path, dramatic golden sunbeams, banyan trees and layered foliage, mysterious atmosphere, rich detailed 2D animated feature-film environment, absolutely no people, no characters, no lettering, no border"),
 ("S05", "Vertical 9:16 hand-painted Indian storybook animation background, beautiful Bengal-inspired village lane at sunset, clay-tile homes, banyan tree, old bicycle in the distance, warm amber sky, layered depth, rich detailed 2D animated feature-film environment, absolutely no people, no characters, no lettering, no border"),
]
RAJA_PROMPT = (
 "Full length single character design asset for a polished Indian 2D storybook animated series: "
 "Raja Sher Singh, friendly dignified middle-aged Indian village king, warm expressive face, "
 "large kind brown eyes, neat black moustache, saffron orange kurta with subtle gold trim, "
 "cream churidar trousers, brown traditional shoes, mustard yellow royal turban with a small "
 "gold ornament, complete body visible from top of turban to soles, front three-quarter view, "
 "relaxed neutral standing pose, both arms slightly away from torso, clear separated silhouette, "
 "beautiful professional hand-painted animation character illustration, refined linework, "
 "consistent proportions, character fills 72 percent of image height. Entire background must be "
 "one perfectly flat uniform pure chroma magenta #ff00ff, no gradient, no texture, no floor, "
 "no shadow, no props, no frame, no text, no watermark."
)

def fetch(name, prompt, out_path, width, height, timeout):
 url=ENDPOINT.format(urllib.parse.quote(prompt,safe=""))+f"?width={width}&height={height}&seed=27122026"
 req=urllib.request.Request(url,headers={"Accept":"image/jpeg,image/png","User-Agent":"ai-insta-storybook/1.1"})
 try:
  with urllib.request.urlopen(req,timeout=timeout) as response:
   data=response.read(); ctype=response.headers.get("Content-Type","").lower()
   if response.status!=200 or not ctype.startswith("image/"): raise RuntimeError(f"unexpected response: HTTP {response.status}, {ctype}")
 except urllib.error.HTTPError as exc:
  raise RuntimeError(f"HTTP {exc.code}: {exc.read(800).decode('utf-8','replace')}") from exc
 if not(data.startswith(b"\xff\xd8\xff") or data.startswith(b"\x89PNG\r\n\x1a\n")): raise RuntimeError("endpoint response was not a valid JPEG/PNG image")
 im=Image.open(io.BytesIO(data)).convert("RGB")
 im.save(out_path,"JPEG",quality=92,optimize=True)
 print(f"[OK] {out_path} ({out_path.stat().st_size} bytes)",flush=True)
 return out_path

def remove_magenta(source,target):
 im=Image.open(source).convert("RGBA")
 px=im.load()
 for y in range(im.height):
  for x in range(im.width):
   r,g,b,a=px[x,y]
   chroma=min(r,b)-g
   dominance=min(r,b)-max(g, min(r,b)*0.72)
   if r>125 and b>115 and g<145 and chroma>45 and dominance>15:
    strength=max(0.0,min(1.0,(chroma-28)/95,(min(r,b)-g-20)/100))
    px[x,y]=(r,g,b,int(a*(1-strength)))
 # Image models sometimes ignore the requested flat chroma background.
 # Fall back to local CPU segmentation instead of shipping an opaque rectangle.
 if im.getchannel("A").getextrema()[0] == 255:
  try:
   from rembg import remove, new_session
   print("[INFO] Chroma key not detected; running local CPU background segmentation...",flush=True)
   session=new_session("u2netp",providers=["CPUExecutionProvider"])
   with open(source,"rb") as f: original=f.read()
   cutout=remove(original,session=session,alpha_matting=True)
   im=Image.open(io.BytesIO(cutout)).convert("RGBA")
  except Exception as exc:
   raise RuntimeError(f"Character background removal failed; refusing opaque sprite: {exc}") from exc
 alpha=im.getchannel("A")
 if alpha.getextrema()[0] == 255:
  raise RuntimeError("Character cutout still has no transparent pixels after segmentation")
 im.save(target,"PNG",optimize=True)
 print(f"[OK] transparent reusable Raja sprite: {target} ({target.stat().st_size} bytes)",flush=True)

def main():
 p=argparse.ArgumentParser()
 p.add_argument("--out",default="assets/scenes")
 p.add_argument("--width",type=int,default=432)
 p.add_argument("--height",type=int,default=768)
 p.add_argument("--timeout",type=int,default=240)
 p.add_argument("--max-images",type=int,default=5)
 p.add_argument("--wait-seconds",type=int,default=50)
 a=p.parse_args()
 if not 1<=a.max_images<=len(SCENES): p.error(f"--max-images must be 1..{len(SCENES)}")
 if a.width*a.height>768*768: p.error("free endpoint limits output area to 768x768")
 out=Path(a.out); out.mkdir(parents=True,exist_ok=True)
 character_dir=out.parent/"characters"; character_dir.mkdir(parents=True,exist_ok=True)
 for i,(name,prompt) in enumerate(SCENES[:a.max_images]):
  if i: print(f"Waiting {a.wait_seconds}s for anonymous free endpoint limit...",flush=True); time.sleep(a.wait_seconds)
  fetch(name,prompt,out/(name+".jpg"),a.width,a.height,a.timeout)
 # Always generate exactly one character asset after the environment plates.
 print(f"Waiting {a.wait_seconds}s before reusable character generation...",flush=True); time.sleep(a.wait_seconds)
 raw=fetch("raja-sher-singh",RAJA_PROMPT,character_dir/"raja-sher-singh-source.jpg",a.width,a.height,a.timeout)
 remove_magenta(raw,character_dir/"raja-sher-singh.png")
 report={
  "provider":"Pollinations classic anonymous route",
  "limitations":["best-effort anonymous service","Sana model may ignore prompt details","768x768-area output cap","provider mark may appear on source images"],
  "assets":[name for name,_ in SCENES[:a.max_images]],
  "character":"../characters/raja-sher-singh.png",
  "mode":"environment-only scene plates plus one shared transparent character sprite (chroma key with CPU segmentation fallback)",
  "animation_note":"shared sprite supports camera, body sway, bounce and pose timing; independent limb animation requires authored layered artwork"
 }
 (out/"generation-report.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
if __name__=="__main__": main()
