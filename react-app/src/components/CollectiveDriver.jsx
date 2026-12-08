import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { COLLECTIVE, collectiveStates, stageCollective, updateCollective } from '../lib/collectiveBody'

/**
 * Study 93 (docs/93): each frame, the colonies' collective states and the living near the architecture into the
 * shared uniforms (lib/collectiveBody.js). `window.__collective`: `states()` the live states, `stage({ colony: { vf,
 * vs, w, n } })` staged ones (a visual prototype), `stage(null)` back to the live; `show(false)` the architecture as
 * drawn without it (to compare).
 */
export default function CollectiveDriver({ lifecycles }) {
  useEffect(() => {
    window.__collective = { states: collectiveStates, stage: stageCollective, show: (on) => COLLECTIVE.uCBo.value.setX(on ? 1 : 0) }
    return () => {
      delete window.__collective
    }
  }, [])
  useFrame(() => {
    if (lifecycles?.length) updateCollective(lifecycles)
  })
  return null
}
