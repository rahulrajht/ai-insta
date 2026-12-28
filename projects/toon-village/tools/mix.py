#!/usr/bin/env python3
"""Mix Kokoro narration with a quiet procedural village ambience bed."""
FX = dict()
LEVEL = {}
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

root = Path(__file__).resolve().parent.parent
source = root / "data" / "narration.wav"
target = root / "data" / "mix.wav"
sr, raw = wavfile.read(source)
audio = raw.astype(np.float32)
if audio.ndim == 2:
    audio = audio.mean(axis=1)
peak = max(1.0, float(np.max(np.abs(audio))))
audio = audio / peak * 0.82
rng = np.random.default_rng(23)
wind = rng.normal(0, 1, len(audio)).astype(np.float32)
wind = sosfilt(butter(2, 420, fs=sr, output="sos"), wind)
wind /= max(1e-6, float(np.max(np.abs(wind))))
mix = audio + wind * 0.018
# Small bird-like chirps at scene transitions; deliberately quiet under narration.
for start, freq in [(0.8, 2100), (4.7, 2450), (9.8, 1900), (17.2, 2300)]:
    n = int(0.24 * sr)
    a = int(start * sr)
    if a + n > len(mix): continue
    t = np.arange(n, dtype=np.float32) / sr
    sweep = freq + 420 * np.sin(2 * np.pi * 3.2 * t)
    phase = 2 * np.pi * np.cumsum(sweep) / sr
    env = np.sin(np.pi * np.arange(n) / n) ** 2
    mix[a:a+n] += 0.055 * np.sin(phase) * env
mix = np.clip(mix, -0.98, 0.98)
wavfile.write(target, sr, (mix * 32767).astype(np.int16))
print(f"Wrote {target} ({len(mix)/sr:.2f}s)")
