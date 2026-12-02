import json, glob, os, numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
runs = {}
for f in sorted(glob.glob('rn_*_s*.json')):
    d = json.load(open(f)); runs[(d['MODE'], d['SEED'])] = d
CP = [40, 120, 240, 480]
ACTIVE = ('holding', 'forming', 'receding', 'releasing')
def summary(d):
    S = d['series']; res = d['residents']
    born = [r for r in res if (r.get('born') or 0) > 0 and not r.get('before')]
    out = {}
    for m in CP:
        if m >= len(S): continue
        s = S[m]; t = m * 60
        act = sum(s['st'].get(k, 0) for k in ACTIVE); dor = s['st'].get('dormant', 0)
        b = [r for r in born if r['born'] <= t]; e = [r for r in res if r.get('ended') is not None and 0 < r['ended'] <= t]
        g = s['ledger']; cp = d['checkpoints'].get(str(m), {})
        out[m] = dict(active=act, dormant=dor, births=len(b), deaths=len(e), maxgen=max([r['gen'] for r in b], default=0),
                      bodies=g['bodies'], residual=g['residual'], contours=g['contours'], flight=g['flight'], lost=g['lost'], transit=g['transit'], total=g['total'],
                      accessible=cp.get('accessible'), nearAny=cp.get('nearAny'), collective=s['collective'], drops=s['drops'], regains=s['regains'])
    # newborn viability (after arrival)
    formed = [r.get('formed') for r in born if r.get('formed') is not None]
    life = [((r['ended'] if r.get('ended') is not None else len(S) * 60) - r['born']) / 60 for r in born]
    out['newborns'] = dict(n=len(born), formed_median=float(np.median(formed)) if formed else None, formed_below_dormancy=sum(1 for f in formed if f < 0.4), releases=sum(r.get('releases', 0) for r in born), woke=sum(r.get('woke', 0) for r in born), life_median_min=float(np.median(life)) if life else None, gens={g: sum(1 for r in born if r['gen'] == g) for g in sorted({r['gen'] for r in born})})
    # per colony: births, max gen, alive at 4 h / 8 h, last alive, recolonisation (births after a gap with none alive)
    cols = {}
    for c in d['colonies']:
        k = c['index']; alive = [s['alive'].get(str(k), s['alive'].get(k, 0)) for s in S]
        bs = [r for r in born if r['colony'] == k]
        last = max([i for i, a in enumerate(alive) if a > 0], default=None)
        gaps = 0; was0 = False
        for i, a in enumerate(alive):
            if a == 0: was0 = True
            elif was0: gaps += 1; was0 = False
        cols[k] = dict(births=len(bs), maxgen=max([r['gen'] for r in bs], default=0), alive4h=alive[min(240, len(alive) - 1)], alive8h=alive[-1], lastAliveMin=last, recolonised=gaps)
    out['colonies'] = cols
    return out
SUM = {k: summary(d) for k, d in runs.items()}
json.dump({f'{m}_s{s}': v for (m, s), v in SUM.items()}, open('summary.json', 'w'), default=str, indent=1)
# print compact table
for (m, s), v in sorted(SUM.items()):
    print(f'== {m} seed {s}: newborns {v["newborns"]}')
    for t in CP:
        if t in v: x = v[t]; print(f'   {t:3d} min: active {x["active"]:2d} dormant {x["dormant"]:2d} births {x["births"]:3d} deaths {x["deaths"]:3d} maxgen {x["maxgen"]} | bodies {x["bodies"]:.2f} residual {x["residual"]:.2f} contours {x["contours"]:.2f} total {x["total"]:.4f} | accessible {x["accessible"]} nearAny {x["nearAny"]} | coll {x["collective"]} drops {x["drops"]} regains {x["regains"]}')
    alive8 = sum(1 for c in v['colonies'].values() if c['alive8h'] > 0); rec = sum(c['recolonised'] for c in v['colonies'].values())
    print(f'   colonies alive at 8 h: {alive8}/13; recolonisation events: {rec}')
# figure: alive (active+dormant) and births over time, three modes, three seeds
fig, ax = plt.subplots(1, 3, figsize=(18, 5), dpi=100)
colors = {'base': '#8888aa', 'renew': '#d0b08a', 'renewW': '#9ac0b8', 'seed': '#d0702c', 'seedW': '#1c8d7a'}
for (m, s), d in runs.items():
    S = d['series']; mins = [x['minute'] for x in S]
    act = [sum(x['st'].get(k, 0) for k in ACTIVE) for x in S]; alive = [sum(x['alive'].values()) for x in S]
    ax[0].plot(mins, alive, color=colors[m], lw=1.6 if s == 0 else 0.8, alpha=0.9 if s == 0 else 0.6, label=f'{m}' if s == 0 else None)
    ax[1].plot(mins, act, color=colors[m], lw=1.6 if s == 0 else 0.8, alpha=0.9 if s == 0 else 0.6)
    born = sorted(r['born'] / 60 for r in d['residents'] if (r.get('born') or 0) > 0 and not r.get('before'))
    ax[2].step(born, range(1, len(born) + 1), color=colors[m], lw=1.6 if s == 0 else 0.8, alpha=0.9 if s == 0 else 0.6, where='post')
ax[0].set_title('Residents alive (not ended)'); ax[1].set_title('Active (holding, forming, releasing)'); ax[2].set_title('Births after arrival (cumulative)')
for a in ax: a.set_xlabel('minutes after arrival'); a.axvline(240, color='#ccc', lw=0.8, ls=':')
ax[0].legend(); plt.tight_layout(); plt.savefig('fig_population.png'); plt.close()
# figure: per-colony alive over time (seed 0), base vs renew vs renewW
fig, ax = plt.subplots(3, 1, figsize=(16, 9), dpi=100, sharex=True)
for a, m in zip(ax, ['base', 'seed', 'seedW']):
    if (m, 0) not in runs: continue
    d = runs[(m, 0)]; S = d['series']; ks = [c['index'] for c in d['colonies']]
    M = np.array([[x['alive'].get(str(k), x['alive'].get(k, 0)) for x in S] for k in ks])
    a.imshow(M, aspect='auto', cmap='magma', vmin=0, vmax=4, interpolation='nearest'); a.set_yticks(range(len(ks))); a.set_yticklabels([f'colony {k}' for k in ks], fontsize=7)
    for r in d['residents']:
        if (r.get('born') or 0) > 0 and not r.get('before'): a.plot(r['born'] / 60, ks.index(r['colony']), '|', color='#7fffd4', ms=6)
    a.set_title(f'{m} (seed 0): residents alive per colony (colour, 0–4) and births (ticks)', fontsize=10)
ax[-1].set_xlabel('minutes after arrival'); plt.tight_layout(); plt.savefig('fig_colonies.png'); plt.close()
print('figs ok')
