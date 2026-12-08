"""Study 92 (docs/92): colony histories. Absences (spells a colony stood empty): how long, whether its ground could take a
newborn meanwhile (establishment potential), and what ended them; each colony's occupancy and turnover.

    python3 colonies.py [--burn MINUTES]
"""
import glob
import json
import os
import numpy as np
import pandas as pd
import analyse
from s92 import runs_of

BURN = analyse.BURN
END = analyse.END


def main():
    paths = sorted(glob.glob(os.path.join(analyse.HERE, 'runs', 's92_ahab12_s*.json.gz')))
    R = [analyse.process(p) for p in paths]
    spells, occ = [], []
    for r in R:
        one = r['mats']['one']
        pot = r['pot']
        best = r['potBest']
        bi = r['births']
        tmax = min(r['minutes'], END)
        one = one.loc[:tmax]
        for col in one.columns:
            x = one[col].values
            idx = one.index.values
            for a, b in runs_of(x == 0):
                m0, m1 = idx[a], idx[b - 1]
                if m1 <= BURN:
                    continue
                dur = m1 - m0 + 1
                p = pot[col].loc[m0:m1]
                bb = best[col].loc[m0:m1]
                after = bi[(bi['colony'] == col) & (bi['t'] >= (m1) * 60)].sort_values('t')
                spells.append({'seed': r['seed'], 'colony': int(col), 'from': int(m0), 'minutes': int(dur), 'open': bool(b == len(x)),
                               'potOkShare': float((p > 0).mean()) if len(p) else None, 'bestRatio': float(bb.max()) if len(bb) else None,
                               'endedByBirth': bool(len(after) and after['t'].iloc[0] <= (m1 + 1) * 60 + 1)})
            post = one[col].loc[BURN:tmax]
            births = bi[(bi['colony'] == col) & (bi['t'] > BURN * 60)]
            occ.append({'seed': r['seed'], 'colony': int(col), 'occupied': float((post > 0).mean()), 'meanAlive': float(post.mean()),
                        'birthsPerHour': len(births) / ((tmax - BURN) / 60), 'starvingShare': float(r['mats']['starving'][col].loc[BURN:tmax].sum() / max(1, post.sum()))})
    S = pd.DataFrame(spells)
    O = pd.DataFrame(occ)
    long_ = S[S['minutes'] >= 30]
    out = {
        'absences': {'n': len(S), 'n30': len(long_), 'minutes': S['minutes'].describe(percentiles=[0.5, 0.9]).round(1).to_dict(),
                     'long': long_.sort_values('minutes', ascending=False).head(12).round(3).to_dict('records'),
                     'longWithPotentialShare': round(float((long_['potOkShare'] > 0).mean()), 3) if len(long_) else None},
        'occupancyByColony': O.groupby('colony')[['occupied', 'meanAlive', 'birthsPerHour', 'starvingShare']].mean().round(3).to_dict('index'),
        'occupancySpreadAcrossSeeds': O.groupby('colony')['occupied'].agg(['min', 'max']).round(3).to_dict('index'),
    }
    with open(os.path.join(analyse.HERE, 's92_colonies.json'), 'w') as f:
        json.dump(out, f, indent=1, default=float)
    print(json.dumps(out, indent=1, default=float)[:6000])


if __name__ == '__main__':
    main()
