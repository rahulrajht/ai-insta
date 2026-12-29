# AI artwork → layered character → animation pipeline

The production direction is **illustration-first**, not shape-first.

## Stages

1. **Design lock** — create a high-quality Indian cartoon character model sheet (front, 3/4, side, expressions, costume details). Freeze face shape, eye design, hair/turban, clothing palette and proportions.
2. **Layer preparation** — separate the approved artwork into transparent, registered layers. Keep all layers on a shared canvas; record pivot points. Use face overlays for blinking and mouth shapes.
3. **Rigging** — load the layers through `example/src/character-rig.js`. The runtime applies deterministic body bob, head tilt, arm gestures and walk cycles without WebGL.
4. **Scene direction** — define action, staging, camera, parallax, lighting and duration in the story timeline. Background artwork is also layered and camera-moved.
5. **Audio and render** — attach narration, word timings, lip-sync cues, SFX and music; render the final 1080×1920 MP4 with Chrome + FFmpeg.
6. **Review gate** — inspect character consistency, motion continuity, scene composition and final MP4 before accepting the engine.

## Important constraint

The repository now contains the rig runtime and the documented asset contract, but no approved layered character artwork. The earlier contact sheet is a procedural smoke-test output and is not a visual-quality reference. Do not silently fall back to that procedural character when production artwork is missing.

## Current action vocabulary

`idle`, `talk`, `walk`, `surprised`, `wave`. Extend with authored keyframes only after the base character rig passes review.
