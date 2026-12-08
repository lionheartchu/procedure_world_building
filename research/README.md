# Research: headless runs

The scripts behind the studies' numbers and figures. They run the app's own simulation modules in Node, without
drawing, for long and exact runs. None of this is part of the website. Each folder's README gives its commands.

| Folder | Studies | What it runs |
|---|---|---|
| [`post-review/`](post-review/README.md) | [75](../docs/75-accreted-habitat-long-term.md)–[77](../docs/77-ecological-continuity-ahab11.md) | ahab9 over eight hours, the formations' growth, and resident renewal (ahab11) |
| [`c04/`](c04/README.md) | [78](../docs/78-weathering-material-recycling.md)–[85](../docs/85-farewell-in-ecological-time.md) | weathering and material recycling; the [capture scripts](c04/capture/README.md) for the farewell studies |
| [`c05/`](c05/README.md) | [86](../docs/86-local-historical-identity.md)–[88](../docs/88-exaggerated-historical-landscapes.md) | places' histories, classified from a C04 run |
| [`c06/`](c06/README.md) | [92](../docs/92-collective-vitality-seasonality.md)–[97](../docs/97-nurturing-tissue.md), [106](../docs/106-living-world.md)–[107](../docs/107-recurrence-coherence-atmosphere.md) | collective vitality on ahab12, the collective body as a store and as a reach, and the ecology observer |

## Setup

- **Node 22 or later**, with ES modules. The scripts were run on Node 26, which prints a harmless deprecation warning for
  `module.register()`.
- **Python 3** with numpy and matplotlib. Some analyses also need scipy, pandas, scikit-learn or Pillow.
- **`npm install` in `react-app/` first.** The loader compiles the app's JSX with the rolldown that Vite installs.
- **Run each Node script from its own folder, with the loader:** `node --import ./register.mjs <script>.mjs`.
  - `register.mjs` and `hooks.mjs` let Node resolve the app's extensionless imports and JSX.
  - They replace CSS, worker and raw imports with empty modules.
  - The capture scripts and `c06/s106_observe.mjs` need no loader.
- **Create the output folder before a run.** The runners do not create it.

## Determinism

A headless run steps every colony together on the simulation's fixed 0.1 s step, as an `?at=` arrival does. The same
script, seed and settings give the same record. A live page differs after arrival, where frame timing interleaves the
colonies' steps (see [What is reproducible](../README.md#what-is-procedural-and-what-is-not)).

A complete example, checked against its record: [Study 107's 48-hour run](c06/README.md#reproducing-study-107s-48-hour-run).

## Data

**Run records are not in the repository.** `c04/runs/` and `c06/runs/` are ignored by git: the runners write there and
the analyses read from there. Re-running a script makes them again. No run outputs are kept for studies 75–77, so their
results are reproduced by running again.

**The small digests the studies cite are tracked:**
- `post-review/doc76_reference.json`;
- `c04/c04_digest.json`;
- `c05/places_5h_s0.json` and `c05/signals_6h_s0.json`;
- `c06/s92_*.json`.

**Re-running some analyses rewrites tracked files:**
- `c04_analyse.py` rewrites `c04_digest.json`;
- the Study 92 scripts rewrite `s92_*.json` and `docs/images/c06-s92-*.png`.

## Known limits

- **Absolute paths.** `post-review/longrun.mjs`, `grow.mjs` and `renew.mjs` set `SRC` to an absolute path of
  `react-app/src`: change it to your checkout. The other runners find it relative to themselves, and `SRC=` overrides
  it.
- **`longrun.mjs`** writes into `OUT/cp/`: create it too.
- **File formats.** `c04/weathering.mjs` writes plain JSON, which `c04_analyse.py` reads. The C05 scripts and the C06
  analyses read gzipped records.
- **The capture scripts** (`c04/capture/`) are macOS-specific:
  - they drive Chrome through its debugging protocol, against a production preview of the app;
  - they use macOS paths for Chrome and a system font;
  - they need ffmpeg to encode.
- **Long runs are heavy.** A 24-hour run takes tens of minutes. Run a few at a time; the C04 README gives the
  numbers.
