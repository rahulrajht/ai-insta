"""Generate narration with the native multilingual Mithi v1 Edge model.

The script keeps display/caption text separate from Devanagari speech text. This is
important for Roman-Hinglish captions: the Hindi TTS must receive Hindi-script input.
"""
import argparse
import json
import os
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

SAMPLE_RATE = 24000


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("project")
    parser.add_argument("--lang", default="hi")
    parser.add_argument("--voice", default=os.environ.get("MITHI_VOICE", "nakul"))
    args = parser.parse_args()

    project = Path(args.project)
    script = json.loads((project / "script.json").read_text(encoding="utf-8"))
    model_dir = Path(os.environ.get("MITHI_MODEL_DIR", ".models/mithi-v1-edge")).resolve()
    if not (model_dir / "run.py").is_file():
        raise SystemExit(f"Mithi model not found: {model_dir}")

    sys.path.insert(0, str(model_dir))
    from run import Mithi

    print(f"Loading Mithi v1 Edge from {model_dir} on CPU...", flush=True)
    import torch
    torch.set_num_threads(min(4, os.cpu_count() or 1))
    tts = Mithi(device="cpu")

    silence = np.zeros(int(float(script.get("gap", 0.22)) * SAMPLE_RATE), dtype=np.float32)
    lead = np.zeros(int(float(script.get("lead", 0.3)) * SAMPLE_RATE), dtype=np.float32)
    outro = np.zeros(int(float(script.get("outro", 1.0)) * SAMPLE_RATE), dtype=np.float32)
    chunks = [lead]
    line_meta = []
    cursor = len(lead) / SAMPLE_RATE

    for index, line in enumerate(script["lines"]):
        spoken = (line.get("tts_text") or line.get("text") or "").strip()
        if not spoken:
            raise SystemExit(f"Line {index} has no text for Mithi")
        audio = np.asarray(tts.synthesize(spoken, lang=args.lang, voice=args.voice), dtype=np.float32).squeeze()
        if audio.ndim != 1 or audio.size == 0:
            raise SystemExit(f"Mithi returned invalid audio for line {index}: shape={audio.shape}")
        peak = float(np.max(np.abs(audio)))
        if not np.isfinite(peak) or peak < 1e-5:
            raise SystemExit(f"Mithi returned silent/invalid audio for line {index}")
        audio = audio / max(peak, 1.0) * 0.90 if peak > 1.0 else audio * (0.90 / max(peak, 1e-9))
        start = cursor
        chunks.append(audio)
        cursor += len(audio) / SAMPLE_RATE
        end = cursor
        line_meta.append({
            "i": index,
            "text": line["text"],
            "tts_text": spoken,
            "start": round(start, 3),
            "end": round(end, 3),
        })
        print(f"{index + 1:02d}/{len(script['lines'])} {start:6.2f}-{end:6.2f}s {spoken}", flush=True)
        gap = float(line.get("gap", script.get("gap", 0.22)))
        gap_audio = np.zeros(int(gap * SAMPLE_RATE), dtype=np.float32)
        chunks.append(gap_audio)
        cursor += gap

    chunks.append(outro)
    output = np.concatenate(chunks)
    output = np.clip(output, -1.0, 1.0)
    data_dir = project / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    wav_path = data_dir / "narration.wav"
    sf.write(wav_path, output, SAMPLE_RATE, subtype="PCM_16")
    metadata = {
        "duration": round(len(output) / SAMPLE_RATE, 3),
        "voice": args.voice,
        "engine": "Mithi v1 Edge",
        "lang": args.lang,
        "sample_rate": SAMPLE_RATE,
        "lines": line_meta,
    }
    (data_dir / "lines.json").write_text(
        json.dumps(metadata, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"Created {wav_path}: {metadata['duration']}s, voice={args.voice}, lang={args.lang}")


if __name__ == "__main__":
    main()
