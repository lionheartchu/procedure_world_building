import * as THREE from 'three'

/**
 * Study 98 (docs/98, research only, `?anatomy=1`): a material anatomy for one large tissue, staged, not simulated.
 *
 * The selected structure (colony 9's great arch, beside Study 97's emergence site) is given layers of its own film:
 *   accumulated  laminae part from it where matter has gathered: widest at its foot, closing into the single sheet at
 *                scalloped, frilled fronts (more layers, and higher, the more it holds);
 *   giving       near the emergence site they open into lace, recede and lean toward it as they go;
 *   nursery      one stays there, drawn out over the ground toward the newcomer.
 * The laminae are the structure's own triangles, clipped at their fronts and openings (cut vertices interpolated in
 * every attribute, and edged there as film edges, `aEdge`), displaced, and drawn in its own material, so they sway and
 * shine with it. `window.__anatomy.stage({ acc, give, nurse })` stages a state; nothing reaches the simulation. The
 * layers interpret C2's scalar store (Study 97): no spatial distribution of matter is simulated.
 */
const fract = (x) => x - Math.floor(x)
const hash = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453)
function vnoise(x, y) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi)
  const b = hash(xi + 1, yi)
  const c = hash(xi, yi + 1)
  const d = hash(xi + 1, yi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
const fbm = (x, y) => 0.6 * vnoise(x, y) + 0.3 * vnoise(2.1 * x + 5.2, 2.1 * y + 1.3) + 0.1 * vnoise(4.3 * x + 9.1, 4.3 * y + 7.7)
function worley(x, y) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  let d = 9
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const cx = xi + i + hash(xi + i, yi + j)
      const cy = yi + j + hash(yi + j + 17.3, xi + i + 3.1)
      d = Math.min(d, Math.hypot(x - cx, y - cy))
    }
  return d
}

// The layers, in the order they form: which side of the sheet, and how many spacings out at the foot.
const LAYERS = [1, -1, 2]
const NURSERY = LAYERS.length
export const ANATOMY = {
  // colony 9's great arch (its anchor) and Study 97's emergence site (pioneer #7, nurse run, 6:31)
  anchor: [-3.036, -16.933],
  site: [-3.22, -15.67],
  spacing: 0.11,
  band: 0.08,
}

// Study 98B (docs/98, part B): growth from a few places along the arch's foot, in tissue of its own morphology (lobed,
// pleated patches whose rims lift from the sheet as they mature), and giving toward the newcomer (the others recede and
// flatten; the patch nearest the emergence site peels from the arch and folds over it as a hood).
const GROW = {
  places: 5,
  apart: 0.85,
  // each patch's full reach (m) and when it begins, as the tissue fills (0..1): nearest the site is the second to begin
  reach: [1.3, 1.7, 1.5, 1.4, 1.2],
  onset: [0.12, 0.0, 0.28, 0.42, 0.56],
  lift: 0.2,
  pleats: 9,
  pleat: 0.075,
  // the nursery: a dome of this radius from the nursery's place over the newcomer (0.6 m tall), open at the front
  hood: 0.75,
  hoodPleat: 0.15,
}
const clamp01 = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => {
  const t = clamp01(x)
  return t * t * (3 - 2 * t)
}
const smooth = (a, b, x) => ease((x - a) / (b - a))

export function installAnatomy(version = '1') {
  let pre = null
  let meshes = []

  function prepare() {
    const C = ANATOMY
    let src = null
    window.__habitat.scene.traverse((m) => {
      const a = m.isMesh && !m.userData.anatomy && m.geometry?.attributes?.aAnchor
      if (a && a.count > 1000 && Math.hypot(a.getX(0) - C.anchor[0], a.getZ(0) - C.anchor[1]) < 0.05) src = m
    })
    if (!src) return null
    const g = src.geometry
    const n = g.attributes.position.count
    const attrs = {}
    for (const [name, a] of Object.entries(g.attributes)) {
      const sz = a.itemSize
      const arr = new Float32Array(n * sz)
      for (let i = 0; i < n; i++) for (let c = 0; c < sz; c++) arr[i * sz + c] = a.getComponent(i, c)
      attrs[name] = { sz, arr }
    }
    const P = attrs.position.arr
    const N = attrs.normal.arr
    const UV = attrs.uv.arr
    let y0 = Infinity
    let y1 = -Infinity
    let cx = 0
    let cz = 0
    for (let i = 0; i < n; i++) {
      y0 = Math.min(y0, P[3 * i + 1])
      y1 = Math.max(y1, P[3 * i + 1])
      cx += P[3 * i] / n
      cz += P[3 * i + 2] / n
    }
    const H = y1 - y0
    const [sx, sz] = C.site
    const h = new Float32Array(n)
    const dS = new Float32Array(n)
    let side = 0
    let near = -1
    for (let i = 0; i < n; i++) {
      h[i] = (P[3 * i + 1] - y0) / H
      dS[i] = Math.hypot(P[3 * i] - sx, P[3 * i + 2] - sz)
      if (dS[i] < 2) side += (N[3 * i] * (sx - P[3 * i]) + N[3 * i + 2] * (sz - P[3 * i + 2])) * Math.exp(-dS[i])
      if (h[i] < 0.15 && (near < 0 || dS[i] < dS[near])) near = i
    }
    // Per layer and vertex: its front's irregularity and its cells, fixed, so states differ only in how far they go.
    const scal = []
    const cell = []
    for (let li = 0; li <= NURSERY; li++) {
      const f = new Float32Array(n)
      const w = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        f[i] = fbm(UV[2 * i] * 1.1 + li * 7.13, UV[2 * i + 1] * 1.1 + li * 3.7) - 0.5
        // (Openings long along the sheet and few, as tearing tissue's are, not round bubbles.)
        w[i] = worley(UV[2 * i] * 1.6 + li * 1.9, UV[2 * i + 1] * 0.9 - li * 2.3)
      }
      scal.push(f)
      cell.push(w)
    }
    src.userData.anatomySource = true
    pre = { src, n, attrs, index: g.index.array, h, dS, y0, H, cx, cz, side: Math.sign(side) || 1, near, scal, cell }
    return pre
  }

  // A lamina: the structure's triangles where s > 0, clipped smoothly at s = 0, displaced by D, edged near s = 0.
  function build(s, D, layerShift = 0, index = pre.index) {
    const { n, attrs } = pre
    const ei = []
    const ej = []
    const et = []
    const map = new Map()
    const out = []
    const cut = (i, j) => {
      const key = i < j ? i * n + j : j * n + i
      let e = map.get(key)
      if (e === undefined) {
        e = n + ei.length
        ei.push(i)
        ej.push(j)
        et.push(s[i] / (s[i] - s[j]))
        map.set(key, e)
      }
      return e
    }
    const V = [0, 0, 0]
    const K = [false, false, false]
    const poly = []
    for (let t = 0; t < index.length; t += 3) {
      V[0] = index[t]
      V[1] = index[t + 1]
      V[2] = index[t + 2]
      K[0] = s[V[0]] > 0
      K[1] = s[V[1]] > 0
      K[2] = s[V[2]] > 0
      if (K[0] && K[1] && K[2]) {
        out.push(V[0], V[1], V[2])
        continue
      }
      if (!K[0] && !K[1] && !K[2]) continue
      poly.length = 0
      for (let q = 0; q < 3; q++) {
        const r = (q + 1) % 3
        if (K[q]) poly.push(V[q])
        if (K[q] !== K[r]) poly.push(cut(V[q], V[r]))
      }
      for (let q = 1; q + 1 < poly.length; q++) out.push(poly[0], poly[q], poly[q + 1])
    }
    if (!out.length) return null
    const m = ei.length
    const total = n + m
    const geo = new THREE.BufferGeometry()
    for (const [name, { sz, arr }] of Object.entries(attrs)) {
      const o = new Float32Array(total * sz)
      o.set(arr)
      for (let e = 0; e < m; e++) {
        const i = ei[e]
        const j = ej[e]
        const t = et[e]
        for (let c = 0; c < sz; c++) o[(n + e) * sz + c] = arr[i * sz + c] + t * (arr[j * sz + c] - arr[i * sz + c])
      }
      if (name === 'position') {
        for (let i = 0; i < 3 * n; i++) o[i] += D[i]
        for (let e = 0; e < m; e++)
          for (let c = 0; c < 3; c++) o[3 * (n + e) + c] += D[3 * ei[e] + c] + et[e] * (D[3 * ej[e] + c] - D[3 * ei[e] + c])
      }
      // (Its fronts and openings are film edges: the material's own edge light.)
      if (name === 'aEdge') {
        const band = version === 'b' ? 0.13 : ANATOMY.band
        for (let i = 0; i < n; i++) o[i] = Math.min(o[i], Math.max(0, Math.min(1, s[i] / band)))
        for (let e = 0; e < m; e++) o[n + e] = 0
      }
      // (Plain film: the structure's cores and cell rims stay its own, and each layer's surface pattern is its own.)
      if (name === 'aCore') o.fill(0)
      if (name === 'aRim') o.fill(0.5)
      if (name === 'uv') for (let i = 0; i < total; i++) {
        o[2 * i] += 0.37 * layerShift
        o[2 * i + 1] += 0.21 * layerShift
      }
      geo.setAttribute(name, new THREE.BufferAttribute(o, sz))
    }
    geo.setIndex(out)
    geo.computeBoundingSphere()
    return geo
  }

  function lamina(li, k, st) {
    const { n, h, dS, scal, cell, H } = pre
    const P = pre.attrs.position.arr
    const N = pre.attrs.normal.arr
    const [sx, sz] = ANATOMY.site
    const acc = st.acc ?? 0
    const give = st.give ?? 0
    const s = new Float32Array(n)
    const D = new Float32Array(3 * n)
    // (How far up this layer reaches when the tissue is full: the outer ones lower.)
    const reach = 0.58 - 0.1 * (Math.abs(k) - 1) - 0.04 * li
    for (let i = 0; i < n; i++) {
      // Giving: most near the emergence site.
      const r = give * Math.exp(-((dS[i] / 2.4) ** 2))
      const F = acc * reach * (1 - 0.6 * give) + 0.16 * scal[li][i] * acc - 1.0 * r
      const sf = (F - h[i]) * H
      // (Its cells open into lace as it lets go.)
      const sh = r > 0.02 ? (cell[li][i] - 1.25 * r) * 0.6 : 1
      s[i] = Math.min(sf, sh)
      // Apart where matter has gathered: widest at the foot, closing into the single sheet at its front, frilled there.
      const open = F > 0 ? Math.pow(Math.max(0, 1 - h[i] / F), 0.5) : 0
      const frill = 0.05 * Math.sin(P[3 * i] * 7.1 + P[3 * i + 2] * 5.3 + li * 1.7) * Math.exp(-((sf / 0.18) ** 2))
      const off = k * ANATOMY.spacing * open * Math.min(1, acc * 1.4) + frill * Math.min(1, acc * 2)
      D[3 * i] = N[3 * i] * off
      D[3 * i + 1] = N[3 * i + 1] * off
      D[3 * i + 2] = N[3 * i + 2] * off
      // Leaning toward the emergence site as it lets go (at most 0.3 m, and never down onto the ground, which flattened
      // slivers there into bright lines).
      const lean = Math.min(dS[i], 0.3) * r * r / Math.max(dS[i], 1e-3)
      D[3 * i] += (sx - P[3 * i]) * lean
      D[3 * i + 2] += (sz - P[3 * i + 2]) * lean
    }
    return build(s, D, li + 1)
  }

  // The nursery: one layer near the emergence site, its lower part drawn out over the ground toward the newcomer.
  function nursery(st) {
    const { n, h, dS, scal, H, side } = pre
    const P = pre.attrs.position.arr
    const N = pre.attrs.normal.arr
    const [sx, sz] = ANATOMY.site
    const nur = st.nurse ?? 0
    const s = new Float32Array(n)
    const D = new Float32Array(3 * n)
    const hn = h[pre.near]
    for (let i = 0; i < n; i++) {
      const w = Math.exp(-((dS[i] / 1.4) ** 2))
      const F = hn + nur * (0.42 * w + 0.08 * scal[NURSERY][i]) - (1 - w) * 0.4
      const sf = (F - h[i]) * H
      s[i] = Math.min(sf, (w - 0.12) * 1.5)
      const low = F > 0 ? Math.max(0, 1 - h[i] / F) : 0
      // (Drawn out toward the newcomer, never more than 0.4 m: it leans over it, it does not run to it.)
      const pull = Math.min(dS[i], 0.45) * nur * w * Math.pow(low, 1.2) / Math.max(dS[i], 1e-3)
      const off = side * 0.16 * nur * w
      D[3 * i] = N[3 * i] * off + (sx - P[3 * i]) * pull
      D[3 * i + 1] = N[3 * i + 1] * off
      D[3 * i + 2] = N[3 * i + 2] * off + (sz - P[3 * i + 2]) * pull
    }
    return build(s, D, 7)
  }

  // (98B) The layers' material: the arch's own, its uniforms shared (so they sway and shine with it), but its rooted
  // fullness (EMBODY) much less: every layer added the arch's milky root again, and overlapping roots read as smoke. Its
  // folds keep their density: the new tissue's presence is its own pleats, not more opacity.
  function laminaMaterial() {
    if (pre.mat) return pre.mat
    const src = pre.src.material
    const m = src.clone()
    m.uniforms = { ...src.uniforms }
    if (src.uniforms.uEmbody) {
      const e = src.uniforms.uEmbody.value.clone()
      e.y *= 0.3
      e.z *= 0.45
      e.w *= 0.5
      m.uniforms.uEmbody = { value: e }
    }
    // (Its rims lit as the native petals' are, edgeGlow 0.3 against the arch's 0.12: the new tissue is read by its lobed
    // outline, as the native films are, not by more body.)
    if (src.uniforms.uEdgeGlow) m.uniforms.uEdgeGlow = { value: Math.max(0.32, src.uniforms.uEdgeGlow.value) }
    pre.mat = m
    return m
  }

  // (98B) The places growth begins (along the arch's ground contact, nearest the site first) and, per place, each
  // vertex's distance, its coordinates across (a) and up (b) the sheet there, its front's irregularity, and the
  // triangles within reach.
  function prepareB() {
    if (!pre && !prepare()) return null
    if (pre.b) return pre.b
    const { n, h, dS } = pre
    const P = pre.attrs.position.arr
    const N = pre.attrs.normal.arr
    const UV = pre.attrs.uv.arr
    const cand = []
    for (let i = 0; i < n; i++) if (h[i] < 0.06) cand.push(i)
    cand.sort((a, b) => dS[a] - dS[b])
    const at = []
    for (const i of cand) {
      if (at.length >= GROW.places) break
      if (at.every((j) => Math.hypot(P[3 * i] - P[3 * j], P[3 * i + 1] - P[3 * j + 1], P[3 * i + 2] - P[3 * j + 2]) >= GROW.apart)) at.push(i)
    }
    const idx = pre.index
    const [sx, sz] = ANATOMY.site
    const patches = at.map((c, j) => {
      const [cx, cy, cz] = [P[3 * c], P[3 * c + 1], P[3 * c + 2]]
      const [nx, ny, nz] = [N[3 * c], N[3 * c + 1], N[3 * c + 2]]
      // (Its frame: across the sheet (t) and along it (b). Where the sheet lies flat on the ground (its normal vertical,
      // as at the arch's foot here), "up × normal" vanishes: across is then taken square to the way to the site.)
      let [rx, ry, rz] = [0, 1, 0]
      if (Math.abs(ny) > 0.9) {
        const ql = Math.hypot(sx - cx, sz - cz) || 1
        ;[rx, ry, rz] = [(sx - cx) / ql, 0, (sz - cz) / ql]
      }
      let t = [ry * nz - rz * ny, rz * nx - rx * nz, rx * ny - ry * nx]
      const tl = Math.hypot(...t) || 1
      t = t.map((v) => v / tl)
      const b = [ny * t[2] - nz * t[1], nz * t[0] - nx * t[2], nx * t[1] - ny * t[0]]
      const R = GROW.reach[j]
      const d = new Float32Array(n).fill(1e9)
      const a = new Float32Array(n)
      const up = new Float32Array(n)
      const lobe = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        const dx = P[3 * i] - cx
        const dy = P[3 * i + 1] - cy
        const dz = P[3 * i + 2] - cz
        const di = Math.hypot(dx, dy, dz)
        if (di > R * 1.5) continue
        d[i] = di
        a[i] = dx * t[0] + dy * t[1] + dz * t[2]
        up[i] = dx * b[0] + dy * b[1] + dz * b[2]
        lobe[i] = fbm(UV[2 * i] * 1.4 + 3.1 * j, UV[2 * i + 1] * 1.4 - 1.7 * j) - 0.5
      }
      const tris = []
      for (let q = 0; q < idx.length; q += 3) if (d[idx[q]] < R * 1.45 || d[idx[q + 1]] < R * 1.45 || d[idx[q + 2]] < R * 1.45) tris.push(idx[q], idx[q + 1], idx[q + 2])
      return { c, R, d, a, up, lobe, tris: Uint32Array.from(tris), side: j === 0 || j % 2 === 0 ? pre.side : -pre.side }
    })
    pre.b = { patches }
    return pre.b
  }

  function stageB(st) {
    const B = prepareB()
    if (!B) return { error: 'no structure' }
    clear()
    const g = st.grow ?? 0
    const gv = st.give ?? 0
    const { n } = pre
    const P = pre.attrs.position.arr
    const N = pre.attrs.normal.arr
    const [sx, sz] = ANATOMY.site
    const mat = laminaMaterial()
    // (The hood's frame: from the nursery's place on the arch toward the emergence site.)
    const c0 = B.patches[0].c
    let ux = sx - P[3 * c0]
    let uz = sz - P[3 * c0 + 2]
    const ul = Math.hypot(ux, uz) || 1
    ux /= ul
    uz /= ul
    const [wx, wz] = [-uz, ux]
    const Cx = P[3 * c0] + ux * GROW.hood
    const Cz = P[3 * c0 + 2] + uz * GROW.hood
    // (The dome stands on the ground under the newcomer, its foot once it stands there, kept: the arch's foot lies
    // lower, and a dome on it was buried.)
    const l9 = window.__lives?.find((x) => x.colony.index === 9)
    const nc = l9?.residents.find((r) => r.stage !== 'ended' && Math.hypot(r.desc.p[0] - sx, r.desc.p[2] - sz) < 0.6)
    if (nc && pre.siteY == null) pre.siteY = nc.desc.p[1]
    const Cy = pre.siteY ?? Math.max(P[3 * c0 + 1], P[3 * pre.near + 1])
    B.patches.forEach((pt, j) => {
      const nurse = j === 0
      let R = pt.R * ease((g - GROW.onset[j]) / 0.45)
      let m = ease((g - GROW.onset[j] - 0.08) / 0.5)
      if (!nurse) {
        // Giving: the others recede toward where they began, and flatten as they go.
        const r = ease(gv * 1.35 - 0.08 * j)
        R *= 1 - r
        m *= 1 - r
      }
      if (R < 0.02) return
      const s = new Float32Array(n).fill(-1)
      const D = new Float32Array(3 * n)
      for (let i = 0; i < n; i++) {
        if (pt.d[i] > pt.R * 1.5) continue
        const u = pt.d[i] / R
        s[i] = R * (1 + 0.5 * pt.lobe[i]) - pt.d[i]
        // Its own morphology: pleated from where it began, deeper toward its rim, which lifts from the sheet as it matures.
        const th = Math.atan2(pt.up[i], pt.a[i])
        const pleat = GROW.pleat * m * smooth(0.15, 1.0, u) * Math.sin(GROW.pleats * th + 1.3 * j)
        const lift = pt.side * (0.012 + 0.01 * j + GROW.lift * Math.pow(Math.min(u, 1.2), 1.6) * m)
        D[3 * i] = N[3 * i] * (lift + pleat)
        D[3 * i + 1] = N[3 * i + 1] * (lift + pleat)
        D[3 * i + 2] = N[3 * i + 2] * (lift + pleat)
        if (nurse && gv > 0) {
          // The nursery: laid over the emergence site as a dome open at the front, by its distance from where it began
          // (over the top, from its place on the arch to the front) and its side (across), so nothing collapses.
          const bb = clamp01(pt.d[i] / pt.R)
          const la = Math.max(-1, Math.min(1, pt.a[i] / Math.max(pt.d[i], 1e-3)))
          const phi = Math.PI * (1 - 0.86 * bb)
          const psi = la * 0.42 * Math.PI * smooth(0, 0.35, bb)
          // (Deeply pleated, as a bell: a smooth dome of this film, face-on, is all but invisible; its folds show it.)
          const pl = GROW.hoodPleat * smooth(0.12, 0.7, bb) * Math.sin(GROW.pleats * th)
          const r = GROW.hood + pl
          const [ex, ey, ez] = [Math.cos(psi) * Math.cos(phi), Math.cos(psi) * Math.sin(phi), Math.sin(psi)]
          const hx = Cx + r * (ex * ux + ez * wx)
          const hy = Cy + r * ey
          const hz = Cz + r * (ex * uz + ez * wz)
          const w = ease((gv - 0.15 * bb) / 0.75)
          D[3 * i] += w * (hx - P[3 * i] - D[3 * i])
          D[3 * i + 1] += w * (hy - P[3 * i + 1] - D[3 * i + 1])
          D[3 * i + 2] += w * (hz - P[3 * i + 2] - D[3 * i + 2])
        }
      }
      const geo = build(s, D, j + 1, pt.tris)
      if (!geo) return
      // (Its own folds shade as folds: normals from its own surface, turned as the arch's are.)
      geo.computeVertexNormals()
      const nn = geo.attributes.normal.array
      let agree = 0
      for (let i = 0; i < n; i += 7) if (s[i] > 0) agree += nn[3 * i] * N[3 * i] + nn[3 * i + 1] * N[3 * i + 1] + nn[3 * i + 2] * N[3 * i + 2]
      if (agree < 0) for (let i = 0; i < nn.length; i++) nn[i] = -nn[i]
      // (The new tissue has at least the arch's typical body (its mean aLook.z is 0.18), not the near-bare film of the
      // foot it was cut from: grown tissue is not its host's thinnest part.)
      {
        const lk = geo.attributes.aLook.array
        const floor = nurse ? 0.18 : 0.13
        for (let i = 0; i < lk.length; i += 4) lk[i + 2] = Math.max(lk[i + 2], floor)
      }
      // (Diagnostic, st.dbg & 4: the geometry as a red wireframe.)
      const mesh = new THREE.Mesh(geo, (st.dbg ?? 0) & 4 ? new THREE.MeshBasicMaterial({ color: 0xff3030, wireframe: true }) : mat)
      mesh.userData.anatomy = true
      mesh.renderOrder = pre.src.renderOrder
      pre.src.parent.add(mesh)
      meshes.push(mesh)
    })
    const newcomer = l9?.residents.filter((r) => r.stage !== 'ended' && Math.hypot(r.desc.p[0] - sx, r.desc.p[2] - sz) < 0.6).map((r) => ({ id: r.id, stage: r.stage, h: +(r.desc.height ?? 0).toFixed(2), p: r.desc.p.map((v) => +v.toFixed(2)) }))
    // (Where each patch is drawn: its drawn triangles' bounds.)
    const bounds = meshes.map((m) => {
      const ix = m.geometry.index.array
      const q = m.geometry.attributes.position.array
      const lo = [1e9, 1e9, 1e9]
      const hi = [-1e9, -1e9, -1e9]
      for (let k = 0; k < ix.length; k++) for (let c = 0; c < 3; c++) {
        lo[c] = Math.min(lo[c], q[3 * ix[k] + c])
        hi[c] = Math.max(hi[c], q[3 * ix[k] + c])
      }
      return [...lo, ...hi].map((v) => +v.toFixed(2))
    })
    // (Diagnostic: the nursery patch's coordinates, across (a / d) and from where it began (d / R).)
    const p0 = B.patches[0]
    let laLo = 9
    let laHi = -9
    let dHi = 0
    let kept = 0
    for (let i = 0; i < n; i++) {
      if (p0.d[i] > p0.R * (1 + 0.25)) continue
      kept++
      const la = p0.a[i] / Math.max(p0.d[i], 1e-3)
      laLo = Math.min(laLo, la)
      laHi = Math.max(laHi, la)
      dHi = Math.max(dHi, p0.d[i])
    }
    const nucleusNormal = [N[3 * c0], N[3 * c0 + 1], N[3 * c0 + 2]].map((v) => +v.toFixed(3))
    return { patches: meshes.length, places: B.patches.map((p) => +pre.dS[p.c].toFixed(2)), newcomer, groundAtSite: Cy, archFootY: +P[3 * c0 + 1].toFixed(2), bounds, nursery: { kept, la: [+laLo.toFixed(3), +laHi.toFixed(3)], dHi: +dHi.toFixed(2), nucleusNormal, u: [+ux.toFixed(3), +uz.toFixed(3)] } }
  }

  function clear() {
    for (const m of meshes) {
      m.parent?.remove(m)
      m.geometry.dispose()
    }
    meshes = []
  }

  function stage(st = {}) {
    if (version === 'b') return stageB(st)
    if (!pre && !prepare()) return { error: 'no structure' }
    clear()
    const geos = []
    if ((st.acc ?? 0) > 0) LAYERS.forEach((k, li) => geos.push(lamina(li, k, st)))
    if ((st.nurse ?? 0) > 0) geos.push(nursery(st))
    for (const g of geos) {
      if (!g) continue
      const m = new THREE.Mesh(g, pre.src.material)
      m.userData.anatomy = true
      m.renderOrder = pre.src.renderOrder
      pre.src.parent.add(m)
      meshes.push(m)
    }
    return { layers: meshes.length, triangles: meshes.reduce((a, m) => a + m.geometry.index.count / 3, 0), side: pre.side, near: { h: +pre.h[pre.near].toFixed(3), dS: +pre.dS[pre.near].toFixed(2) }, H: +pre.H.toFixed(2) }
  }

  // Cameras on the emergence site's side, looking back across it to the arch: close, mid (the comparison), visitor.
  function cams() {
    if (!pre && !prepare()) return null
    const [sx, sz] = ANATOMY.site
    const P = pre.attrs.position.arr
    const qx = P[3 * pre.near]
    const qz = P[3 * pre.near + 2]
    let dx = sx - pre.cx
    let dz = sz - pre.cz
    const L = Math.hypot(dx, dz) || 1
    dx /= L
    dz /= L
    const tx = 0.5 * (sx + qx)
    const tz = 0.5 * (sz + qz)
    const gy = pre.y0
    const at = (y) => [tx - dx * 0.4, gy + y, tz - dz * 0.4]
    const from = (d, y, turn) => {
      const c = Math.cos(turn)
      const s = Math.sin(turn)
      return [tx + (dx * c - dz * s) * d, gy + y, tz + (dz * c + dx * s) * d]
    }
    return {
      close: { p: from(2.3, 0.85, 0.35), at: at(0.75) },
      mid: { p: from(3.6, 1.1, 0.3), at: at(0.95) },
      visitor: { p: from(5.2, 1.25, 0.25), at: at(1.0) },
      // (98B) The film: as the mid view (from the arch's centre through the emergence site), closer and lower, so the
      // newcomer and the arch's growth near it fill the frame below the arch's crown.
      film: { p: from(2.9, 0.95, 0.3), at: at(0.7) },
      // (Framed on the newcomer: the emergence site, the arch's foot behind it.)
      site: { p: [sx + (dx * Math.cos(0.5) - dz * Math.sin(0.5)) * 1.5, gy + 0.55, sz + (dz * Math.cos(0.5) + dx * Math.sin(0.5)) * 1.5], at: [sx - dx * 0.3, gy + 0.3, sz - dz * 0.3] },
    }
  }

  window.__anatomy = { stage, clear, cams, info: () => pre && { side: pre.side, H: pre.H, y0: pre.y0, near: pre.near, c: [pre.cx, pre.cz] } }
}
