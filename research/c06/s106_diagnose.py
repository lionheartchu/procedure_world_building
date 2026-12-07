"""Study 106 (C06, docs/106): what a run's ecology did, colony by colony, from a collective.mjs record (read-only).

    python3 s106_diagnose.py runs/c2/c2_nurse_s0.json.gz [more records...]

Per colony: presence over time, absences (no one living for at least ABSENT minutes), births after arrival, pioneers
(born while their colony had no one living) and how long they lived, whether anyone joined them, recolonisation (a
birth after an absence, followed by at least two living residents born since), overlapping generations (two residents
born after arrival living at once), the tissue's gathering episodes (C2: its store's rises and its giving), and where
the world's matter lies by pool.
"""
import gzip
import json
import sys

ABSENT = 30  # minutes with no one living, to count as an absence


def load(path):
    return json.load(gzip.open(path))


def lives_of(d):
    """Every resident's life: (colony, id) -> {born, ended, pioneer}. Arrival residents are born at -1."""
    L = {}
    for row in d['arrival']:
        c, rid, stage = row[0], row[1], row[2]
        L[(c, rid)] = {'born': -1.0, 'ended': 0.0 if stage == 5 else None, 'arrival': True}
    for t, c, rid, *_ in d['births']:
        L[(c, rid)] = {'born': t / 60, 'ended': None, 'arrival': False}
    for t, c, rid, fr, to, *_ in d['changes']:
        if to == 5 and (c, rid) in L and L[(c, rid)]['ended'] is None:
            L[(c, rid)]['ended'] = t / 60
    return L


def colony_story(d, k, L, end):
    alive = [s['alive'].get(str(k), 0) for s in d['series']]
    absences = []
    a0 = None
    for m, a in enumerate(alive):
        if a == 0 and a0 is None:
            a0 = m
        if a > 0 and a0 is not None:
            if m - a0 >= ABSENT:
                absences.append((a0, m))
            a0 = None
    if a0 is not None and end - a0 >= ABSENT:
        absences.append((a0, None))
    mine = {rid: v for (c, rid), v in L.items() if c == k}
    born = sorted((v['born'], rid) for rid, v in mine.items() if not v['arrival'])
    # Pioneers: born while no one of the colony was living (alive at the minute before was 0).
    pioneers = []
    for b, rid in born:
        m = max(0, int(b) - 1)
        if alive[m] == 0:
            v = mine[rid]
            life = (v['ended'] if v['ended'] is not None else end) - b
            joined = any(o['born'] > b and o['born'] < (v['ended'] if v['ended'] is not None else end) for orid, o in mine.items() if orid != rid and not o['arrival'])
            pioneers.append({'t': round(b), 'id': rid, 'lived': round(life), 'ended': v['ended'] is not None, 'joined': joined})
    # Overlapping generations: two residents born after arrival living at once (minutes of such overlap).
    overlap = 0
    for m in range(end + 1):
        n = sum(1 for v in mine.values() if not v['arrival'] and v['born'] <= m and (v['ended'] is None or v['ended'] > m))
        if n >= 2:
            overlap += 1
    # Recolonisation: after an absence, at least two residents born since living at once.
    recol = []
    for a, b in absences:
        if b is None:
            continue
        ok = None
        for m in range(b, end + 1):
            n = sum(1 for v in mine.values() if not v['arrival'] and v['born'] >= a and v['born'] <= m and (v['ended'] is None or v['ended'] > m))
            if n >= 2:
                ok = m
                break
        recol.append((a, b, ok))
    # The tissue (C2), if any: gathering episodes (store rising), giving by kind.
    tissue = None
    if d['series'][0].get('c2'):
        c2 = [s['c2'][str(k)] for s in d['series']]
        gave = {}
        for s in c2:
            for kind, v in (s.get('out') or {}).items():
                gave[kind] = gave.get(kind, 0) + v
        rises = 0
        rising = False
        for m in range(1, len(c2)):
            up = c2[m]['in'] > 1e-6
            if up and not rising:
                rises += 1
            rising = up or (rising and c2[m]['held'] > c2[m - 1]['held'] - 1e-9 and m - 1 > 0)
        tissue = {'cumIn': round(c2[-1]['cumIn'], 4), 'held': round(c2[-1]['held'], 4), 'gave': {k2: round(v, 4) for k2, v in gave.items()}, 'band0': round(c2[0]['band'], 4), 'bandEnd': round(c2[-1]['band'], 4)}
    return {
        'colony': k,
        'alive0': alive[0], 'aliveEnd': alive[-1], 'aliveMean': round(sum(alive) / len(alive), 2),
        'absentMinutes': sum(1 for a in alive if a == 0),
        'absences': absences, 'births': len(born), 'pioneers': pioneers, 'overlapMinutes': overlap, 'recolonised': recol,
        'tissue': tissue,
    }


def main(paths):
    for path in paths:
        d = load(path)
        end = d['series'][-1]['minute']
        L = lives_of(d)
        print(f"== {d['TAG']}  {end / 60:.0f} h  c2={(d.get('c2') or {}).get('name')}  births={len(d['births'])}")
        for c in d['colonies']:
            s = colony_story(d, c['index'], L, end)
            p = s['pioneers']
            print(f"  colony {s['colony']:2d}: alive {s['alive0']}→{s['aliveEnd']} (mean {s['aliveMean']}), absent {s['absentMinutes']} min, births {s['births']}, overlap {s['overlapMinutes']} min"
                  + (f", pioneers {len(p)} (lived {[q['lived'] for q in p]} min, joined {sum(q['joined'] for q in p)})" if p else '')
                  + (f", recolonised {[(a, b, ok) for a, b, ok in s['recolonised']]}" if s['recolonised'] else '')
                  + (f"\n             tissue in {s['tissue']['cumIn']} held {s['tissue']['held']} gave {s['tissue']['gave']} band {s['tissue']['band0']}→{s['tissue']['bandEnd']}" if s['tissue'] else ''))


if __name__ == '__main__':
    main(sys.argv[1:])
