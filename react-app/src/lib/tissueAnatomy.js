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

export function installAnatomy() {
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
  function build(s, D, layerShift = 0) {
    const { n, attrs, index } = pre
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
        for (let i = 0; i < n; i++) o[i] = Math.min(o[i], Math.max(0, Math.min(1, s[i] / ANATOMY.band)))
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

  function clear() {
    for (const m of meshes) {
      m.parent?.remove(m)
      m.geometry.dispose()
    }
    meshes = []
  }

  function stage(st = {}) {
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
      // (Framed on the newcomer: the emergence site, the arch's foot behind it.)
      site: { p: [sx + (dx * Math.cos(0.5) - dz * Math.sin(0.5)) * 1.5, gy + 0.55, sz + (dz * Math.cos(0.5) + dx * Math.sin(0.5)) * 1.5], at: [sx - dx * 0.3, gy + 0.3, sz - dz * 0.3] },
    }
  }

  window.__anatomy = { stage, clear, cams, info: () => pre && { side: pre.side, H: pre.H, y0: pre.y0, near: pre.near, c: [pre.cx, pre.cz] } }
}
