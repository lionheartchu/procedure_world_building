import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { ECO_ATMOSPHERES, ECO_CANDIDATES, ECO_OF, applyEcoAtmosphere, ecoResponse } from '../lib/worldLook'

/**
 * Study 106 (docs/106, research): the ecological atmosphere, drawn from the ecology observer's world weights
 * (`window.__ecology`, lib/ecologyObserver.js), eased toward them over `ease` seconds so it passes gradually; nothing
 * from elapsed time. `staged` (a condition's key, `?atmo=EM|FL|AG|QU`) holds one condition fully instead: a staged
 * preview for design review, not the ecology. `window.__ecoAtmosphere` reads what is drawn and can stage live.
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
      if (mode.mix) return { ...zero, ...mode.mix }
      if (mode.staged) return Object.fromEntries(Object.keys(drawn).map((k) => [k, k === mode.staged ? (mode.amount ?? 1) : 0]))
      const w = window.__ecology?.state()?.weights ?? {}
      const out = { EM: 0, FL: 0, AG: 0, QU: 0 }
      for (const [cond, k] of Object.entries(ECO_OF)) out[k] = Math.min(1, out[k] + (w[cond] ?? 0))
      // (107C) Drawn through the perceptual response, so a real mixture keeps a perceptible identity.
      return { ...zero, ...ecoResponse(out) }
    }
    const tick = (instant = false) => {
      const now = performance.now()
      const dt = (now - last) / 1000
      last = now
      const T = target()
      const a = instant ? 1 : 1 - Math.exp(-dt / ease)
      for (const k of Object.keys(drawn)) drawn[k] += (T[k] - drawn[k]) * a
      label = applyEcoAtmosphere(scene, gl, drawn)
    }
    window.__ecoAtmosphere = {
      conditions: Object.fromEntries(Object.entries(ECO_ATMOSPHERES).map(([k, v]) => [k, v.label])),
      drawn: () => ({ ...drawn, label, mode: mode.mix ? 'staged mixture' : mode.staged ? `staged ${mode.staged}` : 'live' }),
      // (A key at an amount, or a mixture { EM, FL, AG, QU } such as the observer's actual weights, both staged.)
      stage: (k, amount = 1) => {
        mode = k && typeof k === 'object' ? { mix: k } : k ? { staged: k, amount } : { live: true }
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
