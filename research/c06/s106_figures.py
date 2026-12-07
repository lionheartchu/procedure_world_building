"""Study 106 (C06, docs/106): figures from the baseline (Study 92's ahab12, seed 0) and the revised ecology (C2 `renew`,
seed 0), each 24 h, and the observer's readings of both (s106_observe.mjs). Read-only.

    python3 s106_figures.py OBS_BASE.json OBS_RENEW.json OUTDIR
"""
import gzip
import json
import sys

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

BASE = 'runs/s92_ahab12_s0.json.gz'
REV = 'runs/c2/c2_renew_s0.json.gz'
END = int(__import__("os").environ.get("END", 1440))
VIOLET, GREY, AMBER, INK, PALE = '#5E58A8', '#A6A3B4', '#D99A4E', '#2E2B45', '#EEEAF4'
plt.rcParams.update({'font.family': 'Helvetica', 'font.size': 10, 'axes.edgecolor': '#B8B4C8', 'axes.labelcolor': INK, 'xtick.color': INK, 'ytick.color': INK, 'axes.spines.top': False, 'axes.spines.right': False})


def load(p):
    return json.load(gzip.open(p))


def series(d, f):
    return [f(s, d['colony'][s['minute']]) for s in d['series'][:END + 1]]


def smooth(v, w=30):
    out, acc = [], 0.0
    for i, x in enumerate(v):
        acc += x
        if i >= w:
            acc -= v[i - w]
        out.append(acc / min(i + 1, w))
    return out


def empty_ground(d):
    C = d['COLUMNS']
    ai, fi = C.index('alive'), C.index('free')
    return series(d, lambda s, row: sum(r[fi] for r in row if r[ai] == 0))


def diagram(path):
    fig, ax = plt.subplots(figsize=(13, 7.6))
    ax.set_xlim(0, 13)
    ax.set_ylim(0, 7.6)
    ax.axis('off')

    def box(x, y, w, h, title, sub, fc=PALE, ec='#B8B4C8'):
        ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.02,rounding_size=0.12', fc=fc, ec=ec, lw=1.2))
        ax.text(x + w / 2, y + h - 0.2, title, ha='center', va='top', fontsize=11.5, color=INK)
        ax.text(x + w / 2, y + h - 0.58, sub, ha='center', va='top', fontsize=8.3, color='#5A5670', linespacing=1.4)

    def arrow(a, b, label=None, color=GREY, rad=0.0, lw=1.6, at=None, ls='-', fs=8, weight='normal'):
        ax.add_patch(FancyArrowPatch(a, b, arrowstyle='-|>', mutation_scale=13, color=color, lw=lw, linestyle=ls, connectionstyle=f'arc3,rad={rad}'))
        if label:
            x, y = at if at else ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            ax.text(x, y, label, ha='center', va='center', fontsize=fs, color=color if color != GREY else '#6E6A82', weight=weight, bbox=dict(fc='white', ec='none', pad=1.5, alpha=0.92), linespacing=1.3)

    ax.text(0.3, 7.45, 'How matter moves (Study 106)', fontsize=15, color=INK, va='top')
    ax.text(0.3, 7.0, 'Nothing is made or lost: every arrow moves existing matter, and the ledger is checked every minute. Dashed, in amber: the two changes\nthis study makes. The rest is the world as it was.', fontsize=9, color='#5A5670', va='top', linespacing=1.4)
    box(4.6, 4.5, 3.8, 1.75, 'Residents', 'living bodies, about 2.2–3.3 in all\nspend upkeep in a ring around their foot;\ntake up what lies within reach, never their own')
    box(0.3, 2.3, 3.4, 1.6, 'Remains', 'an ended body\'s contour weathers\nback to the ground (its last 15 %\nslowly, over hours)')
    box(4.6, 1.35, 3.8, 2.3, 'Ground residue', 'on occupied grounds: recycled\nbetween neighbours\non empty colonies\' grounds: a quarter of\nthe world, too thin to found a newborn\nbeyond every colony, and in water')
    box(9.5, 2.3, 3.2, 1.6, 'Gathering tissue', 'a colony\'s store (to 0.5): gathers\nwhat no resident can reach;\ngives only for new life', fc='#F6EEE4', ec=AMBER)
    box(4.6, -0.12, 3.8, 1.02, 'Air', 'films let go from plenty, settling\nwherever the wind leaves them')
    arrow((5.3, 4.5), (5.3, 3.65), 'upkeep', at=(5.3, 4.07))
    arrow((7.7, 3.65), (7.7, 4.5), 'uptake', at=(7.7, 4.07))
    arrow((4.6, 5.4), (2.0, 3.9), 'ending', rad=0.25, at=(2.75, 5.0))
    arrow((3.7, 2.7), (4.6, 2.5), 'weathering', at=(4.15, 2.15))
    arrow((8.4, 4.75), (8.4, 0.6), 'films from plenty', rad=-0.32, at=(9.05, 1.35))
    arrow((6.5, 0.9), (6.5, 1.35))
    arrow((8.4, 3.3), (9.5, 3.3), 'gathers beyond\nreach (C2)', color=AMBER, at=(8.95, 3.75))
    arrow((9.5, 2.75), (8.4, 2.75), 'seed; a lone\npioneer\'s upkeep', color=AMBER, at=(8.95, 2.28))
    arrow((7.9, 1.35), (10.9, 2.3), '106 · an empty colony\'s own ground,\nreclaimed and concentrated where a newborn can begin', color=AMBER, rad=0.32, lw=2.4, ls='--', at=(10.75, 1.05), fs=8.5)
    arrow((11.4, 3.9), (8.4, 5.9), '106 · while a founder stands alone,\na companion seeded beside it: the two\nlive on each other\'s spending', color=AMBER, rad=0.3, lw=2.4, ls='--', at=(11.3, 5.35), fs=8.5)
    fig.savefig(path, dpi=150, bbox_inches='tight', facecolor='white')
    plt.close(fig)


def compare(base, rev, ob, orv, path):
    m = list(range(END + 1))
    h = [x / 60 for x in m]
    fig, axs = plt.subplots(2, 2, figsize=(12, 6.6), sharex=True)
    alive = lambda d: series(d, lambda s, row: sum(s['alive'].values()))
    occ = lambda d: series(d, lambda s, row: sum(1 for v in s['alive'].values() if v > 0))
    bodies = lambda d: [s['pools']['bodies'] for s in d['series'][:END + 1]]
    held = [sum(v['held'] for v in s['c2'].values()) for s in rev['series'][:END + 1]]
    ax = axs[0][0]
    ax.plot(h, smooth(alive(base)), color=GREY, lw=1.6, label='before (Study 92)')
    ax.plot(h, smooth(alive(rev)), color=VIOLET, lw=1.8, label='revised (106)')
    ax.set_title('Living residents (30-min mean)', loc='left', fontsize=10.5, color=INK)
    ax.legend(frameon=False, fontsize=9)
    ax = axs[0][1]
    ax.plot(h, smooth(occ(base)), color=GREY, lw=1.6)
    ax.plot(h, smooth(occ(rev)), color=VIOLET, lw=1.8)
    ax.set_title('Colonies with someone living (of 13)', loc='left', fontsize=10.5, color=INK)
    ax = axs[1][0]
    ax.plot(h, smooth(empty_ground(base)), color=GREY, lw=1.6, label='on empty colonies\' ground, before')
    ax.plot(h, smooth(empty_ground(rev)), color=VIOLET, lw=1.8, label='on empty colonies\' ground, revised')
    ax.plot(h, held, color=AMBER, lw=1.8, label='held in tissue stores, revised')
    ax.set_title('Matter out of use, and reclaimed', loc='left', fontsize=10.5, color=INK)
    ax.legend(frameon=False, fontsize=8.5)
    ax.set_xlabel('world time (h after arrival)')
    ax = axs[1][1]
    ax.plot(h, smooth(bodies(base)), color=GREY, lw=1.6)
    ax.plot(h, smooth(bodies(rev)), color=VIOLET, lw=1.8)
    ax.axhspan(2.2, 2.7, color=PALE, zorder=0)
    ax.text(4.3, 2.12, 'Study 92\'s equilibrium (2.2–2.7)', ha='left', va='top', fontsize=8, color='#6E6A82')
    ax.set_title('Living matter (30-min mean)', loc='left', fontsize=10.5, color=INK)
    ax.set_xlabel('world time (h after arrival)')
    for a in axs.flat:
        a.axvspan(0, 4, color='#F4F2F8', zorder=0)
        a.set_xlim(0, 24)
    axs[0][0].text(2, axs[0][0].get_ylim()[1] * 0.97, 'arrival', ha='center', va='top', fontsize=8, color='#8A86A0')
    fig.suptitle('The same world (seed 0), before and after Study 106\'s revision', x=0.06, ha='left', fontsize=13, color=INK, weight='bold')
    fig.tight_layout()
    fig.savefig(path, dpi=150, facecolor='white')
    plt.close(fig)


def histories(base, rev, orv, cols, path):
    births = {}
    for t, c, rid, *_ in rev['births']:
        births.setdefault(c, []).append(t / 3600)
    ends = {}
    for t, c, rid, fr, to, *_ in rev['changes']:
        if to == 5:
            ends.setdefault(c, []).append(t / 3600)
    gifts = {}
    for s in rev['series'][:END + 1]:
        for k, v in s['c2'].items():
            for kind, a in (v.get('out') or {}).items():
                if a > 1e-6:
                    gifts.setdefault((int(k), kind), []).append(s['minute'] / 60)
    states = orv['states']
    scol = {'absence': '#E4E2EA', 'emergence': '#BFD8E8', 'renewal': '#9FD0C4', 'decline': '#C98E9A', 'growth': '#C9C2EC', 'dormancy': '#D6D3E4', 'sustained': '#B9B4DA', 'present': '#ECEAF2'}
    fig, axs = plt.subplots(len(cols), 1, figsize=(12, 1.9 * len(cols)), sharex=True)
    h = [x / 60 for x in range(END + 1)]
    for ax, (k, title) in zip(axs, cols):
        idx = [c['index'] for c in rev['colonies']].index(k)
        st = [r['c'][idx] for r in orv['rows'][:END + 1]]
        x0 = 0
        for i in range(1, len(st) + 1):
            if i == len(st) or st[i] != st[x0]:
                ax.axvspan(x0 / 60, i / 60, ymin=0, ymax=0.12, color=scol[states[st[x0]]], lw=0)
                x0 = i
        ab = [s['alive'].get(str(k), 0) for s in base['series'][:END + 1]]
        ar = [s['alive'].get(str(k), 0) for s in rev['series'][:END + 1]]
        hl = [s['c2'][str(k)]['held'] for s in rev['series'][:END + 1]]
        ax.step(h, ab, color=GREY, lw=1.1, where='post', label='living, before')
        ax.step(h, ar, color=VIOLET, lw=1.7, where='post', label='living, revised')
        ax2 = ax.twinx()
        ax2.fill_between(h, hl, color=AMBER, alpha=0.25, lw=0)
        ax2.set_ylim(0, 0.6)
        ax2.set_yticks([0, 0.5])
        ax2.tick_params(labelsize=7, colors=AMBER)
        ax2.spines['right'].set_visible(True)
        ax2.spines['right'].set_color(AMBER)
        for kind, mk in [('seed', 'v'), ('mate', 'D'), ('lone', '.')]:
            ts = sorted(set(round(t, 1) for t in gifts.get((k, kind), [])))
            if ts:
                ax2.scatter(ts, [0.56] * len(ts), marker=mk, s=16 if mk != '.' else 6, color=AMBER, label=f'gift: {kind}', zorder=3)
        ax.scatter(births.get(k, []), [-0.35] * len(births.get(k, [])), marker='|', color=VIOLET, s=30)
        ax.set_ylim(-0.6, 5)
        ax.set_yticks([0, 2, 4])
        ax.set_title(title, loc='left', fontsize=10, color=INK)
        ax.set_xlim(0, 24)
    axs[0].legend(loc='upper right', frameon=False, fontsize=8, ncol=2)
    from matplotlib.lines import Line2D
    marks = [Line2D([], [], marker='v', ls='', color=AMBER, label='gift: seed'), Line2D([], [], marker='D', ls='', ms=4, color=AMBER, label='gift: companion\'s place'), Line2D([], [], marker='.', ls='', color=AMBER, label='gift: a lone founder\'s upkeep')]
    axs[1].legend(handles=marks, loc='upper right', frameon=False, fontsize=8, ncol=3)
    handles = [plt.Rectangle((0, 0), 1, 1, color=scol[s]) for s in ['absence', 'emergence', 'renewal', 'growth', 'dormancy', 'sustained', 'decline']]
    axs[-1].legend(handles, ['absence', 'emergence', 'renewal', 'growth', 'dormancy', 'sustained', 'decline'], loc='lower center', bbox_to_anchor=(0.5, -0.75), ncol=7, frameon=False, fontsize=8, title='the observer\'s reading of the colony (strip at the foot of each row)', title_fontsize=8)
    axs[-1].set_xlabel('world time (h after arrival)')
    fig.suptitle('Colony histories, revised ecology (seed 0): living residents, the tissue\'s store (amber, right) and its gifts; ticks: births', x=0.06, ha='left', fontsize=12, color=INK, weight='bold')
    fig.tight_layout()
    fig.savefig(path, dpi=150, facecolor='white')
    plt.close(fig)


def world(ob, orv, path):
    fig, axs = plt.subplots(2, 1, figsize=(12, 5.2), sharex=True)
    for ax, o, title in [(axs[0], ob, 'before (Study 92)'), (axs[1], orv, 'revised (106)')]:
        h = [r['m'] / 60 for r in o['rows'][:END + 1]]
        for k, c in [('emergence', '#7FB4D0'), ('flourishing', VIOLET), ('decline', AMBER), ('quiet', '#3E3E74')]:
            ax.plot(h, [r['w'][k] for r in o['rows'][:END + 1]], color=c, lw=1.8, label=k)
        ax.set_ylim(-0.02, 1)
        ax.axvspan(0, 4, color='#F4F2F8', zorder=0)
        ax.set_title(f'World conditions read by the observer, {title}', loc='left', fontsize=10.5, color=INK)
        ax.set_xlim(0, 24)
    axs[0].legend(frameon=False, fontsize=8.5, ncol=4, loc='upper right')
    axs[1].set_xlabel('world time (h after arrival); the first 4 h are the arrival\'s adjustment, not read as decline')
    fig.tight_layout()
    fig.savefig(path, dpi=150, facecolor='white')
    plt.close(fig)


if __name__ == '__main__':
    ob, orv, out = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3]
    base, rev = load(BASE), load(REV)
    diagram(f'{out}/c06-s106-system.png')
    compare(base, rev, ob, orv, f'{out}/c06-s106-compare.png')
    cols = [tuple(x) for x in json.loads(sys.argv[4])] if len(sys.argv) > 4 else [(9, 'Colony 9'), (7, 'Colony 7'), (0, 'Colony 0'), (12, 'Colony 12')]
    histories(base, rev, orv, cols, f'{out}/c06-s106-histories.png')
    world(ob, orv, f'{out}/c06-s106-world.png')
    print('ok')
