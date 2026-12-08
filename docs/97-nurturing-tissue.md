# 97. Nurturing tissue: from emergence to coexistence (C06)

> **Status: checkpointed as an exploratory functional and visual prototype (2026-12-05).** Its visual language is not
> approved: fullness and depletion read too much like Studies 93–94's folding, and Study 98 develops a distinct one.
> This study did two things:
> - one targeted adjustment to C2 (Study 96): headless, seed 0, 12 h, compared with Study 96's corrected run;
> - a first visual proof of concept in the Habitat behind `?reach=nurse` (research only).
>
> Without the flag, the page and the runner are exactly as before. The approved release, Study 94, Afterglow and the
> baseline ecology are untouched. Study 96 was checkpointed first (`fcc173d`) as an exploratory functional prototype.

## In plain language

Study 96 brought dead places back as a chain of single short lives, each forming on the previous one's remains
(successive emergence). Here the large tissue held back enough to start a newcomer and then *carry* it, in the hope
that a second could form beside it (coexistence).

**It could not.** The tissue gathers enough matter to start a life, but only about a third of what it would take to
carry that life until a partner can form.
- Holding back made the attempts later and fewer.
- The first pioneer at each place lived a few minutes longer: about 31 minutes instead of 26.
- No pioneer at a revived place lived to see a second.

The relationship itself reads well, and the Habitat can now show it from the simulation's own events.

## The adjustment: fewer, better-supported attempts

From Study 96's numbers (seed 0):

| | |
|---|---|
| What an abandoned colony's tissue can gather | 0.13–0.17 over 12 h, mostly in the first 4–6 h. The band was laid down by the arrival's dead and is not renewed. |
| What its places lack for a newborn's share | 0.02–0.06 |
| A lone pioneer's upkeep | about 0.5 an hour standing, 0.43 dormant |
| Time to a possible second birth | about 40 minutes of the pioneer's own shed accumulating, then the 4-minute cool and C03's establishment chance |
| Support needed to bridge that gap | about 0.3 |

A uniform reserve (such as 0.3) would never be reached. The strategy is therefore relative to each place:
1. Keep gathering while the band still yields: the store grew by at least 0.003 in the last 30 minutes, and is not full.
2. Then seed the place that lacks least, only up to a newborn's share. This replaces Study 96's best-supplied place,
   which favoured central places with large needs.
3. Give everything left to the pioneer, as its upkeep at its foot.

Places differ in what their bands hold and when they run dry. Nothing forces a birth (C03's own chance decides), and
nothing guarantees survival. The change is the options `hold` and `seed.choose: 'cheapest'` in `research/c06/c2reach.mjs`;
Study 96's defaults are unchanged.

## Results (seed 0, 3–12 h; largest drift 0.00005)

| | baseline (Study 92) | Study 96 corrected (`reach3`) | Study 97 (`nurse`) |
|---|---|---|---|
| Colony 9: gathered, seeded, support | none | 0.167, 0.136, 0.031 | 0.147, 0.051, 0.096 |
| Colony 9: occupied; pioneers' lives (min) | 7% | 38%; 23, 26, 25 | 28%; 31, 23 |
| Colony 11: occupied; pioneers' lives | 0% | 25%; 28, 24, 26, 26, 26 | 35%; 31, 28, 28, 27, 26, 26, 23 |
| Colony 7: occupied; pioneers' lives | 0% | 18%; 22, 26, 26, 24 | 10%; 29, 24 |
| Pioneers at 7, 9 and 11 with a second birth during their lives | none | 0 | 0 |
| World: living, births an hour | 19.1, 16.1 | 20.5, 16.6 | 21.0, 17.9 |

**Colony 9, the episode:**
- Its last life ended at 3:37.
- The tissue held its store for three hours while the band still yielded, from 0.095 at 4:00 to 0.116 at 6:25. Most
  of what it ever gathered was already there at 4:00; the wait added a fifth.
- At 6:31 it laid 0.028 at its cheapest place, on the east rim, and a pioneer (#7) rose there at once.
- It then gave the pioneer its upkeep for about 10 minutes (0.089), until the store was spent.
- #7 lived 31 minutes (6:31–7:02). #8 formed on its remains, 0.3 m away, at 7:02. #9 and #10 followed at 7:34 and
  8:42, single lives in turn.
- In Study 96 the same tissue seeded at about 3:40 instead and restarted four single lives.

**Fewer attempts, not stronger ones.** Holding back delayed each restart by hours, and colonies 7 and 9 were occupied
less. Colony 11 did better (35% against 25%), but that is a difference of place and timing, not a pattern.

**Two side effects of C2 itself, present in both corrected runs (not caused by this adjustment):**
- Colony 0 rose from 14% to 74% occupied, with 205 minutes of two or more living. It is the only coexistence in these
  runs, yet its own tissue gathered only 0.007.
- Colony 6, continuously re-occupied by single lives in the baseline (98%), fell to 48–58%.

Their cause is not established. One possible contributor (unverified): the establishment check counts matter up to
1.6 m from a candidate place, so a rim place may count band cells that the tissue gathers while its colony is empty.
Doc 96 now says which of its findings come from which run.

## Answers

1. **Did the tissue gather enough to support a stronger renewal attempt?** Enough to start a life, not to carry one.
   - Each abandoned colony's tissue held at most 0.12–0.15.
   - Carrying a pioneer to a possible second birth needs about 0.3.
   - The limit is the band itself: finite, and not renewed.
2. **Did a pioneer survive long enough to coexist with another resident?** Not at the revived places.
   - The supported pioneers lived about 5 minutes longer (29–31 against about 26).
   - Coexistence appeared only at colony 0, through C2's indirect effects, not through its tissue's giving.
3. **What did the larger tissue actually contribute?** Matter no resident could reach (0.13–0.15 per abandoned
   colony). After a wait of hours, it returned this per place as:
   - one seed (0.04–0.06);
   - about 10 minutes of a pioneer's upkeep (0.08–0.10).

   It changes *when* and *where* a place restarts, not how long its lives last.
4. **What would this look like in the Habitat?** The remains of a dead colony slowly fill and draw taut over hours as
   their tissue gathers. Then, within minutes:
   - matter appears at a rim place and a small resident rises there;
   - the remains slacken and fold as they carry it;
   - it dies, and the next forms on its remains.

   The next section describes the proof of concept.
5. **Is the relationship worth developing further?** Visually and conceptually, yes: two scales and two tempos, hours
   of gathering and minutes of giving. Ecologically, the tissue's reach alone cannot produce coexistence. The next
   decision is yours:
   - accept successive emergence as what these places are; or
   - give the tissue a renewable source, such as the living colonies' surplus carried by the air. That is a larger
     change.

## In the Habitat: a live proof of concept (`?reach=nurse`, research only)

- **Live, not a replay.** `lib/c2page.js` runs C2 in the page itself, attached where the headless runner attaches it
  (after renewal begins, before any `?at=` stepping). The page's world is therefore the headless run's: the store at
  1 h was 0.185660 in both. Everything that happens to the ground and the residents is the simulation's own; nothing
  is staged.
- **Actual spatial data:** where the tissue gathers (its band), where it lays the seed and where it supports the
  pioneer (its foot), and when. The ground's residue at those places is drawn as it is.
- **Provisional interpretation:** the store has no place in the simulation; it is a number per colony. It is drawn as
  the condition of the colony's remains, through Study 94's collective body (`collectiveBody.js`, `formMaterial.js`).
  - As the store fills, each sheet regains tension: its decline eases by up to 60%.
  - It also bellies out across itself, most at mid-height, as a membrane holding air (up to about 12% of its height).
  - As the store is given away, it slackens and folds again.

  Without `?reach` the fill is 0, and the page is exactly as before.
- **Not attempted:** an internal distribution of the held matter, or a new local layer (the brief's other two
  suggestions).

### What it looks like (judged at full resolution)

Colony 9's episode, from one fixed camera on its east rim. This is an accelerated lapse of the live page (5:50–7:10,
300× real time):

![Colony 9's rim place, 6:25–7:05: the tissue's film full, the pioneer rising, the film slackened, the next life](images/c06-s97-colony9-rim.jpg)

- **6:25–6:31.** The film nearest the seed place stands full and upright while the store is full (0.116).
- **6:33.** The seed is laid and a pioneer rises beside the film.
- **6:40–6:50.** The store is given as the pioneer's upkeep, and the film slackens and folds low. In the lapse this is a
  three-second event.
- **7:02–7:05.** The pioneer ends, and the next life rises on its remains: a clearly visible ribbed dome.

**Verdict: perceptible, but modest.**
- The change is clearest at the release place. The rest of the remains change less.
- Hours of gathering are not in the lapse; by 5:50 the store was already full. The stills at 4:00 and 6:25 differ only
  slightly.
- Fullness shows mostly as the absence of Study 94's folding, so it borrows decline's vocabulary rather than having
  its own.
- **Artifact:** from 6:50 a pale, rod-like shape enters the lower-left foreground. *(Study 98: it also appears in the
  native Habitat, without the collective body. It is most likely the native drawing of the pioneer's shed, not a folded
  sheet; unverified.)*

## Process

- **Computation, about 18 minutes in all, one process at a time:**
  - the 12 h headless run: 536 s;
  - the page's 1 h exactness check: 51 s;
  - stills: 229 s;
  - the lapse: 282 s, including 213 s loading the page at 5:50.
- **Study 97 wall clock:** about 28 minutes, including Study 96's checkpoint. The runs and captures overlapped the writing.
- **Conservation:** the largest drift was 0.00005 against the world's 9.4734.
- **Checks:** build and lint passed. The page's C2 matched the headless store at 1 h. The shader compiled without
  console errors in both captures.
- **Cleanup:** the study's preview server and headless browsers were stopped and verified gone. The development server
  was left as it was.
