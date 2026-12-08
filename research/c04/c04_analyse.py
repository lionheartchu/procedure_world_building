# C04 (doc 78): analysis of weathering.mjs's runs (c04_<mode>_s<seed>.json in DIR). Prints the tables doc 78 reports,
# writes its figures to FIG and a digest (c04_digest.json, beside this script). Colony histories are read from the runs,
# as in C03 (doc 77):
#   persistent    never without a resident after arrival
#   recolonized   without residents at some point, then founded again from what lay on its ground
#   abandoned     without residents, and never founded again
# With C03DIR (C03's c03_v2w_s<seed>.json), W0 is checked against C03's ahab11 runs minute by minute.
#
#   DIR=<runs> FIG=<figure folder> [C03DIR=<C03 runs>] python3 c04_analyse.py
import json, glob, os
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

DIR = os.environ.get('DIR', '.')
FIG = os.environ.get('FIG', DIR)
C03DIR = os.environ.get('C03DIR')
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(FIG, exist_ok=True)

runs = {}
for f in sorted(glob.glob(os.path.join(DIR, 'c04_*_s*.json'))):
    d = json.load(open(f))
    runs[d['TAG']] = d
mode_of = lambda tag: tag.rsplit('_s', 1)[0]
seed_of = lambda tag: int(tag.rsplit('_s', 1)[1])
MODES = []
for t in runs:
    if mode_of(t) not in MODES: MODES.append(mode_of(t))
ORDER = ['w0', 'w2l', 'w2m', 'w2s', 'w1l', 'w1f']
MODES = [m for m in ORDER if m in MODES] + [m for m in MODES if m not in ORDER]
NAME = {
    'w0': 'W0 · ahab11 (remnant kept)',
    'w2l': 'W2 · remnant at 32 L (21 h)',
    'w2m': 'W2 · remnant at 8 L (5.3 h)',
    'w2s': 'W2 · remnant at 2 L (80 min)',
    'w1l': 'W1 · one pool at 1 L (40 min)',
    'w1f': 'W1 · one pool at 150 s',
}
SHORT = {'w0': 'W0 kept', 'w2l': 'W2 32 L', 'w2m': 'W2 8 L', 'w2s': 'W2 2 L', 'w1l': 'W1 1 L', 'w1f': 'W1 150 s'}
COLOR = {'w0': '#3d2f86', 'w2l': '#7a6fb8', 'w2m': '#5b7fc4', 'w2s': '#9ab8dc', 'w1l': '#e09f5a', 'w1f': '#c45b7c'}
print('runs:', ', '.join(f"{t} ({runs[t]['MIN']} min)" for t in runs))

# --- 0. W0 reproduces C03's ahab11 (v2w) ---------------------------------------------------------------------------
if C03DIR:
    print('\n== W0 against C03 v2w (minute by minute) ==')
    for t, d in runs.items():
        if mode_of(t) != 'w0': continue
        f = os.path.join(C03DIR, f"c03_v2w_s{seed_of(t)}.json")
        if not os.path.exists(f): continue
        R = json.load(open(f))['series']
        S = d['series']
        k = min(len(R), len(S))
        diff = 0
        for i in range(k):
            a, b = S[i], R[i]
            if a['alive'] != b['alive'] or a['collective'] != b['collective'] or abs(a['weathered'] - b['weathered']) > 1e-4: diff += 1; continue
            if any(abs(a['pools'][q] - b['ledger'][q]) > 1e-4 for q in ('bodies', 'residual', 'contours', 'total')): diff += 1
        print(f"{t}: {k} minutes compared, {diff} differing")

# --- 1. per run ------------------------------------------------------------------------------------------------------
def histories(d):
    """Each colony's history from its residents alive per minute, and how often it was founded again."""
    S = d['series']
    out = {}
    for c in d['colonies']:
        a = [s['alive'].get(str(c['index']), 0) for s in S]
        empty = [i for i, v in enumerate(a) if v == 0]
        if not empty:
            out[c['index']] = ('persistent', 0)
            continue
        refound = sum(1 for i in range(1, len(a)) if a[i - 1] == 0 and a[i] > 0)
        out[c['index']] = ('recolonized' if refound > 0 else 'abandoned', refound)
    return out

def corr(a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    if a.std() == 0 or b.std() == 0: return float('nan')
    return float(np.corrcoef(a, b)[0, 1])

def summary(t, d):
    S, res = d['series'], d['residents']
    end = len(S) - 1
    born = [r for r in res if (r.get('born') or 0) > 0 and not r.get('before')]
    died = [r for r in res if r.get('ended') is not None and r['ended'] > 0]
    gens = [r.get('genT', 0) for r in born if r.get('genT')]
    totals = [s['pools']['total'] for s in S]
    H = histories(d)
    kinds = [h[0] for h in H.values()]
    on = np.array(d['cellColony']) >= 0
    cp = d['checkpoints']
    # Spatial recurrence (does regrowth re-form the earlier pattern?): where newborns rose in hours 0-8 against hours
    # 16-24, counted on a 1 m grid (correlation over the cells either used); and how far each later birth was from the
    # nearest place a resident had ended in the first 8 h.
    size = d['size']
    def births_in(a, b):
        P = np.array([r['at'] for r in born if a * 3600 <= r['born'] < b * 3600 and r.get('at')], float).reshape(-1, 2)
        H2, _, _ = np.histogram2d(P[:, 0], P[:, 1], bins=int(size), range=[[-size / 2, size / 2], [-size / 2, size / 2]]) if len(P) else (np.zeros((int(size), int(size))), None, None)
        return P, H2
    Pe, He = births_in(0, 8)
    Pl, Hl = births_in(16, 24)
    used = (He + Hl) > 0
    recur = corr(He[used], Hl[used]) if used.sum() > 2 else None
    # (Every contour lying at 8 h, founders' included: the checkpoint keeps each one's place.)
    early_deaths = np.array([c[:2] for c in cp['480']['contours']], float).reshape(-1, 2) if '480' in cp else np.zeros((0, 2))
    near_dead = float(np.median([np.min(np.hypot(*(early_deaths - p).T)) for p in Pl])) if len(Pl) and len(early_deaths) else None
    lain = {int(m): np.array(cp[m]['lain'], float) for m in cp}
    # Where the residue lies against what can reach it: on a colony's ground (its radius + 1.2 m: establishment and
    # uptake), in the band a dormant resident at the edge reaches (1.6 m further), or beyond any resident's reach.
    res_, size_ = d['res'], d['size']
    cxy = (np.arange(res_) + 0.5) * size_ / res_ - size_ / 2
    X, Z = np.meshgrid(cxy, cxy)
    beyond = np.min([np.hypot(X - c['x'], Z - c['z']) - c['radius'] for c in d['colonies']], axis=0).ravel()
    def reach_split(m):
        R = np.array(cp[str(m)]['residue'], float)
        return dict(ground=float(R[beyond <= 1.2].sum()), edge=float(R[(beyond > 1.2) & (beyond <= 2.8)].sum()), unreachable=float(R[beyond > 2.8].sum()))
    reach = {m: reach_split(m) for m in (0, 480, 960, 1440, 2880) if str(m) in cp}
    # The same colonies regenerating: births per colony in hours 0-8 against 16-24 (correlation across colonies).
    cols = [c['index'] for c in d['colonies']]
    be = [sum(1 for r in born if r['colony'] == k and r['born'] < 8 * 3600) for k in cols]
    bl = [sum(1 for r in born if r['colony'] == k and 16 * 3600 <= r['born'] < 24 * 3600) for k in cols]
    col_recur = corr(be, bl)
    # Nurse-log reading against chance: later births' distance to the nearest contour lying at 8 h, against random
    # places on colony land (same seed, fixed draw).
    land = np.where((np.array(d['cellColony']) >= 0) & (np.array(d['wet']) == 0))[0]
    rng = np.random.default_rng(1)
    pick = rng.choice(land, size=min(400, len(land)), replace=False) if len(land) else np.array([], int)
    rand_pts = np.stack([X.ravel()[pick], Z.ravel()[pick]], 1) if len(pick) else np.zeros((0, 2))
    E = np.array([c[:2] for c in cp['480']['contours']], float).reshape(-1, 2) if '480' in cp else np.zeros((0, 2))
    near = lambda pts: float(np.median([np.min(np.hypot(*(E - p).T)) for p in pts])) if len(pts) and len(E) else None
    nurse = (near(Pl), near(rand_pts))
    resident_minutes = sum(sum(s_['alive'].values()) for s_ in S)
    out = dict(
        recurrence=recur, late_from_early_dead=near_dead, late_births=len(Pl), reach=reach, col_recur=col_recur, nurse=nurse,
        cost=S[end]['stepS'] / max(1, resident_minutes) * 1000,
        alive={m: sum(S[m]['alive'].values()) for m in (0, 120, 240, 480, 720, 960, 1200, 1440, 2160, 2880) if m <= end},
        colonies_alive_end=sum(1 for v in S[end]['alive'].values() if v > 0),
        births=len(born), deaths=len(died), gen_max=max(gens) if gens else 0,
        lifespan_med=float(np.median([(r['ended'] - r['born']) / 60 for r in born if r.get('ended') is not None])) if born else None,
        persistent=kinds.count('persistent'), recolonized=kinds.count('recolonized'), abandoned=kinds.count('abandoned'),
        refoundings=sum(h[1] for h in H.values()),
        on_remains=float(np.mean([r.get('onRemains', 0) for r in born])) if born else 0,
        from_contour=float(np.mean([r.get('fromContour', 0) for r in born if 'fromContour' in r])) if born else 0,
        drift=max(abs(v - totals[0]) for v in totals),
        pools_end=S[end]['pools'], weathered=S[end]['weathered'], weathered_slow=S[end]['weatheredSlow'],
        collective={m: S[m]['collective'] for m in (480, 960, 1440) if m <= end}, drops=S[end]['drops'], regains=S[end]['regains'],
        record={m: float(lain[m][on].sum()) for m in lain if m in (480, 960, 1440, 2880)},
        record_8_24=corr(lain[480][on], lain[1440][on]) if 480 in lain and 1440 in lain else None,
        record_4_24=corr(lain[240][on], lain[1440][on]) if 240 in lain and 1440 in lain else None,
        shown={m: (sum(cp[str(m)]['shown']['per']) if 'shown' in cp[str(m)] else None) for m in (480, 960, 1440) if str(m) in cp},
        establishable={m: sum(1 for p in cp[str(m)]['potential'] if p['ok'] > 0) for m in (480, 960, 1440) if str(m) in cp},
        heap_end=cp[str(end)]['heapMB'] if str(end) in cp else None, residents_end=cp[str(end)]['residents'] if str(end) in cp else None,
        log_end=cp[str(end)]['logEvents'] if str(end) in cp else None,
        wall=d['wallS'], steps=S[end]['stepS'], H=H,
    )
    return out

SUM = {t: summary(t, d) for t, d in runs.items()}
by_mode = {m: [t for t in runs if mode_of(t) == m] for m in MODES}

def stat(m, f):
    v = [f(SUM[t]) for t in by_mode[m]]
    v = [x for x in v if x is not None and not (isinstance(x, float) and np.isnan(x))]
    if not v: return '–'
    lo, hi, me = min(v), max(v), float(np.mean(v))
    fmt = (lambda x: f"{x:.0f}") if all(float(x).is_integer() for x in v) else (lambda x: f"{x:.2f}")
    return fmt(lo) if lo == hi else f"{fmt(lo)}–{fmt(hi)}"

ROWS = [
    ('Alive at 8 h / 16 h / 24 h', lambda m: ' / '.join(stat(m, lambda s, k=k: s['alive'].get(k)) for k in (480, 960, 1440))),
    ('Colonies with residents at 24 h', lambda m: stat(m, lambda s: s['colonies_alive_end'])),
    ('Births / deaths (24 h)', lambda m: f"{stat(m, lambda s: s['births'])} / {stat(m, lambda s: s['deaths'])}"),
    ('Generations (most)', lambda m: stat(m, lambda s: s['gen_max'])),
    ('Newborn lifespan (median, min)', lambda m: stat(m, lambda s: s['lifespan_med'])),
    ('Persistent / recolonized / abandoned colonies', lambda m: f"{stat(m, lambda s: s['persistent'])} / {stat(m, lambda s: s['recolonized'])} / {stat(m, lambda s: s['abandoned'])}"),
    ('Refoundings (colony empty, then founded again)', lambda m: stat(m, lambda s: s['refoundings'])),
    ('Newborns: share of the residue under them from the dead', lambda m: stat(m, lambda s: s['on_remains'])),
    ('Weathered back (all / from the remnant)', lambda m: f"{stat(m, lambda s: s['weathered'])} / {stat(m, lambda s: s['weathered_slow'])}"),
    ('At 24 h: living bodies', lambda m: stat(m, lambda s: s['pools_end']['bodies'])),
    ('At 24 h: contours, labile / stable', lambda m: f"{stat(m, lambda s: s['pools_end']['contourLabile'])} / {stat(m, lambda s: s['pools_end']['contourStable'])}"),
    ('At 24 h: residue on colony land / its water', lambda m: f"{stat(m, lambda s: s['pools_end']['residue']['colony'])} / {stat(m, lambda s: s['pools_end']['residue']['colonyWater'])}"),
    ('At 24 h: residue beyond any colony (water / land)', lambda m: f"{stat(m, lambda s: s['pools_end']['residue']['water'])} / {stat(m, lambda s: s['pools_end']['residue']['open'])}"),
    ('Matter: largest drift of the world total (×10⁻⁴)', lambda m: stat(m, lambda s: round(s['drift'] * 1e4, 1))),
    ('Residue beyond any resident\'s reach, at arrival / 24 h', lambda m: f"{stat(m, lambda s: s['reach'].get(0, {}).get('unreachable'))} / {stat(m, lambda s: s['reach'].get(1440, {}).get('unreachable'))}"),
    ('Residue in the edge band (only edge residents reach it), 24 h', lambda m: stat(m, lambda s: s['reach'].get(1440, {}).get('edge'))),
    ('Record on colony ground at 8 / 16 / 24 h (matter·s, thousands)', lambda m: ' / '.join(stat(m, lambda s, k=k: s['record'].get(k, 0) / 1000) for k in (480, 960, 1440))),
    ('Record map, 8 h vs 24 h (correlation)', lambda m: stat(m, lambda s: s['record_8_24'])),
    ('Births per colony, hours 0-8 vs 16-24 (correlation across colonies)', lambda m: stat(m, lambda s: s['col_recur'])),
    ('Births, hours 0-8 vs 16-24, by place (correlation, 1 m grid)', lambda m: stat(m, lambda s: s['recurrence'])),
    ('Later births to the nearest 8 h contour, against random land (median, m)', lambda m: f"{stat(m, lambda s: s['nurse'][0])} vs {stat(m, lambda s: s['nurse'][1])}"),
    ('Stepping cost (ms of wall per resident-minute)', lambda m: stat(m, lambda s: s['cost'])),
    ('Collective tiles at 24 h; receding / regrowing', lambda m: f"{stat(m, lambda s: s['collective'].get(1440))}; {stat(m, lambda s: s['drops'])} / {stat(m, lambda s: s['regains'])}"),
    ('Formation bodies shown at 8 / 24 h', lambda m: f"{stat(m, lambda s: s['shown'].get(480))} / {stat(m, lambda s: s['shown'].get(1440))}"),
    ('Colonies where establishment could take place, 8 / 24 h', lambda m: f"{stat(m, lambda s: s['establishable'].get(480))} / {stat(m, lambda s: s['establishable'].get(1440))}"),
    ('Contour objects at 24 h; heap (MB)', lambda m: f"{stat(m, lambda s: s['residents_end'])}; {stat(m, lambda s: s['heap_end'])}"),
    ('Wall time stepping the simulation, whole run (s)', lambda m: stat(m, lambda s: s['steps'])),
]
print('\n== Comparison (range over seeds) ==')
print('| | ' + ' | '.join(NAME.get(m, m) + f" ({len(by_mode[m])})" for m in MODES) + ' |')
print('|---|' + '---|' * len(MODES))
for label, f in ROWS:
    print(f"| {label} | " + ' | '.join(f(m) for m in MODES) + ' |')

# --- 2. history: do the same places keep the same history, and do histories still differ on the ground ------------
print('\n== Histories by colony (seed: classes per colony index) ==')
CLS = {'persistent': 'P', 'recolonized': 'R', 'abandoned': 'A'}
ncol = len(next(iter(runs.values()))['colonies'])
agree = {}
for m in MODES:
    rows = []
    for t in sorted(by_mode[m], key=seed_of):
        H = SUM[t]['H']
        rows.append(''.join(CLS[H[k][0]] for k in range(ncol)))
        print(f"{m:5s} s{seed_of(t)}  {rows[-1]}")
    # Agreement with W0, same seed, colony by colony.
    if m != 'w0' and 'w0' in by_mode:
        same, tot = 0, 0
        for t in by_mode[m]:
            t0 = f"w0_s{seed_of(t)}"
            if t0 not in SUM: continue
            for k in range(ncol):
                tot += 1
                same += SUM[t]['H'][k][0] == SUM[t0]['H'][k][0]
        agree[m] = same / tot if tot else None
print('agreement with W0 (same seed, colony by colony):', {m: (round(v, 2) if v is not None else None) for m, v in agree.items()})

# By history class, at 24 h: free residue, contours (labile / stable), record, collective tiles.
print('\n== By history (24 h, mean per colony, all seeds) ==')
COLS = runs[next(iter(runs))]['COLUMNS']
ix = {c: i for i, c in enumerate(COLS)}
print('| | ' + ' | '.join(NAME.get(m, m) for m in MODES) + ' |')
print('|---|' + '---|' * len(MODES))
for kind in ('persistent', 'recolonized', 'abandoned'):
    for q in ('free', 'stable', 'lain', 'collective'):
        cells = []
        for m in MODES:
            v = []
            for t in by_mode[m]:
                d = runs[t]
                end = len(d['colony']) - 1
                for k in range(ncol):
                    if SUM[t]['H'][k][0] == kind: v.append(d['colony'][end][k][ix[q]])
            cells.append(f"{np.mean(v):.2f} ({len(v)})" if v else '–')
        print(f"| {kind}: {q} | " + ' | '.join(cells) + ' |')

# Per colony record at 24 h against W0's (same seed): does recycling keep each place's relative history?
print('\n== Per colony record at 24 h vs W0, same seed (rank correlation) ==')
def rank(v):
    o = np.argsort(np.argsort(v))
    return o.astype(float)
rank_vs = {}
for m in MODES:
    if m == 'w0': continue
    vals = []
    for t in by_mode[m]:
        t0 = f"w0_s{seed_of(t)}"
        if t0 not in runs: continue
        a = [runs[t]['colony'][-1][k][ix['lain']] for k in range(ncol)]
        b = [runs[t0]['colony'][-1][k][ix['lain']] for k in range(ncol)]
        vals.append(corr(rank(a), rank(b)))
    rank_vs[m] = vals
    print(m, [round(v, 2) for v in vals])
# Differentiation: how much colonies differ in record (cv across colonies) at 24 h.
print('\n== Differentiation: record across colonies at 24 h (cv) ==')
for m in MODES:
    v = []
    for t in by_mode[m]:
        a = np.array([runs[t]['colony'][-1][k][ix['lain']] for k in range(ncol)], float)
        v.append(a.std() / a.mean() if a.mean() > 0 else float('nan'))
    print(m, [round(x, 2) for x in v])

# --- 3. figures ------------------------------------------------------------------------------------------------------
plt.rcParams.update({'font.size': 9})

def band(ax, m, f, label=None, lw=1.4):
    ts = [runs[t] for t in by_mode[m]]
    k = min(len(d['series']) for d in ts)
    Y = np.array([[f(d, i) for i in range(k)] for d in ts], float)
    x = np.arange(k) / 60
    ax.plot(x, Y.mean(0), color=COLOR.get(m, 'k'), lw=lw, label=label or f"{NAME.get(m, m)} ({len(ts)} seeds)")
    ax.fill_between(x, Y.min(0), Y.max(0), color=COLOR.get(m, 'k'), alpha=0.12, lw=0)

# Population.
fig, ax = plt.subplots(figsize=(9, 3.6), dpi=150)
for m in MODES: band(ax, m, lambda d, i: sum(d['series'][i]['alive'].values()))
ax.set_xlabel('hours after arrival'); ax.set_ylabel('residents alive'); ax.set_ylim(0, None)
ax.set_title('Residents alive: mean and range over seeds'); ax.grid(alpha=0.25); ax.legend(frameon=False, fontsize=7.5, ncol=2)
fig.tight_layout(); fig.savefig(os.path.join(FIG, 'c04-population.png')); plt.close(fig)

# Where the matter is: three modes, stacked (seed mean).
show = [m for m in ('w0', 'w2m', 'w1f') if m in by_mode]
fig, axes = plt.subplots(1, len(show), figsize=(10.5, 3.4), dpi=150, sharey=True)
LAYERS = [
    ('living bodies', lambda p: p['bodies'], '#3d2f86'),
    ('contours: stable', lambda p: p['contourStable'], '#8c7ab8'),
    ('contours: labile', lambda p: p['contourLabile'], '#c3b6e0'),
    ('residue: colony land', lambda p: p['residue']['colony'], '#e3d9a8'),
    ('residue: colony water', lambda p: p['residue']['colonyWater'], '#a9cbe0'),
    ('residue: beyond colonies', lambda p: p['residue']['water'] + p['residue']['open'], '#cfcfd6'),
    ('in flight or in transit', lambda p: p['flight'] + p['transit'] + p['lost'], '#f0b8c8'),
]
for ax, m in zip(np.atleast_1d(axes), show):
    ts = [runs[t] for t in by_mode[m]]
    k = min(len(d['series']) for d in ts)
    x = np.arange(k) / 60
    Y = [np.mean([[f(d['series'][i]['pools']) for i in range(k)] for d in ts], 0) for _, f, _ in LAYERS]
    ax.stackplot(x, *Y, colors=[c for *_, c in LAYERS], labels=[l for l, *_ in LAYERS], lw=0)
    ax.set_title(NAME.get(m, m), fontsize=8.5); ax.set_xlabel('hours after arrival'); ax.set_xlim(0, x[-1])
np.atleast_1d(axes)[0].set_ylabel('matter (the world holds 9.47)')
np.atleast_1d(axes)[-1].legend(frameon=False, fontsize=7, loc='upper left', bbox_to_anchor=(1.0, 1.0))
fig.tight_layout(); fig.savefig(os.path.join(FIG, 'c04-pools.png')); plt.close(fig)

# Sensitivity: the remnant's time constant against what it changes (24 h, mean and range).
TAU = {'w0': np.inf, 'w2l': 32, 'w2m': 8, 'w2s': 2, 'w1l': 1, 'w1f': 150 / 2400}
sens = [m for m in MODES if m in TAU]
xs = [TAU[m] for m in sens]
xpos = np.arange(len(sens))
METRICS = [
    ('residents alive at 24 h', lambda s: s['alive'].get(1440)),
    ('stable contour matter at 24 h', lambda s: s['pools_end']['contourStable']),
    ('record at 24 h (thousand matter·s)', lambda s: s['record'].get(1440, 0) / 1000),
    ('record map 8 h vs 24 h (r)', lambda s: s['record_8_24']),
]
fig, axes = plt.subplots(1, len(METRICS), figsize=(11, 2.9), dpi=150)
for ax, (label, f) in zip(axes, METRICS):
    for i, m in enumerate(sens):
        v = [f(SUM[t]) for t in by_mode[m]]
        v = [x for x in v if x is not None]
        if not v: continue
        ax.plot([i] * len(v), v, 'o', color=COLOR.get(m), ms=3.5, alpha=0.7)
        ax.plot([i - 0.25, i + 0.25], [np.mean(v)] * 2, color=COLOR.get(m), lw=2)
    ax.set_xticks(xpos); ax.set_xticklabels(['kept' if np.isinf(x) else (f"{x:g} L" if x >= 1 else '150 s') for x in xs], fontsize=7.5)
    ax.set_title(label, fontsize=8.5); ax.grid(alpha=0.25, axis='y')
axes[0].set_xlabel("the remnant's time constant (L = a lifespan, 40 min)", fontsize=7.5)
fig.tight_layout(); fig.savefig(os.path.join(FIG, 'c04-sensitivity.png')); plt.close(fig)

# Record maps (seed 0): the record at 8 h and 24 h, with the contours (dot: what each still holds of its full body).
maps = [m for m in ('w0', 'w2m', 'w1f') if f"{m}_s0" in runs]
if maps:
    d0 = runs[f"{maps[0]}_s0"]
    res, size = d0['res'], d0['size']
    on = np.array(d0['cellColony']).reshape(res, res) >= 0
    ys, xs_ = np.where(on)
    pad = 4
    box = (max(0, xs_.min() - pad), min(res, xs_.max() + pad + 1), max(0, ys.min() - pad), min(res, ys.max() + pad + 1))
    mins = [t for t in (480, 1440) if all(str(t) in runs[f"{m}_s0"]['checkpoints'] for m in maps)]
if maps and mins:
    vmax = max(np.percentile(np.array(runs[f"{m}_s0"]['checkpoints'][str(t)]['lain'], float), 99.5) for m in maps for t in mins)
    fig, axes = plt.subplots(len(mins), len(maps), figsize=(3.4 * len(maps), 3.2 * len(mins)), dpi=150)
    axes = np.array(axes).reshape(len(mins), len(maps))
    wet = np.array(d0['wet']).reshape(res, res)
    for j, m in enumerate(maps):
        for i, t in enumerate(mins):
            ax = axes[i, j]
            cp = runs[f"{m}_s0"]['checkpoints'][str(t)]
            A = np.array(cp['lain'], float).reshape(res, res)
            ax.imshow(np.where(wet, 0.82, 0.96), cmap='Greys_r', vmin=0, vmax=1, extent=(-size / 2, size / 2, size / 2, -size / 2))
            im = ax.imshow(np.ma.masked_where(A <= 0, A), cmap='RdPu', vmin=0, vmax=vmax, extent=(-size / 2, size / 2, size / 2, -size / 2))
            C = np.array(cp['contours'], float) if cp['contours'] else np.zeros((0, 8))
            if len(C):
                frac = C[:, 2] / np.maximum(C[:, 5], 1e-6)
                # Each contour: a ring sized by what it still holds of a full body (a fresh one holds 12 %).
                ax.scatter(C[:, 0], C[:, 1], s=1 + 400 * frac, facecolors='none', edgecolors='#2b2470', linewidths=0.45, alpha=0.75)
            x0, x1, y0, y1 = box
            ax.set_xlim(x0 * size / res - size / 2, x1 * size / res - size / 2)
            ax.set_ylim(y1 * size / res - size / 2, y0 * size / res - size / 2)
            ax.set_xticks([]); ax.set_yticks([])
            ax.set_title(f"{NAME.get(m, m)}\n{t // 60} h: the record; {len(C)} contours", fontsize=7.5)
    fig.subplots_adjust(right=0.9)
    cax = fig.add_axes([0.92, 0.3, 0.012, 0.4])
    fig.colorbar(im, cax=cax).set_label('record (matter·s per cell)', fontsize=7)
    fig.savefig(os.path.join(FIG, 'c04-record-maps.png')); plt.close(fig)

# Colony histories (seed 0): residents alive per colony, per mode.
hist = [m for m in MODES if f"{m}_s0" in runs]
fig, axes = plt.subplots(len(hist), 1, figsize=(9, 1.25 * len(hist) + 0.6), dpi=150, sharex=True)
for ax, m in zip(np.atleast_1d(axes), hist):
    d = runs[f"{m}_s0"]
    A = np.array([[s['alive'].get(str(c['index']), 0) for s in d['series']] for c in d['colonies']], float)
    ax.imshow(A, aspect='auto', cmap='Purples', vmin=0, vmax=4, extent=(0, A.shape[1] / 60, ncol - 0.5, -0.5), interpolation='nearest')
    ax.set_yticks(range(ncol)); ax.set_yticklabels([str(c['index']) for c in d['colonies']], fontsize=5.5)
    ax.set_ylabel(SHORT.get(m, m), fontsize=7.5, rotation=0, ha='right', va='center')
np.atleast_1d(axes)[-1].set_xlabel('hours after arrival (shade: residents alive per colony, none to four; seed 0)')
fig.tight_layout(); fig.savefig(os.path.join(FIG, 'c04-histories.png')); plt.close(fig)

# One contour under each rule: what it holds of a full body (a resident ends at 12 % of its need; its need is a full
# body), and how the Habitat draws it (presence = (0.2 + 0.75 × held) × its age's settling, LifecycleLayer). Direct
# uptake by neighbours, which takes a fresh contour down to 50 % first, is left out: this is weathering alone.
def held(t, keeps, tau, slow):
    c0 = 0.12
    if t < 30: return c0
    lab = (c0 - keeps * c0) * np.exp(-(t - 30) / tau)
    st = keeps * c0 * (np.exp(-(t - 30) / slow) if slow else 1.0)
    return lab + st
t = np.linspace(0, 24 * 3600, 2000)
settle = lambda t: 1 - 0.3 * np.clip((t - 60) / 300, 0, 1) ** 2 * (3 - 2 * np.clip((t - 60) / 300, 0, 1))
fig, axes = plt.subplots(1, 2, figsize=(10, 3.0), dpi=150)
for m, (keeps, tau, slow) in {'w0': (0.15, 150, None), 'w2l': (0.15, 150, 32 * 2400), 'w2m': (0.15, 150, 8 * 2400), 'w2s': (0.15, 150, 2 * 2400), 'w1l': (0, 2400, None), 'w1f': (0, 150, None)}.items():
    h = np.array([held(x, keeps, tau, slow) for x in t])
    axes[0].plot(t / 3600, h * 100, color=COLOR[m], lw=1.3, label=NAME[m])
    axes[1].plot(t / 3600, (0.2 + 0.75 * h) * settle(t), color=COLOR[m], lw=1.3)
axes[0].set_ylabel('held, % of a full body'); axes[0].set_xlabel('hours since it ended'); axes[0].set_xscale('symlog', linthresh=0.1)
axes[0].legend(frameon=False, fontsize=6.5)
axes[1].set_ylabel('presence as drawn'); axes[1].set_xlabel('hours since it ended'); axes[1].set_xscale('symlog', linthresh=0.1); axes[1].set_ylim(0, 0.32)
axes[0].set_title('One contour: matter it holds', fontsize=8.5); axes[1].set_title('How it is drawn now (the floor is 0.2 × 0.7)', fontsize=8.5)
for ax in axes: ax.grid(alpha=0.25)
fig.tight_layout(); fig.savefig(os.path.join(FIG, 'c04-contour-diagnostic.png')); plt.close(fig)

# --- 3b. longer runs (48 h), when present: the trend past a day --------------------------------------------------
long = [t for t in runs if runs[t]['MIN'] >= 2880]
if long:
    print('\n== 48 h runs ==')
    print('| | ' + ' | '.join(t for t in long) + ' |')
    print('|---|' + '---|' * len(long))
    rows48 = [
        ('Alive at 24 / 32 / 40 / 48 h', lambda d, s: ' / '.join(str(sum(d['series'][m]['alive'].values())) for m in (1440, 1920, 2400, 2880))),
        ('Alive, mean over hours 20-24 and 44-48', lambda d, s: f"{np.mean([sum(x['alive'].values()) for x in d['series'][1200:1441]]):.1f} / {np.mean([sum(x['alive'].values()) for x in d['series'][2640:2881]]):.1f}"),
        ('Births in hours 24-48', lambda d, s: str(sum(1 for r in d['residents'] if (r.get('born') or 0) >= 1440 * 60 and not r.get('before')))),
        ('Living bodies at 24 / 48 h', lambda d, s: f"{d['series'][1440]['pools']['bodies']:.2f} / {d['series'][2880]['pools']['bodies']:.2f}"),
        ('Stable contour matter at 24 / 48 h', lambda d, s: f"{d['series'][1440]['pools']['contourStable']:.2f} / {d['series'][2880]['pools']['contourStable']:.2f}"),
        ('Residue, edge band at 24 / 48 h', lambda d, s: f"{s['reach'][1440]['edge']:.2f} / {s['reach'][2880]['edge']:.2f}"),
        ('Residue beyond any reach at 24 / 48 h', lambda d, s: f"{s['reach'][1440]['unreachable']:.2f} / {s['reach'][2880]['unreachable']:.2f}"),
        ('Colonies with residents at 48 h', lambda d, s: str(sum(1 for v in d['series'][2880]['alive'].values() if v > 0))),
        ('Record map, 24 h vs 48 h (r)', lambda d, s: f"{corr(np.array(d['checkpoints']['1440']['lain'], float)[np.array(d['cellColony']) >= 0], np.array(d['checkpoints']['2880']['lain'], float)[np.array(d['cellColony']) >= 0]):.2f}"),
        ('Largest drift of the total (×10⁻⁴)', lambda d, s: f"{s['drift'] * 1e4:.1f}"),
        ('Contour objects; heap at 48 h (MB)', lambda d, s: f"{d['checkpoints']['2880']['residents']}; {d['checkpoints']['2880']['heapMB']}"),
    ]
    for label, f in rows48:
        print(f"| {label} | " + ' | '.join(f(runs[t], SUM[t]) for t in long) + ' |')
    fig, ax = plt.subplots(figsize=(9, 3.2), dpi=150)
    for t in long:
        d = runs[t]
        y = np.array([sum(x['alive'].values()) for x in d['series']], float)
        k = 30
        ys = np.convolve(y, np.ones(k) / k, mode='same')
        ax.plot(np.arange(len(y)) / 60, y, color=COLOR.get(mode_of(t), 'k'), lw=0.5, alpha=0.35)
        ax.plot(np.arange(len(y)) / 60, ys, color=COLOR.get(mode_of(t), 'k'), lw=1.6, label=f"{NAME.get(mode_of(t), mode_of(t))}, seed {seed_of(t)}")
    ax.set_xlabel('hours after arrival'); ax.set_ylabel('residents alive'); ax.set_ylim(0, None); ax.grid(alpha=0.25)
    ax.set_title('Two days (seed 0; thin: each minute, thick: a 30-minute mean)'); ax.legend(frameon=False, fontsize=7.5)
    fig.tight_layout(); fig.savefig(os.path.join(FIG, 'c04-population-48h.png')); plt.close(fig)

# --- 4. digest -----------------------------------------------------------------------------------------------------
dig = {t: {k: v for k, v in s.items() if k != 'H'} | {'H': {str(k): v for k, v in s['H'].items()}} for t, s in SUM.items()}
json.dump({'runs': dig, 'agree_with_w0': agree, 'rank_vs_w0': rank_vs}, open(os.path.join(HERE, 'c04_digest.json'), 'w'), indent=0, default=float)
print('\nfigures in', FIG)
