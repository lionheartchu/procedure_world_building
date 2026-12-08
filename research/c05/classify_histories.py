"""C05 (docs/86): each colony's history at one moment, read from a stored C04 run's per-minute population.

abandoned: empty now. recolonized: emptied at some point and settled again within the last YOUNG minutes (young life on
an older place's ground). persistent: alive at every minute so far, or settled again longer ago and alive since
(re-established; a continuous reading would show these part-way, docs/86). These are readings of the population
record, not designations. The art-direction prototype uses them at world 5 h (minute 300) of seed 0, YOUNG 60; the app
holds the same table (react-app/src/lib/historyField.js, PLACES_5H).

    python3 research/c05/classify_histories.py [run.json.gz] [minute] [out.json] [young]

Superseded for docs/87 by history_signals.py (vitality and memory kept apart). Note: a gap here can be a one-minute
handover between residents (colonies 6 and 8); the notes give the longest absence and the minutes empty in all.
"""
import gzip
import json
import sys

RUN = sys.argv[1] if len(sys.argv) > 1 else 'research/c04/runs/c04_w2m_s0.json.gz'
T = int(sys.argv[2]) if len(sys.argv) > 2 else 300
OUT = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] != '-' else None
YOUNG = int(sys.argv[4]) if len(sys.argv) > 4 else 60

d = json.load(gzip.open(RUN, 'rt'))
A = d['COLUMNS'].index('alive')
WEIGHT = {'persistent': [1, 0, 0], 'recolonized': [0, 1, 0], 'abandoned': [0, 0, 1]}
places = []
for c in d['colonies']:
    i = c['index']
    alive = [row[i][A] for row in d['colony'][:T + 1]]
    emptied = [m for m in range(1, T + 1) if alive[m] == 0 and alive[m - 1] > 0]
    settled = [m for m in range(1, T + 1) if alive[m] > 0 and alive[m - 1] == 0]
    if alive[T] == 0:
        reading, note = 'abandoned', f'empty since minute {emptied[-1]}'
    elif emptied and settled[-1] >= T - YOUNG:
        runs = [b - a for a, b in zip(emptied, settled)]
        reading, note = 'recolonized', f'gaps {len(emptied)}, longest {max(runs)} min, settled again at {settled[-1]}, {alive[T]} alive'
    elif emptied:
        runs = [b - a for a, b in zip(emptied, settled)] if len(settled) >= len(emptied) else []
        reading, note = 'persistent', f'gaps {len(emptied)}, longest {max(runs) if runs else "?"} min, {sum(1 for a in alive if a == 0)} min empty in all'
    else:
        reading, note = 'persistent', f'alive throughout ({min(alive)}-{max(alive)} residents)'
    places.append({'i': i, 'x': c['x'], 'z': c['z'], 'r': c['radius'], 'w': WEIGHT[reading], 'reading': reading, 'note': note})
    print(f"colony {i:2d}  {reading:11s}  {note}")
if OUT:
    with open(OUT, 'w') as f:
        json.dump(places, f)
