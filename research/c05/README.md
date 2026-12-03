# C05: local historical identity (doc 86)

An art-direction study, not a simulation batch. No new runs: each place's history is read from the stored C04 run
(`research/c04/runs/c04_w2m_s0.json.gz`, W2 · 8 lifespans, seed 0), and the landscape is rendered once at world 5 h.

| File | What |
|---|---|
| `classify_histories.py` | Each colony's history at one minute, from its per-minute population: abandoned (empty now), recolonized (settled again within the last hour), persistent (alive throughout, or re-established longer ago). `python3 research/c05/classify_histories.py [run] [minute] [out.json] [young]` |
| `places_5h_s0.json` | Its output at minute 300 (the prototype's places; the app holds the same table in `react-app/src/lib/historyField.js`) |

**The prototype in the app** (ahab12 only, research branch):
- open `/habitat/ahab12?at=18000&history=R`; the other approaches are `A`, `B`, `C`, `skins`;
- `window.__history.mode` sets the strengths live: x deposits, y formations and membranes, z local light and air, w skins
  softened; all zero is the landscape as it is.

**Captures.** `research/c04/capture/study81-83/farewell.mjs`, modes:
- `c05`: the views and approaches at 5 h, with `PLACES=<places json>`;
- `c05skins`: the ground skins at 2 h;
- `histcheck`: checks the `?history=` flag, with `EXTRA='&history=R'`;
- `glinfo`: the canvas's MSAA.

One headless Chrome at a time on a production preview; the frames were temporary. The boards are in `docs/images/`
(`c05a`–`c05d`).
