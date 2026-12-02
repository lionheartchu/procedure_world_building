# Habitat ambient soundscape (exploratory)

> **Status, 2026-11-27: both candidates rejected by the user; SND01 is suspended.** Nothing is integrated into Habitat, and no further audio is to be generated for now. The script and renders are kept as a record.

Two original, procedural candidates for a minimal background sound in Habitat: an extension of the world's atmosphere, translucent, dreamlike, spacious, slightly unfamiliar and quietly alive, more an environmental presence than a soundtrack. **They are not integrated into Habitat**; they are for listening first.

| file | candidate | what it is |
|---|---|---|
| `out/habitat-ambient-A_harmonic-atmosphere_loop.wav` | **A, harmonic atmosphere** | Warm, slowly overlapping harmonic pads. There are three harmonic fields: an open D major ninth, a B minor eleventh and a G major seventh with a raised eleventh. They share tones and cross-fade over the whole loop, always two or three present, so the harmony drifts rather than changes. There is a quiet low A beneath, a few high pearlescent overtones that brighten and fade on their own cycles, and a faint bed of air, all in a large, soft space (about 7.5 s of decay). |
| `out/habitat-ambient-B_living-atmosphere_loop.wav` | **B, living atmosphere** | More abstract and airy. Soft bands of air breathe, each on its own slow cycle, so the texture never quite repeats within the loop. A faint open floor (two quartal fields over E and A) never resolves. Eleven sparse glass-like tones (inharmonic partials, as a struck glass or small bowl) sound at uneven moments, from a pentatonic set, never close enough to make a line. There is a little very high shimmer, all in a larger, wetter space (about 10 s). |
| `out/*_two-loops-preview.m4a` | both | The same loop played twice in one AAC file, to hear that the loop point (in the middle) is continuous. |

The `.wav` files are the clean masters: 80 s, 48 kHz, 24-bit stereo, normalised to −23 LUFS integrated, with true peak at −12 dBTP (A) and −10 dBTP (B). They can also be used on their own for the final video edit.

## How they loop

Every component is exactly periodic over the 80 s loop:
- every frequency is rounded to a whole number of cycles in it (steps of 1/80 Hz, far below any audible pitch change);
- every slow modulation completes whole periods;
- the noise is made in the frequency domain;
- the reverb is a circular convolution, so tails that start near the end ring on into the start.

The end of each file therefore continues into its start with no restart, splice or crossfade. On each render, `generate.py` reports the step from the last sample to the first against the signal's own sample-to-sample steps; it stays below their 99th percentile.

For playback in the browser, loop the WAV, FLAC or Opus with the Web Audio API (`AudioBufferSourceNode.loop`). AAC and MP3 add encoder padding and do not loop gaplessly.

## Regenerate

```sh
python3 soundscape/generate.py        # both
python3 soundscape/generate.py A      # one
```

It needs Python with numpy and scipy, and ffmpeg (for 24-bit WAV, AAC and the EBU R128 loudness meter). Rendering is deterministic (fixed seeds) and takes about 20 s.

## Notes from the first renders (checked by measurement, not yet by ear)

- The first renders put 87–92% of their energy in 60–250 Hz: dark and bass-heavy, close to drone or horror ambience. The weight was moved into the middle register.
- A low note doubled by a slightly detuned twin beat slowly enough to throb, and the detuned upper pads beat regularly at about 1–4 Hz (a tremolo). Now low notes are single, and upper notes have a few quieter copies with small random detunings that carry only the lower partials. This gives an irregular shimmer instead. The glass tones' beating is slower and shallower.
- Nothing in either is a beat, an arpeggio or a melody. The level never jumps by more than about 7 dB over 10 ms (the softest attacks of the glass tones).

## Once one is chosen (not done yet)

The integration should be lightweight:
- start through an existing user interaction (browsers block audio until one), and fade in gently;
- have a discreet mute control;
- stop on leaving Habitat.

The master stays available on its own for the video edit.
