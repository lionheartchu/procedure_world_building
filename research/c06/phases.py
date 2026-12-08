"""Study 92 (docs/92): do collective phases emerge? Windowed indicators of the collective condition, their regimes,
persistence and periodicity, the colonies' synchrony against the time-shift null, and which present conditions precede
decline or renewal.

    python3 phases.py [--burn MINUTES]
"""
import json
import os
import glob
import numpy as np
import pandas as pd
from scipy import signal, stats
from sklearn.mixture import GaussianMixture
import analyse
from s92 import shift_null

BURN = analyse.BURN
END = analyse.END
WIN, STEP = 30, 10   # minutes


def windows(r):
    """Every STEP minutes after the adjustment, the condition over the last WIN minutes, and what follows in the next 60."""
    c = r['cnt']
    M = r['mats']
    ch, ev, bi = r['changes'], r['events'], r['births']
    tmax = min(r['minutes'], END)
    endm = np.bincount(np.ceil(ch[ch['toS'] == 'ended']['t'] / 60).astype(int), minlength=tmax + 2)
    birm = np.bincount(np.ceil(bi['t'] / 60).astype(int), minlength=tmax + 2)
    wakm = np.bincount(np.ceil(ev[ev['kind'] == 'wake']['t'] / 60).astype(int), minlength=tmax + 2)
    gifm = np.bincount(np.ceil(ev[ev['kind'] == 'give']['t'] / 60).astype(int), minlength=tmax + 2)
    P = r['pools']
    rows = []
    for m in range(BURN + WIN, tmax - 60 + 1, STEP):
        w = c.loc[m - WIN + 1:m]
        one = M['one'].loc[m - WIN + 1:m].values
        starv = M['starving'].loc[m - WIN + 1:m].values
        rows.append({
            'seed': r['seed'], 'minute': m,
            'alive': w['alive'].mean(),
            'starvingShare': (w['starving'] / w['alive']).mean(),
            'dormantShare': (w['dormant'] / w['alive']).mean(),
            'awake': (w['alive'] - w['dormant']).mean(),
            'extent': (starv > 0).sum(axis=1).mean(),
            'empty': (one == 0).sum(axis=1).mean(),
            'meanFill': w['meanFill'].mean(),
            'body': w['body'].mean(),
            'births': birm[m - WIN + 1:m + 1].sum(), 'endings': endm[m - WIN + 1:m + 1].sum(),
            'wakes': wakm[m - WIN + 1:m + 1].sum(), 'gifts': gifm[m - WIN + 1:m + 1].sum(),
            'residueColony': P.loc[m, 'res_colony'], 'contours': P.loc[m, 'contourLabile'] + P.loc[m, 'contourStable'],
            'potential': r['pot'].loc[:m].iloc[-1].sum(),
            'trend': (w['alive'].iloc[-1] - w['alive'].iloc[0]) / (WIN / 60),
            # What follows: the living and living matter an hour on.
            'nextAlive': c.loc[m + 60, 'alive'] - c.loc[m, 'alive'],
            'nextBody': c.loc[m + 60, 'body'] - c.loc[m, 'body'],
        })
    return pd.DataFrame(rows)


def acf_time(x, max_lag=600):
    """The lag (minutes) at which the autocorrelation first falls below 1/e."""
    x = np.asarray(x, dtype=float) - np.mean(x)
    n = len(x)
    if n < 20 or np.var(x) == 0:
        return None
    ac = np.correlate(x, x, mode='full')[n - 1:] / (np.var(x) * n)
    below = np.where(ac[:max_lag] < 1 / np.e)[0]
    return int(below[0]) if len(below) else None


def ar1_spectrum_test(x):
    """Welch spectrum of a series against an AR(1) (red noise) of the same lag-1 correlation: the strongest peak's ratio
    to the red-noise level and its period (minutes). A ratio well above ~3 would suggest a rhythm; near 1, none."""
    x = np.asarray(x, dtype=float) - np.mean(x)
    f, p = signal.welch(x, fs=1.0, nperseg=min(len(x), 512))
    a = np.corrcoef(x[:-1], x[1:])[0, 1]
    red = (1 - a ** 2) / (1 - 2 * a * np.cos(2 * np.pi * f) + a ** 2)
    red *= p[1:].mean() / red[1:].mean()
    k = np.argmax(p[1:] / red[1:]) + 1
    return {'lag1': round(float(a), 3), 'peakRatio': round(float(p[k] / red[k]), 2), 'periodMin': round(float(1 / f[k]), 1)}


def main():
    paths = sorted(glob.glob(os.path.join(analyse.HERE, 'runs', 's92_ahab12_s*.json.gz')))
    R = [analyse.process(p) for p in paths]
    W = pd.concat([windows(r) for r in R], ignore_index=True)
    out = {'burn': BURN, 'win': WIN, 'step': STEP, 'nWindows': len(W)}
    # Synchrony of the colonies: the variance of the world's total against colonies shifted independently in time.
    sync = {}
    for what in ['starving', 'dormant', 'one', 'standing']:
        ratios, ps = [], []
        for r in R:
            Mx = r['mats'][what]
            Mx = Mx.loc[(Mx.index > BURN) & (Mx.index <= END)].values.astype(float)
            if len(Mx) < 120:
                continue
            obs = Mx.sum(axis=1).var()
            nul = shift_null(Mx, n=400, seed=7 + r['seed'], stat=lambda Y: Y.sum(axis=1).var())
            ratios.append(obs / nul.mean())
            ps.append((np.sum(nul <= obs) + 1) / (len(nul) + 1))
        sync[what] = {'varianceRatio': [round(x, 3) for x in ratios], 'pLower': [round(x, 4) for x in ps]}
    out['synchrony'] = sync
    # Colony-to-colony correlation of starving share and of living count (pairs, pooled), after the adjustment.
    pc = {'starving': [], 'one': []}
    for r in R:
        for what in pc:
            Mx = r['mats'][what].loc[lambda d: (d.index > BURN) & (d.index <= END)]
            Mx = Mx.loc[:, Mx.std() > 0]
            if Mx.shape[1] < 2 or len(Mx) < 120:
                continue
            Cm = np.corrcoef(Mx.values.T)
            iu = np.triu_indices_from(Cm, 1)
            pc[what].extend(Cm[iu].tolist())
    out['pairCorrelation'] = {k: {'mean': round(float(np.mean(v)), 3), 'q10': round(float(np.percentile(v, 10)), 3), 'q90': round(float(np.percentile(v, 90)), 3), 'n': len(v)} for k, v in pc.items() if v}
    # Persistence and rhythm of the world's living count and starving share.
    pers = []
    for r in R:
        c = r['cnt'].loc[(r['cnt'].index > BURN) & (r['cnt'].index <= END)]
        if len(c) < 240:
            continue
        pers.append({'seed': r['seed'], 'aliveAcfMin': acf_time(c['alive']), 'starvingAcfMin': acf_time(c['starving'] / c['alive']),
                     'bodyAcfMin': acf_time(c['body']), 'aliveSpectrum': ar1_spectrum_test(c['alive']), 'bodySpectrum': ar1_spectrum_test(c['body'])})
    out['persistence'] = pers
    # Regimes: Gaussian mixtures over the standardised windowed condition; BIC by number of components.
    feats = ['alive', 'starvingShare', 'extent', 'empty', 'awake', 'trend']
    X = W[feats].values
    X = (X - X.mean(axis=0)) / X.std(axis=0)
    bic = {}
    for k in range(1, 6):
        g = GaussianMixture(k, covariance_type='full', random_state=0, n_init=4).fit(X)
        bic[k] = round(float(g.bic(X)), 1)
    out['regimesBIC'] = bic
    out['bimodality'] = {f: round(float(stats.kurtosis(W[f])), 3) for f in feats}
    # What precedes decline and renewal: correlation of each present condition with the hour that follows.
    pred = {}
    for f in ['alive', 'starvingShare', 'dormantShare', 'awake', 'extent', 'empty', 'meanFill', 'body', 'births', 'endings', 'wakes', 'gifts', 'residueColony', 'contours', 'potential', 'trend']:
        pred[f] = {'nextAlive': round(float(stats.spearmanr(W[f], W['nextAlive']).statistic), 3), 'nextBody': round(float(stats.spearmanr(W[f], W['nextBody']).statistic), 3)}
    out['predictors'] = pred
    # The hour that follows, as a class (decline: two or more fewer living an hour on; regeneration: two or more more;
    # else holding), and how the present conditions differ between classes (median, and the effect size of each
    # against 'holding': the difference in medians over the pooled interquartile range).
    W['next'] = np.where(W['nextAlive'] <= -2, 'decline', np.where(W['nextAlive'] >= 2, 'regeneration', 'holding'))
    out['nextClassShare'] = W['next'].value_counts(normalize=True).round(3).to_dict()
    cls = {}
    for f in ['alive', 'starvingShare', 'dormantShare', 'awake', 'extent', 'empty', 'meanFill', 'body', 'births', 'endings', 'wakes', 'gifts', 'residueColony', 'contours', 'potential', 'trend']:
        iqr = float(W[f].quantile(0.75) - W[f].quantile(0.25)) or 1e-9
        med = W.groupby('next')[f].median()
        cls[f] = {k: round(float(v), 3) for k, v in med.items()}
        cls[f]['effectDecline'] = round(float((med.get('decline', np.nan) - med.get('holding', np.nan)) / iqr), 2)
        cls[f]['effectRegeneration'] = round(float((med.get('regeneration', np.nan) - med.get('holding', np.nan)) / iqr), 2)
    out['byNextClass'] = cls
    out['windowStats'] = W.describe().round(3).to_dict()
    W.to_csv(os.path.join(analyse.HERE, 'runs', 's92_windows.csv'), index=False)
    with open(os.path.join(analyse.HERE, 's92_phases.json'), 'w') as f:
        json.dump(out, f, indent=1, default=float)
    print(json.dumps({k: out[k] for k in ['synchrony', 'pairCorrelation', 'persistence', 'regimesBIC', 'bimodality']}, indent=1, default=float))
    top = sorted(pred.items(), key=lambda kv: -abs(kv[1]['nextAlive']))[:8]
    print('strongest predictors of the next hour\'s living count:', top)


if __name__ == '__main__':
    main()
