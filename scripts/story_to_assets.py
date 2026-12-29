#!/usr/bin/env python3
"""Turn a structured, genre-agnostic story into reusable image-generation jobs.

This stage does not rewrite narration or touch Kokoro/Whisper/rendering. It creates
an explicit asset manifest for Cloudflare FLUX and persistent universe references.
"""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STYLE_PRESETS = ROOT / "styles" / "image-style-presets.json"


def slug(value):
    value = re.sub(r"[^a-zA-Z0-9_-]+", "-", str(value or "")).strip("-_").lower()
    if not value:
        raise ValueError("IDs and genre names must contain letters or numbers.")
    return value[:64]


def require_text(obj, key, where):
    value = str(obj.get(key, "")).strip()
    if not value:
        raise ValueError(f"{where}: missing required '{key}'")
    return value


def main():
    parser = argparse.ArgumentParser(description="Build reusable image jobs from story.json")
    parser.add_argument("--input", required=True, help="Structured story JSON")
    parser.add_argument("--out", default="build/story-assets", help="Output manifest directory")
    args = parser.parse_args()

    source = Path(args.input)
    story = json.loads(source.read_text(encoding="utf-8"))
    if not isinstance(story, dict):
        raise SystemExit("Story root must be a JSON object.")
    title = require_text(story, "title", "story")
    genre = slug(require_text(story, "genre", "story"))
    universe = slug(story.get("universe") or genre)
    style = slug(require_text(story, "visual_style", "story"))
    story_id = slug(story.get("story_id") or source.stem)
    presets = json.loads(STYLE_PRESETS.read_text(encoding="utf-8"))
    preset = presets.get(style)
    if not preset:
        supported = ", ".join(sorted(presets))
        raise SystemExit(f"Unknown visual_style {style!r}. Supported styles: {supported}")
    art_direction = preset["art_direction"]
    characters = story.get("characters", [])
    locations = story.get("locations", [])
    props = story.get("props", [])
    scenes = story.get("scenes", [])
    if not isinstance(scenes, list) or not scenes:
        raise SystemExit("story.scenes must be a non-empty array.")

    jobs, character_index = [], {}
    for char in characters:
        cid = slug(require_text(char, "id", "character"))
        appearance = require_text(char, "appearance", f"character {cid}")
        prompt = require_text(char, "reference_prompt", f"character {cid}")
        character_index[cid] = char
        jobs.append({
            "id": f"character-{cid}", "asset_type": "character_reference",
            "output_path": f"universes/{universe}/characters/{cid}/reference.jpg",
            "visual_prompt": f"{prompt}. Canonical character turnaround/reference portrait. {appearance}. "
                             "Single character only, full body, neutral readable pose, uncluttered simple background, "
                             "consistent costume and facial features, " + art_direction + " no text, no watermark."
        })

    for group_name, values in (("locations", locations), ("props", props)):
        for item in values:
            aid = slug(require_text(item, "id", group_name[:-1]))
            name = require_text(item, "name", f"{group_name} {aid}")
            prompt = require_text(item, "prompt", f"{group_name} {aid}")
            jobs.append({
                "id": f"{group_name[:-1]}-{aid}", "asset_type": group_name[:-1],
                "output_path": f"stories/{story_id}/{group_name}/{aid}.jpg",
                "visual_prompt": f"{prompt}. Asset: {name}. Art direction: {art_direction}. No text, no watermark."
            })

    scene_ids = set()
    for index, scene in enumerate(scenes, 1):
        sid = slug(require_text(scene, "id", f"scene {index}"))
        if sid in scene_ids:
            raise SystemExit(f"Duplicate scene id: {sid}")
        scene_ids.add(sid)
        prompt = require_text(scene, "visual_prompt", f"scene {sid}")
        refs = scene.get("characters", [])
        unknown = [slug(x) for x in refs if slug(x) not in character_index]
        if unknown:
            raise SystemExit(f"Scene {sid} references undefined character(s): {', '.join(unknown)}")
        identity_notes = " ".join(
            f"Character {character_index[slug(cid)].get('name', slug(cid))}: "
            f"{character_index[slug(cid)]['appearance']}."
            for cid in refs
        )
        action = str(scene.get("action", "")).strip()
        camera = str(scene.get("camera", "")).strip()
        mood = str(scene.get("mood", "")).strip()
        jobs.append({
            "id": f"scene-{sid}", "asset_type": "scene",
            "output_path": f"stories/{story_id}/scenes/{sid}.jpg",
            "visual_prompt": " ".join(x for x in [
                prompt, identity_notes, f"Action: {action}." if action else "",
                f"Camera: {camera}." if camera else "", f"Mood: {mood}." if mood else "",
                f"Art direction ({preset['label']}): {art_direction}. Cinematic vertical-video composition, subject clearly readable, "
                "layered depth, coherent lighting, no text, no watermark."
            ] if x)
        })

    output = Path(args.out)
    output.mkdir(parents=True, exist_ok=True)
    manifest = {
        "story": {"id": story_id, "title": title, "genre": genre, "universe": universe,
                  "visual_style": style, "language": story.get("language", "hi")},
        "jobs": jobs,
        "notes": [
            "Character reference files are stored by universe and character ID for reuse.",
            "Scene and prop assets are story-scoped.",
            "Text prompting alone cannot guarantee pixel-perfect identity consistency across FLUX generations.",
            "The renderer must composite/reuse canonical character layers for strongest continuity."
        ]
    }
    (output / "image-jobs.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (output / "story-metadata.json").write_text(json.dumps(manifest["story"], ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Prepared {len(jobs)} image job(s) for '{title}' ({genre}/{style}).")
    print(f"Manifest: {output / 'image-jobs.json'}")


if __name__ == "__main__":
    main()
