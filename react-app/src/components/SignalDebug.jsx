import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { puffPath, SIGNAL } from '../lib/signal'
import { MORPH } from '../lib/morph'

/**
 * Study 39 (M5R2S), for verification only, not for a visitor: what the signal really is, drawn plainly over the
 * world, with names. Each puff the commons holds that a resident could register: its whole path from its
 * release (re-carried as the commons carries it), and its extent now as a ring; each release in the last minute
 * a post, named by colony and resident; each arrival (lib/signal.js Acknowledging) a line from the receiver to
 * where the puff was when it arrived, named, with what the simulation did with it; each response (a resident
 * letting go at the cue: the commons' record) the same. A panel lists the world's time, the latest arrivals and
 * responses, and the ledgers (a signal carries no matter: every colony's total stays its initial total).
 * On with `?signaldebug` or `window.__signalDebug = true`.
 */
const LINES = 8192
const RECENT = 60
const NEAR = 14

function makeLines() {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LINES * 2 * 3), 3))
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(LINES * 2 * 3), 3))
  const material = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthTest: false })
  const seg = new THREE.LineSegments(geo, material)
  seg.frustumCulled = false
  seg.renderOrder = 21
  return seg
}

const fmt = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d)
const who = ([c, r]) => `c${c} #${r}`

/**
 * What happened at a resident the cue reached, in three separate parts (lib/morph.js and lib/lifecycle.js, its
 * own rules): received (information), its behaviour (the simulation's response, if any), and matter (whether its
 * body has taken any up since: only ever from its own colony's residue).
 */
function verdict(r, a, lifecycle) {
  const K = MORPH
  const received = `received cue ${a.puff} (${fmt(a.cue, 4)})`
  let behaviour
  if (r.respondedAt !== undefined && r.respondedAt >= lifecycle.t - (lifecycle.worldStep * 0.1 - a.n * 0.1) - 1) behaviour = 'behaviour: let go at the cue (respond)'
  else if (r.stage === 'ended') behaviour = 'behaviour: none (ended)'
  else {
    const full = r.need > 0 ? r.taken / r.need : 1
    const taking = (r.stage === 'forming' || r.stage === 'holding') && full < K.full
    const reach = r.reach ? Math.hypot(r.reach[0], r.reach[1]) : 0
    if (taking) behaviour = `behaviour: turns toward the release (reach ${fmt(reach, 2)} of ${K.reach.most}${reach >= K.reach.most - 0.02 ? ', already at its most' : ''})`
    else if (r.stage === 'holding' && r.stageTime < K.stood) behaviour = `behaviour: none (full, stood ${fmt(r.stageTime, 0)} of ${K.stood} s)`
    else if (r.stage === 'holding') behaviour = `behaviour: none (full, dose ${fmt(r.dose ?? 0, 4)} of ${K.threshold})`
    else behaviour = `behaviour: none (${r.stage})`
  }
  const now = r.need > 0 ? r.taken / r.need : 1
  const matter = now > a.full + 0.005 ? `matter: took up ${Math.round((now - a.full) * 100)}% of its need since (its own colony's residue)` : 'matter: none received'
  return `${received} · ${behaviour} · ${matter}${a.from[0] !== a.to[0] ? ' · across colonies: no route for matter' : ''}`
}

export default function SignalDebug({ commons, acknowledging, lifecycles }) {
  const lines = useMemo(() => makeLines(), [])
  const cache = useMemo(() => new Map(), [])
  // Each film's way through the air so far, for the debug drawing.
  const trails = useMemo(() => new Map(), [])
  const gl = useThree((s) => s.gl)
  const fromUrl = useMemo(() => typeof location !== 'undefined' && new URLSearchParams(location.search).has('signaldebug'), [])
  // Its labels and panel, over the canvas (made on mount, so a second mount leaves none behind).
  const overlay = useMemo(() => ({ root: null, labels: null, panel: null, last: 0 }), [])
  useEffect(() => {
    const root = document.createElement('div')
    root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:50;display:none;font:11px/1.35 ui-monospace,Menlo,monospace;color:#fff'
    const labels = document.createElement('div')
    const panel = document.createElement('div')
    panel.style.cssText = 'position:absolute;right:12px;top:12px;width:430px;max-height:70vh;overflow:hidden;background:rgba(30,24,60,0.78);padding:10px 12px;border-radius:6px;white-space:pre-wrap'
    root.append(labels, panel)
    document.body.append(root)
    Object.assign(overlay, { root, labels, panel })
    return () => {
      root.remove()
      Object.assign(overlay, { root: null, labels: null, panel: null })
    }
  }, [overlay])
  useEffect(
    () => () => {
      lines.geometry.dispose()
      lines.material.dispose()
    },
    [lines],
  )

  useFrame((state) => {
    const on = window.__signalDebug ?? fromUrl
    lines.visible = !!on
    if (overlay.root) overlay.root.style.display = on ? 'block' : 'none'
    if (!on) return
    const K = commons.K
    const P = lines.geometry.attributes.position.array
    const C = lines.geometry.attributes.color.array
    let v = 0
    const seg = (a, b, col) => {
      if (v + 2 > LINES * 2) return
      P.set(a, v * 3)
      P.set(b, v * 3 + 3)
      C.set(col, v * 3)
      C.set(col, v * 3 + 3)
      v += 2
    }
    const labels = []
    const now = commons.n * K.step
    const camera = state.camera
    const rect = gl.domElement.getBoundingClientRect()
    const v3 = new THREE.Vector3()
    // (Labels only within `NEAR` m of the eye, so a pocket's events read without the whole world's.)
    const label = (x, y, z, text, colour) => {
      if (Math.hypot(x - camera.position.x, z - camera.position.z) > NEAR) return
      v3.set(x, y, z).project(camera)
      if (v3.z > 1 || Math.abs(v3.x) > 1.2 || Math.abs(v3.y) > 1.2) return
      labels.push(`<div style="position:absolute;left:${rect.left + (v3.x * 0.5 + 0.5) * rect.width}px;top:${rect.top + (0.5 - v3.y * 0.5) * rect.height}px;transform:translate(6px,-50%);background:rgba(20,16,40,0.7);padding:1px 5px;border-left:2px solid ${colour};white-space:nowrap">${text}</div>`)
    }
    // Each puff a resident could register: its whole path, its extent now, its release.
    for (const q of commons.now()) {
      if (q.s < SIGNAL.arrive * 0.5) continue
      const p = q.p
      const path = puffPath(commons, p, commons.n, cache)
      const k = Math.min(1, Math.log(q.s / (SIGNAL.arrive * 0.5)) / Math.log(20))
      const col = [0.45 + 0.55 * k, 0.85, 1.0]
      const last = Math.min(path.last, commons.n - p.born)
      for (let j = 0; j + 5 <= last; j += 5) {
        const a = [path.xs[j], commons.floorAt(path.xs[j], path.zs[j]) + K.height, path.zs[j]]
        const b = [path.xs[j + 5], commons.floorAt(path.xs[j + 5], path.zs[j + 5]) + K.height, path.zs[j + 5]]
        seg(a, b, col)
      }
      const y = commons.floorAt(q.x, q.z) + 0.04
      for (let i = 0; i < 32; i++) {
        const a0 = (i / 32) * 6.283
        const a1 = ((i + 1) / 32) * 6.283
        seg([q.x + Math.cos(a0) * q.r, y, q.z + Math.sin(a0) * q.r], [q.x + Math.cos(a1) * q.r, y, q.z + Math.sin(a1) * q.r], col)
      }
      label(q.x, commons.floorAt(q.x, q.z) + K.height + 0.15, q.z, `cue ${p.id} from ${who([p.colony, p.resident])} · released ${fmt(p.born * K.step)} s · ${fmt(q.age, 0)} s old · ${fmt(q.s, 4)}`, '#9fdcff')
    }
    for (let i = commons.releases.length - 1; i >= 0 && commons.releases[i].n >= commons.n - RECENT / K.step; i--) {
      const e = commons.releases[i]
      const y = commons.floorAt(e.x, e.z)
      seg([e.x, y, e.z], [e.x, y + 1.6, e.z], [1.0, 0.72, 0.3])
      label(e.x, y + 1.6, e.z, `release ${who([e.colony, e.resident])} · ${fmt(e.n * K.step)} s · film matter ${fmt(e.matter, 4)} (the cue carries none)`, '#ffb84d')
    }
    // Each arrival: the receiver, a line to where the puff was, and what the simulation did with it.
    const residentOf = (colony, id) => lifecycles.find((l) => l.colony.index === colony)?.residents.find((r) => r.id === id)
    const arrivals = acknowledging?.arrivals ?? []
    for (let i = arrivals.length - 1; i >= 0 && arrivals[i].n * K.step >= now - RECENT; i--) {
      const a = arrivals[i]
      const y0 = commons.floorAt(a.at[0], a.at[1])
      const y1 = commons.floorAt(a.puffAt[0], a.puffAt[1]) + K.height
      seg([a.at[0], y0, a.at[1]], [a.at[0], y0 + 1.3, a.at[1]], [1.0, 0.45, 0.75])
      seg([a.at[0], y0 + 1.3, a.at[1]], [a.puffAt[0], y1, a.puffAt[1]], [1.0, 0.45, 0.75])
      const r = residentOf(a.to[0], a.to[1])
      const life = lifecycles.find((l) => l.colony.index === a.to[0])
      label(a.at[0], y0 + 1.3, a.at[1], `${who(a.to)} ← ${who(a.from)} · arrived ${fmt(a.n * K.step)} s${r ? ` · ${verdict(r, a, life)}` : ''}`, '#ff73bf')
    }
    // Matter: each film in flight (warm), its way so far, and where films have lately settled.
    for (const l of lifecycles) {
      for (const f of l.films) {
        const key = `${l.colony.index}:${f.id}`
        if (f.state === 'flight') {
          let tr = trails.get(key)
          if (!tr) trails.set(key, (tr = []))
          const lastP = tr[tr.length - 1]
          if (!lastP || Math.hypot(f.p[0] - lastP[0], f.p[2] - lastP[2]) > 0.03) tr.push([f.p[0], f.p[1], f.p[2]])
          for (let i = 1; i < tr.length; i++) seg(tr[i - 1], tr[i], [1.0, 0.82, 0.45])
          for (let i = 0; i < 16; i++) {
            const a0 = (i / 16) * 6.283
            const a1 = ((i + 1) / 16) * 6.283
            seg([f.p[0] + Math.cos(a0) * 0.12, f.p[1], f.p[2] + Math.sin(a0) * 0.12], [f.p[0] + Math.cos(a1) * 0.12, f.p[1], f.p[2] + Math.sin(a1) * 0.12], [1.0, 0.82, 0.45])
          }
          label(f.p[0], f.p[1] + 0.15, f.p[2], `film ${f.id} from ${who([l.colony.index, f.from])} · matter ${fmt(f.matter, 4)} · ${fmt(f.age, 0)} s in the air`, '#ffd27a')
        } else if (f.state === 'settled' && f.age - f.settledAt < RECENT) {
          const tr = trails.get(key)
          if (tr) for (let i = 1; i < tr.length; i++) seg(tr[i - 1], tr[i], [0.75, 0.6, 0.35])
          const y = commons.floorAt(f.p[0], f.p[2]) + 0.02
          seg([f.p[0] - 0.15, y, f.p[2]], [f.p[0] + 0.15, y, f.p[2]], [1.0, 0.82, 0.45])
          seg([f.p[0], y, f.p[2] - 0.15], [f.p[0], y, f.p[2] + 0.15], [1.0, 0.82, 0.45])
          label(f.p[0], y + 0.1, f.p[2], `film ${f.id} settled ${fmt(f.age - f.settledAt, 0)} s ago · matter ${fmt(f.matter, 4)} now ${who([l.colony.index, f.from])}'s colony's residue`, '#d9b26a')
        } else trails.delete(key)
      }
    }
    for (const e of commons.responses) {
      if (!e.from || e.n * K.step < now - RECENT) continue
      const y = commons.floorAt(e.at[0], e.at[1])
      label(e.at[0], y + 0.9, e.at[1], `${who([e.colony, e.resident])} lets go at the cue · ${fmt(e.n * K.step)} s · from ${who([e.from.colony, e.from.resident])}`, '#ff4d6d')
    }
    lines.geometry.setDrawRange(0, v)
    lines.geometry.attributes.position.needsUpdate = true
    lines.geometry.attributes.color.needsUpdate = true
    if (!overlay.root) return
    overlay.labels.innerHTML = labels.join('')
    // The panel, a few times a second.
    if (state.clock.elapsedTime - overlay.last < 0.25) return
    overlay.last = state.clock.elapsedTime
    let drift = 0
    for (const l of lifecycles) drift = Math.max(drift, Math.abs(l.ledger().total - l.initial))
    const rows = arrivals
      .slice(-8)
      .reverse()
      .map((a) => `${fmt(a.n * K.step).padStart(6)} s  ${who(a.from).padEnd(8)} → ${who(a.to).padEnd(8)} cue ${a.puff}  ${fmt(a.cue, 4)}  ${a.stage}, ${Math.round(a.full * 100)}% full`)
    const resp = commons.responses
      .filter((e) => e.n >= 0)
      .slice(-4)
      .reverse()
      .map((e) => `${fmt(e.n * K.step).padStart(6)} s  ${who([e.colony, e.resident])} lets go ← ${e.from ? who([e.from.colony, e.from.resident]) : '?'}`)
    overlay.panel.textContent = [
      'SIGNAL DEBUG (not for visitors)',
      `world ${fmt(now)} s since arrival · puffs ${commons.puffs.length} · registering (≥ ${SIGNAL.arrive}) ${[...commons.now()].filter((q) => q.s >= SIGNAL.arrive).length}`,
      `signal: information only, no matter · ledgers: largest drift from initial ${drift.toExponential(1)}`,
      '',
      'arrivals (cue reaching a resident, as it gathers):',
      ...(rows.length ? rows : ['  none yet']),
      '',
      'responses (the commons’ rule: a full resident lets go):',
      ...(resp.length ? resp : ['  none since arrival']),
    ].join('\n')
  })
  return <primitive object={lines} />
}
