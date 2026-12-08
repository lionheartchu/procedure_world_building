"""Study 107 (C06, docs/107): the extended history of Study 106's revised world (seed 0, C2 `renew`, up to 72 h) and the
observer's readings of it. Read-only.

    python3 s107_figures.py RECORD OBS.json OUTDIR
"""
import gzip
import json
import sys

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

VIOLET, GREY, AMBER, INK, PALE = '#5E58A8', '#A6A3B4', '#D99A4E', '#2E2B45', '#EEEAF4'
COND = [('emergence', '#7FB4D0'), ('flourishing', VIOLET), ('afterglow', AMBER), ('decline', '#B0505E'), ('quiet', '#3E3E74')]
SCOL = {'absence': '#F8F7FB', 'emergence': '#BFD8E8', 'renewal': '#8FC8B8', 'decline': '#C98E9A', 'growth': '#B8B0EA', 'dormancy': '#D2CEE4', 'sustained': '#A8A2D8', 'present': '#E2DFEC'}
plt.rcParams.update({'font.family': 'Helvetica', 'font.size': 10, 'axes.edgecolor': '#B8B4C8', 'axes.labelcolor': INK, 'xtick.color': INK, 'ytick.color': INK, 'axes.spines.top': False, 'axes.spines.right': False})


def smooth(v, w=30):
    out, acc = [], 0.0
    for i, x in enumerate(v):
        acc += x
        if i >= w:
            acc -= v[i - w]
        out.append(acc / min(i + 1, w))
    return out


def timeline(d, o, path):
    S = d['series']
    end = S[-1]['minute']
    h = [s['minute'] / 60 for s in S]
    cols = [c['index'] for c in d['colonies']]
    fig = plt.figure(figsize=(13, 9.2))
    gs = fig.add_gridspec(4, 1, height_ratios=[1.1, 2.4, 1.1, 1.0], hspace=0.42)
    ax = fig.add_subplot(gs[0])
    occ = [sum(1 for v in s['alive'].values() if v > 0) for s in S]
    ax.plot(h, smooth(occ), color=VIOLET, lw=1.8, label='colonies with someone living')
    ax.axhspan(5, 9, color=PALE, zorder=0)
    ax.text(end / 60 - 0.3, 5.2, 'Study 92\'s ordinary range (5–9)', fontsize=8, color='#6E6A82', va='bottom', ha='right')
    ax2 = ax.twinx()
    ax2.plot(h, smooth([s['pools']['bodies'] for s in S]), color=GREY, lw=1.3, label='living matter')
    ax2.set_ylim(1.5, 4.5)
    ax2.spines['right'].set_visible(True)
    ax.set_ylim(0, 13)
    ax.set_title('The world: colonies occupied (violet) and living matter (grey, right)', loc='left', fontsize=10.5, color=INK)
    ax.set_xlim(0, end / 60)
    # Each colony's history: its observed condition (colour) and its store (amber line).
    ax = fig.add_subplot(gs[1])
    states = o['states']
    rows = o['rows']
    for r_i, k in enumerate(cols):
        y = len(cols) - 1 - r_i
        x0 = 0
        st = [row['c'][r_i] for row in rows]
        for i in range(1, len(st) + 1):
            if i == len(st) or st[i] != st[x0]:
                ax.add_patch(plt.Rectangle((x0 / 60, y - 0.42), (i - x0) / 60, 0.84, color=SCOL[states[st[x0]]], lw=0))
                x0 = i
        held = [s['c2'][str(k)]['held'] for s in S]
        ax.plot(h, [y - 0.42 + 0.84 * min(1, v / 0.5) for v in held], color=AMBER, lw=0.9)
        alive = [s['alive'][str(k)] for s in S]
        ax.plot(h, [y - 0.42 + 0.84 * min(1, v / 4) for v in alive], color=VIOLET, lw=0.7, alpha=0.8)
    ax.set_yticks(range(len(cols)))
    ax.set_yticklabels([f'colony {k}' for k in reversed(cols)], fontsize=8)
    ax.set_ylim(-0.6, len(cols) - 0.4)
    ax.set_xlim(0, end / 60)
    ax.set_title('Each colony: its condition (colour), its living (violet line, of 4) and its tissue\'s store (amber line, of 0.5)', loc='left', fontsize=10.5, color=INK)
    handles = [plt.Rectangle((0, 0), 1, 1, color=SCOL[s]) for s in ['absence', 'emergence', 'renewal', 'growth', 'dormancy', 'sustained', 'decline']]
    ax.legend(handles, ['absence', 'emergence', 'renewal (recolonised)', 'growth', 'dormancy', 'sustained', 'decline'], loc='upper center', bbox_to_anchor=(0.5, -0.06), ncol=7, frameon=False, fontsize=8)
    # Matter: where it is.
    ax = fig.add_subplot(gs[2])
    pool = lambda f: [f(s) for s in S]
    ax.plot(h, pool(lambda s: sum(v['held'] for v in s['c2'].values())), color=AMBER, lw=1.6, label='held in tissue stores')
    ax.plot(h, smooth(pool(lambda s: s['pools']['residue']['open'])), color='#8A86A0', lw=1.3, label='residue beyond every colony')
    ax.plot(h, smooth(pool(lambda s: s['pools']['residue']['water'] + s['pools']['residue']['colonyWater'])), color='#4E6A9C', lw=1.3, label='residue in water')
    ax.plot(h, smooth(pool(lambda s: s['pools']['contourStable'])), color='#3E3A56', lw=1.1, label='slow remnants')
    ax.set_xlim(0, end / 60)
    ax.legend(frameon=False, fontsize=8, ncol=4, loc='upper left')
    ax.set_title('Where matter lies (of 9.47 in all)', loc='left', fontsize=10.5, color=INK)
    # The observer's world conditions.
    ax = fig.add_subplot(gs[3])
    oh = [row['m'] / 60 for row in rows]
    for k, c in COND:
        ax.plot(oh, [row['w'].get(k, 0) for row in rows], color=c, lw=1.6, label=k)
    ax.set_ylim(-0.02, 1)
    ax.set_xlim(0, end / 60)
    ax.axvspan(0, 4, color='#F4F2F8', zorder=0)
    ax.legend(frameon=False, fontsize=8, ncol=5, loc='upper right')
    ax.set_title('World conditions read by the observer (simulated quantities only; the first 4 h are the arrival)', loc='left', fontsize=10.5, color=INK)
    ax.set_xlabel('world time (h after arrival)')
    fig.suptitle(f'Study 106\'s revised world over {end / 60:.0f} h (seed 0)', x=0.06, y=0.93, ha='left', fontsize=13, color=INK)
    fig.savefig(path, dpi=150, bbox_inches='tight', facecolor='white')
    plt.close(fig)


if __name__ == '__main__':
    d = json.load(gzip.open(sys.argv[1]))
    o = json.load(open(sys.argv[2]))
    timeline(d, o, f'{sys.argv[3]}/c06-s107-timeline.png')
    print('ok')
