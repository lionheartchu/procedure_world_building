"""Study 95 (docs/95): C1's ecological episodes, in sequence.

Usage: python3 c1_episodes.py RUN [colony]    RUN: runs/c1/c1_<variant>_s<seed>.json.gz or runs/s92_ahab12_s<seed>.json.gz
For each recolonisation (a colony empty for at least 30 min gaining a resident, after 4 h): what its store held, what
it released (seed / lone / rescue), each resident's birth, standing, fill and end. Then the lives of lone residents (the
only living resident of their colony for at least half their life) against everyone's.
"""
import gzip, json, sys
import numpy as np

W0 = 240


def hm(sec):
    m = int(sec // 60)
    return f'{m // 60}:{m % 60:02d}'


def main():
    R = json.load(gzip.open(sys.argv[1]))
    only = int(sys.argv[2]) if len(sys.argv) > 2 else None
    series = R['series']
    mins = np.array([s['minute'] for s in series])
    cols = sorted(int(k) for k in series[0]['alive'])
    alive = np.array([[s['alive'][str(k)] for k in cols] for s in series])
    births = R['births']
    changes = R['changes']
    S = np.array(R['samples'], dtype=object)
    st = S[:, 0].astype(float)
    sc, sid, sstage, sfill = S[:, 1].astype(int), S[:, 2].astype(int), S[:, 3].astype(int), S[:, 4].astype(float)
    ends = {(c[1], c[2]): c[0] for c in changes if c[4] == 5}
    stood = {(c[1], c[2]): c[0] for c in changes if c[3] == 0 and c[4] in (1, 4)}
    # (The store's record: C1's, or C2's, Study 96.)
    KEY = 'c1' if R.get('c1') else 'c2' if R.get('c2') else None
    has_c1 = KEY is not None
    out = []
    for i, k in enumerate(cols):
        if only is not None and k != only:
            continue
        o = alive[:, i] > 0
        run = 0
        m = 0
        while m < len(mins):
            if not o[m]:
                run += 1
                m += 1
                continue
            if run >= 30 and mins[m] >= W0:
                start = m
                while m < len(mins) and o[m]:
                    m += 1
                t0, t1 = mins[start] * 60, mins[m - 1] * 60
                ep = {'colony': k, 'empty_minutes': run, 'from': int(mins[start]), 'to': int(mins[m - 1]), 'peak': int(alive[start:m, i].max())}
                if has_c1:
                    held_at_start = series[start - 1][KEY][str(k)]['held'] if start > 0 else 0
                    rel = {}
                    for s in series[max(0, start - run):m]:
                        for kk, a in s[KEY][str(k)]['out'].items():
                            rel[kk] = rel.get(kk, 0) + a
                    ep['store_when_empty_ended'] = round(held_at_start, 4)
                    ep['store_at_empty_start'] = round(series[max(0, start - run) - 1][KEY][str(k)]['held'], 4) if start - run > 0 else 0
                    ep['released'] = {kk: round(v, 4) for kk, v in rel.items()}
                    ep['store_after'] = round(series[m - 1][KEY][str(k)]['held'], 4)
                res = []
                for b in births:
                    if b[1] == k and t0 - 60 <= b[0] <= t1:
                        key = (b[1], b[2])
                        sel = (sc == k) & (sid == b[2])
                        f = sfill[sel]
                        res.append({'id': b[2], 'born': hm(b[0]), 'need': b[3], 'stood': hm(stood[key]) if key in stood else None,
                                    'ended': hm(ends[key]) if key in ends else None, 'life_min': round((ends.get(key, t1) - b[0]) / 60, 1),
                                    'fill_max': round(float(f.max()), 3) if len(f) else None, 'dead_ground_share': b[6]})
                ep['residents'] = res
                out.append(ep)
                run = 0
                continue
            run = 0
            m += 1
    for ep in out:
        print(json.dumps(ep))
    # Lone residents: alone in their colony for at least half the samples of their life.
    lone_life, all_life = [], []
    for b in births:
        if b[0] < W0 * 60:
            continue
        key = (b[1], b[2])
        if key not in ends:
            continue
        life = (ends[key] - b[0]) / 60
        all_life.append(life)
        sel = (sc == b[1]) & (sid == b[2])
        ts = st[sel]
        if len(ts) == 0:
            continue
        ci = cols.index(b[1])
        idx = np.clip((ts // 60).astype(int), 0, len(mins) - 1)
        if (alive[idx, ci] == 1).mean() >= 0.5:
            lone_life.append(life)
    print(json.dumps({'lone_residents': len(lone_life), 'lone_life_median_min': round(float(np.median(lone_life)), 1) if lone_life else None,
                      'all_life_median_min': round(float(np.median(all_life)), 1) if all_life else None}))


if __name__ == '__main__':
    main()
