# Hybrid Storybook 2D — hand-painted worlds + animated cartoon characters

A CPU-first 2D animation style for vertical stories. Backgrounds are layered, softly textured, hand-painted-style illustrations; characters are expressive 2D cut-outs with deterministic animation. No WebGL, Three.js, AI image API, paid API, npm dependency, or GPU is required.

## Visual direction
- Warm storybook palette: paper cream, moss greens, teal shadows, golden sunlight, terracotta roofs, ink-brown outlines.
- Backgrounds use layered painted shapes, irregular brush strokes, paper grain, foliage clusters, atmospheric haze and warm light.
- Characters use clean cartoon silhouettes, thick soft outlines, expressive eyes/mouth, subtle squash/bob, blinking, walking and arm gestures.
- Depth is created with 2D parallax: distant hills, midground trees/houses, foreground grasses and props.
- Camera motion is gentle: slow push, pan and small reveal moves. Avoid constant aggressive zoom.
- Character design is stable by using the same palette, proportions and outfit across every scene.

## Runtime
- 1080×1920, 24 or 30 fps, Canvas 2D only.
- Scene timeline and dialogue live in `script.json`.
- `src/main.js` draws every frame as a pure function of timestamp.
- `tools/capture.mjs` uses local Chrome + FFmpeg for check, contact sheet, frame export and MP4.
- Voice/music can be added later as `data/mix.wav`; absent audio produces a valid silent MP4.

## Commands
```bash
bash scripts/new_video.sh hybrid-storybook my-first-story
cd ~/faceless-shorts/my-first-story
node tools/capture.mjs check
node tools/capture.mjs sheet review/contact.jpg 1 4
node tools/capture.mjs video renders/story.mp4 --draft
```

## Scene schema
Each scene has `id`, `start`, `end`, `place`, `caption`, and optional `action` / `camera`. Use concise captions; narration and word-timing integration are the next pipeline layer. Keep each scene between 2 and 5 seconds.

## CPU budget
Canvas 2D rendering is CPU-friendly and avoids software WebGL. Final encoding uses FFmpeg's libx264. Draft mode uses ultrafast encoding and lower JPEG quality. Render time still depends on CPU, frame count and resolution; no fixed speed is promised.
