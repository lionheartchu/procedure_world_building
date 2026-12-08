# 96. Body as a reach (C2): an initial proof of concept (C06)

> **Status: checkpointed as an exploratory functional prototype (2026-12-05); refined in Study 97.** Headless only, behind a research flag (`C2` in
> `research/c06/collective.mjs`; module `research/c06/c2reach.mjs`). Seed 0, one configuration and one targeted
> adjustment. The Habitat, the approved release, Study 94 and the baseline ecology are untouched. Study 95 was
> checkpointed first (`41555b5`) as a negative result.

## What happened, in plain language

Each colony's large tissue was given a longer reach than its small residents. It slowly gathered dry residue lying
beyond every colony and away from any resident, held it, and gave it back only to start and carry a new life.

**It worked as a gatherer and as a seeder, but not yet as a nurse.**
- **Places that had been dead came back in pulses.** Colonies 7, 9 and 11 had no life after the first hours in the
  baseline. Their tissues gathered about a newborn's share each over a few hours, laid it at their best place, and
  pioneers rose there.
- **Every pioneer still lived alone, for about 25 minutes, as before.** No pair formed.
- **Colony 5 stayed empty.** Its tissue had almost nothing to gather.
- **The six core colonies were not affected.** Two colonies outside the core changed in the corrected run (below).

### Which run each finding comes from (added in Study 97)

- **The corrected 12 h run (`c2_reach3_s0`), the only run in which the tissue seeded:**
  - the revival of colonies 7, 9 and 11, and what each gathered and gave (the table and figure);
  - the pioneers' lives (median 26 minutes), none overlapping a second.
  - Two changes this study missed until Study 97:
    - colony 6, continuously re-occupied by single lives in the baseline (98% of 3–12 h), was occupied 48%;
    - colony 0 rose from 14% to 74%, with 205 minutes of two or more living.

    Neither is its own tissue's doing (colony 0's gathered 0.007); the cause is not established.
  - Over 3–12 h, the six core colonies (1, 3, 4, 8, 10, 12) stayed fully occupied. Against the baseline:
    - living 20.5 against 19.1;
    - births 16.6 against 16.1 an hour.
- **The bug-affected 24 h run (`c2_reach_s0`): gathering and lone support only, no seeding happened.**
  - the pool beyond reach falling 43%;
  - 1.3 held idle at the end;
  - core colonies occupied throughout;
  - births 15.8 against 14.3 an hour;
  - living 18.5 against 18.2.

  The second 16 h run (`c2_reach2_s0`) had the same bug and is not used.

## The mechanism (`c2reach.mjs`)

- **Gather.** Every colony's tissue gathers from dry cells beyond every colony's ground:
  - within 3 m of its own edge (each cell goes to the nearest colony);
  - never within 1.7 m of any living resident, so nothing a resident could take up is taken;
  - at about a quarter of what lies there per hour (time constant 3 h), up to 0.5 held.
- **Hold.** What it gathered is one more place in the ledger (conserved; largest drift 0.00024 over 24 h).
- **Give,** only for a new life:
  - *seed:* while its colony has no one living, lay the shortfall at its best establishment place (C03's rule), up to
    just over a newborn's share;
  - *lone:* a lone pioneer is given its upkeep at its foot (Study 95's one working lever).
- **Provisional assumptions,** not a finished mechanism:
  - every tissue gathers, an abandoned colony's remains included;
  - nothing gathered is lost;
  - the 3 m range and the rate are judgements from Study 95's measurements (nearly all dry unreachable matter lies
    within 3 m of a colony).

**Runs** (seed 0, against Study 92's stored run):
1. **The first configuration, 24 h.** It kept 0.15 back for the pioneer before seeding.
2. **The targeted adjustment, 12 h.** Seed just past a share with no reserve, because the abandoned places' best
   ground already held 78–91% of a share.

**A bug, found and fixed.** The first configuration could not seed at all: the module read the space's renewal
settings instead of C03's establishment rule. The same bug was in Study 95's store; doc 95 is corrected. Run 2 is the
corrected run.

## Results (observed)

**1. Did the tissue reclaim previously inaccessible matter?** Yes.
- Over the 24 h run, tissues gathered 1.68, and the pool beyond reach at 24 h fell from 1.80 to 1.04 (−43%).
- In the corrected run, 0.63 of reclaimed matter was taken up by residents within 12 h.
- The geography holds. Colonies 7, 9 and 11 each gathered 0.13–0.17, core colony 1 gathered 0.29 (and held it
  unused), and colony 5 gathered nothing.

**2. Did it make a meaningful difference?**

| Colony | Occupied 3–12 h, baseline | With C2 | What happened |
|---|---|---|---|
| 9 | 7% | 38% | one seeding at 3:40 (0.09) restarted four single lives (3:38–5:40); two more at 10:01 and 10:45 |
| 11 | 0% | 25% | five pioneers between 3:07 and 11:18 |
| 7 | 0% | 18% | four pioneers between 3:03 and 8:34 |
| 5 | (empty) | (empty) | no external residue: unchanged |

- **Each pioneer still lived about 25 minutes alone.** Lone pioneers' median life was 26 minutes against the
  baseline's 27.5.
- **No pioneer overlapped a second.** The only time colony 9 held two living was 2:00–3:00, before it emptied.
- **The tissue spends its gathered matter starting lives, not carrying them:** colony 9 gave 0.136 to seeding and
  0.031 to support.
- **The established colonies were not harmed** (24 h run, gathering and lone support only; in the corrected run colony
  6 lost occupancy, see "Which run each finding comes from"). Core colonies stayed occupied throughout, births rose from
  14.3 to 15.8 an hour, and the living were unchanged (18.5 against 18.2).

![Colony 9: what its tissue gathered, held and gave; its residents](images/c06-s96-colony9.png)

**3. New behaviour worth developing.** The places that need renewal are the ones the small residents cannot sustain;
the large tissue can bring them back to life. It is a tissue-seeded renewal:
- the large tissue gathers dispersed matter over hours;
- when its place is empty, it lays that matter at its foot;
- a chain of short lives follows, each on the previous one's remains;
- the place goes quiet again until enough has gathered.

Geography decides where this can happen.

## What we could see in the Habitat (proposal, not built)

- **Gathering:** over hours, the ground around a colony's edge clears as faint material drifts toward its large
  membrane, which grows fuller.
- **Giving:** when the place is empty, the membrane seeps matter at its foot (a brief pale-amber exchange) and a small
  resident rises there. While that resident lives alone, the membrane visibly thins as it feeds it.
- **The relationship:** large membranes as slow gatherers and nurseries; small residents as the fast lives they seed.

**Why it isn't built yet.** It would need C2 ported into the app behind a flag, plus a layer drawing the real
transfers, an estimated two hours.

## Open questions (yours to decide)

- **Fewer, stronger attempts?** Should a tissue wait until it can both seed and carry a pioneer for about 40 minutes
  (roughly 0.3 per colony), giving fewer, stronger renewal attempts that might reach a pair, rather than frequent short
  pulses? This is the one change most likely to produce a lasting community. It is not tested.
- **Visualization:** worth building, as described above?
- **Validation:** worth taking to more seeds and longer runs?

## Process

- **Workers:** at most two at once (a regression and a mechanism check), then one at a time.
- **Checks:** the regression matched Study 92 exactly, and the ledger was checked every simulated minute.
- **At the end:** no study-owned process remains (see the report).
