# Character artwork drop-in

This folder is intentionally an **art-asset slot**, not a fake vector character. The runtime expects separately authored transparent PNG layers. No low-quality geometric stand-in is drawn when the artwork is absent.

## Required artwork

Create a consistent full-body character sheet first, then export these transparent PNG layers at identical canvas dimensions (recommended 1024×1536):

- `body.png` — torso and clothing
- `head.png` — face, ears, hair/turban, excluding eyes and mouth if facial animation is required
- `eyes-open.png` and `eyes-closed.png`
- `mouth-neutral.png`, `mouth-talk-1.png`, `mouth-talk-2.png`
- `left-arm.png`, `right-arm.png`
- `left-leg.png`, `right-leg.png`
- optional jewellery, dupatta, props and costume overlays

All layers must use the same character coordinate canvas and preserve exact registration. Keep the character design, face, costume, proportions and palette identical across layers. Generate a model sheet with front, 3/4 and side views before cutting layers; do not generate each limb independently from unrelated prompts.

## Rig manifest

Copy `rig.example.json` to `rig.json`, add the exported PNGs, and set each pivot to the rotation point in the shared canvas coordinate system. The runtime sorts by `z` and applies deterministic idle, talk, walk, surprise and wave motion.

## Quality gate

Do not call the character production-ready until:
1. face and costume match across every layer;
2. arms/legs rotate without visible gaps;
3. blink and mouth swaps align with the face;
4. the character reads clearly at 1080×1920;
5. at least one complete scene is reviewed as an MP4, not only a contact sheet.

The current repository does not contain generated character PNGs yet. The rig runtime is implemented, but final character artwork is a separate required input.
