"""Horror Tale 2D — Procedural cinematic horror soundtrack + Foley SFX (pure numpy/scipy, $0).
Produces data/mix.wav (48 kHz stereo) with narration ducking & mastered soft-clip at -1 dBFS.
"""
import json, subprocess, sys
from pathlib import Path
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
import numpy as np
from scipy import signal
from scipy.io import wavfile

P = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
SR = 48000
rng = np.random.default_rng(13)
cj = json.loads((P / 'data/cues.json').read_text(encoding='utf-8'))
DUR = float(cj['duration'])
N = int(DUR * SR) + SR // 4


def lp(x, f, o=2): b, a = signal.butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f0, f1, o=2): b, a = signal.butter(o, [f0 / (SR / 2), f1 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def db(x): return 10 ** (x / 20)
def tt(d): return np.arange(max(1, int(d * SR))) / SR
def env(n, a=0.006, r=5.0):
    e = np.ones(n); na = max(1, min(n, int(a * SR))); e[:na] = np.linspace(0, 1, na)
    rest = n - na
    if rest > 0: e[na:] = np.exp(-np.linspace(0, r, rest))
    return e
def sweep(f0, f1, d):
    t = tt(d); f = f0 * (f1 / f0) ** (t / max(d, 1e-6))
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(d): return rng.standard_normal(max(1, int(d * SR)))


# ---------- Horror Foley & Stings ----------
def whoosh(d=0.55, **_):
    n = noise(d); k = np.sin(np.pi * np.linspace(0, 1, len(n)))
    x = (lp(n, 380) * (1 - k) + lp(n, 1650) * k) * k ** 1.5
    return x / (np.abs(x).max() + 1e-9) * 0.65

def wind_gust(d=2.8, **_):
    n = bp(noise(d), 160, 880)
    k = np.sin(np.pi * np.linspace(0, 1, len(n))) ** 1.4
    return n * k * 0.8

def boom(**_):
    d = 1.6; t = tt(d)
    sub = np.sin(2 * np.pi * (46 + 48 * np.exp(-t * 10)) * t) * env(len(t), 0.01, 4.2)
    air = lp(noise(d), 320) * env(len(t), 0.008, 6.0) * 0.45
    return np.tanh(1.5 * (sub + air)) * 0.95

def title_hit(**_):
    d = 2.6; t = tt(d)
    sub = np.sin(2 * np.pi * 44 * t) * env(len(t), 0.01, 3.2)
    minor = (np.sin(2 * np.pi * 110 * t) + 0.65 * np.sin(2 * np.pi * 130.8 * t) + 0.45 * np.sin(2 * np.pi * 164.8 * t)) * env(len(t), 0.04, 2.5) * 0.4
    rum = lp(noise(d), 520) * env(len(t), 0.01, 4.5) * 0.35
    return np.tanh(1.3 * (sub + minor + rum))

def window_on(**_):
    d = 0.85; t = tt(d)
    hum = (np.sin(2 * np.pi * 120 * t) + 0.35 * np.sin(2 * np.pi * 240 * t)) * env(len(t), 0.02, 3.0)
    ping = np.sin(2 * np.pi * 587 * t) * env(len(t), 0.008, 4.5) * 0.35
    return lp(hum * 0.55 + ping, 2600)

def footstep(**_):
    d = 0.22; t = tt(d)
    th = np.sin(2 * np.pi * (82 + 35 * np.exp(-t * 38)) * t) * env(len(t), 0.002, 11)
    gr = bp(noise(d), 350, 1800) * env(len(t), 0.003, 14) * 0.45
    return th * 0.75 + gr

def door_creak(d=1.8, **_):
    t = tt(d)
    # Slow stick-slip creaking pitch modulation
    f = 195 + 145 * np.sin(2 * np.pi * 0.8 * t) + 38 * np.sin(2 * np.pi * 11 * t)
    saw = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR)
    x = bp(saw, 300, 1900) * np.sin(np.pi * np.linspace(0, 1, len(t))) ** 0.8
    return x * 0.65

def door_slam(**_):
    d = 0.85; t = tt(d)
    sub = np.sin(2 * np.pi * (55 + 95 * np.exp(-t * 28)) * t) * env(len(t), 0.001, 5.5)
    crack = bp(noise(d), 300, 2800) * env(len(t), 0.001, 9.5) * 0.85
    return np.tanh(1.9 * (sub + crack))

def giggle(d=1.6, **_):
    """Soft eerie ghostly little-girl giggle cadence (synthetic, high breathy notes)."""
    x = np.zeros(int(d * SR))
    notes = [(0.05, 660, 740), (0.28, 740, 820), (0.52, 690, 620), (0.82, 760, 850), (1.06, 680, 610)]
    for st, f0, f1 in notes:
        i = int(st * SR); n = int(0.19 * SR)
        if i + n >= len(x): break
        b = sweep(f0, f1, 0.19) * env(n, 0.015, 5.5)
        air = bp(noise(0.19), 900, 2600) * env(n, 0.01, 6.0) * 0.25
        x[i:i + n] += (b * 0.6 + air)
    # Soft echo tail
    echo = np.zeros(len(x) + int(0.5 * SR)); echo[:len(x)] += x
    echo[int(0.28 * SR):int(0.28 * SR) + len(x)] += x * 0.35
    return lp(echo, 3200)

def heartbeat(**_):
    one = lambda d, f: np.sin(2 * np.pi * f * tt(d)) * env(int(d * SR), 0.006, 6.5)
    x = np.concatenate([one(0.18, 56), np.zeros(int(0.10 * SR)), one(0.22, 49) * 0.72])
    return lp(x, 220) * 1.1

def clock_tick(**_):
    d = 0.09; t = tt(d)
    return (np.sin(2 * np.pi * 680 * t) + 0.4 * np.sin(2 * np.pi * 1320 * t)) * env(len(t), 0.001, 14) * 0.5

def flicker_buzz(d=1.2, **_):
    t = tt(d)
    mod = (np.sin(2 * np.pi * 19 * t) > 0.2).astype(float)
    x = bp(signal.sawtooth(2 * np.pi * 100 * t), 200, 2400) * mod * 0.45
    return x

def mirror_sting(**_):
    d = 2.0; t = tt(d)
    # Dissonant tense bowed cluster (D# + E + low sub)
    c = (np.sin(2 * np.pi * 155.6 * t) + np.sin(2 * np.pi * 164.8 * t) + 0.6 * np.sin(2 * np.pi * 622.2 * t) * env(len(t), 0.03, 2.2)) * env(len(t), 0.02, 2.6)
    sub = np.sin(2 * np.pi * 52 * t) * env(len(t), 0.01, 3.0)
    return lp(np.tanh(1.2 * (c * 0.45 + sub * 0.8)), 3400)

def flashback_in(**_):
    d = 0.9; t = tt(d)
    chime = (np.sin(2 * np.pi * 523.3 * t) + 0.5 * np.sin(2 * np.pi * 659.3 * t) + 0.35 * np.sin(2 * np.pi * 784.0 * t)) * env(len(t), 0.06, 2.8)
    return lp(chime, 3600)

def paper_flip(**_):
    d = 0.28; n = bp(noise(d), 900, 4200)
    return n * np.sin(np.pi * np.linspace(0, 1, len(n))) ** 1.3 * 0.65

def lights_out(**_):
    d = 1.2; t = tt(d)
    sw = np.sin(2 * np.pi * (420 * np.exp(-t * 14) + 38) * t) * env(len(t), 0.002, 4.5)
    return lp(sw, 2200) * 0.95

def final_sting(**_):
    d = 3.2; t = tt(d)
    sub = np.sin(2 * np.pi * 41.2 * t) * env(len(t), 0.01, 2.1)
    dissonant = (np.sin(2 * np.pi * 220 * t) + 0.85 * np.sin(2 * np.pi * 233.1 * t) + 0.55 * np.sin(2 * np.pi * 466.2 * t)) * env(len(t), 0.02, 1.8) * 0.42
    bell = np.sin(2 * np.pi * 932.3 * t) * env(len(t), 0.005, 1.6) * 0.22
    return lp(np.tanh(1.4 * (sub + dissonant + bell)), 3800)

FX = dict(
    whoosh=whoosh, wind_gust=wind_gust, boom=boom, title_hit=title_hit, window_on=window_on,
    footstep=footstep, door_creak=door_creak, door_slam=door_slam, giggle=giggle, heartbeat=heartbeat,
    clock_tick=clock_tick, flicker_buzz=flicker_buzz, mirror_sting=mirror_sting, flashback_in=flashback_in,
    paper_flip=paper_flip, lights_out=lights_out, final_sting=final_sting,
)
LEVEL = dict(
    whoosh=-18, wind_gust=-21, boom=-9, title_hit=-7, window_on=-15,
    footstep=-15, door_creak=-16, door_slam=-6, giggle=-14, heartbeat=-10,
    clock_tick=-18, flicker_buzz=-20, mirror_sting=-9, flashback_in=-16,
    paper_flip=-16, lights_out=-10, final_sting=-6,
)


def music_horror():
    """Atmospheric Indian horror ambient bed: deep bowed drone + icy wind + slow heartbeat-like harmonic pulse."""
    t = np.arange(N) / SR
    # Slow breathing sub-drone (A1 minor / tritone hint)
    drone = (
        np.sin(2 * np.pi * 49.0 * t + np.sin(t * 0.21) * 0.4) * 0.42 +
        np.sin(2 * np.pi * 73.4 * t + np.sin(t * 0.17) * 0.3) * 0.28 +
        np.sin(2 * np.pi * 116.5 * t) * (0.14 + 0.08 * np.sin(t * 0.33)) +
        np.sin(2 * np.pi * 146.8 * t) * (0.10 + 0.06 * np.sin(t * 0.29 + 1.2))
    )
    drone *= 0.65 + 0.35 * np.sin(2 * np.pi * t / 11.0) ** 2
    # Distant midnight wind bed
    wind = bp(noise(N / SR), 140, 620)
    wind = lp(wind, 750) * (0.28 + 0.18 * np.sin(2 * np.pi * t / 14.0))
    # Subtle haunting bell motif every ~10 seconds
    bells = np.zeros(N)
    notes = [293.7, 349.2, 277.2, 261.6]
    for k, st in enumerate(np.arange(4.5, DUR - 4.0, 10.5)):
        i = int(st * SR); f = notes[k % len(notes)]; n = int(3.8 * SR)
        if i + n >= N: break
        bt = tt(3.8)
        b = (np.sin(2 * np.pi * f * bt) + 0.25 * np.sin(2 * np.pi * f * 2.01 * bt)) * env(n, 0.08, 1.8) * 0.16
        bells[i:i + n] += b
    x = lp(drone + wind * 0.45 + bells, 2400)
    fade = np.ones(N)
    fi = int(1.4 * SR); fo = int(1.2 * SR)
    fade[:fi] *= np.linspace(0, 1, fi)
    fade[-fo:] *= np.linspace(1, 0, fo)
    return x / (np.abs(x).max() + 1e-9) * fade


def load_audio(f):
    out = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
        capture_output=True, check=True
    ).stdout
    return np.frombuffer(out, dtype=np.float32).reshape(-1, 2).astype(np.float64)


mix = np.zeros((N, 2))
vf = P / 'data/narration.wav'
voice = None
if vf.exists():
    v = load_audio(vf)[:N]
    voice = np.zeros((N, 2)); voice[:len(v)] = v
    rms = np.sqrt(np.mean(voice ** 2) + 1e-12)
    voice *= db(-18.5) / rms
    mix += voice

# Atmospheric horror bed ducked gently under dialogue
m = music_horror()
m = np.stack([m, m], 1) * db(-21.5 if voice is not None else -18)
if voice is not None:
    lev = np.abs(voice.mean(1))
    lev = signal.lfilter([1 - 0.9996], [1, -0.9996], lev)
    lev /= lev.max() + 1e-9
    m *= (1 - 0.58 * np.clip(lev * 3.2, 0, 1))[:, None]
mix += m

# SFX cues
for c in cj['cues']:
    fn = FX.get(c['type'])
    if not fn:
        print('unknown cue skipped:', c['type'])
        continue
    x = fn(**({'d': c['dur']} if c.get('dur') else {}))
    x = lp(x, 4800) * db(LEVEL.get(c['type'], -14)) * float(c.get('gain', 1.0)) / (np.abs(x).max() + 1e-9) * 0.92
    i = int(c['t'] * SR); n = min(len(x), N - i)
    if n > 0 and i >= 0:
        pan = float(c.get('pan', 0.0))
        mix[i:i + n, 0] += x[:n] * (1 - max(0, pan))
        mix[i:i + n, 1] += x[:n] * (1 + min(0, pan))

# Master soft-clip + peak -1 dBFS
mix = np.tanh(mix * 1.25) / 1.25
mix *= db(-1.0) / (np.abs(mix).max() + 1e-9)
wavfile.write(P / 'data/mix.wav', SR, (mix * 32767).astype(np.int16))
print(f"data/mix.wav: {DUR:.2f} s · voice: {'yes' if voice is not None else 'no'} · horror bed + {len(cj['cues'])} cues")
