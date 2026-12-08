"""Study 92 (docs/92): the figures, from analyse.py's per-run records.

    python3 figures.py [--burn MINUTES]
"""
import os
import sys
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
import analyse
from s92 import CATS, shift_null, threshold_events, ENTER, LEAVE, SPENT, RELEASE

COL = {'newborn': '#7CC9B8', 'surplus': '#E8B87A', 'standing': '#7C8FD6', 'weakening': '#B98FD0', 'resting': '#46507E', 'starving': '#D27565'}
LABEL = {'newborn': 'newborn (forming)', 'surplus': 'surplus (≥ 0.70, may release)', 'standing': 'standing (holding, keeping up)',
         'weakening': 'weakening (holding, losing ground)', 'resting': 'resting (dormant, replenished)', 'starving': 'starving (dormant, losing ground)'}
SEEDC = ['#2E3A73', '#7C8FD6', '#B98FD0', '#7CC9B8', '#D27565']
plt.rcParams.update({'font.size': 9.5, 'axes.spines.top': False, 'axes.spines.right': False, 'axes.titlesize': 10.5, 'axes.titleweight': 'bold',
                     'axes.labelsize': 9.5, 'legend.fontsize': 8.5, 'legend.frameon': False, 'figure.dpi': 110})
IMG = analyse.IMG
BURN = analyse.BURN
END = analyse.END


def upto(df, end=None):
    return df.loc[df.index <= (end or END)]


def hours(idx):
    return np.asarray(idx, dtype=float) / 60.0


def smooth(x, w):
    return pd.Series(x).rolling(w, center=True, min_periods=1).mean().values


def save(fig, name):
    p = os.path.join(IMG, f'c06-s92-{name}.png')
    fig.savefig(p, dpi=150, bbox_inches='tight', facecolor='white')
    plt.close(fig)
    print('wrote', p)


def fig_population(R):
    fig, ax = plt.subplots(4, 1, figsize=(11, 10.5), sharex=True, gridspec_kw={'height_ratios': [1.1, 1.4, 1, 1]})
    for k, r in enumerate(R):
        c = upto(r['cnt'])
        lw = 1.6 if r['seed'] == 0 else 0.9
        ax[0].plot(hours(c.index), smooth(c['alive'].values, 10), color=SEEDC[k % 5], lw=lw, label=f"seed {r['seed']}" + (' (the page)' if r['seed'] == 0 else ''))
    ax[0].set_ylabel('living residents')
    ax[0].set_title('Living population (10-min mean), five seeds of ahab12')
    ax[0].axvspan(0, BURN / 60, color='#EEEAF4', zorder=0)
    ax[0].text(BURN / 120, ax[0].get_ylim()[1] * 0.96, 'adjustment\nfrom arrival', ha='center', va='top', fontsize=8, color='#555')
    ax[0].legend(ncol=5, loc='upper right')
    r = R[0]
    c = upto(r['cnt'])
    sm = {k: smooth(c[k].values, 10) for k in CATS}
    ax[1].stackplot(hours(c.index), [sm[k] for k in ['starving', 'resting', 'weakening', 'standing', 'surplus', 'newborn']],
                    colors=[COL[k] for k in ['starving', 'resting', 'weakening', 'standing', 'surplus', 'newborn']],
                    labels=[LABEL[k] for k in ['starving', 'resting', 'weakening', 'standing', 'surplus', 'newborn']], lw=0)
    ax[1].set_ylabel('residents')
    ax[1].set_title(f"Seed {r['seed']} (the page's world): the living by condition (this study's categories; 10-min mean)")
    ax[1].legend(loc='upper right', ncol=2)
    for k, r in enumerate(R):
        c = upto(r['cnt'])
        lw = 1.6 if r['seed'] == 0 else 0.8
        ax[2].plot(hours(c.index), smooth((c['starving'] / c['alive']).values, 30), color=SEEDC[k % 5], lw=lw)
        ax[2].plot(hours(c.index), smooth((c['dormant'] / c['alive']).values, 30), color=SEEDC[k % 5], lw=lw, ls=':')
    ax[2].set_ylim(0, 1)
    ax[2].set_ylabel('share of the living')
    ax[2].set_title('Dormant (dotted) and starving (solid) shares of the living, 30-min mean')
    for k, r in enumerate(R):
        ch = r['changes']
        tmax = min(r['minutes'], END) * 60
        bins = np.arange(0, tmax + 1, 1800)
        b, _ = np.histogram(r['births']['t'], bins)
        e, _ = np.histogram(ch[ch['toS'] == 'ended']['t'], bins)
        ctr = (bins[:-1] + 900) / 3600
        lw = 1.6 if r['seed'] == 0 else 0.8
        ax[3].plot(ctr, b * 2, color=SEEDC[k % 5], lw=lw)
        ax[3].plot(ctr, e * 2, color=SEEDC[k % 5], lw=lw, ls='--')
    ax[3].set_ylabel('per hour')
    ax[3].set_title('Births (solid) and endings (dashed) per hour, 30-min bins')
    ax[3].set_xlabel('hours after arrival')
    for a in ax:
        a.axvline(BURN / 60, color='#999', lw=0.6, ls='--')
    save(fig, 'population')


def fig_colonies(r):
    cols = r['cols']
    one, starv, dorm, newb = r['mats']['one'], r['mats']['starving'], r['mats']['dormant'], r['mats']['newborn']
    T = one.index.values
    step = 5
    sel = (T % step) == 0
    A = one.values[sel].T
    S = np.where(A > 0, starv.values[sel].T / np.maximum(A, 1), np.nan)
    D = np.where(A > 0, (one.values[sel] - dorm.values[sel]).T, np.nan)
    th = T[sel] / 60
    fig, ax = plt.subplots(3, 1, figsize=(11.5, 9.5), sharex=True)
    cmap = LinearSegmentedColormap.from_list('alive', ['#141833', '#46507E', '#7C8FD6', '#C9C2EE', '#F4F0FF'])
    im = ax[0].imshow(A, aspect='auto', cmap=cmap, vmin=0, vmax=4, extent=[th[0], th[-1], len(cols) - 0.5, -0.5], interpolation='nearest')
    ax[0].set_yticks(range(len(cols)), [f'colony {c}' for c in cols], fontsize=7.5)
    ax[0].set_title(f"Seed {r['seed']}: living residents per colony (black: empty, an absence)")
    fig.colorbar(im, ax=ax[0], pad=0.01, fraction=0.025, label='living')
    cmap2 = LinearSegmentedColormap.from_list('st', ['#E9ECF8', '#B98FD0', '#D27565', '#7A2B33'])
    cmap2.set_bad('#141833')
    im2 = ax[1].imshow(S, aspect='auto', cmap=cmap2, vmin=0, vmax=1, extent=[th[0], th[-1], len(cols) - 0.5, -0.5], interpolation='nearest')
    ax[1].set_yticks(range(len(cols)), [f'colony {c}' for c in cols], fontsize=7.5)
    ax[1].set_title('Share of each colony\'s living that is starving (dormant and losing ground); black: empty')
    fig.colorbar(im2, ax=ax[1], pad=0.01, fraction=0.025, label='starving share')
    cmap3 = LinearSegmentedColormap.from_list('up', ['#E9ECF8', '#7CC9B8', '#2E7A6E'])
    cmap3.set_bad('#141833')
    im3 = ax[2].imshow(D, aspect='auto', cmap=cmap3, vmin=0, vmax=3, extent=[th[0], th[-1], len(cols) - 0.5, -0.5], interpolation='nearest')
    ax[2].set_yticks(range(len(cols)), [f'colony {c}' for c in cols], fontsize=7.5)
    ax[2].set_title('Residents awake (not dormant) per colony, with births (white ticks) and endings (red dots)')
    fig.colorbar(im3, ax=ax[2], pad=0.01, fraction=0.025, label='awake')
    ci = {c: k for k, c in enumerate(cols)}
    b = r['births']
    ax[2].scatter(b['t'] / 3600, [ci[c] for c in b['colony']], marker='|', s=40, color='white', lw=1.1)
    ch = r['changes']
    e = ch[ch['toS'] == 'ended']
    ax[2].scatter(e['t'] / 3600, [ci[c] for c in e['colony']], marker='.', s=10, color='#D27565')
    ax[2].set_xlabel('hours after arrival')
    save(fig, 'colonies')


def concurrency(R, burn):
    """Pooled over runs, after the adjustment: the observed per-minute totals and the time-shift null's."""
    out = {}
    for what in ['starving', 'lowf', 'dormant', 'one']:
        obs, nul = [], []
        for r in R:
            M = r['mats'][what]
            M = M.loc[(M.index > burn) & (M.index <= END)].values
            tot = M.sum(axis=1)
            obs.append(tot)
            nul.append(shift_null(M, n=300, seed=r['seed'], stat=lambda Y: Y.sum(axis=1)))
        out[what] = (obs, nul)
    return out


def extent(R, burn, what='starving'):
    """Colonies with at least one resident in `what` at once, observed and under the null."""
    obs, nul = [], []
    for r in R:
        M = (r['mats'][what].loc[lambda d: (d.index > burn) & (d.index <= END)].values > 0).astype(float)
        obs.append(M.sum(axis=1))
        nul.append(shift_null(M, n=300, seed=100 + r['seed'], stat=lambda Y: Y.sum(axis=1)))
    return obs, nul


def fig_collective(R):
    C = concurrency(R, BURN)
    fig, ax = plt.subplots(2, 2, figsize=(11.5, 8.2))
    obs, nul = C['starving']
    o = np.concatenate(obs)
    nl = np.concatenate([x.ravel() for x in nul])
    bins = np.arange(-0.5, max(o.max(), nl.max()) + 1.5)
    ax[0, 0].hist(nl, bins=bins, density=True, color='#C9C2EE', label='null: colonies shifted in time')
    ax[0, 0].hist(o, bins=bins, density=True, histtype='step', color='#D27565', lw=2, label='observed')
    ax[0, 0].set_title('Residents starving at once (all colonies)')
    ax[0, 0].set_xlabel('starving residents in the same minute')
    ax[0, 0].legend()
    eo, en = extent(R, BURN)
    eo = np.concatenate(eo)
    enl = np.concatenate([x.ravel() for x in en])
    bins = np.arange(-0.5, 14.5)
    ax[0, 1].hist(enl, bins=bins, density=True, color='#C9C2EE', label='null')
    ax[0, 1].hist(eo, bins=bins, density=True, histtype='step', color='#D27565', lw=2, label='observed')
    ax[0, 1].set_title('Colonies with a starving resident at once')
    ax[0, 1].set_xlabel('colonies')
    ax[0, 1].legend()
    # Events: the starving count at or above its own 90th percentile (pooled), for at least 3 minutes.
    thr = np.percentile(o, 90)
    evs = []
    for r, x in zip(R, obs):
        e = threshold_events(x, thr, min_len=3)
        e['seed'] = r['seed']
        evs.append(e)
    E = pd.concat(evs)
    ax[1, 0].scatter(E['dur'], E['peak'], s=14, color='#D27565', alpha=0.7)
    ax[1, 0].set_xscale('log')
    ax[1, 0].set_xlabel('duration (minutes, log)')
    ax[1, 0].set_ylabel('peak starving at once')
    ax[1, 0].set_title(f'Episodes: starving ≥ {thr:.0f} at once for ≥ 3 min\n({len(E)} in {sum(len(x) for x in obs) / 60:.0f} h, five seeds)')
    # Event-triggered averages: births, wakes, endings and the living, around each episode's start.
    win = 120
    trig = {'alive': [], 'births': [], 'endings': [], 'wakes': [], 'standing': []}
    for r, e in zip(R, evs):
        c = r['cnt'].loc[(r['cnt'].index > BURN) & (r['cnt'].index <= END)]
        ch = r['changes']
        ev = r['events']
        base = c.index[0]
        bm = np.bincount(np.ceil(r['births']['t'] / 60).astype(int), minlength=r['minutes'] + 2)
        em = np.bincount(np.ceil(ch[ch['toS'] == 'ended']['t'] / 60).astype(int), minlength=r['minutes'] + 2)
        wm = np.bincount(np.ceil(ev[ev['kind'] == 'wake']['t'] / 60).astype(int), minlength=r['minutes'] + 2)
        for s0 in e['start']:
            m0 = base + s0
            lo, hi = m0 - win, m0 + win
            if lo < base or hi > c.index[-1]:
                continue
            trig['alive'].append(c.loc[lo:hi, 'alive'].values - c.loc[m0, 'alive'])
            trig['standing'].append(c.loc[lo:hi, 'standing'].values + c.loc[lo:hi, 'surplus'].values)
            trig['births'].append(bm[lo:hi + 1])
            trig['endings'].append(em[lo:hi + 1])
            trig['wakes'].append(wm[lo:hi + 1])
    x = np.arange(-win, win + 1)
    a2 = ax[1, 1]
    for k, colr, lab in [('endings', '#D27565', 'endings / min (×10)'), ('births', '#2E7A6E', 'births / min (×10)'), ('wakes', '#7C8FD6', 'wakes / min (×10)')]:
        if trig[k]:
            a2.plot(x, smooth(np.mean(trig[k], axis=0) * 10, 9), color=colr, label=lab)
    if trig['alive']:
        a2.plot(x, np.mean(trig['alive'], axis=0), color='#2E3A73', lw=1.8, label='living (change from onset)')
    a2.axvline(0, color='#999', lw=0.6)
    a2.set_xlabel('minutes from an episode\'s onset')
    a2.set_title(f'Around an episode\'s onset\n(mean of {len(trig["alive"])})')
    a2.legend(loc='center right')
    save(fig, 'collective')
    return C, E, thr


def fig_matter(R):
    r = R[0]
    P = r['pools']
    th = hours(P.index)
    fig, ax = plt.subplots(3, 1, figsize=(11, 9.5), sharex=True)
    layers = [('bodies', 'living bodies', '#7C8FD6'), ('res_colony', 'residue on colony ground', '#C9C2EE'), ('res_colonyWater', 'residue in colony water', '#9CB4D8'),
              ('contourLabile', 'contours, labile', '#E8B87A'), ('contourStable', 'contours, remnant', '#B88A5A'), ('res_water', 'residue, water beyond colonies', '#46507E'), ('res_open', 'residue, open land beyond colonies', '#2E3A73')]
    ax[0].stackplot(th, [P[k].values for k, _, _ in layers], colors=[c for _, _, c in layers], labels=[l for _, l, _ in layers], lw=0)
    ax[0].set_ylabel('matter')
    ax[0].set_title(f"Seed {r['seed']}: where the world's matter is (total {P['total'].iloc[-1]:.4f}, conserved)")
    ax[0].legend(loc='center right', ncol=1, fontsize=7.5)
    flows = [('up_living', 'uptake: the living\'s shed', '#7C8FD6'), ('up_dead', 'uptake: the dead\'s remains', '#B88A5A'), ('up_gift', 'uptake: gifts (support)', '#7CC9B8'),
             ('up_contour', 'uptake: contours directly', '#E8B87A'), ('up_abroad', 'uptake: another colony\'s ground', '#D27565')]
    for k, lab, colr in flows:
        d = np.diff(P[k].values) * 60
        ax[1].plot(th[1:], smooth(d, 30), color=colr, label=lab)
    wd = np.diff(P['weathered'].values) * 60
    ax[1].plot(th[1:], smooth(wd, 30), color='#46507E', ls='--', label='weathered back to the ground')
    ax[1].set_ylabel('matter per hour')
    ax[1].set_title('Flows (30-min mean): uptake by source, and weathering')
    ax[1].legend(ncol=2, fontsize=7.5)
    c = r['cnt']
    ax[2].plot(hours(c.index), smooth(c['body'].values, 10), color='#7C8FD6', label='living bodies (from samples)')
    ax2 = ax[2].twinx()
    b, _ = np.histogram(r['births']['t'], np.arange(0, r['minutes'] * 60 + 1800, 1800))
    ax2.bar((np.arange(len(b)) * 1800 + 900) / 3600, b * 2, width=0.45, color='#7CC9B8', alpha=0.55, label='births per hour')
    pot = r['pot'].sum(axis=1)
    ax2.plot(hours(pot.index), smooth(pot.values / 10.0, 6), color='#2E7A6E', label='places that could take a newborn (÷10)')
    ax[2].set_ylabel('matter')
    ax2.set_ylabel('per hour, places ÷ 10')
    ax[2].set_title('Living matter, births, and the ground able to take a newborn')
    ax[2].legend(loc='upper left')
    ax2.legend(loc='upper right')
    ax[2].set_xlabel('hours after arrival')
    save(fig, 'matter')


def fig_lives(r, t0h=6, t1h=9):
    s = r['samples']
    w = s[(s['t'] >= t0h * 3600) & (s['t'] <= t1h * 3600)]
    keys = w.groupby('key')['t'].count().sort_values(ascending=False).index[:40]
    fig, ax = plt.subplots(figsize=(11.5, 5.2))
    for k in keys:
        x = w[w['key'] == k]
        ax.plot(x['t'] / 3600, x['fill'], color='#7C8FD6', lw=0.6, alpha=0.55)
        st = x[x['stage'] == 4]
        ax.scatter(st['t'] / 3600, st['fill'], s=1.2, color='#46507E', alpha=0.6)
    for y, lab in [(RELEASE, 'release gate 0.70'), (LEAVE, 'wake 0.55'), (ENTER, 'dormancy 0.40'), (SPENT, 'end 0.12')]:
        ax.axhline(y, color='#999', lw=0.7, ls='--')
        ax.text(t1h + 0.02, y, lab, va='center', fontsize=7.5, color='#555')
    ch = r['changes']
    e = ch[(ch['toS'] == 'ended') & (ch['t'] >= t0h * 3600) & (ch['t'] <= t1h * 3600)]
    ax.scatter(e['t'] / 3600, np.full(len(e), SPENT), marker='x', color='#D27565', s=18, label='an ending')
    b = r['births']
    b = b[(b['t'] >= t0h * 3600) & (b['t'] <= t1h * 3600)]
    ax.scatter(b['t'] / 3600, np.zeros(len(b)), marker='^', color='#2E7A6E', s=18, label='a birth')
    ax.set_xlim(t0h, t1h)
    ax.set_ylim(-0.03, 1.02)
    ax.set_xlabel('hours after arrival')
    ax.set_ylabel('fill (body / need)')
    ax.set_title(f"Seed {r['seed']}, {t0h}–{t1h} h: every resident's fill (dots: dormant)")
    ax.legend(loc='upper right')
    save(fig, 'lives')


def fig_longrun(r):
    """Seed 0 over its whole record (48 h): the living, the colonies occupied, the starving share, and turnover."""
    c = r['cnt']
    one = r['mats']['one']
    fig, ax = plt.subplots(3, 1, figsize=(11, 7.2), sharex=True)
    th = hours(c.index)
    ax[0].plot(th, smooth(c['alive'].values, 10), color='#2E3A73', lw=1.4, label='living (10-min mean)')
    ax[0].plot(th, smooth((c['alive'] - c['dormant']).values, 10), color='#7CC9B8', lw=1.2, label='awake (not dormant)')
    for lo, hi in [(BURN, 1440), (1440, r['minutes'])]:
        seg = c.loc[(c.index > lo) & (c.index <= hi), 'alive']
        if len(seg):
            ax[0].hlines(seg.mean(), lo / 60, hi / 60, color='#D27565', lw=1.2, ls='--')
            ax[0].text((lo + hi) / 120, seg.mean() + 1.2, f"{lo // 60}–{hi // 60} h: mean {seg.mean():.1f}", ha='center', fontsize=8, color='#7A2B33')
    ax[0].set_ylabel('residents')
    ax[0].legend(loc='upper right')
    ax[0].set_title(f"Seed {r['seed']} (the page's world) over {r['minutes'] / 60:.0f} hours")
    ax[1].step(hours(one.index), (one > 0).sum(axis=1).values, where='post', color='#46507E', lw=1)
    ax[1].set_ylabel('colonies with life')
    ax[1].set_ylim(0, 13.5)
    ax[2].plot(th, smooth((c['starving'] / c['alive']).values, 30), color='#D27565', lw=1.2, label='starving share (30-min mean)')
    ax[2].plot(th, smooth((c['dormant'] / c['alive']).values, 30), color='#46507E', lw=1.2, ls=':', label='dormant share')
    ax[2].set_ylim(0, 1)
    ax[2].set_ylabel('share')
    ax[2].legend(loc='center right')
    ax[2].set_xlabel('hours after arrival')
    for a in ax:
        a.axvline(BURN / 60, color='#999', lw=0.6, ls='--')
        a.axvline(24, color='#999', lw=0.6, ls=':')
    save(fig, 'longrun')


if __name__ == '__main__':
    import glob
    paths = sorted(glob.glob(os.path.join(analyse.HERE, 'runs', 's92_ahab12_s*.json.gz')))
    R = [analyse.process(p) for p in paths]
    fig_population(R)
    fig_colonies(R[0])
    fig_collective(R)
    fig_matter(R)
    fig_lives(R[0])
    fig_longrun(R[0])
