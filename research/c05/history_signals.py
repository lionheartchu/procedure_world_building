"""C05 (docs/87): two dimensions of each colony's history at one minute, from a stored C04 run's per-minute record.

Current vitality V (0..1): recent living activity, from residents alive over the last 20 minutes and the living
bodies' matter now. Historical memory, kept separately:
- M (0..1): absence remembered, 1 - exp(-minutes empty so far / 90). It does not fade when life returns, so a place
  renewed after a long absence keeps it; one-to-two-minute handovers between residents barely count.
- S (0..1): silence now, 1 - exp(-minutes empty since its last resident ended / 60); 0 while anything lives there.
(The lain record is not used: it is highest in busy, long-lived colonies, a measure of matter laid, not of its age.
A deposit's own age is read per cell in the drawing, from its freshly arrived matter.)
No identities are assigned: the shader derives material conditions from these continuous values (docs/87).

    python3 research/c05/history_signals.py [run.json.gz] [minute] [out.json]
"""
import gzip
import json
import math
import sys

RUN = sys.argv[1] if len(sys.argv) > 1 else 'research/c04/runs/c04_w2m_s0.json.gz'
T = int(sys.argv[2]) if len(sys.argv) > 2 else 360
OUT = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] != '-' else None

d = json.load(gzip.open(RUN, 'rt'))
C = d['COLUMNS']
col = d['colony']
A, B = C.index('alive'), C.index('bodies')
places = []
for c in d['colonies']:
    i = c['index']
    alive = [col[m][i][A] for m in range(T + 1)]
    mean20 = sum(alive[T - 19:T + 1]) / 20
    V = 0.5 * min(1.0, mean20 / 2.5) + 0.5 * min(1.0, col[T][i][B] / 0.4)
    empty = sum(1 for a in alive if a == 0)
    M = 1 - math.exp(-empty / 90)
    now = 0
    while now < T and alive[T - now] == 0:
        now += 1
    S = 1 - math.exp(-now / 60)
    places.append({'i': i, 'x': c['x'], 'z': c['z'], 'r': c['radius'], 'V': round(V, 3), 'M': round(M, 3), 'S': round(S, 3),
                   'alive': alive[T], 'emptyMin': empty, 'silentMin': now})
    print(f"colony {i:2d}  V {V:.2f}  M {M:.2f}  S {S:.2f}   alive {alive[T]}  empty {empty:3d} min, silent now {now:3d} min")
if OUT:
    with open(OUT, 'w') as f:
        json.dump(places, f)
