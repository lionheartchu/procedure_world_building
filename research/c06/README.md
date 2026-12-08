# C06: collective vitality, the collective body, the living world

Headless scripts behind studies [92](../../docs/92-collective-vitality-seasonality.md)–[97](../../docs/97-nurturing-tissue.md)
and [106](../../docs/106-living-world.md)–[107](../../docs/107-recurrence-coherence-atmosphere.md). Setup and data are
described in the [research README](../README.md). Run everything from this folder. Run records go in `runs/`, which git
ignores; create it first.

## The runner

`collective.mjs` builds ahab12 as the Habitat builds it and steps it as an `?at=` arrival does. It records what
happens and changes nothing in the simulation.

```
OUT=runs SEED=0 MIN=1440 node --import ./register.mjs collective.mjs
```

- **Writes** `OUT/s92_ahab12_s<SEED>.json.gz`.
- **Settings** (environment):
  - `SEED` (0) and `MIN` (1440 simulated minutes);
  - `SAMPLE` (10 s between resident samples);
  - `CP`, the checkpoint minutes.
- **`C1`**, a JSON object with a `name`, installs the collective body as a store (Study 95, `c1store.mjs`). The run is
  then written as `c1_<name>_s<SEED>`.
- **`C2`**, a JSON object with a `name`, installs the collective body as a reach (studies 96–97, 106, `c2reach.mjs`).
  The run is then written as `c2_<name>_s<SEED>`.
  - The configurations the page runs are `C2_CONFIGS` in `react-app/src/lib/c2page.js`: `reach3`, `nurse` and
    `renew`.
  - Study 106's 24-hour run is `runs/c2/c2_renew_s0.json.gz`.
- **The page imports this folder's `c2reach.mjs`**, through `lib/c2page.js`, so the page and the headless runs share
  one implementation.

## By study

| Study | Run | Analysis and figures |
|---|---|---|
| [92](../../docs/92-collective-vitality-seasonality.md), collective vitality | `collective.mjs`, seeds 0–4, `MIN=1440` | `analyse.py`, `individual.py`, `colonies.py`, `phases.py` and `episodes.py`, each with `--burn 240`; `figures.py` draws `docs/images/c06-s92-*.png`; `annotate.py` labels captures |
| [93](../../docs/93-living-architecture-collective-body.md), [94](../../docs/94-collective-body-expressive-refinement.md), the collective body | `s93_states.mjs`, `s94_states.mjs` (`SEED`, `MIN`, `OUT`) | — |
| [95](../../docs/95-functional-collective-body-store.md), the body as a store | `./c1_run.sh MINUTES CONCURRENCY "variant:seed" …`: a bounded queue of `collective.mjs` runs with `C1` from `c1_variants.json`, written to `runs/c1/`. The study's run: `./c1_run.sh 1440 1 legacy:0` | `c1_analyse.py`, `c1_episodes.py`, `c1_episode_fig.py`, `c1_figures.py` |
| [96](../../docs/96-body-as-a-reach.md), [97](../../docs/97-nurturing-tissue.md), the body as a reach | `collective.mjs` with `C2` | — |
| [106](../../docs/106-living-world.md), [107](../../docs/107-recurrence-coherence-atmosphere.md), the living world | `collective.mjs` with `C2` = `renew` ([the complete commands](#reproducing-study-107s-48-hour-run)); then `node s106_observe.mjs <record.json.gz> [out.json]` reads the ecology observer over it, as the page does | `s106_diagnose.py` prints the colonies' stories; `s106_figures.py` and `s107_figures.py` draw the figures |

`s92.py` holds the Study 92 measures that the other analyses share. `s92_capture_moments.json` records the six
moments Study 92 captured.

## Reproducing Study 107's 48-hour run

Seed 0 in the revised ecology: C2 `renew`, exactly as `C2_CONFIGS.renew` in `react-app/src/lib/c2page.js`, for 48 hours
after arrival. From the repository root:

```
cd react-app && npm install && cd ../research/c06
mkdir -p runs/c2
OUT=runs/c2 SEED=0 MIN=2880 SAMPLE=60 CP=0,720,1440,2160,2880 \
C2='{"name":"renew","seed":{"target":1,"reserve":0,"rate":0.01,"choose":"cheapest","min":0.3},"hold":{"stall":1800,"grow":0.003},"own":{"after":1800},"companion":{"min":1.5,"max":2.1,"radius":0.6},"edge":1.6}' \
node --import ./register.mjs collective.mjs
node s106_observe.mjs runs/c2/c2_renew_s0.json.gz runs/c2/obs_renew_s0.json
python3 s107_figures.py runs/c2/c2_renew_s0.json.gz runs/c2/obs_renew_s0.json runs/c2
```

- **The run** writes `runs/c2/c2_renew_s0.json.gz`, saving it every 240 simulated minutes. It took about an hour on the
  machine it was recorded on. The record keeps its resolved configuration (`c2`: this one with `C2_DEFAULTS` from
  `c2reach.mjs`).
- **The observer and the figure** follow: `s106_observe.mjs` reads the record minute by minute, as the page does, and
  `s107_figures.py` draws `c06-s107-timeline.png` into the folder given.
- **Study 107's own run** was started with `MIN=4320` and stopped after its 48-hour save. This command produces those
  same 48 hours.
- **Checked on 8 December 2026,** on `main`, without rerunning the 48 hours. The first 120 minutes of this command are
  identical to Study 107's record: the resolved configuration, every minute's series, and every birth, stage change,
  event, resident sample and potential.
