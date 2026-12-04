"""Study 92 (docs/92): individual vitality. What a dormancy is (how it begins and ends, what brings a resident back),
which present variables tell a resident that will end soon from one that will not, and how lives spend their time.

    python3 individual.py [--burn MINUTES]
"""
import glob
import json
import os
import numpy as np
import pandas as pd
import analyse
from s92 import CATS

BURN = analyse.BURN
END = analyse.END


def main():
    paths = sorted(glob.glob(os.path.join(analyse.HERE, 'runs', 's92_ahab12_s*.json.gz')))
    R = [analyse.process(p) for p in paths]
    out = {'burn': BURN}
    # 1. Dormancy: outcomes and durations; for woken ones, whether a gift reached the resident during it.
    D = []
    for r in R:
        ep = r['episodes'].copy()
        ep = ep[(ep['t0'] > BURN * 60) & (ep['t0'] <= END * 60)]
        ev = r['events']
        arr = ev[(ev['kind'] == 'arrive') & ev['resident'].notna()]
        gifts = {}
        for a in arr.itertuples(index=False):
            gifts.setdefault(f'{a.colony}:{int(a.resident)}', []).append(a.t)
        ep['gifted'] = [any(e.t0 <= t <= e.t1 for t in gifts.get(e.key, [])) for e in ep.itertuples(index=False)]
        ep['seed'] = r['seed']
        D.append(ep)
    D = pd.concat(D, ignore_index=True)
    out['dormancy'] = {
        'n': len(D), 'outcomes': D['outcome'].value_counts().to_dict(),
        'durationMinutes': {o: D[D['outcome'] == o]['dur'].div(60).describe(percentiles=[0.1, 0.5, 0.9]).round(1).to_dict() for o in ['woke', 'ended']},
        'giftedShare': {o: round(float(D[D['outcome'] == o]['gifted'].mean()), 3) for o in ['woke', 'ended']},
        'wokeWithinMinutes': {str(m): round(float(((D['outcome'] == 'woke') & (D['dur'] <= m * 60)).sum() / max(1, (D['outcome'] != 'open').sum())), 3) for m in [2, 5, 15, 60]},
    }
    # 2. Which present variables tell who ends within the next 20 minutes: dormant samples, by fill and its change.
    S = []
    for r in R:
        s = r['samples']
        s = s[(s['t'] > BURN * 60) & (s['t'] <= END * 60) & (s['stage'] == 4) & s['dfill5'].notna()].copy()
        ends = r['changes'][r['changes']['toS'] == 'ended'][['t', 'colony', 'id']]
        endT = {f'{e.colony}:{e.id}': e.t for e in ends.itertuples(index=False)}
        s['endsIn20'] = [(endT.get(k, np.inf) - t) <= 1200 for k, t in zip(s['key'], s['t'])]
        s = s[s['t'] <= min(r['minutes'], END) * 60 - 1200]
        S.append(s)
    S = pd.concat(S, ignore_index=True)
    fb = pd.cut(S['fill'], [0, 0.2, 0.3, 0.4, 0.55])
    db = pd.cut(S['dfill5'], [-1, -0.08, -0.05, 0, 0.05, 1])
    tab = S.groupby([fb, db], observed=True)['endsIn20'].agg(['mean', 'count']).reset_index()
    out['endRiskDormant'] = [{'fill': str(a), 'dfill5': str(b), 'pEndIn20': round(float(m), 3), 'n': int(n)} for a, b, m, n in tab.itertuples(index=False)]
    base = float(S['endsIn20'].mean())
    out['endRiskBase'] = round(base, 3)
    # (Calling — a need cue — as a predictor.)
    out['endRiskByCalling'] = {str(k): round(float(v), 3) for k, v in S.groupby('calling')['endsIn20'].mean().items()}
    # 3. Lives: newborns of the run that ended — how long they lived, how their time divided.
    L = []
    for r in R:
        lv = r['lives']
        lv = lv[(~lv['founder']) & lv['ended'].notna() & (lv['born'] > BURN * 60) & (lv['born'] <= END * 60)]
        s = r['samples']
        share = s.groupby(['key', 'cat'])['t'].count().unstack(fill_value=0)
        share = share.div(share.sum(axis=1), axis=0)
        for row in lv.itertuples(index=False):
            d = {'seed': r['seed'], 'key': row.key, 'lifeMin': (row.ended - row.born) / 60}
            if row.key in share.index:
                d.update({c: float(share.loc[row.key].get(c, 0)) for c in CATS})
            L.append(d)
    L = pd.DataFrame(L)
    out['lives'] = {'n': len(L), 'lifeMinutes': L['lifeMin'].describe(percentiles=[0.1, 0.5, 0.9]).round(1).to_dict(),
                    'meanShareOfLife': L[CATS].mean().round(3).to_dict()}
    # 4. Founders vs newborns: what share of standing (awake) residents are newborns of the run, over time.
    with open(os.path.join(analyse.HERE, 's92_individual.json'), 'w') as f:
        json.dump(out, f, indent=1, default=float)
    print(json.dumps(out, indent=1, default=float))


if __name__ == '__main__':
    main()
