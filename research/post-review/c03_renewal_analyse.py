# C03 (doc 77): analysis of renewal.mjs's runs (c03_<mode>_s<seed>.json in DIR). Prints the tables doc 77 reports and
# writes its figures to FIG. Colony histories are read from the runs, not assigned: a colony is
#   persistent    alive throughout (never without a resident after arrival)
#   recolonized   without residents at some point, then founded again from what lay on its ground
#   abandoned     without residents, and never founded again
# Also checks renewal.mjs against doc 76's reference (doc76_reference.json): v2 / v2w / base must match seed / seedW /
# base exactly, minute by minute, over doc 76's 8 hours.
#
#   DIR=<runs> FIG=<figure folder> python3 c03_renewal_analyse.py
import json, glob, os, sys
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

DIR = os.environ.get('DIR', '.')
FIG = os.environ.get('FIG', DIR)
HERE = os.path.dirname(os.path.abspath(__file__))
runs = {}
for f in sorted(glob.glob(os.path.join(DIR, 'c03_*_s*.json'))):
    d = json.load(open(f))
    tag = os.path.basename(f)[4:-5]
    runs[tag] = d
mode_of = lambda tag: tag.rsplit('_s', 1)[0]
seed_of = lambda tag: int(tag.rsplit('_s', 1)[1])
print('runs:', ', '.join(f"{t} ({runs[t]['MIN']} min)" for t in runs))

# --- 1. doc 76 reproduced ------------------------------------------------------------------------------------------
ref = json.load(open(os.path.join(HERE, 'doc76_reference.json')))['runs']
ALIAS = {'v2': 'seed', 'v2w': 'seedW', 'base': 'base'}
print('\n== doc 76 reproduced (minute by minute, 0-480) ==')
for tag, d in runs.items():
    m = mode_of(tag)
    if m not in ALIAS: continue
    key = f"{ALIAS[m]}_s{seed_of(tag)}"
    if key not in ref: continue
    R, S = ref[key], d['series']
    n = min(len(R['alive']), len(S))
    diff = 0
    for i in range(n):
        s = S[i]
        if sum(s['alive'].values()) != R['alive'][i] or s['collective'] != R['collective'][i]: diff += 1; continue
        if any(s['ledger'][k] != R['ledger'][k][i] for k in ('bodies', 'residual', 'contours', 'total')): diff += 1
    born = sorted(r['born'] for r in d['residents'] if (r.get('born') or 0) > 0 and not r.get('before') and r['born'] <= 480 * 60)
    print(f"{tag:10s} vs doc 76 {key:9s}: {n} minutes, {diff} differing; births {len(born)} vs {len(R['births'])}, identical: {born == R['births']}")

# --- 2. per run ------------------------------------------------------------------------------------------------------
ACTIVE = ('holding', 'forming', 'receding', 'releasing')
def alive_at(S, m): return sum(S[m]['alive'].values()) if m < len(S) else None
def summary(tag, d):
    S, res = d['series'], d['residents']
    end = len(S) - 1
    born = [r for r in res if (r.get('born') or 0) > 0 and not r.get('before')]
    totals = [s['ledger']['total'] for s in S]
    gens = [r.get('genT', r['gen']) for r in born]
    alive_end = [r for r in born if r.get('ended') is None]
    later_rel = [r for r in born if r.get('releases')]
    out = dict(
        alive={m: alive_at(S, m) for m in (0, 40, 120, 240, 480, 720, 960, 1440) if m <= end},
        active_end=sum(S[end]['st'].get(k, 0) for k in ACTIVE), dormant_end=S[end]['st'].get('dormant', 0),
        births=len(born), births_per_h_after4h=len([r for r in born if r['born'] > 240 * 60]) / max(1e-9, (end - 240) / 60) if end > 240 else None,
        seedlings_failed=sum(1 for r in born if r.get('failed') is not None),
        formed_median=float(np.median([r['formed'] for r in born if r.get('formed') is not None])) if born else None,
        max_gen_doc76=max([r['gen'] for r in born], default=0), max_genT=max(gens, default=0),
        genT_alive_end=sorted(r.get('genT', 0) for r in alive_end),
        from_other_median=float(np.median([r['fromOther'] for r in born if r.get('fromOther') is not None])) if born else None,
        from_other_any=sum(1 for r in born if (r.get('fromOther') or 0) > 0.05),
        later_releasers=len(later_rel), later_release_matter=round(sum(r.get('relMatter', 0) for r in later_rel), 4),
        later_givers_B=sum(1 for r in born if r.get('gave')), later_gave_B=round(sum(r.get('gave', 0) for r in born), 4),
        later_received_B=sum(1 for r in born if r.get('supportIn')), later_imported_A=sum(1 for r in born if r.get('imported')),
        films={('renewed' if k == 'later' else 'arrival' if k == 'founders' else k): v for k, v in d['films'].items()},
        films_by_generation=('founders' in d['films']),
        total_range=(min(totals), max(totals)), weathered_end=S[end]['weathered'], contours_end=S[end]['ledger']['contours'],
        bodies_end=S[end]['ledger']['bodies'], residual_end=S[end]['ledger']['residual'], lost_end=S[end]['ledger']['lost'],
        collective={m: S[m]['collective'] for m in (40, 240, 480, 960) if m <= end}, drops=S[end]['drops'], regains=S[end]['regains'],
    )
    return out
SUM = {t: summary(t, d) for t, d in runs.items()}
print('\n== population, lineage, exchange ==')
for t, s in SUM.items():
    print(f"{t:10s} alive {s['alive']}  births {s['births']} (failed seedlings {s['seedlings_failed']}, formed fill median {s['formed_median']})")
    print(f"{'':10s} max generation: doc 76 count {s['max_gen_doc76']}, by body origin {s['max_genT']}; generations alive at end {s['genT_alive_end']}")
    print(f"{'':10s} later generations: {s['later_releasers']} released ({s['later_release_matter']}); B gave {s['later_givers_B']} ({s['later_gave_B']}), received {s['later_received_B']}; A imported {s['later_imported_A']}; bodies partly from another colony {s['from_other_any']}")
    print(f"{'':10s} films {json.dumps(s['films'])}")
    print(f"{'':10s} ledger total {s['total_range']}  weathered {s['weathered_end']}  contours {s['contours_end']}  bodies {s['bodies_end']}  residual {s['residual_end']}  lost {s['lost_end']}  collective {s['collective']} drops/regains {s['drops']}/{s['regains']}")

# --- 3. colony histories -------------------------------------------------------------------------------------------
def colony_table(d):
    idx = {c: i for i, c in enumerate(d['COLUMNS'])}
    C, cols, res = d['colony'], d['colonies'], d['residents']
    # (One horizon for every run, so histories compare: HORIZON minutes, 16 h unless set.)
    end = min(len(C) - 1, int(os.environ.get('HORIZON', 960)))
    res = [r for r in res if (r.get('born') or 0) <= end * 60]
    owner = np.array(d['tiles']['owner']); drops = np.array(d['tiles']['drops']); regains = np.array(d['tiles']['regains'])
    rows = []
    for k, c in enumerate(cols):
        a = np.array([C[m][k][idx['alive']] for m in range(end + 1)])
        ext = int(sum(1 for m in range(1, end + 1) if a[m - 1] > 0 and a[m] == 0))
        rec = int(sum(1 for m in range(1, end + 1) if a[m - 1] == 0 and a[m] > 0))
        cls = 'persistent' if a.min() > 0 else 'recolonized' if rec >= 1 else 'abandoned'
        born = [r for r in res if r['colony'] == c['index'] and (r.get('born') or 0) > 0 and not r.get('before')]
        col = lambda name: np.array([C[m][k][idx[name]] for m in range(end + 1)], dtype=float)
        free, locked, lain, tmean, coll = col('free'), col('locked'), col('lain'), col('tileMean'), col('collective')
        mine = owner == k
        shown = {m: d['checkpoints'][str(m)]['shown']['per'][k] for m in (0, 40, 120, 240, 480, 960) if m <= end and str(m) in d['checkpoints'] and 'shown' in d['checkpoints'][str(m)]}
        rows.append(dict(index=c['index'], cls=cls, extinctions=ext, recolonized=rec, alive_end=int(a[-1]), alive_mean=float(a.mean()), alive_share=float((a > 0).mean()),
                         last_alive=int(np.nonzero(a)[0].max()) if a.max() > 0 else None,
                         births=len(born), max_genT=max([r.get('genT', r['gen']) for r in born], default=0),
                         free_mean=float(free.mean()), locked_mean=float(locked.mean()), free_end=float(free[-1]), locked_end=float(locked[-1]),
                         lain_end=float(lain[-1]), lain_cv=float(lain[60:].std() / max(1e-9, lain[60:].mean())), tile_mean_end=float(tmean[-1]),
                         collective_end=int(coll[-1]), collective_mean=float(coll.mean()), tile_drops=int(drops[mine].sum()), tile_regains=int(regains[mine].sum()), shown=shown))
    return rows
print('\n== colony histories (from the runs) ==')
COL = {t: colony_table(d) for t, d in runs.items() if d['MIN'] >= 480}
for t, rows in COL.items():
    groups = {}
    for r in rows: groups.setdefault(r['cls'], []).append(r['index'])
    print(f"{t:10s} " + '  '.join(f"{k}: {v}" for k, v in sorted(groups.items())))
def by_class(mode):
    out = {}
    for t, rows in COL.items():
        if mode_of(t) != mode: continue
        for r in rows: out.setdefault(r['cls'], []).append(r)
    return out
print('\n== by history (mean over colonies and seeds; to 16 h (HORIZON), at its end unless marked) ==')
for mode in ('base', 'v2w', 'v2wf'):
    G = by_class(mode)
    for cls in ('persistent', 'recolonized', 'abandoned'):
        rs = G.get(cls, [])
        if not rs: continue
        mean = lambda key: float(np.mean([r[key] for r in rs]))
        def sh(m, key):
            v = [r['shown'][m][key] for r in rs if m in r['shown']]
            return float(np.mean(v)) if v else float('nan')
        print(f"{mode:5s} {cls:11s} n={len(rs):2d} alive {mean('alive_mean'):.2f} births {mean('births'):.1f} gen {mean('max_genT'):.1f} | free {mean('free_mean'):.3f} locked {mean('locked_mean'):.3f} (end {mean('free_end'):.3f}/{mean('locked_end'):.3f}) | lain {mean('lain_end'):.0f} cv {mean('lain_cv'):.2f} tile {mean('tile_mean_end'):.3f} collective {mean('collective_end'):.1f} drops/regains {mean('tile_drops'):.1f}/{mean('tile_regains'):.1f} | bodies shown 4h {sh(240, 'n'):.1f} 8h {sh(480, 'n'):.1f} 16h {sh(960, 'n'):.1f} tallest 8h {sh(480, 'tallest'):.2f}")

json.dump({'runs': SUM, 'colonies': COL}, open(os.path.join(FIG, 'c03_summary.json'), 'w'), default=float)

# --- 4. figures ------------------------------------------------------------------------------------------------------
os.makedirs(FIG, exist_ok=True)
COLOR = {'base': '#8C86B8', 'v2w': '#4D3F8F', 'v2wf': '#C77DA0', 'v2': '#9FB8D8'}
LABEL = {'base': 'ahab9 (no renewal)', 'v2w': 'V2W (ahab11)', 'v2wf': 'V2W, seedlings gather to full', 'v2': 'V2 (no weathering)'}
fig, ax = plt.subplots(figsize=(9, 3.6), dpi=150)
for mode in ('base', 'v2', 'v2w', 'v2wf'):
    ts = [t for t in runs if mode_of(t) == mode]
    if not ts: continue
    L = min(len(runs[t]['series']) for t in ts)
    A = np.array([[alive_at(runs[t]['series'], m) for m in range(L)] for t in ts])
    h = np.arange(L) / 60
    ax.fill_between(h, A.min(0), A.max(0), color=COLOR[mode], alpha=0.18, lw=0)
    ax.plot(h, A.mean(0), color=COLOR[mode], lw=1.6, label=f"{LABEL[mode]} ({len(ts)} seeds)")
ax.set_xlabel('hours after arrival'); ax.set_ylabel('residents alive'); ax.set_ylim(0, None); ax.grid(alpha=0.25); ax.legend(frameon=False, fontsize=8)
ax.set_title('Residents alive: mean and range over seeds', fontsize=10)
fig.tight_layout(); fig.savefig(os.path.join(FIG, 'c03-ahab11-population.png')); plt.close(fig)

for mode in ('base', 'v2w', 'v2wf'):
    t = f'{mode}_s0'
    if t not in runs: continue
    d = runs[t]; idx = {c: i for i, c in enumerate(d['COLUMNS'])}
    C = d['colony']; cols = d['colonies']
    A = np.array([[C[m][k][idx['alive']] for m in range(len(C))] for k in range(len(cols))])
    fig, ax = plt.subplots(figsize=(9, 3.4), dpi=150)
    ax.imshow(A, aspect='auto', cmap='magma_r', vmin=0, vmax=4, interpolation='nearest', extent=(0, len(C) / 60, len(cols) - 0.5, -0.5))
    for r in d['residents']:
        if (r.get('born') or 0) > 0 and not r.get('before'):
            k = [c['index'] for c in cols].index(r['colony'])
            ax.plot([r['born'] / 3600] * 2, [k - 0.45, k + 0.45], color='#2FA8A0', lw=0.6)
    ax.set_yticks(range(len(cols))); ax.set_yticklabels([f"colony {c['index']}" for c in cols], fontsize=6)
    ax.set_xlabel('hours after arrival', fontsize=8); ax.set_title(f'{LABEL[mode]}, seed 0: residents alive per colony (shade, 0 to 4) and births (ticks)', fontsize=9)
    fig.tight_layout(); fig.savefig(os.path.join(FIG, f'c03-ahab11-colonies-{mode}.png')); plt.close(fig)

fig, axs = plt.subplots(1, 6, figsize=(15, 3), dpi=150)
CLS = ('persistent', 'recolonized', 'abandoned')
PANELS = (('free_mean', 'free residue on its ground\n(matter, mean)'), ('locked_mean', 'locked in contours\n(matter, mean)'), ('lain_end', 'record at the end\n(matter-s)'),
          ('lain_cv', 'record variation\n(cv after 1 h)'), ('tile_drops', 'collective tiles receding\n(times, per colony)'), ('shown8', 'formation bodies\nshown at 8 h'))
for i, (key, name) in enumerate(PANELS):
    for j, mode in enumerate(('v2w', 'v2wf')):
        G = by_class(mode)
        get = (lambda r: r['shown'].get(480, {}).get('n', 0)) if key == 'shown8' else (lambda r, key=key: r[key])
        vals = [np.mean([get(r) for r in G.get(c, [])]) if G.get(c) else 0 for c in CLS]
        axs[i].bar(np.arange(3) + (j - 0.5) * 0.38, vals, 0.36, color=COLOR[mode], label=LABEL[mode] if i == 0 else None)
    axs[i].set_xticks(range(3)); axs[i].set_xticklabels(CLS, fontsize=7); axs[i].set_title(name, fontsize=8); axs[i].tick_params(labelsize=7)
axs[0].legend(frameon=False, fontsize=6)
fig.tight_layout(); fig.savefig(os.path.join(FIG, 'c03-ahab11-histories.png')); plt.close(fig)
print('\nfigures in', FIG)
