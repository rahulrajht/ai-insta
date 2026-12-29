# Director's Playbook — Lighting, Camera, Zoom & Animation

One professional direction reference for all seven styles in **Faceless Shorts**.
Adapted from *Motion Director* principles (movement, light, camera, sound) and mapped directly to this engine's real APIs (`engine.js`, `lib.js`, `timing.js`, `capture.mjs`, `mix.py`), stateless frame rendering, and style sheets.

> **Priority rule:** Each style's `styles/<style>/STYLE.md` and `style-sheet.png` always win over generic rules below. Where a style requires flat fills, dark single-source lighting, or fixed caption placement, follow the style override table in Section 6.

---

## 0. Write a Shot Plan Before Writing `src/shots.js`

Before coding shots, write one line per cut/beat aligned to `script.json` word timings (`cut(i)`, `Wd('word', i)`):

```text
[shot | cut/word] action (from → to), dur, easing | light & grade | camera & zoom | sound cue
```

Example (Tall Tale 3D):
```text
S05 | cut(4)  May dips (anticipation 0.12s) then hops onto scale, damped overshoot | warm interior bulb, aperture 0.0011 | push-in 1.00→1.12, fov 36, slight drift | whoosh (cut), boing (hop), thud (land)
S06 | cut(5)  Needle sweeps 0→48.5 lbs, ease-out-expo, badge pops on "पाउंड" | key front-left, soft vignette 0.24 | tight close-up above caption y<1250, rack focus | whoosh, ding (48.5)
```

---

## 1. Stateless Rendering Rule (Critical for This Engine)

`tools/capture.mjs` renders any timestamp `t` out of order via `OP.frame(t)`.
**Never accumulate state across frames** (`x += v * dt`, `trail.push(...)`, frame counters).
Always compute every position, angle, blink, spring, camera coordinate, and overlay as a **pure function of `lt` (local shot time) or `t` (video time)**.

---

## 2. Animation & Movement

### Timing & Easing (`src/core/lib.js`)
Never use linear interpolation for organic motion, characters, UI pills, or camera pushes. Reserve linear strictly for mechanical loops (clocks, conveyor belts, scan lines, spinning wheels, wheel rotation proportional to train speed).

| Purpose | Engine helper | Duration (24–30 fps) | Notes |
| --- | --- | --- | --- |
| Enter / land softly | `eo(seg(lt, a, b))` (cubic out) | 0.35–0.70 s | Fast start, calm settle |
| Travel / camera move | `eio(seg(lt, a, b))` (cubic in-out) | 1.2–4.0 s | Smooth acceleration & brake |
| Exit screen | `t => t * t * t` (cubic in) | 0.25–0.40 s | Exits are faster than entrances |
| Playful pop / overshoot | `eob(seg(lt, a, b))` (back out) | 0.20–0.45 s | Pills, stamps, badges, cartoon hops |
| Crisp expo snap | `1 - Math.pow(2, -10 * p)` | 0.18–0.35 s | Scale needle snaps, punch reveals |

Stateless damped spring helper (drop-in replacement for stateful `spring(state, target, dt)`):
```js
// k = stiffness feel (freq rad/s: 12 soft, 18 snappy), z = damping (0.45 bouncy, 0.75 crisp)
export const springAt = (lt, f = 14, z = 0.55) => {
  if (lt <= 0) return 0;
  const w = f * Math.sqrt(Math.max(0.01, 1 - z * z));
  return 1 - Math.exp(-z * f * lt) * (Math.cos(w * lt) + (z * f / w) * Math.sin(w * lt));
};
```

### Core Motion Rules
- **Anticipation:** Before a jump, slam, throw, or big turn, dip 3–8 % in the *opposite* direction for `0.08–0.15 s` (`eio`).
- **Follow-through & overlapping action:** Connected parts never stop on the same frame. Leader moves first; hair, coats, props, tails, labels, and secondary text trail by `0.04–0.12 s`.
- **Stagger groups:** Never pop multiple badges, props, or extras on the same frame. Offset by `0.03–0.08 s` each.
- **Arcs:** Organic paths curve (add a vertical sine/parabola arc during jumps/throws); only machines travel straight.
- **Idle life (never frozen):** Subtle breathing (`1–2 %` torso scale or vertical bob), periodic `blink(t, offset)`, slight sway, floating dust motes, drifting clouds, or scan line.
- **Hold key poses:** Let reveal poses and punchlines sit clearly for `0.30–0.50 s` (8–15 frames) while the camera still gently breathes/pushes.
- **Impact beats:** Pair slams/stamps/reveals with `0.08–0.14 s` micro-shake (decaying amplitude `(1 - p) ** 2`) and/or a subtle warm cut flash (`alpha 0.22–0.30`, `dur 0.12–0.14 s`).

---

## 3. Lighting & Colour Grade

### Universal Lighting Principles
1. **One key light direction per scene:** Shadows, highlights, rim light, and 2D cast shadows must all agree with that single key direction.
2. **Separate subject from background:** Background sits 2–3 value steps darker or softer than the hero; use a cool/neutral rim light behind the subject for clean edge separation.
3. **Soft, tinted shadows:** Never pure black harsh shadows. Use `PCFSoftShadowMap` with `shadow.radius = 6` in 3D; in 2D use background-tinted shadow fills at `20–45 %` opacity.
4. **Restrained bloom:** Glow only on the brightest ~5 % of the frame (practical bulbs, x-ray glass, glowing red subject, blood highlight). Never wash out daylight faces or skies.
5. **Living grain & subtle vignette:** Vignette gently frames the subject (`0.18–0.35`); animated grain (`uTime: t` at `0.010–0.025`) keeps gradients and walls from looking plastic or banding after H.264 compression.
6. **Consistent mood shifts:** Time-of-day changes tell the story (midday = setup, warm interior = rule/scheme, dusk/sunset = emotional payoff/ending, night = danger/mystery).

### 3D Look Presets — `E.render(scene, cam, look)` (`engine.js`)
| Preset / Mood | `fov` | `aperture` | `maxblur` | `bloom` | `exposure` | `vignette` | `grain` | `warm` | `sat` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Tall Tale — Daylight Street** | 34–38 | `0.0012` | `0.008` | `0.16` | `1.00` | `0.20` | `0.012` | `0.04` | `1.16` |
| **Tall Tale — Cozy Interior** | 32–36 | `0.0011` | `0.008` | `0.28` | `1.00` | `0.24` | `0.014` | `0.05` | `1.13` |
| **Tall Tale — Meadow / Train** | 36–40 | `0.0010` | `0.007` | `0.24` | `1.00` | `0.19` | `0.012` | `0.05` | `1.16` |
| **Tall Tale — Golden Sunset** | 34–38 | `0.0012` | `0.008` | `0.34` | `1.03` | `0.25` | `0.014` | `0.10` | `1.20` |
| **Tall Tale — Official Office** | 32–36 | `0.0012` | `0.008` | `0.22` | `0.97` | `0.30` | `0.016` | `-0.02` | `1.15` |
| **Deep Dive — Real World** | 30–36 | `0.003–0.005` | `0.008` | `0.25` | `1.00` | `0.30` | `0.018` | `0.03` | *(ACES)* |
| **Deep Dive — X-Ray Stage** | 30–36 | `0.0020` | `0.006` | `0.45` | `1.00` | `0.35` | `0.015` | `-0.04` | *(ACES)* |
| **Deep Dive — Inside Vessel** | 38–44 | `0.0040` | `0.009` | `0.50` | `1.00` | `0.40` | `0.020` | `0.04` | *(ACES)* |
| **Night File — Dark Exterior/Room** | 46–58 | `0.002–0.003` | `0.008` | `0.40` | `0.95` | `0.45` | `0.025` | `-0.03` | *(ACES)* |

Always pass `t` inside `look` (`{ ...LOOK, t, focus }`) so film grain animates naturally rather than freezing on screen.

---

## 4. Camera & Zoom

### The Camera Always Lives
Never lock a camera dead still for more than ~0.5 s:
- **Slow push-in** (tension, emphasis, intrigue): `1.00 → 1.08–1.20` over 2–4 s (`eio`), or move camera 10–25 % closer to `tgt`.
- **Pull-out / crane-down** (establishing, reveal, punchline context): start tight on a prop/face or high above the street and ease out to show the full world.
- **Breathing drift:** Add tiny organic motion to camera position (stateless):
  ```js
  pos.x += Math.sin(t * 1.35) * drift;        // drift = 0.015–0.030 m (3D) or 4–8 px (2D)
  pos.y += Math.cos(t * 1.05) * drift * 0.65;
  ```
- **Punch-in on reveal word:** Snap zoom 8–15 % closer over `0.15–0.25 s` (`eo` or `eob`) landing on `Wd('word', line)`.
- **Micro-roll** (playful/uneasy only): `cam.rotateZ(roll)` with `±0.015–0.030 rad` (~1–1.7°). Zero roll on serious factual diagrams.

### Lens & Distance (3D)
| Shot type | FOV | Purpose |
| --- | --- | --- |
| Tight reaction / prop hero | `28–34°` | Flattering compression, soft bokeh background |
| Standard medium / two-shot | `34–38°` | Default Tall Tale & Deep Dive narrative lens |
| Wide street / meadow / train | `38–44°` | Shows layered hills, aerial fog, environment |
| Dark tight spaces (`night-file`) | `48–58°` | Prevents claustrophobic/empty doorway frames |

### Rack Focus & Parallax Depth
- **3D focus:** Default `focus = cam.position.distanceTo(tgt)`. To shift viewer attention from foreground prop → background character (or vice versa), lerp `focus` between the two distances on the narration beat (`eio`).
- **2D parallax:** Separate scene into layers and scale pan/zoom delta by depth factor: background `0.85×`, midground `1.0×`, hero `1.0×`, blurred foreground prop `1.3–1.8×`.
- **2D `shots.js` camera:** Always over-fill backgrounds past edges (`-300` to `W + 600`) so camera zoom (`zoom: 0.06` default, up to `0.30` for intense beats) never reveals blank canvas borders.

### Framing & 3D Camera Pitfalls
- **Tall Tale 2D cut-outs (`Toon`):** Keep the camera within ~60° of facing characters so billboards never turn into paper-thin slivers. Always call `.face(cam)` after moving the camera.
- **Line of sight:** Keep clear space between camera and subject (center of aisles, no seat backs or lamp posts crossing faces).
- **Light cones (`night-file`):** Never place the camera inside a volumetric light cone mesh (washes the whole frame flat).
- **Shadow box:** Move `sun.key.target` near the shot's active location so characters cast crisp soft shadows.

---

## 5. 9:16 Framing & Safe Zones (`1080 × 1920`)

Reserve screen edges for YouTube Shorts / Reels / TikTok overlays AND the style's own caption band:
- **Top UI margin:** Keep critical titles/faces below `y = 160` (~8 %).
- **Right icon column:** Keep labels/badges left of `x = 920` on `y = 950–1700` when possible.
- **Bottom UI margin:** Nothing critical below `y = 1720` (~10–20 % depending on caption placement).
- **Action zone:** Keep faces, main props, dial needles, and overlays cleanly between **`y = 260` and `y = 1220`**.

| Style | Caption anchor `y` | Style | Caption anchor `y` |
| --- | --- | --- | --- |
| **Tall Tale 3D** | `1340` | **Stick Story** | `1690` |
| **Inside Out** | `1400` | **Paper Atlas** | `1640` |
| **Deep Dive 3D** | `1480` | **Night File 3D** | `1560` |
| **Horror Tale 2D** | `1605` | | |

Never let a pill, date stamp, label, moving prop, or character's eyes cross the active caption band.

---

## 6. Style Overrides (Where Generic Advice Yields to the Style Sheet)

| Style | Explicit override vs. generic *Motion Director* rules |
| --- | --- |
| **Inside Out** | **NO gradients, NO blur, NO glow, NO grain.** Pure flat shapes with one flat shade + one highlight; x-ray cyan only inside body; red only for danger. |
| **Stick Story** | Flat rooms (day/night), ink-black figures (`glow: true` at night so they stay legible). Gold = numbered step cards only. |
| **Paper Atlas** | Cut-paper aesthetic (`K.cut` edge + soft shadow) on parchment. No glossy gradients or neon bloom. Crimson = routes/fire/keyword; gold = dates/seals. |
| **Tall Tale 3D** | **2D people, 3D world.** Neutral tone mapping (keep colours punchy & saturated, not washed out). Bright daylight / warm bulbs / pink sunset. One-word (or short-pair) white Inter Black captions with zero highlight colour. |
| **Deep Dive 3D** | ACES filmic tone curve, shallow DOF, three worlds (real → x-ray cyan → deep-red vessel). No gore. |
| **Night File 3D** | **One light source per scene.** Faceless silhouettes; solid red glow strictly reserved for the subject and evidence marks. Slow 3–5 s pacing. |
| **Horror Tale 2D** | **Scene-graph JSON driven.** Procedural painted plaster/wood/mud textures, reusable character registry (`script.json "characters"`), cool moonlight vs. warm lantern amber, multi-plane parallax fog/wind/leaves/dust, Devanagari captions at `y = 1605`. |

---

## 7. Sound Direction & Sync (`tools/mix.py`)

Motion without sound feels weightless. Place every cue inside `src/shots.js` using exact `cut(i)` or `Wd('word', i)` timestamps:
- **Every cut:** `whoosh` (transition energy).
- **UI / badge / card / pill pop:** `pop` or `ding` (positive reveal / number).
- **Movement / travel:** `slide`, `zip`, `chug` (train), `chirp` (birds/chicks).
- **Impacts / reveals:** `thud` (land), `slam` (myth X / big stop), `stamp` (rule / rubber stamp), `boing` (cartoon hop/bounce).
- **Body / tension:** `gulp`, `inhale`, `heartbeat`, `bubbles`, `sizzle`, `sparkle`, `tock` (time passing), `alarm`.
- **Mix balance (`mix.py` handles automatically):** narration normalized to `-19 dB` RMS, music ducked under voice (55 % envelope duck), effects low-passed at `5 kHz` and softly rounded, master soft-clipped to `-1 dBFS` peak.
- **Music beds:** `"bounce"` (Tall Tale comedy), `"bed"` (Inside Out / Stick Story / light history), `"tension"` (Deep Dive / Night File / disasters).

---

## 8. Director's Pre-Delivery QA Checklist

Run `node tools/capture.mjs check`, render `sheet review/all.jpg 0.5 10`, inspect the **entire contact sheet** plus the 3 busiest full-size frames:
- [ ] **Movement:** Nothing organic/UI moves linearly; big moves anticipate; groups stagger; idles breathe.
- [ ] **Stateless:** Every frame reproduces identically when jumped to directly (`capture.mjs frames`).
- [ ] **Light:** One consistent key light per scene; shadows match; film grain alive (`t` passed); no blown-out bloom or flat cone washout.
- [ ] **Camera:** Camera moves or breathes in every shot; depth reads clearly (parallax or bokeh); no 2D cut-out slivers in 3D.
- [ ] **Composition:** Action above caption zone; zero text/face/prop collisions; safe margins respected.
- [ ] **Timing & Sound:** Cuts land just before lines (`L(i) - 0.06`); reveals hit stressed words; audio clear and soft (no harsh clicks).
- [ ] **Style fidelity:** Palette, caption style, and tone match `styles/<style>/STYLE.md`.
