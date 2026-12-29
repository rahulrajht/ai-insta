#!/usr/bin/env python3
"""Fail-closed quality gate for free storybook artwork."""
from pathlib import Path
import sys
import cv2
from PIL import Image, ImageChops, ImageStat

SCENES = ["S01", "S02", "S03", "S04", "S05"]

def difference(a, b):
    a = a.convert("L").resize((64, 64))
    b = b.convert("L").resize((64, 64))
    return ImageStat.Stat(ImageChops.difference(a, b)).mean[0]

def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "assets/scenes")
    detector = cv2.CascadeClassifier(str(Path(cv2.data.haarcascades) / "haarcascade_frontalface_default.xml"))
    if detector.empty():
        raise RuntimeError("OpenCV face detector could not be loaded")
    images, failures = {}, []
    for scene in SCENES:
        path = root / f"{scene}.jpg"
        if not path.is_file():
            failures.append(f"{scene}: missing background plate")
            continue
        images[scene] = Image.open(path).convert("RGB")
        raw = cv2.imread(str(path))
        if raw is None:
            failures.append(f"{scene}: unreadable image")
            continue
        gray = cv2.cvtColor(raw, cv2.COLOR_BGR2GRAY)
        faces = detector.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(32, 32))
        if len(faces):
            failures.append(f"{scene}: {len(faces)} face(s) detected in a character-free background")
    for i, left in enumerate(SCENES):
        for right in SCENES[i + 1:]:
            if left in images and right in images and difference(images[left], images[right]) < 2.5:
                failures.append(f"{left}/{right}: near-identical background plates")
    if failures:
        print("ARTWORK QUALITY GATE: FAILED")
        for item in failures:
            print(" - " + item)
        print("MP4 rendering is blocked. Replace plates with verified, distinct, character-free artwork.")
        return 1
    print("ARTWORK QUALITY GATE: passed")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
