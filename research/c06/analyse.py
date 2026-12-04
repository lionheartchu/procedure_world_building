"""Study 92 (docs/92): the analysis of the collective-vitality runs (research/c06/runs/s92_ahab12_s*.json.gz).

    python3 analyse.py [--burn MINUTES]        (from this folder; writes research/c06/s92_summary.json and the figures)

Per run it builds the per-minute record (categories of research/c06/s92.py, by colony), then pools the runs for the
collective measures. Figures go to docs/images/c06-s92-*.png.
"""
import glob
import json
import os
import sys
import numpy as np
import pandas as pd
from s92 import (load, samples_frame, add_trajectory, classify, per_minute, colony_minute, changes_frame, births_frame,
                 events_frame, dormancy_episodes, lives, shift_null, threshold_events, runs_of, CATS)

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, '..', '..', 'docs', 'images')
BURN = 240
# The cross-seed analyses end at 24 h (every seed's record); seed 0's 24-48 h is read separately (its long run).
END = 1440
if '--burn' in sys.argv:
    BURN = int(sys.argv[sys.argv.index('--burn') + 1])
CACHE = os.path.join(HERE, 'runs', 'cache')
os.makedirs(CACHE, exist_ok=True)


def process(path):
    """Everything per run, cached by the run file's size and time."""
    st = os.stat(path)
    key = os.path.join(CACHE, os.path.basename(path).replace('.json.gz', f'_{st.st_size}_{int(st.st_mtime)}.pkl'))
    if os.path.exists(key):
        return pd.read_pickle(key)
    run = load(path)
    df = classify(add_trajectory(samples_frame(run), run['sampleEvery']))
    cnt, snap = per_minute(df)
    cols = [c['index'] for c in run['colonies']]
    snap = snap.assign(one=1, starving=(snap['cat'] == 'starving').astype(int), resting=(snap['cat'] == 'resting').astype(int),
                       standing=snap['cat'].isin(['standing', 'surplus']).astype(int), weakening=(snap['cat'] == 'weakening').astype(int),
                       dormant=(snap['stage'] == 4).astype(int), lowf=snap['low'].astype(int), newborn=(snap['cat'] == 'newborn').astype(int))
    mats = {w: colony_minute(snap, cols, w) for w in ['one', 'starving', 'resting', 'standing', 'weakening', 'dormant', 'lowf', 'newborn']}
    ch = changes_frame(run)
    bi = births_frame(run)
    ev = events_frame(run)
    ep = dormancy_episodes(ch, df)
    lv = lives(run, ch, bi)
    series = run['series']
    minutes = np.array([s['minute'] for s in series])
    pools = pd.DataFrame([{**{k: v for k, v in s['pools'].items() if k != 'residue'}, **{'res_' + k: v for k, v in s['pools']['residue'].items()},
                           'weathered': s['weathered'], 'weatheredSlow': s['weatheredSlow'], **{'up_' + k: v for k, v in s['uptake'].items()}} for s in series], index=minutes)
    colony_rec = np.array(run['colony'], dtype=object)  # minutes x colonies x COLUMNS
    free = pd.DataFrame([[c[4] for c in row] for row in run['colony']], index=minutes, columns=cols)
    pot = pd.DataFrame([[p[2] for p in row] for _, row in run['potentials']], index=[m for m, _ in run['potentials']], columns=cols)
    potBest = pd.DataFrame([[p[3] for p in row] for _, row in run['potentials']], index=[m for m, _ in run['potentials']], columns=cols)
    out = {'tag': run['TAG'], 'seed': run['SEED'], 'done': run['done'], 'minutes': run['minutesDone'], 'cols': cols, 'colonies': run['colonies'],
           'cnt': cnt, 'mats': mats, 'changes': ch, 'births': bi, 'events': ev, 'episodes': ep, 'lives': lv, 'pools': pools, 'free': free,
           'pot': pot, 'potBest': potBest, 'samples': df[['t', 'colony', 'id', 'key', 'stage', 'fill', 'need', 'cat', 'dfill5', 'calling']]}
    pd.to_pickle(out, key)
    del colony_rec
    return out


def rate_per_hour(times, t0, t1):
    t = np.asarray(times, dtype=float)
    return ((t >= t0) & (t < t1)).sum() / max(1e-9, (t1 - t0) / 3600)


def main():
    paths = sorted(glob.glob(os.path.join(HERE, 'runs', 's92_ahab12_s*.json.gz')))
    R = [process(p) for p in paths]
    S = {'burnMinutes': BURN, 'runs': []}
    for r in R:
        c = r['cnt']
        post = c.loc[(c.index > BURN) & (c.index <= END)]
        ch, ev, ep = r['changes'], r['events'], r['episodes']
        tpost0, tpost1 = BURN * 60, min(r['minutes'], END) * 60
        entry = {
            'seed': r['seed'], 'minutes': r['minutes'], 'done': r['done'],
            'alive': {'arrival': int(c['alive'].iloc[0]), 'postMean': round(post['alive'].mean(), 2), 'postSd': round(post['alive'].std(), 2),
                      'postMin': int(post['alive'].min()), 'postMax': int(post['alive'].max())},
            'sharesPost': (post[CATS].sum() / post['alive'].sum()).round(4).to_dict(),
            'dormantSharePost': round(post['dormant'].sum() / post['alive'].sum(), 4),
            'lowSharePost': round(post['low'].sum() / post['alive'].sum(), 4),
            'ratesPerHourPost': {
                'births': round(rate_per_hour(r['births']['t'], tpost0, tpost1), 2),
                'endings': round(rate_per_hour(ch[ch['toS'] == 'ended']['t'], tpost0, tpost1), 2),
                'dormancyEntries': round(rate_per_hour(ch[ch['toS'] == 'dormant']['t'], tpost0, tpost1), 2),
                'wakes': round(rate_per_hour(ev[ev['kind'] == 'wake']['t'], tpost0, tpost1), 2),
                'releases': round(rate_per_hour(ch[ch['toS'] == 'releasing']['t'], tpost0, tpost1), 2),
                'gifts': round(rate_per_hour(ev[ev['kind'] == 'give']['t'], tpost0, tpost1), 2),
            },
            'dormancy': {o: {'n': int(((ep['outcome'] == o) & (ep['t0'] > tpost0) & (ep['t0'] <= tpost1)).sum()), 'medianS': float(ep[(ep['outcome'] == o) & (ep['t0'] > tpost0) & (ep['t0'] <= tpost1)]['dur'].median()) if (ep['outcome'] == o).any() else None}
                         for o in ['woke', 'ended', 'open']},
        }
        S['runs'].append(entry)
    with open(os.path.join(HERE, 's92_summary.json'), 'w') as f:
        json.dump(S, f, indent=1, default=float)
    for e in S['runs']:
        print(e['seed'], e['minutes'], e['alive'], 'dormant', e['dormantSharePost'], 'low', e['lowSharePost'])
        print('   shares', e['sharesPost'])
        print('   rates', e['ratesPerHourPost'])
        print('   dormancy', e['dormancy'])
    return R, S


if __name__ == '__main__':
    main()
