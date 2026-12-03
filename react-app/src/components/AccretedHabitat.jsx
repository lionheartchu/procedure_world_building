import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ACCRETION, AccretionField, buildSkin, clearOfFeet, collarAt, collarOf, crystalGeometry, growTile, hash, sheetGeometry, smooth, updateSkin } from '../lib/accretion'
import { buildSkin2, collarAt2, collarOf2, growTile2, sheetGeometry2, updateSkin2 } from '../lib/accretionV2'
import { buildSkin3, collarOf3, growTile3, sheetGeometry3, updateSkin3 } from '../lib/accretionV3'
import * as A4 from '../lib/accretionV4'
import * as A5 from '../lib/accretionV5'
import * as A6 from '../lib/accretionV6'
import * as A7 from '../lib/accretionV7'
import * as A8 from '../lib/accretionV8'
import { createCrystalMaterial, createGlassMaterial, createMineralMaterial } from '../lib/accretedMaterial'
import { createCrystalMaterial2, createGlassKit, createMineralMaterial2 } from '../lib/accretedMaterialV2'
import { createMineralMaterial3, createSheetMaterial3 } from '../lib/accretedMaterialV3'
import { createCrystalMaterial as createCrystalMaterial4, createGlassMaterial as createGlassMaterial4, createMineralMaterial as createMineralMaterial4 } from '../lib/accretedMaterialV4'
import { createCrystalMaterial as createCrystalMaterial5, createGlassMaterial as createGlassMaterial5, createMineralMaterial as createMineralMaterial5 } from '../lib/accretedMaterialV5'
import { createCrystalMaterial as createCrystalMaterial6, createGlassMaterial as createGlassMaterial6, createMineralMaterial as createMineralMaterial6 } from '../lib/accretedMaterialV6'
import { createCrystalMaterial as createCrystalMaterial7, createGlassMaterial as createGlassMaterial7, createMineralMaterial as createMineralMaterial7 } from '../lib/accretedMaterialV7'
import { registerSkinMesh } from '../lib/historyField'
import { createGlassMaterial as createGlassMaterial8 } from '../lib/accretedMaterialV8'
import { mulberry32 } from '../lib/noise'

const MAX_CRYSTALS = 9000

/**
 * Accreted Habitat, live (docs/66-accreted-habitat-candidate.md). Every half second (and whenever the simulation has
 * moved): the lifecycles' consolidation record is read (lib/accretion.js AccretionField); a tile reaching a state for
 * the first time is queued and grown (one per frame); each body's growth and warmth are set from the live maturity at
 * its root, and each follows at most `follow` per second (times the simulation's speed), so nothing pops; the skin's
 * strata and the collars under the bodies follow (a few tiles per frame). Read only. window.__accretion: captures,
 * isolation and the field overlay (`show`), statistics.
 */
export default function AccretedHabitat({ config, lives, world }) {
  const P = useMemo(() => ({ ...ACCRETION, ...(config === true ? {} : config) }), [config])
  const group = useRef(null)
  const gl = useThree((s) => s.gl)
  // (`kit: 2`, docs/67: the revised grammar, skin and physical glass; `kit: 3`, docs/68: one material from the ground
  // up; otherwise doc 66's, unchanged.)
  const v2 = P.kit === 2
  const k3 = P.kit === 3
  // (`kit: 4`, docs/69: doc 66's own grammar and materials refined, as copies; its crust built a few tiles a frame.)
  const k4 = P.kit === 4
  // (`kit: 5`, docs/70: kit 4's copies refined once more, as copies again; built as kit 4's.)
  const k5 = P.kit === 5
  // (`kit: 6`, docs/71: kit 5 with bodies from the residents' membrane surface; built as kit 5's.)
  const k6 = P.kit === 6
  // (`kit: 7`, docs/72: free membranes, film above a mineral root; built as kit 6's.)
  // (`kit: 8`, docs/75: kit 7's copy with a hierarchy across tiles (`hier`); built, drawn and lit as kit 7's.)
  const k8 = P.kit === 8
  const k7 = P.kit === 7 || k8
  const K = useMemo(
    () =>
      k8
        ? { growTile: A8.growTile, buildSkin: A8.buildSkin, updateSkin: A8.updateSkin, collarOf: A8.collarOf, geometry: A8.sheetGeometry }
        : k7
        ? { growTile: A7.growTile, buildSkin: A7.buildSkin, updateSkin: A7.updateSkin, collarOf: A7.collarOf, geometry: A7.sheetGeometry }
        : k6
        ? { growTile: A6.growTile, buildSkin: A6.buildSkin, updateSkin: A6.updateSkin, collarOf: A6.collarOf, geometry: A6.sheetGeometry }
        : k5
        ? { growTile: A5.growTile, buildSkin: A5.buildSkin, updateSkin: A5.updateSkin, collarOf: A5.collarOf, geometry: A5.sheetGeometry }
        : k4
        ? { growTile: A4.growTile, buildSkin: A4.buildSkin, updateSkin: A4.updateSkin, collarOf: A4.collarOf, geometry: A4.sheetGeometry }
        : k3
        ? { growTile: growTile3, buildSkin: buildSkin3, updateSkin: updateSkin3, collarOf: collarOf3, geometry: sheetGeometry3 }
        : v2
          ? { growTile: growTile2, buildSkin: buildSkin2, updateSkin: updateSkin2, collarOf: collarOf2, geometry: sheetGeometry2 }
          : { growTile, buildSkin, updateSkin, collarOf, geometry: sheetGeometry },
    [v2, k3, k4, k5, k6, k7, k8],
  )
  const mats = useMemo(
    () =>
      k7
        ? { mineral: createMineralMaterial7(), glass: P.mat === 8 ? createGlassMaterial8(P.floor8, P.look8, P.rootLook, P.harmony ?? 0) : createGlassMaterial7(P.floor, P.opal, P.rootLook), crystal: createCrystalMaterial7() }
        : k6
        ? { mineral: createMineralMaterial6(), glass: createGlassMaterial6(), crystal: createCrystalMaterial6() }
        : k5
        ? { mineral: createMineralMaterial5(), glass: createGlassMaterial5(), crystal: createCrystalMaterial5() }
        : k4
        ? { mineral: createMineralMaterial4(), glass: createGlassMaterial4(), crystal: createCrystalMaterial4() }
        : k3
        ? { mineral: createMineralMaterial3(), glass: createSheetMaterial3(), crystal: createCrystalMaterial2() }
        : v2
          ? { mineral: createMineralMaterial2(), glassKit: createGlassKit(gl), crystal: createCrystalMaterial2() }
          : { mineral: createMineralMaterial(), glass: createGlassMaterial(), crystal: createCrystalMaterial() },
    [v2, k3, k4, k5, k6, k7, gl, P.floor, P.opal, P.rootLook, P.mat, P.floor8, P.look8, P.harmony],
  )
  const S = useMemo(() => {
    const ground = (x, z) => world.groundY(...world.toUV(x, z))
    const support = lives[0]?.support
    const paths = support ? [...support.strands.map((s) => s.pts), ...[...support.links.values()].filter((k) => k.live).map((k) => k.pts)].filter(Boolean) : []
    const nearJoin = (x, z) => {
      let m = Infinity
      for (const p of paths) for (let q = 0; q < p.length; q += 3) m = Math.min(m, Math.hypot(p[q] - x, p[q + 2] - z))
      return m
    }
    const crystals = new THREE.InstancedMesh(crystalGeometry(), mats.crystal, MAX_CRYSTALS)
    crystals.count = 0
    crystals.frustumCulled = false
    crystals.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    return { field: new AccretionField(world, P), ground, nearJoin, tiles: new Map(), bodies: [], queue: [], skinQueue: [], skinAt: 0, last: { at: -1, t: -1 }, crystals, gems: [], show: { skin: true, glass: true, crystal: true, field: false }, overlay: null }
  }, [world, P, lives, mats])

  useEffect(() => {
    const g = group.current
    g?.add(S.crystals)
    return () => {
      g?.remove(S.crystals)
      S.crystals.geometry.dispose()
      for (const T of S.tiles.values()) T.skin?.geometry.dispose()
      for (const b of S.bodies) {
        b.obj?.geometry.dispose()
        if (b.obj && b.obj.material !== mats.glass) b.obj.material.dispose()
      }
      S.overlay?.geometry.dispose()
      S.overlay?.material.dispose()
      S.tiles.clear()
      S.bodies.length = 0
    }
  }, [S, mats])
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats])

  const feetNow = () => lives.flatMap((l) => l.residents.map((r) => ({ x: r.desc.p[0], z: r.desc.p[2], ended: r.stage === 'ended' })))

  const tileState = (t) => {
    let T = S.tiles.get(t)
    if (!T) {
      T = { t, gen: 0, bodies: [], skin: null, peak: null, collars: [], gems: false }
      S.tiles.set(t, T)
    }
    return T
  }
  const ensureSkin = (T) => {
    if (T.skin) return
    const geo = K.buildSkin(S.field, T.t, S.ground, 1000 + T.t)
    // (docs/87: its draw order while the softened skins blend.)
    T.skin = registerSkinMesh(new THREE.Mesh(geo, mats.mineral))
    T.skin.visible = S.show.skin
    group.current?.add(T.skin)
    K.updateSkin(geo, S.field, P, T.collars)
  }

  /** Crystals: druzy at a body's base (along its collar), or a cluster on the skin where it is most consolidated. */
  const addGems = (x, z, n, spread, size, owner, seed, along = null) => {
    const rnd = mulberry32(seed)
    for (let k = 0; k < n && S.gems.length < MAX_CRYSTALS; k++) {
      let gx
      let gz
      if (along?.pts) {
        // (Along a curved collar: about its points.)
        const p = along.pts[Math.floor(rnd() * along.pts.length)]
        const a = rnd() * Math.PI * 2
        const r = along.sg * 1.3 * Math.sqrt(rnd())
        gx = p[0] + Math.cos(a) * r
        gz = p[1] + Math.sin(a) * r
      } else if (along) {
        const a = (rnd() * 2 - 1) * (along.bw + 0.05)
        const p = (rnd() - 0.5) * 2 * along.sg * 1.1
        gx = along.x + along.ax * a + along.hx * p
        gz = along.z + along.az * a + along.hz * p
      } else {
        const a = rnd() * Math.PI * 2
        const r = spread * Math.sqrt(rnd())
        gx = x + Math.cos(a) * r
        gz = z + Math.sin(a) * r
      }
      const tilt = (rnd() - 0.5) * 1.0
      const az = rnd() * Math.PI * 2
      S.gems.push({
        x: gx,
        z: gz,
        y: S.ground(gx, gz),
        hm: along ? (along.pts ? collarAt2(along, gx, gz) : collarAt(along, gx, gz)) : 0,
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt * Math.cos(az), rnd() * 6.28, tilt * Math.sin(az))),
        size: size * (0.45 + 0.75 * rnd() * rnd()),
        w: 0.8 + 0.5 * rnd(),
        owner,
        g: 0,
        target: 0,
        written: -1,
      })
    }
  }

  /** Grow tile T's next state from its record now. */
  const growNext = (T, gen) => {
    const neighbours = []
    const near = []
    const tn = S.field.tiles
    const ti = T.t % tn
    const tj = Math.floor(T.t / tn)
    for (let dj = -2; dj <= 2; dj++)
      for (let di = -2; di <= 2; di++) {
        const o = S.tiles.get((tj + dj) * tn + ti + di)
        if (!o || o === T) continue
        if (o.gen >= 2 && o.peak) neighbours.push({ t: o.t, peak: o.peak })
        for (const b of o.bodies) near.push(...b.probeW)
      }
    // (kit 8 with `hier`: the tile's place in the history's structure above the tile, its core or its halo's ridge.)
    const ctx = { field: S.field, ground: S.ground, feet: feetNow(), nearJoin: S.nearJoin, drift: P.drift, neighbours, near, ...(k8 && P.hier ? A8.coreContext(S.field, S.tiles, T.t, gen, P) : null) }
    const { bodies, peak } = K.growTile(T.t, gen, T.bodies, ctx, P)
    const lead = k8 && bodies.find((b) => b.role === 'primary')
    if (lead) T.primary = { x: lead.rootW[0], z: lead.rootW[2], H: lead.H, dir: lead.dir }
    if (peak && (!T.peak || peak.m > T.peak.m)) T.peak = peak
    T.gen = gen
    for (const b of bodies) {
      b.g = 0
      b.target = 0
      b.warmNow = 0
      b.s = 0
      b.pos = b.rootW.slice()
      const geo = K.geometry(b.mesh)
      const mesh = new THREE.Mesh(geo, v2 ? mats.glassKit.make(b) : mats.glass)
      mesh.renderOrder = 5
      mesh.matrixAutoUpdate = false
      mesh.visible = false
      if (!v2)
        mesh.onBeforeRender = (r, sc, cam, g2, mat) => {
          mat.uniforms.uBody.value.set(b.warmNow, b.g, b.hue, k5 || k6 || k7 ? b.gen : 0)
          mat.uniformsNeedUpdate = true
        }
      b.obj = mesh
      group.current?.add(mesh)
      T.bodies.push(b)
      S.bodies.push(b)
      if (!b.rel && b.kind !== 'bridge') {
        const c = K.collarOf(b)
        b.collar = c
        // (Its collar in every skin tile it reaches.)
        for (const dt of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
          if (!v2 && !k3 && (Math.abs(dt[0]) > 1 || Math.abs(dt[1]) > 1)) continue
          const o = tileState((tj + dt[1]) * tn + ti + dt[0])
          const [x0, z0, x1, z1] = S.field.tileBounds(o.t)
          const pad = c.pts ? 3 * c.sg : c.bw + 3 * c.sg
          const reach = c.pts ? c.pts.some((q) => q[0] > x0 - pad && q[0] < x1 + pad && q[1] > z0 - pad && q[1] < z1 + pad) : c.x > x0 - pad && c.x < x1 + pad && c.z > z0 - pad && c.z < z1 + pad
          if (reach) {
            o.collars.push(c)
            ensureSkin(o)
          }
        }
        if (b.kind !== 'hook' && b.kind !== 'peel') addGems(0, 0, Math.round(5 + 16 * smooth(0.4, 1, b.m) * Math.min(1, b.Lb)), 0, 0.03 + 0.05 * Math.min(1, b.H / 1.2), b, hash(T.t, gen, S.bodies.length), c)
      }
    }
    // A cluster on the skin where the tile is most consolidated.
    if (!T.gems && T.peak) {
      T.gems = true
      addGems(T.peak.x, T.peak.z, 7, 0.22, 0.03, null, hash(T.t, 77))
    }
  }

  const update = () => {
    const F = S.field
    F.update(lives)
    for (let t = 0; t < F.tileMax.length; t++) {
      const m = F.tileMax[t]
      if (F.tileSkin[t] < P.skin && m < P.skin) continue
      const T = tileState(t)
      // (kit 4: a tile's crust is queued and built a few a frame, not all at once on entering.)
      if (k4 || k5 || k6 || k7) {
        if (!T.skin && !T.skinQueued) {
          T.skinQueued = true
          S.skinQueue.push(T)
        }
      } else ensureSkin(T)
      const want = m >= P.late - P.lead ? 3 : m >= P.collective - P.lead ? 2 : m >= P.rise - P.lead ? 1 : 0
      if (want > T.gen && !S.queue.some((q) => q.T === T)) S.queue.push({ T, m })
    }
    S.queue.sort((a, b) => b.m - a.m)
    // Each body's growth and warmth from the maturity at its root (a hosted body's: its host's, and never more
    // grown than its host); none where a living resident now stands too close.
    const feet = feetNow().filter((f) => !f.ended)
    const near = new Map()
    for (const f of feet) {
      const t = F.tileOf(f.x, f.z)
      if (!near.has(t)) near.set(t, [])
      near.get(t).push(f)
    }
    const tn = F.tiles
    const ctx = { ground: S.ground, feet: [], nearJoin: () => Infinity }
    // (kit 8 with `hier`: a primary, and what grows from it, no taller than its core's extent now allows.)
    const cores = k8 && P.hier ? A8.coreSizes(F, P) : null
    for (const b of S.bodies) {
      const r = (b.src ?? b).rootW
      const m = F.placeAt(r[0], r[2])
      let target = smooth(b.thr, b.thr + 0.12, m)
      const t = F.tileOf(r[0], r[2])
      ctx.feet = []
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) for (const f of near.get(t + dj * tn + di) ?? []) ctx.feet.push(f)
      if (ctx.feet.length && !clearOfFeet(b.probeW, ctx, P)) target = 0
      if (b.src) target = Math.min(target, b.src.target ?? 0)
      const lead = cores && (b.role === 'primary' ? b : b.src?.role === 'primary' ? b.src : null)
      if (lead) target = Math.min(target, A8.extentCap(cores[F.tileOf(lead.rootW[0], lead.rootW[2])], P, lead.H))
      b.target = target
      b.warmT = b.warm * smooth(0.55, 0.95, m)
    }
    for (const c of S.gems) c.target = c.owner ? c.owner.target : smooth(0.5, 0.85, F.skinAt(c.x, c.z))
    if (S.show.field) paintOverlay()
  }

  const placeBody = (b) => {
    const g = b.g
    const s = g <= 0.002 ? 0 : 0.12 + 0.88 * (1 - (1 - g) ** 2)
    if (b.rel) {
      const H = b.host
      b.s = H.s * s
      b.pos = [H.pos[0] + b.rel[0] * H.s, H.pos[1] + b.rel[1] * H.s, H.pos[2] + b.rel[2] * H.s]
    } else {
      const sink = (1 - g) ** 2 * Math.min(0.5, 0.6 * b.H)
      b.s = s
      b.pos = [b.rootW[0], b.rootW[1] - sink, b.rootW[2]]
    }
    const o = b.obj
    o.position.set(b.pos[0], b.pos[1], b.pos[2])
    o.scale.setScalar(Math.max(1e-4, b.s))
    o.updateMatrix()
    o.visible = S.show.glass && b.s > 0.002
    if (b.collar) b.collar.g = g
    if (v2) o.material.userData.uWarm.value = b.warmNow
  }

  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const v3 = useMemo(() => new THREE.Vector3(), [])
  const sc3 = useMemo(() => new THREE.Vector3(), [])
  const writeGems = (force = false) => {
    const C = S.crystals
    let lo = Infinity
    let hi = -1
    for (let k = 0; k < S.gems.length; k++) {
      const c = S.gems[k]
      if (!force && Math.abs(c.g - c.written) < 0.004) continue
      const gg = c.g
      const s = c.size * (gg <= 0.003 ? 0 : 0.2 + 0.8 * gg)
      v3.set(c.x, c.y + c.hm * gg - 0.008, c.z)
      sc3.set(s * c.w, s, s * c.w)
      m4.compose(v3, c.q, sc3)
      C.setMatrixAt(k, m4)
      c.written = gg
      lo = Math.min(lo, k)
      hi = Math.max(hi, k)
    }
    C.count = S.gems.length
    if (hi >= 0) {
      C.instanceMatrix.clearUpdateRanges()
      C.instanceMatrix.addUpdateRange(lo * 16, (hi - lo + 1) * 16)
      C.instanceMatrix.needsUpdate = true
    }
  }

  /** (Debug) The live field over the ground: skin blue, rising violet, collective amber. */
  const paintOverlay = () => {
    const F = S.field
    if (!S.overlay) {
      const n = 160
      const geo = new THREE.PlaneGeometry(F.size, F.size, n, n)
      geo.rotateX(-Math.PI / 2)
      const p = geo.attributes.position.array
      for (let i = 0; i < p.length; i += 3) p[i + 1] = S.ground(p[i], p[i + 2]) + 0.04
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.length), 3))
      geo.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(p.length / 3), 1))
      const mat = new THREE.ShaderMaterial({
        vertexShader: 'attribute vec3 color; attribute float alpha; varying vec3 vC; varying float vA; void main() { vC = color; vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 vC; varying float vA; void main() { if (vA < 0.02) discard; gl_FragColor = vec4(vC, vA); }',
        transparent: true,
        depthWrite: false,
      })
      S.overlay = new THREE.Mesh(geo, mat)
      S.overlay.renderOrder = 9
      S.overlay.frustumCulled = false
      group.current?.add(S.overlay)
    }
    const geo = S.overlay.geometry
    const p = geo.attributes.position.array
    const col = geo.attributes.color.array
    const al = geo.attributes.alpha.array
    const c0 = new THREE.Color('#6FA8FF')
    const c1 = new THREE.Color('#B07CFF')
    const c2 = new THREE.Color('#FFB45C')
    const tmp = new THREE.Color()
    for (let i = 0, k = 0; i < p.length; i += 3, k++) {
      const m = F.at(p[i], p[i + 2])
      if (m < 0.05) {
        al[k] = 0
        continue
      }
      if (m < P.rise) tmp.copy(c0).lerp(c1, smooth(P.skin, P.rise, m) * 0.3)
      else if (m < P.collective) tmp.copy(c1).lerp(c2, smooth(P.rise, P.collective, m) * 0.25)
      else tmp.copy(c2)
      col[i] = tmp.r
      col[i + 1] = tmp.g
      col[i + 2] = tmp.b
      al[k] = 0.25 + 0.6 * Math.min(1, m)
    }
    geo.attributes.color.needsUpdate = true
    geo.attributes.alpha.needsUpdate = true
  }

  const applyShow = () => {
    for (const T of S.tiles.values()) if (T.skin) T.skin.visible = S.show.skin
    for (const b of S.bodies) b.obj.visible = S.show.glass && b.s > 0.002
    S.crystals.visible = S.show.crystal
    if (S.show.field) paintOverlay()
    if (S.overlay) S.overlay.visible = S.show.field
  }

  useEffect(() => {
    window.__accretion = {
      S,
      update,
      /** (Captures) Every state the record has reached grown, everything at its target, at once. */
      settle: () => {
        update()
        while (S.skinQueue.length) ensureSkin(S.skinQueue.shift())
        let guard = 0
        while (S.queue.length && guard++ < 5000) {
          const q = S.queue.shift()
          const m = S.field.tileMax[q.T.t]
          const want = m >= P.late - P.lead ? 3 : m >= P.collective - P.lead ? 2 : m >= P.rise - P.lead ? 1 : 0
          if (want > q.T.gen) growNext(q.T, q.T.gen + 1)
          if (want > q.T.gen) S.queue.push(q)
        }
        update()
        for (const b of S.bodies) {
          b.g = b.target
          b.warmNow = b.warmT
          placeBody(b)
        }
        for (const c of S.gems) c.g = c.target
        writeGems(true)
        for (const T of S.tiles.values()) if (T.skin) K.updateSkin(T.skin.geometry, S.field, P, T.collars)
      },
      show: (o) => {
        Object.assign(S.show, o)
        applyShow()
      },
      stats: () => {
        const kinds = {}
        let grown = 0
        let verts = 0
        for (const b of S.bodies) {
          kinds[b.kind] = (kinds[b.kind] ?? 0) + 1
          if (b.g > 0.5) grown++
          verts += b.obj.geometry.attributes.position.count
        }
        const gens = [0, 0, 0, 0]
        for (const T of S.tiles.values()) gens[T.gen]++
        return { tiles: S.tiles.size, skins: [...S.tiles.values()].filter((T) => T.skin).length, gens, bodies: S.bodies.length, grown, kinds, verts, gems: S.gems.length, queue: S.queue.length }
      },
    }
    return () => {
      if (window.__accretion?.S === S) delete window.__accretion
    }
  })

  useFrame((state, delta) => {
    const t = lives[0]?.t ?? 0
    const now = state.clock.elapsedTime
    if (now - S.last.at > 0.5 || Math.abs(t - S.last.t) > 1) {
      update()
      S.last.at = now
      S.last.t = t
    }
    // (kit 4) Queued crust tiles, within about 3 ms a frame.
    if (S.skinQueue.length) {
      const t0 = performance.now()
      while (S.skinQueue.length && performance.now() - t0 < 3) ensureSkin(S.skinQueue.shift())
    }
    // One new state grown per frame.
    if (S.queue.length) {
      const q = S.queue.shift()
      const m = S.field.tileMax[q.T.t]
      const want = m >= P.late - P.lead ? 3 : m >= P.collective - P.lead ? 2 : m >= P.rise - P.lead ? 1 : 0
      if (want > q.T.gen) growNext(q.T, q.T.gen + 1)
      if (want > q.T.gen) S.queue.push(q)
    }
    // Growth and warmth follow their targets, at most `follow` per second of the simulation's time.
    const speed = Math.max(1, lives[0]?.paused ? 0 : (lives[0]?.speed ?? 1))
    const step = P.follow * Math.min(0.1, delta) * speed
    for (const b of S.bodies) {
      const dg = b.target - b.g
      const dw = b.warmT - b.warmNow
      b.moved = false
      // (A body grown on another's surface moves with it.)
      if (Math.abs(dg) < 1e-4 && Math.abs(dw) < 1e-4 && !(b.rel && b.host.moved)) continue
      b.g += Math.max(-step, Math.min(step, dg))
      b.warmNow += Math.max(-step, Math.min(step, dw))
      placeBody(b)
      b.moved = true
    }
    for (const c of S.gems) c.g += Math.max(-step, Math.min(step, c.target - c.g))
    writeGems()
    // A few tiles' skin per frame.
    const skins = [...S.tiles.values()].filter((T) => T.skin)
    for (let k = 0; k < Math.min(skins.length, 6); k++) {
      S.skinAt = (S.skinAt + 1) % skins.length
      const T = skins[S.skinAt]
      K.updateSkin(T.skin.geometry, S.field, P, T.collars)
    }
  })

  return <group ref={group} name="accreted-habitat" />
}
