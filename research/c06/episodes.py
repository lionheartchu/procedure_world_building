"""Study 92 (docs/92): representative moments in seed 0 (the page's own world, so the Habitat can show them with `?at=`),
chosen from the record by stated criteria, each with the colony to look at.

    python3 episodes.py [--burn MINUTES] [--until MINUTES]
"""
import json
import os
import sys
import numpy as np
import pandas as pd
import analyse
from s92 import runs_of

BURN = analyse.BURN
UNTIL = int(sys.argv[sys.argv.index('--until') + 1]) if '--until' in sys.argv else 16 * 60


def main():
    r = analyse.process(os.path.join(analyse.HERE, 'runs', 's92_ahab12_s0.json.gz'))
    c = r['cnt']
    M = r['mats']
    lo, hi = BURN + 30, min(UNTIL, r['minutes'] - 30)
    roll = c.rolling(15, center=True, min_periods=1).mean()
    win = roll.loc[lo:hi]
    out = {}
    # Stable activity: the most residents awake over 15 min, with few starving (its starving share at or under the median).
    med = (win['starving'] / win['alive']).median()
    cand = win[(win['starving'] / win['alive']) <= med]
    awake = cand['alive'] - cand['dormant']
    m = int(awake.idxmax())
    col = int((M['one'].loc[m] - M['dormant'].loc[m]).idxmax())
    out['stable'] = {'minute': m, 'colony': col, 'why': 'most residents awake over 15 min with starving share at or below its median',
                     'alive': int(c.loc[m, 'alive']), 'awake': int(c.loc[m, 'alive'] - c.loc[m, 'dormant']), 'starving': int(c.loc[m, 'starving'])}
    # Concurrent decline: the most residents starving at once (15-min mean); the colony with most starving then.
    m = int(win['starving'].idxmax())
    col = int(M['starving'].loc[m].idxmax())
    out['decline'] = {'minute': m, 'colony': col, 'why': 'most residents starving at once (15-min mean)', 'alive': int(c.loc[m, 'alive']),
                      'starving': int(c.loc[m, 'starving']), 'colonyStarving': int(M['starving'].loc[m, col]), 'colonyAlive': int(M['one'].loc[m, col]),
                      'coloniesWithStarving': int((M['starving'].loc[m] > 0).sum())}
    # Sustained absence: the longest spell a colony stood empty (after the adjustment); its midpoint.
    best = None
    for colname in M['one'].columns:
        x = M['one'][colname].loc[BURN:r['minutes']].values == 0
        for a, b in runs_of(x):
            if best is None or b - a > best[2]:
                best = (colname, BURN + a, b - a)
    if best:
        colname, a, d = best
        out['absence'] = {'minute': int(a + d // 2), 'colony': int(colname), 'why': 'the longest spell a colony stood empty', 'emptyFrom': int(a), 'emptyMinutes': int(d)}
        # Renewal: that colony's first birth after the spell, seen 8 minutes on (its newborn standing).
        b = r['births']
        after = b[(b['colony'] == colname) & (b['t'] >= (a + d - 1) * 60)].sort_values('t')
        if len(after):
            tb = float(after['t'].iloc[0])
            mm = int(np.ceil(tb / 60)) + 8
            out['renewal'] = {'minute': mm, 'colony': int(colname), 'why': 'the first birth after the longest absence, 8 min on', 'bornAt': tb, 'alive': int(M['one'].loc[mm, colname]) if mm in M['one'].index else None}
    # Collective renewal: the 30 min with the most births after the adjustment.
    bm = np.bincount(np.ceil(r['births']['t'] / 60).astype(int), minlength=r['minutes'] + 2)
    s30 = pd.Series(bm).rolling(30).sum()
    s30 = s30.loc[lo:hi]
    m = int(s30.idxmax())
    bwin = r['births'][(r['births']['t'] > (m - 30) * 60) & (r['births']['t'] <= m * 60)]
    out['birthPulse'] = {'minute': m, 'colony': int(bwin['colony'].mode().iloc[0]) if len(bwin) else None, 'why': 'the 30 min with the most births', 'births': int(s30.loc[m])}
    for k, v in out.items():
        v['hms'] = f"{v['minute'] // 60}:{v['minute'] % 60:02d}"
    with open(os.path.join(analyse.HERE, 's92_episodes.json'), 'w') as f:
        json.dump(out, f, indent=1, default=float)
    print(json.dumps(out, indent=1, default=float))


if __name__ == '__main__':
    main()
