#!/usr/bin/env python3
"""Package generated story assets into an existing Antigravity video project.

This is a non-destructive bridge: it copies the canonical universe character
references and story-scoped plates/props into the project, then writes a
browser-friendly data/story-assets.json manifest. It never edits script.json,
shots.js, voice, timing, or captions.
"""
import argparse
import json
import shutil
from pathlib import Path, PurePosixPath


def safe_rel(value):
    p = PurePosixPath(str(value))
    if p.is_absolute() or not p.parts or ".." in p.parts:
        raise ValueError(f"Unsafe asset path: {value!r}")
    return p


def main():
    ap = argparse.ArgumentParser(description="Attach generated assets to a rendered video project")
    ap.add_argument("--manifest", required=True, help="build/story-assets/image-jobs.json")
    ap.add_argument("--assets-root", default="assets", help="Root containing universes/ and stories/")
    ap.add_argument("--project", required=True, help="Existing video project folder")
    ap.add_argument("--overwrite", action="store_true", help="Replace already attached files")
    args = ap.parse_args()

    manifest_path = Path(args.manifest)
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    story = manifest.get("story")
    if not isinstance(story, dict) or not isinstance(manifest.get("jobs"), list):
        raise SystemExit("Invalid image-jobs manifest: expected story object and jobs array.")

    assets_root = Path(args.assets_root).resolve()
    project = Path(args.project).resolve()
    if not project.is_dir():
        raise SystemExit(f"Project directory does not exist: {project}")
    target_root = project / "assets" / "story"
    attached = []

    for job in manifest["jobs"]:
        if not isinstance(job, dict):
            raise SystemExit("Every image job must be an object.")
        rel = safe_rel(job.get("output_path", ""))
        source = (assets_root / Path(*rel.parts)).resolve()
        if assets_root not in source.parents:
            raise SystemExit(f"Asset path escapes assets root: {rel}")
        if not source.is_file():
            raise SystemExit(f"Missing generated asset: {source}")
        dest = target_root / Path(*rel.parts)
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest.exists() and not args.overwrite:
            attached.append({**job, "project_path": dest.relative_to(project).as_posix(), "status": "reused"})
            continue
        shutil.copy2(source, dest)
        attached.append({**job, "project_path": dest.relative_to(project).as_posix(), "status": "copied"})

    output = {
        "version": 1,
        "story": story,
        "assets": attached,
        # Optional explicit mapping from existing renderer shot IDs to scene asset IDs.
        "shot_map": manifest.get("shot_map", {}),
        "renderer_contract": {
            "character_reference": "Load once per character ID and reuse the same canonical reference/cutout across every scene.",
            "scene": "Use as a scene plate/background; keep captions and narration in the existing renderer.",
            "location": "Use as an environment reference or backdrop.",
            "prop": "Use as a reusable prop reference; do not regenerate it per shot."
        },
        "identity_limit": "A FLUX reference still is not an animated rig. For strong identity continuity, create/approve a transparent character cutout or rig and reuse it across shots."
    }
    out = project / "data" / "story-assets.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Attached {len(attached)} asset(s) to {project}")
    print(f"Renderer manifest: {out}")


if __name__ == "__main__":
    main()
