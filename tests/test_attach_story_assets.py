import json
import tempfile
import unittest
from pathlib import Path
from scripts.attach_story_assets import safe_rel


class AttachStoryAssetsTests(unittest.TestCase):
    def test_rejects_parent_traversal(self):
        with self.assertRaises(ValueError):
            safe_rel("../outside.jpg")

    def test_accepts_nested_asset_path(self):
        self.assertEqual(safe_rel("universes/horror/characters/ghost/reference.jpg").as_posix(),
                         "universes/horror/characters/ghost/reference.jpg")


if __name__ == "__main__":
    unittest.main()
