"""Study 95 (docs/95): C1 against Study 92's baseline, the same seeds, the same definitions.

Usage: python3 c1_analyse.py [variants...]   (from research/c06; reads runs/s92_ahab12_s*.json.gz and runs/c1/)
Writes runs/c1/c1_summary.json and prints the comparison.

Windows: the arrival's adjustment (0-4 h) and the equilibrium (4-24 h; Study 92 found one regime after 4 h).
Definitions as Study 92's: starving = dormant and its fill fallen more than 0.05 over 5 minutes; beyond reach = residue
outside every colony's cells. New here: a recolonisation is a colony empty for at least 30 minutes gaining a resident;
it is sustained if the colony then stays occupied for at least 2 hours.
"""
import gzip, json, os, sys
import numpy as np

SEEDS = [0, 1, 2]
W0, W1 = 240, 1440
EMPTY_BEFORE, SUSTAINED = 30, 120


def load(path):
    with gzip.open(path) as f:
        return json.load(f)


def metrics(R):
    series = [s for s in R['series'] if s['minute'] <= W1]
    mins = np.array([s['minute'] for s in series])
    cols = sorted(int(k) for k in series[0]['alive'])
    alive = np.array([[s['alive'][str(k)] for k in cols] for s in series])  # minute x colony
    win = (mins >= W0) & (mins <= W1)
    out = {}
    living = alive.sum(axis=1)
    out['living'] = float(living[win].mean())
    out['living_adjust_end'] = float(living[mins == W0][0])
    out['living_matter'] = float(np.mean([s['pools']['bodies'] for s, w in zip(series, win) if w]))
    p24 = series[-1]['pools']
    out['beyond_reach_24h'] = p24['residue']['water'] + p24['residue']['open']
    out['colony_ground_24h'] = p24['residue']['colony'] + p24['residue']['colonyWater']
    tot0 = series[0]['pools']['total']
    out['drift_max'] = float(max(abs(s['pools']['total'] - tot0) for s in series))
    out['colonies_with_life'] = float((alive[win] > 0).sum(axis=1).mean())
    # Uptake by source over the equilibrium.
    u0 = next(s['uptake'] for s in series if s['minute'] == W0)
    u1 = series[-1]['uptake']
    du = {k: u1.get(k, 0) - u0.get(k, 0) for k in u1}
    tot = sum(du.values())
    out['uptake_per_h'] = tot / ((W1 - W0) / 60)
    out['uptake_share'] = {k: v / tot for k, v in du.items() if tot > 0}
    # Individuals, from the 10 s samples.
    S = np.array(R['samples'], dtype=object)
    t = S[:, 0].astype(float)
    colk, rid, stage, fill = S[:, 1].astype(int), S[:, 2].astype(int), S[:, 3].astype(int), S[:, 4].astype(float)
    sw = (t >= W0 * 60) & (t <= W1 * 60)
    out['fill_mean'] = float(fill[sw].mean())
    out['fill_p10_p50_p90'] = [float(x) for x in np.percentile(fill[sw], [10, 50, 90])]
    out['dormant_share'] = float((stage[sw] == 4).mean())
    # Starving: dormant and fill fallen > 0.05 over 5 min (30 samples back, same resident).
    key = colk * 100000 + rid
    order = np.lexsort((t, key))
    k2, t2, f2, st2 = key[order], t[order], fill[order], stage[order]
    starving = np.zeros(len(order), bool)
    lag = 30
    same = np.zeros(len(order), bool)
    same[lag:] = k2[lag:] == k2[:-lag]
    df = np.zeros(len(order))
    df[lag:] = f2[lag:] - f2[:-lag]
    starving = same & (df < -0.05) & (st2 == 4)
    sw2 = (t2 >= W0 * 60) & (t2 <= W1 * 60)
    out['starving_share'] = float(starving[sw2].mean())
    # Births, endings, lives.
    births = [b for b in R['births']]
    ends = {}
    for c in R['changes']:
        if c[4] == 5 and c[0] <= W1 * 60:
            ends[(c[1], c[2])] = c[0]
    bw = [b for b in births if W0 * 60 <= b[0] <= W1 * 60]
    out['births_per_h'] = len(bw) / ((W1 - W0) / 60)
    out['endings_per_h'] = sum(1 for (k, v) in ends.items() if W0 * 60 <= v <= W1 * 60) / ((W1 - W0) / 60)
    lives = [ends[(b[1], b[2])] - b[0] for b in bw if (b[1], b[2]) in ends]
    censored = sum(1 for b in bw if (b[1], b[2]) not in ends)
    out['life_median_min'] = float(np.median(lives) / 60) if lives else None
    out['life_p90_min'] = float(np.percentile(lives, 90) / 60) if lives else None
    out['lives_unfinished'] = censored
    # Seedlings that never stood: ended while forming (from 0) .
    stood = set((c[1], c[2]) for c in R['changes'] if c[3] == 0 and c[4] in (1, 4))
    out['seedling_fail_share'] = float(np.mean([(b[1], b[2]) not in stood for b in bw])) if bw else None
    ev = R['events']
    out['release_residents'] = len(set((e[1], e[3]) for e in ev if e[2] == 'release' and W0 * 60 <= e[0] <= W1 * 60))
    out['wakes_per_h'] = sum(1 for e in ev if e[2] == 'wake' and W0 * 60 <= e[0] <= W1 * 60) / ((W1 - W0) / 60)
    # Colonies: occupancy, abandonment, recolonisation.
    occ = (alive > 0)
    out['occupancy_by_colony'] = {k: float(occ[win, i].mean()) for i, k in enumerate(cols)}
    hist = {}
    for i, k in enumerate(cols):
        o = occ[win, i].mean()
        hist[k] = 'continuous' if o >= 0.95 else 'abandoned' if o <= 0.05 else 'intermittent'
    out['history'] = hist
    out['history_counts'] = {h: sum(1 for v in hist.values() if v == h) for h in ('continuous', 'intermittent', 'abandoned')}
    recol = []
    for i, k in enumerate(cols):
        o = occ[:, i]
        empty_run = 0
        m = 0
        while m < len(mins):
            if not o[m]:
                empty_run += 1
                m += 1
                continue
            if empty_run >= EMPTY_BEFORE and mins[m] >= W0:
                start = m
                while m < len(mins) and o[m]:
                    m += 1
                dur = int(mins[m - 1] - mins[start] + 1)
                peak = int(alive[start:m, i].max())
                recol.append({'colony': k, 'at': int(mins[start]), 'minutes': dur, 'censored': m >= len(mins), 'peak': peak, 'empty_before': empty_run})
                empty_run = 0
                continue
            empty_run = 0
            m += 1
    out['recolonisations'] = recol
    out['recol_count'] = len(recol)
    out['recol_sustained'] = sum(1 for r in recol if r['minutes'] >= SUSTAINED)
    out['recol_median_min'] = float(np.median([r['minutes'] for r in recol])) if recol else None
    out['recol_pairs'] = sum(1 for r in recol if r['peak'] >= 2)
    out['recol_longest_min'] = max([r['minutes'] for r in recol], default=0)
    # Lone residents (alone in their colony for at least half their sampled life) and their lives.
    lone = []
    for b in bw:
        kk = (b[1], b[2])
        if kk not in ends:
            continue
        sel = (colk == b[1]) & (rid == b[2])
        ts = t[sel]
        if not len(ts):
            continue
        ci = cols.index(b[1])
        idx = np.clip((ts // 60).astype(int), 0, len(mins) - 1)
        if (alive[idx, ci] == 1).mean() >= 0.5:
            lone.append((ends[kk] - b[0]) / 60)
    out['lone_count'] = len(lone)
    out['lone_life_median_min'] = float(np.median(lone)) if lone else None
    # Abandonments: an occupied colony becoming empty within the equilibrium.
    ab = 0
    for i in range(len(cols)):
        o = occ[:, i]
        ab += int(np.sum(o[:-1][win[1:]] & ~o[1:][win[1:]]))
    out['abandonments'] = ab
    # The store (C1).
    if R.get('c1'):
        held = np.array([sum(v['held'] for v in s['c1'].values()) for s in series[1:]])
        out['store_held_mean_eq'] = float(held[mins[1:] >= W0].mean())
        out['store_held_24h'] = float(held[-1])
        last = series[-1]['c1']
        out['store_in'] = sum(v['cumIn'] for v in last.values())
        out['store_out'] = sum(v['cumOut'] for v in last.values())
        kinds = {}
        for s in series[1:]:
            for v in s['c1'].values():
                for kk, a in v['out'].items():
                    kinds[kk] = kinds.get(kk, 0) + a
        out['store_out_by_kind'] = kinds
        out['store_uptake'] = series[-1]['uptake'].get('store', 0)
        out['store_reuse'] = out['store_uptake'] / out['store_out'] if out['store_out'] > 0 else None
        out['store_held_by_colony_24h'] = {k: last[str(k)]['held'] for k in cols}
        out['store_share_of_matter_eq'] = out['store_held_mean_eq'] / tot0
    return out


def main():
    base = os.path.join('runs')
    variants = sys.argv[1:] or ['u10', 'u25', 'u10good', 'u10trickle', 'u10cap1', 'e30u10', 'e30only']
    summary = {'baseline': {}}
    for s in SEEDS:
        summary['baseline'][s] = metrics(load(f'{base}/s92_ahab12_s{s}.json.gz'))
    for v in variants:
        summary[v] = {}
        for s in SEEDS:
            p = f'{base}/c1/c1_{v}_s{s}.json.gz'
            if os.path.exists(p):
                R = load(p)
                if R.get('done'):
                    summary[v][s] = metrics(R)
    with open(f'{base}/c1/c1_summary.json', 'w') as f:
        json.dump(summary, f, indent=1)
    rows = [('living', 'living (4-24 h)'), ('living_matter', 'living matter'), ('fill_mean', 'mean fill'), ('dormant_share', 'dormant share'),
            ('starving_share', 'starving share'), ('life_median_min', 'median life (min)'), ('births_per_h', 'births / h'), ('seedling_fail_share', 'seedlings failing'),
            ('release_residents', 'residents releasing'), ('colonies_with_life', 'colonies with life'), ('abandonments', 'abandonments'), ('recol_count', 'recolonisations'),
            ('recol_sustained', 'sustained (>= 2 h)'), ('recol_pairs', 'reaching a pair'), ('beyond_reach_24h', 'beyond reach (24 h)'), ('store_held_mean_eq', 'store held (mean)'),
            ('store_share_of_matter_eq', 'store share of matter'), ('store_reuse', 'store reuse'), ('drift_max', 'ledger drift (max)')]
    names = ['baseline'] + variants
    print('%-24s' % '' + ''.join('%13s' % n for n in names))
    for k, label in rows:
        line = '%-24s' % label
        for n in names:
            vals = [summary[n][s].get(k) for s in summary[n] if summary[n][s].get(k) is not None]
            line += '%13s' % ('%.3f' % np.mean(vals) if vals else '-')
        print(line)


if __name__ == '__main__':
    main()
