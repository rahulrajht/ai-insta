# Horror Tale 2D — Cinematic Indian Village Horror (`9:16`)

> **Primary visual reference:** [`style-sheet.png`](./style-sheet.png) (feature-animation art bible: characters, 5-emotion facial grid, 3 painted 9:16 keyframes, exact color palette, and lighting/atmosphere rules).

Hand-crafted, moody 2D animated storytelling designed for supernatural folklore, psychological mysteries, and Indian village horror shorts. Combines **reusable registry-driven characters**, **procedural painterly textures**, **multi-plane parallax environments**, **articulated motion**, and **volumetric moonlight/lantern lighting** inside this repository's local zero-API pipeline (`script.json` → Kokoro-82M Hindi/English voice → Whisper word timing → headless Chrome → FFmpeg MP4).

---

## 1. Art Direction & Visual Identity
- **Tone:** Atmospheric, cinematic, tense, and empathetic — never goofy chibi comedy, never flat explainer icons, and never graphic gore.
- **Linework:** Dark crisp ink outlines (`#0A0D13`), slightly heavier on foreground silhouettes and character outer contours than interior fold lines.
- **Rendering:** Layered gouache/cel-shaded forms using procedural offscreen textures (`plaster`, `wood`, `ground`, `grain` in `src/core/textures.js`) — never flat solid-color walls or bare black rectangles.
- **Depth:** Every shot maintains clear separation across **sky/distant (`0.45×`)**, **midground (`0.85×`)**, **hero actors (`1.0×`)**, and **foreground silhouettes (`1.45–1.5×`)**.

---

## 2. Color Palette (Synced to `style-sheet.png`)
| Swatch | Hex | Role |
| --- | --- | --- |
| **Moonlight Navy** | `#081221` | Night sky, deep shadows, exterior silhouettes |
| **Fog Slate** | `#3E546B` | Ground mist, distant village hills, cool moonlight fill |
| **Aged Plaster** | `#463E38` | Cracked Indian village walls, damp interior backdrops |
| **Weathered Wood** | `#2F2018` | Doors, rafters, wooden planks, furniture |
| **Lantern Amber** | `#FFB85C` | Oil lanterns, distant pole lamps, lit upstairs windows |
| **Ember Crimson** | `#B82A38` | Subtle title rule, keyword caption accent, sacred cloth |
| **Ghost Ivory** | `#DBD7CE` | Apparition frock, pale moonlight sheen, title lettering |
| **Dawn Mist** | `#8BA0B2` | Next-morning cold fog & eerie overcast horizon |

**Palette rule:** Cool desaturated blues own 75–85 % of every night frame; warm Lantern Amber is reserved for practical light sources and faces lit by them.

---

## 3. Character Design & Consistency System
Characters are **never redesigned per shot**. Every character lives once inside `script.json`'s `"characters"` registry and is drawn by `src/core/characters.js` across every scene:

| Character | Build & Proportions | Signature Clothing & Colors | Distinguishing Details |
| --- | --- | --- | --- |
| **Rohan (25)** | Adult slim (~470 px at `scale: 1.0`) | Weathered olive-slate field jacket (`#5B5E50`), dark grey shirt (`#4B4E52`), dark trousers (`#1B1F26`), brown boots (`#4A3528`) | Messy dark wavy hair, sculpted jawline, flashlight (`defaultProp: "flashlight"`) |
| **Watchman Kaka (68)** | Elder, slight stoop (`+6°` lean) | Old beige cotton kurta (`#C5B99E`), rust-brown wool shawl (`#7D513A`) with woven border | Grey receding side hair, thick grey moustache, forehead wrinkles, oil lantern (`defaultProp: "lantern"`) |
| **Ghost Girl (8)** | Child (`0.72×` height) | Faded ivory cotton frock (`#DBD7CE`), sash (`#93959B`) | Long flowing black hair with secondary sway, pale desaturated skin (`#D2CFC8`), barefoot |

**Consistency contract:**
- Face geometry, hair style, outfit silhouette, skin/clothing hexes, and default props stay locked across every scene in `script.json`.
- Scene `actors[]` only animate *state* (`x`, `y`, `toX`, `toY`, `scale`, `facing`, `action`, `expression`, `look`, `headTurn`, `prop`), never redefining appearance.

---

## 4. Facial Expression Guidelines
Directly supported by `drawCharacter()` in `src/core/characters.js`:
- **`neutral`:** relaxed brows, slight closed line mouth, soft blink every ~3.7 s.
- **`fear`:** raised inner brows, widened sclera, smaller pupils, slightly parted tense mouth.
- **`shock`:** high arched brows, widest eyes, contracted pupils, rounded open mouth.
- **`suspicion`:** asymmetric angled brows, narrowed eyes, firm flat mouth, sideways pupil dart (`look`).
- **`sadness`:** downturned outer brows, heavy eyes, gently curved frown.
- **`tension`:** knitted low brows, focused gaze, tight horizontal mouth.
- **`unsettling`:** calm wide eyes paired with an eerie asymmetric curved smile.

Actors may change expression mid-shot using `expressionAt` + `expressionTo`.

---

## 5. Body Proportions, Animation & Movement Rules
Follow `DIRECTOR.md` and `style-sheet.png`:
- **Stateless rendering:** every pose, particle, sway, and camera coordinate is a pure function of `lt` / `t` (`OP.frame(t)`).
- **Articulated motion:** two-segment arms and legs with outer ink contours and rim highlights.
- **Supported `action` modes:** `idle` (breathing + cloth/hair sway), `walk` (stride cadence is coupled to real travelled distance, so the steps slow and stop with the character; a walk with no `toX` marches in place on shot time), `run` (leaned forward, faster stride/lift, distance-coupled), `point`, `reach`, `tremble`, `step_back` (leans back while the actor moves away from the threat via `toX`).
- **Per-actor pose overrides:** `armL`, `armR`, `elL`, `elR` (degrees), `lean` (degrees), `headTurn`, `headTilt`, `look: [x, y]`. `prop` overrides the registry `defaultProp`; `"prop": "none"` removes the default prop completely.
- **Secondary motion:** flowing hair, shawl drape, frock hem, banyan aerial roots, swaying tree canopies, drifting leaves, wind-driven rain streaks, rolling fog layers.
- **No static slideshows:** combine camera motion, actor motion/reaction, blinking, lip-sync, and environmental particles in every shot.

---

## 6. Lighting, Shadows & Atmosphere
- **One key light direction** per scene (`lighting.keyDir: [x, y]`). Cast ground shadows shift away from the key light.
- **Warm-vs-cool contrast:** cold blue moonlight key + rim silhouettes (`lighting.rimColor`) contrasted against warm sputtering oil lantern glow (`lighting.lanternFlicker`) or crisp volumetric flashlight beam with dust motes (`flashlightPower`).
- **Atmospheric controls (`atmosphere`):** `fogDensity`, `fogSpeed`, `wind`, `leaves`, `dust`, `smoke`, `rain`.
- **Controlled bloom & finish:** radial edge vignette (`lighting.vignette`) and deterministic subtle film grain (`lighting.grain`).

---

## 7. Camera Language, Composition & Transitions
- **9:16 Safe Zones (`1080×1920`):** keep faces and key props between `y = 260` and `y = 1380`; captions sit on a rounded translucent dark pill at `y = 1605` (Devanagari-safe `Nirmala UI` / `Noto Sans Devanagari` + `Inter`).
- **Camera fields (`scene.camera`):** `from: [x, y, zoom]`, `to: [x, y, zoom]`, `easing` (`ease_in_out` / `ease_out` / `linear`), `drift`, `roll` (Dutch angle rad), `shakeAt` (decaying impact shake).
- **Transitions (`scene.transition`):** `dissolve` (real offscreen cross-dissolve), `whip` (directional motion smear), `dip_black`, `fade_black`, `smash` (hard cut). The first scene ignores its transition (the global fade-in handles it).
- **Scene timing (`scene.duration`):** optional seconds override; otherwise the scene runs from its first line to its last line + `0.35 s`. `blackoutAt` ramps to black over `0.45 s` and suppresses captions once the blackout completes.
- **Title card (`scene.titleCard: { main, sub }`):** optional full-frame title overlay; captions are suppressed on a title-card scene (give it `duration` and raise script `lead` if it opens the film).

---

## 8. Structured Scene-Graph JSON Schema (`script.json`)
Every field below is **actively parsed and executed by `src/core/renderer.js`** — not ignored prompt text:
```json
{
  "title": "Hindi/English Title",
  "lang": "hi",
  "music": "horror",
  "cast": { "narrator": { "voice": "hm_omega", "speed": 0.90 } },
  "characters": {
    "rohan": { "name": "Rohan", "build": "adult", "hairStyle": "messy_wavy", "hairColor": "#16181F", "skin": "#C48E68", "outfit": "jacket", "outfitColor": "#5B5E50", "accentColor": "#4B4E52", "pantsColor": "#1B1F26", "shoesColor": "#4A3528", "defaultProp": "flashlight" }
  },
  "scenes": [
    {
      "id": "S01",
      "environment": "village_road | banyan_shrine | old_house_exterior | dark_interior | corridor | dawn_clearing",
      "timeOfDay": "midnight | dawn",
      "camera": { "angle": "low_wide", "from": [540, 940, 1.0], "to": [540, 880, 1.12], "easing": "ease_in_out", "drift": 6, "roll": 0, "shakeAt": null },
      "lighting": { "keyDir": [-0.6, -0.5], "rimColor": "rgba(155,195,245,0.48)", "lanternFlicker": 1, "flashlightPower": 1, "warmOnFace": 0.4, "vignette": 0.50, "grain": 0.28 },
      "atmosphere": { "fogDensity": 0.8, "fogSpeed": 28, "wind": 1.2, "leaves": 0.8, "dust": 0.6, "smoke": 0.2, "rain": 0 },
      "actors": [
        { "id": "rohan", "x": 280, "toX": 490, "y": 1440, "scale": 1.0, "facing": "right", "action": "walk", "expression": "suspicion", "expressionAt": 1.8, "expressionTo": "fear", "talkSpeaker": "rohan", "look": [0.4, -0.2] }
      ],
      "transition": { "type": "dissolve", "dur": 0.45 },
      "visualPrompt": "Reference note only — matches style-sheet.png keyframe A."
    }
  ],
  "lines": [
    { "scene": "S01", "speaker": "narrator", "text": "हिन्दी संवाद...", "caps": "हिन्दी *संवाद...", "gap": 0.45 }
  ]
}
```

### What Is Implemented in Code vs. Reference-Only
- **Truly implemented by the local renderer:** structured character registry, multi-plane parallax environments (`village_road`, `banyan_shrine`, `old_house_exterior`, `dark_interior`, `corridor`, `dawn_clearing`), procedural plaster/wood/mud/grain textures, articulated 2-segment walk/run/idle/tremble/point/reach cycles, hair & cloth sway, 7 facial expressions + mid-shot transitions, blinking, eye darts, lip-sync synced to voice lines, oil lantern flicker & volumetric flashlight dust beam, rolling fog, wind-blown leaves, rain, smoke, camera pan/dolly/zoom/drift/roll/shake, cross-dissolve/whip/dip/smash transitions, and procedural Hindi-synced horror soundtrack/SFX.
- **Reference-only (not sent to an AI video model):** `visualPrompt` and `camera.angle` descriptive labels document art direction relative to `style-sheet.png` because this repository uses local procedural rendering with zero paid external video APIs.
- **Current engine limitations:** characters use clean stylized 2D painted vector-cel rendering rather than frame-by-frame hand-inked bitmap paintings matching every pixel brush stroke of `style-sheet.png` (that level of raster frame generation would require paid external AI video/image models or manual studio illustration, which this repo deliberately avoids).

---

## 9. Sound Design & Local Voice Pipeline
- Supports **English** (`am_michael`, `am_onyx`, etc. via Whisper `small.en`) and **Hindi** (`hm_omega`, `hm_psi`, `hf_alpha`, `hf_beta` via Whisper `small` multilingual; `"lang": "hi"` in `script.json`, the model is fetched once automatically by `faster-whisper`).
- Use `bash scripts/new_video.sh horror-tale-2d <name>` → edit `script.json` → `scripts/py scripts/voice.py .` → `scripts/py scripts/words.py .` → `node tools/capture.mjs check` → `node tools/capture.mjs cues` → `scripts/py tools/mix.py .` → `node tools/capture.mjs sheet review/all.jpg 1 8` → `node tools/capture.mjs video renders/<name>.mp4`.
