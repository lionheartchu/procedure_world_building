"""Study 92 (docs/92): loading and measures for the collective-vitality runs (research/c06/collective.mjs).

Everything here reads the simulation's own record. The analytical categories are derived from the simulation's own
thresholds (lib/lifecycle.js DORMANCY and the release gate), stated where they are defined; they are categories of this
study, not states of the simulation.
"""
import gzip
import json
import numpy as np
import pandas as pd

STAGES = {0: 'forming', 1: 'holding', 2: 'receding', 3: 'releasing', 4: 'dormant', 5: 'ended'}

# The simulation's thresholds (lib/lifecycle.js): dormancy entered below 0.40 of need, left at 0.55, ended at 0.12;
# a standing resident may recede and release only at 0.70 or more.
ENTER, LEAVE, SPENT, RELEASE = 0.40, 0.55, 0.12, 0.70
# Upkeep without uptake: 1/2500 of need a second standing, 1/3000 dormant: about 0.10-0.12 of fill in 5 minutes.
# A resident whose fill falls by more than half of that over 5 minutes is losing ground (taking up less than half of
# what it spends); one whose fill rises by as much is gaining.
SLOPE_WIN = 300.0
LOSING, GAINING = -0.05, 0.05


def load(path):
    with gzip.open(path) as f:
        return json.load(f)


def samples_frame(run):
    cols = run['SAMPLE_COLUMNS']
    df = pd.DataFrame(run['samples'], columns=cols)
    df['key'] = df['colony'].astype(str) + ':' + df['id'].astype(str)
    return df


def add_trajectory(df, every):
    """Fill's change over the last SLOPE_WIN seconds, per resident (NaN for its first SLOPE_WIN seconds)."""
    lag = int(round(SLOPE_WIN / every))
    df = df.sort_values(['key', 't']).copy()
    g = df.groupby('key', sort=False)
    prev_fill = g['fill'].shift(lag)
    prev_t = g['t'].shift(lag)
    ok = (df['t'] - prev_t).between(SLOPE_WIN - 1e-6, SLOPE_WIN + every * 0.5)
    df['dfill5'] = np.where(ok, df['fill'] - prev_fill, np.nan)
    return df


def classify(df):
    """This study's analytical categories (not simulation states), from stage, fill and its 5-minute change.

    newborn   forming (a seedling gathering before it stands)
    surplus   standing (holding, receding, releasing) at 0.70 or more: able to release
    standing  holding at 0.40-0.70 and not losing ground
    weakening holding and losing ground (fill falling by more than half its upkeep over 5 min)
    resting   dormant and not losing ground: replenished at least half as fast as it spends (conservation)
    starving  dormant and losing ground: heading for its end (0.12) within minutes unless matter reaches it
    """
    st = df['stage'].map(STAGES)
    losing = df['dfill5'] < LOSING
    cat = np.select(
        [st == 'forming',
         st.isin(['receding', 'releasing']) | ((st == 'holding') & (df['fill'] >= RELEASE)),
         (st == 'holding') & ~losing,
         (st == 'holding') & losing,
         (st == 'dormant') & ~losing,
         (st == 'dormant') & losing],
        ['newborn', 'surplus', 'standing', 'weakening', 'resting', 'starving'], default='other')
    df = df.copy()
    df['cat'] = cat
    df['low'] = df['fill'] < ENTER
    return df


CATS = ['newborn', 'surplus', 'standing', 'weakening', 'resting', 'starving']


def per_minute(df):
    """Counts by category, stage and colony at the last sample in each minute (the state at the minute's end)."""
    df = df.copy()
    df['minute'] = np.ceil(df['t'] / 60.0 - 1e-9).astype(int)
    last_t = df.groupby('minute')['t'].transform('max')
    snap = df[df['t'] == last_t]
    counts = snap.pivot_table(index='minute', columns='cat', values='id', aggfunc='count', fill_value=0)
    for c in CATS:
        if c not in counts:
            counts[c] = 0
    counts = counts[CATS]
    counts['alive'] = counts.sum(axis=1)
    counts['dormant'] = snap[snap['stage'] == 4].groupby('minute')['id'].count().reindex(counts.index, fill_value=0)
    counts['low'] = snap[snap['low']].groupby('minute')['id'].count().reindex(counts.index, fill_value=0)
    counts['meanFill'] = snap.groupby('minute')['fill'].mean()
    counts['body'] = (snap['fill'] * snap['need']).groupby(snap['minute']).sum()
    return counts, snap


def colony_minute(snap, colonies, what):
    """colony x minute matrix of a per-resident boolean or value summed over a colony's living residents."""
    m = snap.pivot_table(index='minute', columns='colony', values=what, aggfunc='sum', fill_value=0)
    return m.reindex(columns=colonies, fill_value=0)


def events_frame(run):
    rows = []
    for e in run['events']:
        t, col, kind, res = e[0], e[1], e[2], e[3]
        matter = e[4] if len(e) > 4 and isinstance(e[4], (int, float)) else np.nan
        rows.append((t, col, kind, res, matter))
    return pd.DataFrame(rows, columns=['t', 'colony', 'kind', 'resident', 'matter'])


def changes_frame(run):
    df = pd.DataFrame(run['changes'], columns=['t', 'colony', 'id', 'from', 'to', 'fill', 'contour'])
    df['fromS'] = df['from'].map(STAGES)
    df['toS'] = df['to'].map(STAGES)
    return df


def births_frame(run):
    return pd.DataFrame(run['births'], columns=['t', 'colony', 'id', 'need', 'x', 'z', 'onRemains', 'm'])


def runs_of(mask):
    """Start and end indices (end exclusive) of the runs of True in a boolean array."""
    m = np.asarray(mask, dtype=bool)
    if not m.any():
        return []
    d = np.diff(np.r_[0, m.astype(int), 0])
    return list(zip(np.where(d == 1)[0], np.where(d == -1)[0]))


def dormancy_episodes(changes, samples):
    """Every dormancy: when it began and ended, how (woke: back to holding; ended: died dormant; open: still dormant
    when the record stops), how long, and the lowest fill sampled in it."""
    ch = changes.sort_values('t')
    eps = []
    open_ = {}
    for row in ch.itertuples(index=False):
        key = f'{row.colony}:{row.id}'
        if row.toS == 'dormant':
            open_[key] = (row.t, row.fromS)
        elif row.fromS == 'dormant' and key in open_:
            t0, via = open_.pop(key)
            eps.append((key, row.colony, t0, row.t, via, 'woke' if row.toS == 'holding' else row.toS))
    tmax = samples['t'].max()
    for key, (t0, via) in open_.items():
        eps.append((key, int(key.split(':')[0]), t0, tmax, via, 'open'))
    ep = pd.DataFrame(eps, columns=['key', 'colony', 't0', 't1', 'via', 'outcome'])
    ep['dur'] = ep['t1'] - ep['t0']
    # (The lowest fill sampled within each dormancy.)
    s = samples[samples['stage'] == 4][['key', 't', 'fill']]
    lows = []
    for e in ep.itertuples(index=False):
        x = s[(s['key'] == e.key) & (s['t'] >= e.t0) & (s['t'] <= e.t1)]['fill']
        lows.append(x.min() if len(x) else np.nan)
    ep['lowFill'] = lows
    return ep


def lives(run, changes, births):
    """One row per resident that lived after arrival: born (None if it stood at arrival), ended (None if alive at the
    end), and whether it was a newborn of the run."""
    arr = pd.DataFrame(run['arrival'], columns=['colony', 'id', 'stage', 'fill', 'need', 'x', 'z', 'contour'])
    arr = arr[arr['stage'] != 5]
    rows = {}
    for a in arr.itertuples(index=False):
        rows[f'{a.colony}:{a.id}'] = {'key': f'{a.colony}:{a.id}', 'colony': a.colony, 'born': None, 'need': a.need, 'founder': True}
    for b in births.itertuples(index=False):
        rows[f'{b.colony}:{b.id}'] = {'key': f'{b.colony}:{b.id}', 'colony': b.colony, 'born': b.t, 'need': b.need, 'founder': False}
    ends = changes[changes['toS'] == 'ended']
    for e in ends.itertuples(index=False):
        k = f'{e.colony}:{e.id}'
        if k in rows:
            rows[k]['ended'] = e.t
            rows[k]['endedFrom'] = e.fromS
            rows[k]['contour'] = e.contour
    df = pd.DataFrame(rows.values())
    if 'ended' not in df:
        df['ended'] = np.nan
    return df


def shift_null(mat, n=500, seed=0, stat=None):
    """Time-shift surrogates: each colony's series (a column of `mat`, minutes x colonies) circularly shifted by its
    own random offset, then summed across colonies. Each colony keeps its own dynamics (its level, its fluctuations,
    their durations) while any timing shared between colonies is broken. `stat(total)` is computed per surrogate."""
    rng = np.random.default_rng(seed)
    X = np.asarray(mat, dtype=float)
    T = X.shape[0]
    out = []
    for _ in range(n):
        Y = np.empty_like(X)
        for j in range(X.shape[1]):
            Y[:, j] = np.roll(X[:, j], rng.integers(0, T))
        out.append(stat(Y))
    return np.array(out)


def threshold_events(series, thr, min_len=1):
    """Contiguous runs (in minutes) where the series is at or above `thr`: start, end, duration, peak, area."""
    v = np.asarray(series, dtype=float)
    ev = []
    for a, b in runs_of(v >= thr):
        if b - a < min_len:
            continue
        seg = v[a:b]
        ev.append((a, b, b - a, seg.max(), seg.sum()))
    return pd.DataFrame(ev, columns=['start', 'end', 'dur', 'peak', 'area'])
