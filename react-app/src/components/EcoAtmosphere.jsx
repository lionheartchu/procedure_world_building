import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { ECO_ATMOSPHERES, ECO_CANDIDATES, applyEcoAtmosphere, ecoDrawn } from '../lib/worldLook'
import { WORLD_ZONE } from '../lib/worldZone'

// (107H) Flourishing's colony scale: a colony's living matter (the bodies of its residents not ended, a dormant one's
// at half, from the simulation) read as 0–1 against this much (about the most a colony holds); drawn eased, as the
// atmosphere is.
const LIVING_REF = 0.8

/**
 * Study 106 (docs/106, research): the ecological atmosphere, drawn from the ecology observer's world weights
 * (`window.__ecology`, lib/ecologyObserver.js), eased toward them over `ease` seconds so it passes gradually; nothing
 * from elapsed time. `staged` (a condition's key, `?atmo=EM|FL|AG|QU`) holds one condition fully instead: a staged
 * preview for design review, not the ecology. `window.__ecoAtmosphere` reads what is drawn and can stage live.
 * (107D) Flourishing is drawn as optics (FL: the films' richness), not a palette; `stage({ replay: weights })` draws a
 * set of the observer's own weights (a recorded moment) through exactly the live mapping (`ecoDrawn`).
 */
export default function EcoAtmosphere({ staged = null, ease = 20 }) {
  const scene = useThree((s) => s.scene)
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    let mode = staged ? { staged } : { live: true }
    // (The four conditions, and the palette candidates kept for review, which only staging draws.)
    const drawn = Object.fromEntries([...Object.keys(ECO_ATMOSPHERES), ...Object.keys(ECO_CANDIDATES)].map((k) => [k, 0]))
    let label = ''
    let last = performance.now()
    const target = () => {
      const zero = Object.fromEntries(Object.keys(drawn).map((k) => [k, 0]))
      if (mode.replay) return { ...zero, ...ecoDrawn(mode.replay) }
      if (mode.mix) return { ...zero, ...mode.mix }
      if (mode.staged) return Object.fromEntries(Object.keys(drawn).map((k) => [k, k === mode.staged ? (mode.amount ?? 1) : 0]))
      // (107C/107D) Drawn through the perceptual response, so a real mixture keeps a perceptible identity; Flourishing
      // as optics.
      return { ...zero, ...ecoDrawn(window.__ecology?.state()?.weights ?? {}) }
    }
    const tick = (instant = false) => {
      const now = performance.now()
      const dt = (now - last) / 1000
      last = now
      const T = target()
      const a = instant ? 1 : 1 - Math.exp(-dt / ease)
      for (const k of Object.keys(drawn)) drawn[k] += (T[k] - drawn[k]) * a
      label = applyEcoAtmosphere(scene, gl, drawn)
      // (107H) Each colony's centre, radius and living matter, for Flourishing at the colony scale.
      const lives = window.__lives ?? []
      lives.slice(0, 16).forEach((l, k) => {
        const living = l.residents.reduce((s, r) => s + (r.stage === 'ended' ? 0 : (r.body ?? 0) * (r.stage === 'dormant' ? 0.5 : 1)), 0)
        const v = WORLD_ZONE.uWZc.value[k]
        v.set(l.colony.x, l.colony.z, l.colony.radius, v.w + (Math.min(1, living / LIVING_REF) - v.w) * a)
      })
    }
    window.__ecoAtmosphere = {
      conditions: Object.fromEntries(Object.entries(ECO_ATMOSPHERES).map(([k, v]) => [k, v.label])),
      drawn: () => ({ ...drawn, label, mode: mode.replay ? 'replayed observer weights' : mode.mix ? 'staged mixture' : mode.staged ? `staged ${mode.staged}` : 'live' }),
      // (A key at an amount, or a mixture { EM, FL, AG, QU } as drawn, both staged; or { replay: the observer's raw
      // weights }, a recorded moment drawn through the live mapping.)
      stage: (k, amount = 1) => {
        mode = k?.replay ? { replay: k.replay } : k && typeof k === 'object' ? { mix: k } : k ? { staged: k, amount } : { live: true }
        tick(true)
        return label
      },
    }
    tick(true)
    const id = setInterval(() => tick(false), 1000)
    return () => {
      clearInterval(id)
      applyEcoAtmosphere(scene, gl, {})
      delete window.__ecoAtmosphere
    }
  }, [scene, gl, staged, ease])
  return null
}
