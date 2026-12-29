# Generic story-to-video asset pipeline

This layer is designed to sit beside the existing Antigravity renderer. It does **not** replace Kokoro, Whisper, word timing, captions, sound design, FFmpeg, or the existing style renderers.

## Separate story genre from visual style

- `genre` / `universe` decides which persistent character library is used.
- `visual_style` decides how artwork is treated (lighting, palette, composition and camera language).
- A horror story can use `night-file`; mythology can use `paper-atlas`; a different story can select another existing style without changing its universe.

## Story input

Use `schemas/story.schema.json` as the contract and see:
- `examples/story-horror.json`
- `examples/story-mythology.json`

A story contains title, language, genre/universe, visual style, character definitions, optional locations and props, and scenes. Each character has a stable ID and canonical appearance. Scene character references must point to declared IDs; unknown IDs fail validation.

## Prepare jobs locally (no API call)

```bash
python scripts/story_to_assets.py --input examples/story-horror.json --out build/story-assets
```

This creates `image-jobs.json` and `story-metadata.json`. Character references are addressed under:

```
assets/universes/<universe>/characters/<character-id>/reference.jpg
```

Locations, props and scene plates are story-scoped:

```
assets/stories/<story-id>/{locations,props,scenes}/
```

A later story in the same universe can use the same character ID and the generator will skip the existing reference image instead of replacing it. Different universes never share character paths unless the story explicitly chooses the same universe.

## Generate with Cloudflare FLUX

The generator accepts both the original `scenes` input and the new `jobs` manifest. It uses Cloudflare Workers AI FLUX.1 Schnell, environment-only credentials, a default cap of three images (maximum ten per invocation), and no paid fallback.

```bash
export CLOUDFLARE_ACCOUNT_ID="..."
export CLOUDFLARE_API_TOKEN="..."
python scripts/generate_images.py --input build/story-assets/image-jobs.json --out assets --max-images 10
```

Existing files are reused, never overwritten. The GitHub Actions workflow **Build story assets with FLUX** can run while the laptop is off. It stores newly generated assets on the selected feature branch and uploads a run artifact. It requires the repository secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`; secrets are never printed or committed.

## Important identity limitation

FLUX.1 Schnell is a text-to-image endpoint here; a textual canonical character description helps but does not guarantee exact face, costume or pose continuity. The persistent reference is stored for future use, but the current still generator does not feed that reference image back as an image-conditioning input. For strong continuity, the next renderer integration should reuse a cut-out canonical character layer/rig across scene backgrounds, or use a provider/model with documented reference-image conditioning. Do not treat independent full-scene generations as a finished character-consistent animation.

## Tests

```bash
python -m py_compile scripts/story_to_assets.py scripts/generate_images.py
python -m unittest discover -s tests -v
```

The tests exercise two independent universes (horror and mythology), stable character reference paths, and invalid scene-character references. They do not consume Cloudflare quota.
