"""Study 95 (docs/95): a few comparative charts. Usage: python3 c1_figures.py OUTDIR (after c1_analyse.py)."""
import gzip, json, sys
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

OUT = sys.argv[1]
SUM = json.load(open('runs/c1/c1_summary.json'))
BG = '#f6f5fb'
NAMES = [n for n in ['baseline', 'u10', 'u25', 'u10good', 'u10trickle', 'u10cap1', 'e30u10', 'e30only', 'legacy', 'legacycap1', 'legacye30'] if n in SUM and SUM[n]]
LABEL = {'baseline': 'baseline\n(Study 92)', 'u10': 'upkeep\n10%', 'u25': 'upkeep\n25%', 'u10good': '10%, good\ntimes only', 'u10trickle': '10%,\ntrickle', 'u10cap1': '10%,\ncap 1.0',
         'e30u10': 'endowed\n+ 10%', 'e30only': 'endowed\nonly', 'legacy': 'legacy', 'legacycap1': 'legacy,\ncap 1.0', 'legacye30': 'legacy,\nendowed'}
COLOR = {n: ('#8a84a8' if n == 'baseline' else '#5b8fc0' if n.startswith('u') else '#c0508a' if n.startswith('e') else '#3a2f86') for n in NAMES}


def vals(n, k):
    return [SUM[n][s][k] for s in SUM[n] if SUM[n][s].get(k) is not None]


# 1. What C1 did to residents and colonies: per seed, per variant.
panels = [('living', 'living residents (mean, 4-24 h)'), ('fill_mean', "residents' mean fill"), ('starving_share', 'share of the living starving'),
          ('lone_life_median_min', "a lone resident's life (median, minutes)"), ('recol_longest_min', 'longest recolonisation (minutes; dotted: 2 h)'), ('beyond_reach_24h', 'matter beyond reach at 24 h')]
fig, axes = plt.subplots(2, 3, figsize=(14, 7.6), dpi=130, facecolor=BG)
for ax, (k, title) in zip(axes.flat, panels):
    ax.set_facecolor('#fbfaff')
    base = np.mean(vals('baseline', k))
    ax.axhline(base, color='#8a84a8', lw=1, ls='--')
    if k == 'recol_longest_min':
        ax.axhline(120, color='#3a2f86', lw=1, ls=':')
    for i, n in enumerate(NAMES):
        v = vals(n, k)
        ax.scatter([i] * len(v), v, s=26, color=COLOR[n], alpha=0.85, zorder=3)
        if v:
            ax.plot([i - 0.25, i + 0.25], [np.mean(v)] * 2, color=COLOR[n], lw=2.2)
    ax.set_xticks(range(len(NAMES)))
    ax.set_xticklabels([LABEL[n] for n in NAMES], fontsize=6.2, rotation=28, ha='right')
    ax.set_title(title, fontsize=9.5, loc='left')
    ax.tick_params(axis='y', labelsize=7.5)
fig.suptitle('C1 against the baseline: each dot one seed (0, 1, 2), the bar their mean; dashed, the baseline mean', fontsize=10.5, x=0.01, ha='left')
fig.tight_layout(rect=(0, 0, 1, 0.96))
fig.savefig(f'{OUT}/c06-s95-comparison.png', facecolor=BG)

# 2. Where the store's matter went (seed means): in, released by kind, still held at 24 h.
fig, ax = plt.subplots(figsize=(11, 4.2), dpi=130, facecolor=BG)
ax.set_facecolor('#fbfaff')
names = [n for n in NAMES if n != 'baseline']
kinds = ['rescue', 'lone', 'seed', 'trickle']
kc = {'rescue': '#c0508a', 'lone': '#e0866a', 'seed': '#6aa36a', 'trickle': '#5b8fc0'}
for i, n in enumerate(names):
    ins = np.mean(vals(n, 'store_in'))
    # (The endowment is what the ledger says the store gave and kept beyond what was diverted into it.)
    endow = max(0.0, np.mean([SUM[n][s]['store_out'] + SUM[n][s]['store_held_24h'] - SUM[n][s]['store_in'] for s in SUM[n]]))
    ax.bar(i - 0.2, ins, width=0.36, color='#d9d4ee', edgecolor='#8a84a8')
    if endow > 0.01:
        ax.bar(i - 0.2, endow, width=0.36, bottom=ins, color='#f3d9e6', edgecolor='#c0508a', hatch='//')
    bottom = 0
    for kk in kinds:
        v = np.mean([SUM[n][s]['store_out_by_kind'].get(kk, 0) for s in SUM[n]])
        if v > 0:
            ax.bar(i + 0.2, v, width=0.36, bottom=bottom, color=kc[kk])
            bottom += v
    held = np.mean(vals(n, 'store_held_24h'))
    ax.bar(i + 0.2, held, width=0.36, bottom=bottom, color='#3a2f86')
ax.set_xticks(range(len(names)))
ax.set_xticklabels([LABEL[n].replace('\n', ' ') for n in names], fontsize=7.5)
ax.set_ylabel('matter over the day', fontsize=8.5)
handles = [plt.Rectangle((0, 0), 1, 1, color='#d9d4ee', ec='#8a84a8'), plt.Rectangle((0, 0), 1, 1, fc='#f3d9e6', ec='#c0508a', hatch='//')] + [plt.Rectangle((0, 0), 1, 1, color=kc[k]) for k in kinds] + [plt.Rectangle((0, 0), 1, 1, color='#3a2f86')]
ax.legend(handles, ['into the store: diverted upkeep (left bar)', 'into the store: the arrival endowment'] + [f'given back: {k}' for k in kinds] + ['still held at 24 h'], fontsize=7, frameon=False, ncol=3, loc='upper right')
ax.set_title("The store's matter: what went in (left) and where it went (right); seed means", fontsize=10, loc='left')
fig.tight_layout()
fig.savefig(f'{OUT}/c06-s95-store-flows.png', facecolor=BG)

# 3. Colony occupancy over the day, seed 0: baseline and the chosen variants.
show = [n for n in ['baseline', 'u10', 'legacy', 'legacye30'] if n in NAMES]
fig, axes = plt.subplots(len(show), 1, figsize=(13, 1.9 * len(show) + 0.6), dpi=130, facecolor=BG, sharex=True)
for ax, n in zip(np.atleast_1d(axes), show):
    path = 'runs/s92_ahab12_s0.json.gz' if n == 'baseline' else f'runs/c1/c1_{n}_s0.json.gz'
    R = json.load(gzip.open(path))
    ser = [s for s in R['series'] if s['minute'] <= 1440]
    cols = sorted(int(k) for k in ser[0]['alive'])
    A = np.array([[s['alive'][str(k)] for s in ser] for k in cols], float)
    ax.imshow(A, aspect='auto', cmap='Purples', vmin=0, vmax=4, extent=[0, 24, len(cols) - 0.5, -0.5], interpolation='nearest')
    ax.set_yticks(range(len(cols)))
    ax.set_yticklabels([str(k) for k in cols], fontsize=6)
    ax.set_ylabel(LABEL[n].replace('\n', ' '), fontsize=8)
np.atleast_1d(axes)[-1].set_xlabel('world time after arrival (h), seed 0 · each row a colony, darker = more living (0-4)', fontsize=8.5)
np.atleast_1d(axes)[-1].set_xticks(range(0, 25, 2))
fig.tight_layout()
fig.savefig(f'{OUT}/c06-s95-occupancy.png', facecolor=BG)
print('ok')
