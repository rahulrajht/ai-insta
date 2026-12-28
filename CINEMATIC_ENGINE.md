# Cinematic Engine v2 — implementation notes

This branch adds a modular motion and cinematic-effects foundation to the existing Three.js renderer. It does not replace the current renderer or alter the default look of existing videos.

## Motion Director
`styles/deep-dive/example/src/core/motion-director.mjs` provides deterministic easing curves, frame-time springs, damping, stagger timing, curved travel, camera movement and path-based follow-through. Use seconds from the narration/render clock; do not use wall-clock timers. This keeps capture deterministic at 24/30 FPS.

## Cinematic effects library
`styles/deep-dive/example/src/core/cinematic-effects.mjs` provides optional Three.js building blocks:
- Procedural canvas textures and alpha masks.
- Fractal branch geometry.
- Geometry displacement and a time-driven flow shader.
- Soft contact-shadow planes and emissive materials.
- Dust particles and art-directed transparent light shafts.
- Deterministic seeds so rerenders remain repeatable.

The light-shaft helper is a low-cost transparent cone, not physically ray-marched volumetric lighting. True volumetrics, screen-space ambient occlusion and planar reflections require dedicated render passes / render targets and must be enabled selectively. Bloom, ACES tone mapping, depth of field and PCF soft shadows already exist in the base renderer.

## The eleven visual techniques and implementation status

| Technique | Implementation direction |
|---|---|
| Displacement mapping | Geometry displacement helper; use on suitable meshes with sufficient subdivisions. |
| Fractal trees | Recursive branch geometry generator. |
| Alpha masking | Canvas alpha-mask texture helper. |
| Procedural textures | Canvas texture helper; deterministic drawing callbacks. |
| Soft shadows | Existing PCF soft shadows plus a soft radial contact-shadow helper. |
| Ambient occlusion | Not yet a true AO pass; evaluate GTAO/SSAO pass with quality-tier gating. |
| Planar reflection | Not yet wired; add Reflector/render-target only to hero surfaces. |
| Flow map | Animated UV flow shader helper; caller updates `uTime`. |
| Particle system | Deterministic dust particle field helper. |
| Volumetric lighting | Art-directed beam helper only; physically based volumetrics remain a later pass. |
| Emissive + bloom | Emissive material helper; base renderer already has UnrealBloomPass. |

## Quality tiers

- **Preview:** low particle counts, reduced render resolution, no expensive reflection/AO.
- **Standard:** moderate particles, existing bloom/DOF/soft shadows.
- **Cinematic:** selective high-resolution shadows, hero reflections/AO only where they materially improve the shot, restrained volumetric shafts and particles.
- Keep 9:16 safe areas clear: top 8%, bottom 20%, and right-side platform controls.

## Validation

Run `node scripts/cinematic-selftest.mjs` for deterministic motion primitive tests. Existing capture validation remains:
`node tools/capture.mjs check`, then render a contact sheet and inspect busy keyframes before delivery.

## Next integration step

Apply these helpers to individual shot families (interior, character, macro/environment) with category-specific presets. Do not blanket-enable every effect on every shot: that increases render time, visual clutter and memory use without guaranteeing better image quality.
