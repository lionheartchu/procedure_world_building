# C05: local historical identity (docs 86–88)

Art-direction studies, not simulation batches. No new runs: each place's history is read from the stored C04 run
(`research/c04/runs/c04_w2m_s0.json.gz`, W2 · 8 lifespans, seed 0). The landscape is rendered at world 5 h (Study 86)
and 6 h (Study 87).

| File | What |
|---|---|
| `classify_histories.py` | Each colony's history at one minute, from its per-minute population: abandoned (empty now), recolonized (settled again within the last hour), persistent (alive throughout, or re-established longer ago). `python3 research/c05/classify_histories.py [run] [minute] [out.json] [young]` |
| `places_5h_s0.json` | Its output at minute 300 (Study 86's places) |
| `history_signals.py` | Study 87 (doc 87): each colony's current vitality and historical memory (absence remembered, silence now) at one minute. `python3 research/c05/history_signals.py [run] [minute] [out.json]` |
| `signals_6h_s0.json` | Its output at minute 360 (the app holds the same table in `react-app/src/lib/historyField.js`) |

**The prototype in the app** (ahab12 only, research branch; Study 87):
- open `/habitat/ahab12?at=21600&history=S88` for Study 88's staged endpoints; Study 87's looks are `A` and `B`, and
  `skins` the skins alone;
- `window.__history.apply('S88' | 'A' | 'B' | 'skins' | 'now')` switches live; `window.__history.blend(true)` blends
  the skins (inspection only).
- Study 86's looks (`?history=A|B|C|R` at `at=18000`) are in its commit, `20c52e8`.

**Captures.** `research/c04/capture/study81-83/farewell.mjs`, modes:
- `c05`: Study 86's views and approaches at 5 h, with `PLACES=<places json>`;
- `c05skins`: the ground skins at 2 h;
- `c87`: Study 87's views at 6 h (as it is, A, B); `c87skins`: the skins at 2 h, softened and blended;
- `c88`: Study 88's audit (`COVER=1`) and endpoints at 6 h (`VIEWSET=final` for the chosen views); `c88renewed`: the
  renewed place at colony 2, world 6:20:30;
- `histcheck`: checks the `?history=` flag, with `EXTRA='&history=R'`;
- `glinfo`: the canvas's MSAA.

One headless Chrome at a time on a production preview; the frames were temporary. The boards are in `docs/images/`
(`c05a`–`c05d` for Study 86, `c05g`–`c05k` for Study 87, `c05l`–`c05p` for Study 88).
