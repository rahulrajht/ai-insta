import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class StoryManifestTests(unittest.TestCase):
    def run_example(self, name):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "out"
            subprocess.run([
                sys.executable, str(ROOT / "scripts/story_to_assets.py"),
                "--input", str(ROOT / "examples" / name), "--out", str(out)
            ], check=True, capture_output=True, text=True)
            return json.loads((out / "image-jobs.json").read_text(encoding="utf-8"))

    def test_horror_universe_and_jobs(self):
        data = self.run_example("story-horror.json")
        self.assertEqual(data["story"]["universe"], "horror")
        self.assertTrue(any(x["output_path"] == "universes/horror/characters/mysterious-conductor/reference.jpg" for x in data["jobs"]))
        self.assertTrue(any(x["asset_type"] == "scene" for x in data["jobs"]))
        self.assertTrue(any("Night File 3D" in x["visual_prompt"] for x in data["jobs"]))

    def test_mythology_is_separate_universe_and_style(self):
        data = self.run_example("story-mythology.json")
        self.assertEqual(data["story"]["universe"], "indian-mythology")
        self.assertEqual(data["story"]["visual_style"], "paper-atlas")
        self.assertTrue(any("historical cut-paper illustration" in x["visual_prompt"] for x in data["jobs"]))
        self.assertTrue(all("horror" not in x["output_path"] for x in data["jobs"]))

    def test_scene_rejects_unknown_character(self):
        with tempfile.TemporaryDirectory() as tmp:
            story = json.loads((ROOT / "examples/story-horror.json").read_text(encoding="utf-8"))
            story["scenes"][0]["characters"] = ["not-defined"]
            source = Path(tmp) / "bad.json"
            source.write_text(json.dumps(story), encoding="utf-8")
            result = subprocess.run([sys.executable, str(ROOT / "scripts/story_to_assets.py"),
                "--input", str(source), "--out", str(Path(tmp) / "out")], capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)


if __name__ == "__main__":
    unittest.main()
