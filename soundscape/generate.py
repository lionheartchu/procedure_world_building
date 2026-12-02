"""
Habitat ambient soundscape: two exploratory candidates, synthesized from nothing but numpy.

  A, harmonic atmosphere: warm, dreamlike, slowly overlapping harmonic pads in a large, diffuse space.
  B, living atmosphere:   airy breathing textures, a faint open floor and sparse glass-like tones.

Every component is exactly periodic over the loop: each frequency is a whole number of cycles in it, each slow
modulation a whole number of periods, the noise is made in the frequency domain and the reverb is a circular
convolution. So each file's end continues into its start, with no restart, splice or crossfade.

    python3 soundscape/generate.py        # both
    python3 soundscape/generate.py A      # one

Writes soundscape/out/: each loop's master (48 kHz, 24-bit stereo WAV, about -23 LUFS, true peak under -3 dBTP)
and a two-loop AAC preview, to hear the loop point in the middle. Deterministic: the same seed, the same sound.
"""
import json
import os
import re
import subprocess
import sys
import tempfile

import numpy as np
from scipy.io import wavfile

FS = 48000
T = 80.0  # seconds in the loop
N = int(FS * T)
t = np.arange(N) / FS
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')


def q(f):
    """A frequency rounded to a whole number of cycles in the loop (1/80 Hz: far below hearing a pitch change)."""
    return max(1, round(f * T)) / T


def midi(m):
    return 440.0 * 2.0 ** ((m - 69) / 12.0)


def cents(f, c):
    return f * 2.0 ** (c / 1200.0)


def lfo(k, phase=0.0):
    """A slow periodic modulation, k whole cycles in the loop."""
    return np.sin(2 * np.pi * (k * t / T + phase))


def swell(center, power=1.0):
    """A raised-cosine swell over the whole loop, peaking at `center` (a fraction of it). Three of them a third apart
    sum to a constant: each field fades in and out as the others do."""
    return ((1.0 + np.cos(2 * np.pi * (t / T - center))) / 2.0) ** power


def pan(x, p):
    """Equal-power pan, p in [-1, 1]."""
    a = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)])


def noise(rng, lo, hi, tilt=-0.5):
    """Periodic noise in a soft band (made in the frequency domain, so it loops exactly)."""
    f = np.fft.rfftfreq(N, 1 / FS)
    shape = np.where(f > 0, (np.maximum(f, 1.0) / 1000.0) ** tilt, 0.0)
    shape *= 1.0 / (1.0 + (lo / np.maximum(f, 1e-3)) ** 4) / (1.0 + (f / hi) ** 4)
    spec = shape * np.exp(2j * np.pi * rng.random(len(f)))
    x = np.fft.irfft(spec, N)
    return x / (np.std(x) + 1e-12)


def spectral(x, fn):
    """Filter a periodic signal by a gain curve over frequency (circular: it stays periodic)."""
    f = np.fft.rfftfreq(N, 1 / FS)
    return np.fft.irfft(np.fft.rfft(x, axis=-1) * fn(f), N, axis=-1)


def reverb(x, rng, rt60, wet, predelay=0.025, damp=0.5):
    """A large, diffuse space: decorrelated decaying noise per channel, its highs dying sooner (damp), convolved
    circularly with the loop so that its tail wraps from the end into the start."""
    L = int(FS * rt60 * 1.3)
    tt = np.arange(L) / FS
    out = np.empty_like(x)
    shared = rng.standard_normal((3, L))
    for ch in range(2):
        ir = np.zeros(N)
        body = np.zeros(L)
        # three bands, each with its own decay: lows longest, highs shortest. Each channel's tail is partly shared with
        # the other's (one space, wide but not phasey).
        for b, (lo, hi, scale) in enumerate(((20, 600, 1.0), (600, 3500, 0.75), (3500, 16000, 0.75 * damp))):
            nb = 0.8 * rng.standard_normal(L) + 0.6 * shared[b]
            spec = np.fft.rfft(nb)
            ff = np.fft.rfftfreq(L, 1 / FS)
            spec *= (ff >= lo) & (ff < hi)
            band = np.fft.irfft(spec, L)
            band *= np.exp(-6.91 * tt / (rt60 * scale))
            body += band
        body *= np.minimum(1.0, tt / 0.08) ** 2  # a soft, diffuse onset with no discrete echoes
        d = int(FS * predelay)
        ir[d:d + L] = body[: N - d]
        ir /= np.sqrt(np.sum(ir ** 2)) + 1e-12
        wetsig = np.fft.irfft(np.fft.rfft(x[ch]) * np.fft.rfft(ir), N)
        wetsig *= np.std(x[ch]) / (np.std(wetsig) + 1e-12)
        out[ch] = (1 - wet) * x[ch] + wet * wetsig
    return out


def voice(f0, partials, amps, copies, breath, rng, bright=1.0, spread=0.0, upper=3):
    """A sustained pad voice: soft harmonic partials, breathing slowly, with a few quieter copies a little out of tune
    (randomly, within `spread` cents) that carry only its lower partials. With a single detuned twin at full level the
    partials beat regularly (a tremolo); quieter, irregular copies give a shimmer instead."""
    y = np.zeros(N)
    for j in range(copies):
        c = 0.0 if j == 0 else rng.uniform(-spread, spread)
        w = 1.0 if j == 0 else 0.42
        for n, a in zip(partials, amps):
            if j > 0 and n > upper:
                continue
            fr = q(cents(f0 * n, c))
            if fr > 9000:
                continue
            y += w * a * bright ** (n - 1) * np.sin(2 * np.pi * fr * t + 2 * np.pi * rng.random())
    return y * breath


# ---------------------------------------------------------------------------------------------------------------
# A, harmonic atmosphere
# ---------------------------------------------------------------------------------------------------------------
def make_a(seed=11):
    rng = np.random.default_rng(seed)
    mix = np.zeros((2, N))
    # Three harmonic fields, overlapping and crossfading over the whole loop (always two or three present): an open
    # D major ninth, a B minor eleventh and a G major seventh with a raised eleventh. They share tones, so the harmony
    # drifts rather than changes, and stays a little ambiguous.
    fields = [
        (0.0, [38, 45, 54, 61, 64]),
        (1 / 3, [35, 42, 50, 57, 64]),
        (2 / 3, [43, 50, 54, 57, 61]),
    ]
    partials = [1, 2, 3, 4, 5, 6]
    amps = [1.0, 0.5, 0.3, 0.17, 0.09, 0.05]
    for center, notes in fields:
        env = swell(center, 1.0)
        for i, m in enumerate(notes):
            f0 = midi(m)
            k = [3, 4, 5, 7, 6][i % 5]
            breath = 1.0 + 0.14 * lfo(k, rng.random())
            # Its weight is in the middle register; the low notes are a quiet foundation, not a drone.
            level = 0.28 if m < 45 else 0.45 if m < 57 else 0.55 if m < 66 else 0.4
            # Gentle detuning only from the middle up: doubled low notes beat slowly enough to throb.
            copies, spread = (1, 0.0) if m < 50 else (3, 1.4) if m < 60 else (5, 2.6)
            y = voice(f0, partials, amps, copies, breath, rng, bright=0.92 if m < 50 else 0.85, spread=spread, upper=2 if m >= 60 else 3)
            mix += pan(y * env * level / np.sqrt(1 + 0.18 * (copies - 1)), rng.uniform(-0.55, 0.55))
    # A low, soft A beneath everything (the fifth, seventh or ninth of each field), barely there.
    drone = 0.1 * np.sin(2 * np.pi * q(midi(33)) * t + 0.4) + 0.08 * np.sin(2 * np.pi * q(midi(45)) * t + 1.3)
    mix += pan(drone * (1.0 + 0.1 * lfo(2, 0.3)), 0.0)
    # Pearlescent overtones: a few high, soft tones that brighten and fade on their own slow cycles.
    for m, k, p in ((88, 9, -0.6), (90, 11, 0.5), (97, 13, -0.2), (100, 7, 0.65), (85, 5, 0.2)):
        g = np.clip(lfo(k, rng.random()), 0, None) ** 3 * 0.035
        mix += pan(g * np.sin(2 * np.pi * q(cents(midi(m), rng.uniform(-6, 6))) * t), p)
    # A faint bed of air.
    for ch in range(2):
        mix[ch] += 0.012 * noise(rng, 900, 6000, tilt=-0.8) * (1.0 + 0.4 * lfo(3, 0.2 + 0.25 * ch))
    # Soft and warm: a gentle roll-off above 5 kHz and nothing below 35 Hz.
    mix = spectral(mix, lambda f: 1.0 / np.sqrt(1.0 + (f / 5000.0) ** 3) / np.sqrt(1.0 + (35.0 / np.maximum(f, 1.0)) ** 6))
    mix = reverb(mix, rng, rt60=7.5, wet=0.55, damp=0.6)
    return mix


# ---------------------------------------------------------------------------------------------------------------
# B, living atmosphere
# ---------------------------------------------------------------------------------------------------------------
def glass(f0, t0, amp, rng, decay=6.0):
    """A glass-like tone: a soft attack, inharmonic partials (a struck glass or small bowl), each in a slightly beating
    pair, the higher ones dying first. Placed on circular time, so a tone near the end rings on into the start."""
    dt = (t - t0) % T
    ratios = [1.0, 2.32, 4.25, 6.63, 9.38]
    pamps = [1.0, 0.42, 0.2, 0.09, 0.04]
    att = rng.uniform(0.06, 0.18)
    y = np.zeros(N)
    for i, (r, a) in enumerate(zip(ratios, pamps)):
        fr = f0 * r
        if fr > 12000:
            continue
        tau = decay / (1.0 + 0.7 * i)
        env = (1.0 - np.exp(-dt / att)) * np.exp(-dt / tau)
        # (A slow, shallow beat, as a real glass's: deeper and faster, it pulsed.)
        beat = rng.uniform(0.08, 0.3)
        y += a * env * (np.sin(2 * np.pi * q(fr) * t + rng.random() * 6.28)
                        + 0.3 * np.sin(2 * np.pi * q(fr + beat) * t + rng.random() * 6.28))
    return amp * y


def make_b(seed=23):
    rng = np.random.default_rng(seed)
    mix = np.zeros((2, N))
    # Breathing air: soft bands of noise, each swelling on its own slow cycle (a whole number in the loop), so the
    # texture never quite repeats within it.
    for lo, hi, k, lvl, p in ((160, 420, 2, 0.07, -0.3), (420, 1300, 3, 0.09, 0.35), (1300, 3600, 5, 0.07, -0.5),
                              (3600, 9000, 4, 0.04, 0.55), (600, 2200, 7, 0.05, 0.0)):
        for ch in range(2):
            n = noise(rng, lo, hi, tilt=-0.6)
            env = np.clip(0.55 + 0.45 * lfo(k, rng.random() * 0.15 + 0.5 * ch * 0.1), 0, None) ** 1.6
            mix[ch] += lvl * n * env * (1.0 + 0.2 * p * (1 if ch == 0 else -1))
    # A faint, open floor: two quartal fields (E B F# B and A E B), crossfading, never resolving.
    for center, notes, lv in ((0.0, [40, 47, 54, 59], 0.16), (0.5, [45, 52, 59, 66], 0.14)):
        env = swell(center, 1.0)
        for i, m in enumerate(notes):
            breath = 1.0 + 0.2 * lfo([2, 3, 5, 4][i], rng.random())
            copies = 1 if m < 52 else 3
            y = voice(midi(m), [1, 2, 3, 4], [1.0, 0.35, 0.15, 0.06], copies, breath, rng, bright=0.85, spread=1.2, upper=2)
            mix += pan(y * env * lv * (0.7 if m < 50 else 1.0) / np.sqrt(1 + 0.18 * (copies - 1)), rng.uniform(-0.7, 0.7))
    # Sparse glass tones at uneven moments, from a pentatonic set over E, never close enough to make a line.
    pitches = [76, 78, 83, 85, 88, 90, 95, 92]
    times = np.sort(rng.uniform(0, T, 11))
    for i, t0 in enumerate(times):
        m = pitches[rng.integers(len(pitches))]
        g = glass(midi(m), t0, rng.uniform(0.09, 0.16), rng, decay=rng.uniform(4.5, 8.0))
        mix += pan(g, rng.uniform(-0.8, 0.8))
    # Pearlescent shimmer: very high, faint partials that come and go.
    for m, k, p in ((100, 5, -0.7), (103, 9, 0.6), (107, 7, 0.1)):
        g = np.clip(lfo(k, rng.random()), 0, None) ** 4 * 0.016
        mix += pan(g * np.sin(2 * np.pi * q(midi(m)) * t), p)
    mix = spectral(mix, lambda f: 1.0 / np.sqrt(1.0 + (f / 7000.0) ** 3) / np.sqrt(1.0 + (40.0 / np.maximum(f, 1.0)) ** 6))
    mix = reverb(mix, rng, rt60=10.0, wet=0.65, damp=0.75)
    return mix


# ---------------------------------------------------------------------------------------------------------------
def loudness(x):
    """Integrated loudness (LUFS) and true peak (dBTP), measured by ffmpeg's EBU R128 meter on the loop played twice
    (so the meter's own start-up does not count against the loop's start)."""
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, 'm.wav')
        wavfile.write(p, FS, np.concatenate([x, x], axis=1).T.astype(np.float32))
        r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                           capture_output=True, text=True)
    txt = r.stderr
    lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', txt)[-1])
    tp = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', txt)[-1])
    return lufs, tp


def master(x, name, target=-23.0, ceiling=-3.0):
    os.makedirs(OUT, exist_ok=True)
    x = x - x.mean(axis=1, keepdims=True)
    lufs, tp = loudness(x)
    gain = 10 ** ((target - lufs) / 20)
    if tp + 20 * np.log10(gain) > ceiling:
        gain = 10 ** ((ceiling - tp) / 20)
    x = x * gain
    lufs2, tp2 = loudness(x)
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, 'f.wav')
        wavfile.write(p, FS, x.T.astype(np.float32))
        wav = os.path.join(OUT, name + '_loop.wav')
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', p, '-c:a', 'pcm_s24le', wav], check=True)
        p2 = os.path.join(d, 'twice.wav')
        wavfile.write(p2, FS, np.concatenate([x, x], axis=1).T.astype(np.float32))
        m4a = os.path.join(OUT, name + '_two-loops-preview.m4a')
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', p2, '-c:a', 'aac', '-b:a', '256k', m4a], check=True)
    # The loop point: the step from the last sample to the first, against the signal's own sample-to-sample steps.
    steps = np.abs(np.diff(x, axis=1))
    seam = np.abs(x[:, 0] - x[:, -1])
    report = {
        'file': os.path.relpath(wav, os.path.dirname(HERE)),
        'seconds': T,
        'lufs_integrated': round(lufs2, 1),
        'true_peak_dbtp': round(tp2, 1),
        'loop_step_vs_p99_step': [round(float(seam[c] / np.percentile(steps[c], 99)), 3) for c in range(2)],
    }
    print(json.dumps(report))
    return report


if __name__ == '__main__':
    which = sys.argv[1:] or ['A', 'B']
    if 'A' in which:
        master(make_a(), 'habitat-ambient-A_harmonic-atmosphere')
    if 'B' in which:
        master(make_b(), 'habitat-ambient-B_living-atmosphere')
