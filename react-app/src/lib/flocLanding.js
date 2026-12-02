import { LIFECYCLE } from './lifecycle'

/**
 * A01 (`filmTrack: 'floc'`; docs/Working_Checklist_2026-11-23.md): how a settled film is drawn coming down and passing
 * into the ground, on one clock shared by its marine snow (components/FlocSnow.jsx) and by the residue it becomes
 * (LifecycleLayer's Deposit).
 *
 * The simulation settles a film at once: a tenth of a unit above the ground (LIFECYCLE.settle) it is put on the
 * ground, its matter joins the residual on that step, and it stops where it is. Drawn as it is, the film drops that
 * tenth in one step (fifty to two hundred times its sinking speed), stops dead, and the residue under it gains all
 * of its matter in the same frame. Here nothing in the simulation changes; what is drawn keeps going:
 *
 *   - it comes down the rest of the way over `land` s, at the speed it was sinking, slowing as it reaches the ground
 *   - it goes on a little across, at the speed it had, slowing to rest (`glide`: a time constant, so it goes on at
 *     most its speed times that)
 *   - its parts' own drift slows to rest (`rest`), rather than stopping
 *   - its parts pass into the ground one after another, from `from` of `land` on, spread over `spread` s, each
 *     over `merge` s; the residue shows the film's matter as they do (passedShare), so its matter is drawn once:
 *     as snow, as residue, or part each, and none of it appears at once
 */
export const LANDING = {
  land: 3.2,
  glide: 0.6,
  rest: 1.4,
  from: 0.75,
  spread: 7,
  merge: 3.5,
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** Seconds since it settled, as drawn (a step behind the simulation, plus how far toward the next): from -step. */
export function sinceSettled(f, between) {
  return f.age - f.settledAt - LIFECYCLE.step * (1 - between)
}

/** Its age as drawn. */
export function drawnAge(f, between) {
  return Math.max(0, f.age - LIFECYCLE.step * (1 - between))
}

/** Its parts' own clock: their flight's, slowing to rest once it has settled. */
export function partsClock(f, between) {
  if (f.state !== 'settled') return drawnAge(f, between)
  const s = sinceSettled(f, between)
  return s <= 0 ? f.settledAt + s : f.settledAt + LANDING.rest * (1 - Math.exp(-s / LANDING.rest))
}

/**
 * How far above the ground it is drawn `s` after settling: from `h0` at -step (where the step that settled it began),
 * coming down at `v0` (m/s) at first, and at rest on the ground after `land` s (a cubic: no jump in place or speed).
 */
export function landHeight(s, h0, v0) {
  const T = LANDING.land
  const u = clamp01((s + LIFECYCLE.step) / T)
  const a = 2 * u * u * u - 3 * u * u + 1
  const b = u * u * u - 2 * u * u + u
  return Math.max(0, h0 * a - T * v0 * b)
}

/** How far it has gone on across `s` after settling, per unit of the speed it had (m per m/s). */
export function glided(s) {
  return s <= 0 ? 0 : LANDING.glide * (1 - Math.exp(-s / LANDING.glide))
}

/** The share of a part passed into the ground, by its place in the order (`q`: 0 first .. 1 last). */
export function passed(s, q) {
  const a = LANDING.land * LANDING.from + q * LANDING.spread
  return smooth(a, a + LANDING.merge, s)
}

/** The share of a film passed into the ground: its parts' on average (they are spread evenly through the order). */
export function passedShare(s) {
  if (s <= LANDING.land * LANDING.from) return 0
  if (s >= LANDING.land * LANDING.from + LANDING.spread + LANDING.merge) return 1
  let sum = 0
  for (let i = 0; i < 16; i++) sum += passed(s, (i + 0.5) / 16)
  return sum / 16
}
