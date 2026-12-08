# C04 — weathering and material recycling (doc 78)

Headless scripts behind doc 78. They import the app's own modules, build the Habitat's space as `/habitat/ahab11`
does, and change only weathering. Establishment, seedlings, exchanges and film release are ahab11's. Run them from
this folder.

```
node --import ./register.mjs weathering.mjs    # one run: MODE=w0|w1f|w1l|w2s|w2m|w2l SEED=0.. MIN=1440 OUT=<dir>
                                               #   custom: KEEPS=, TAU=, SLOW= (seconds) over ahab11's weathering
                                               #   CP=<checkpoint minutes>  GROW=0 (no formations: faster)
DIR=<runs> FIG=<figures> [C03DIR=<C03 runs>] python3 c04_analyse.py   # doc 78's tables and figures; c04_digest.json
```

**The modes.** `L` = 2400 s is a resident's lifespan: the median newborn's in C03's ahab11 runs (37–42 min).

| Mode | Rule (`lib/lifecycle.js` `WEATHER`) | |
|---|---|---|
| `w0` | `{ after: 30, tau: 150, keeps: 0.15 }`: labile above 15 % at 150 s; the remnant kept | ahab11 unchanged |
| `w1f` | `keeps: 0`: one pool, all at 150 s | W1, fast |
| `w1l` | `keeps: 0, tau: L`: one pool, all at a lifespan | W1, slow |
| `w2s` / `w2m` / `w2l` | `slow: 2 L / 8 L / 32 L`: labile at 150 s, the remnant at its own rate | W2 |

**The batch run for doc 78.** Six modes × seeds 0–2 × 24 h: 18 processes at once took 40–70 min on 14 cores and kept
the machine at full load. Run at most about four at a time:

```
for m in w0 w1f w1l w2s w2m w2l; do for s in 0 1 2; do
  OUT=<dir> MODE=$m SEED=$s MIN=1440 node --import ./register.mjs weathering.mjs > <dir>/log_${m}_s${s}.txt 2>&1 &
done; done; wait
```

**Not completed:** an extension (seeds 3–4 for every mode; 48 h of `w0`, `w2m` and `w1f` with `GROW=0`) was stopped at
16 h by choice. None of its results are kept or used.

**Checks.**
- **W0 is ahab11.** It is identical to C03's `renewal.mjs` `MODE=v2w` minute by minute: residents per colony,
  collective tiles, the ledger and what weathered. `c04_analyse.py` checks it when `C03DIR` is given.
- **Matter is conserved:** the largest drift of the world's total is printed per mode.

- `register.mjs` and `hooks.mjs` are the post-review folder's. They let Node resolve the app's extensionless imports
  and JSX with the app's own rolldown.
- The run outputs (about 10 MB each) stay out of the repository. `c04_digest.json` keeps every number doc 78 reports.
