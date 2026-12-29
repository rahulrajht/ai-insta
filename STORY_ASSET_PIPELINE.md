# Generic story-to-video asset pipeline

This layer is designed to sit beside the existing Antigravity renderer. It does **not** replace Kokoro, Whisper, word timing, captions, sound design, FFmpeg, or the existing style renderers.

## Separate story genre from visual style

- `genre` / `universe` decides which persistent character library is used.
- `visual_style` decides how artwork is treated (lighting, palette, composition and camera language).
- A horror story can use `night-file`; mythology can use `paper-atlas`; a different story can select another existing style without changing its universe.

## Story input and planning

Use `schemas/story.schema.json` as the contract and see:
- `examples/story-horror.json`
- `examples/story-mythology.json`

A story contains title, language, genre/universe, visual style, character definitions, optional locations and props, and scenes. Each character has a stable ID and canonical appearance. Scene character references must point to declared IDs; unknown IDs fail validation.

Prepare jobs without using API quota:

```bash
python scripts/story_to_assets.py --input examples/story-horror.json --out build/story-assets
```

This creates `image-jobs.json` and `story-metadata.json`. Character references are addressed under `assets/universes/<universe>/characters/<character-id>/reference.jpg`; locations, props and scene plates are story-scoped under `assets/stories/<story-id>/`.

A later story in the same universe can reuse the same character ID and the generator skips an existing reference rather than replacing it. Different universes do not share character paths unless the story explicitly chooses the same universe.

## Generate with Cloudflare FLUX

The generator accepts both the original `scenes` input and the new `jobs` manifest. It uses Cloudflare Workers AI FLUX.1 Schnell, environment-only credentials, a default cap of three images (maximum ten per invocation), and no paid fallback.

```bash
export CLOUDFLARE_ACCOUNT_ID="..."
export CLOUDFLARE_API_TOKEN="..."
python scripts/generate_images.py --input build/story-assets/image-jobs.json --out assets --max-images 10
```

Existing files are reused, never overwritten. The GitHub Actions workflow **Build story assets with FLUX** can run while the laptop is off. It stores newly generated assets on the selected feature branch and uploads a run artifact. It requires repository secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`; secrets are never printed or committed.

## Attach assets to an existing video project

After generation, package the images into an existing style project without changing its voice, script, timings, captions, or shots:

```bash
python scripts/attach_story_assets.py \
  --manifest build/story-assets/image-jobs.json \
  --assets-root assets \
  --project ~/faceless-shorts/my-story
```

This copies the available assets into `<project>/assets/story/` and writes `<project>/data/story-assets.json`. The manifest has stable character IDs, scene IDs, project-relative image paths, and explicit asset types. Re-running reuses files already attached; pass `--overwrite` only when you intentionally want to replace them.

**Renderer status:** the packager creates a renderer-ready asset contract, but the original per-style `shots.js` files still define their scenes procedurally. The next adapter step is to consume `data/story-assets.json` from a style's shots and use the canonical character layer in every shot. The packager does not pretend that an unconsumed JPEG automatically becomes an animated character.

## Identity limitation

FLUX.1 Schnell is a text-to-image endpoint here; a textual canonical character description helps but does not guarantee exact face, costume or pose continuity. The current generator does not feed reference images back as image-conditioning input. For strong continuity, reuse a cut-out canonical character layer/rig across scene backgrounds, or use a model with documented reference-image conditioning. A reference still is not an animated rig.

## Tests

```bash
python -m py_compile scripts/story_to_assets.py scripts/generate_images.py scripts/attach_story_assets.py
python -m unittest discover -s tests -v
```

Tests exercise independent universes, stable character-reference paths, invalid scene-character references, and safe asset packaging paths. They do not consume Cloudflare quota.


## Tall Tale generated-scene rendering

The Tall Tale renderer now optionally reads `data/story-assets.json`. If it finds
generated `scene` assets, it builds a generic timed shot list from the supplied
`script.json` narration lines and distributes the scene plates across those
lines. The renderer applies a restrained Ken Burns push-in, then draws the
existing word-synced captions over the image. Kokoro, Whisper timing, audio mix,
and FFmpeg capture remain unchanged.

This is a practical image-to-video fallback, not full character animation:
characters inside generated scene plates are still images. Persistent character
references are packaged for future cut-out/rig work, but are not yet animated
independently. If no scene assets are present, the original style-specific
procedural renderer runs unchanged.
