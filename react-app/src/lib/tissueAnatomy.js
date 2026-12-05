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

// Study 98C (docs/98, part C): one organ, restrained. A single large leaf of the arch's own film grows from its foot beside
// the emergence site, out into open air (clear of the arch), and arches over the site: it unfurls, opens and cups as it
// fills (gaining body up to the arch's typical, not more). Giving, it bows forward until its tip lies on the ground at
// the site, thins as a whole, and dissolves from the tip toward its root on a soft front (no cut edge), leaving a small
// remnant. One fold (its cupping), no pleats, no added light: the arch's own material, as it is.
// (At the arch's own scale: 3 m long, 1.2 m wide, rising about 1.8 m. A spathe: cupped, one edge rolled over, its body
// the arch's own at its fuller (0.26 at its foot, 0.2 at its tip; the arch's runs 0.03 .. 0.31), thinning as it gives.)
// (It grows sideways from the camera's frame, `turn`, into the arch's opening, its blade turned toward the view, its two
// margins rolled: this film shows where it grazes the eye, not where it faces it.)
const ORGAN = { length: 3.0, width: 0.6, cup: 0.2, roll: 0.2, twist: 1.0, yaw: 0.2, turn: -1.35, nu: 56, nv: 150, remnant: 0.18 }

// Study 99 (docs/99): a small grammar for temporary tissue, `?anatomy=g`. One organ, its form set by where it is and
// what it gathered, by the Habitat's own growth grammar (Study 28K: a source, a direction along a current, an age
// gradient, folds only from growth):
//   heading   it leaves its parent square to the parent's surface and turns toward where its matter came from, as
//             much as that matter was concentrated (κ);
//   extent    its area is the matter it holds (GRAMMAR.area per unit); concentrated matter draws it out long and narrow
//             (a rising blade), dispersed matter keeps it short and broad, running low along the ground (a fan);
//   reach     never further than its source lay;
//   age       old (dense, anchored) at its attachment, young (thin, wide) at its tip;
//   fold      one: its margins grow more than its middle, as much as it holds (a cupped, rolled blade);
//   giving    it turns from its source to where it releases its matter, bows, and dissolves youngest first (from its
//             tip), its oldest part remaining at its attachment, beside the release site.
// Inputs per state: grow, give, and the source: dir (deg, from x toward z, at the attachment), kappa (0..1), M (held),
// D (m, the source's mean distance). Authored: GRAMMAR's constants and profiles. Nothing is simulated here.
const GRAMMAR = { area: 31, minLen: 0.5, nu: 52, nv: 150, remnant: 0.15 }

// (99B, review only) Diagnostics: the generated tissue tinted (`tint`), or alone on a neutral ground in plain clay
// with its attachment, source and release site marked (`isolate`); its surface exported for plan and side drawings.
const TINT = new THREE.MeshBasicMaterial({ color: 0xff7f50, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
const CLAY = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: `varying vec3 vN; varying vec3 vW;
    void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec3 vN; varying vec3 vW;
    void main() {
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
      vec3 v = normalize(cameraPosition - vW);
      float l = 0.4 + 0.6 * max(dot(n, normalize(vec3(0.35, 0.85, 0.4))), 0.0);
      float rim = pow(1.0 - abs(dot(n, v)), 2.0);
      gl_FragColor = vec4(vec3(0.74, 0.7, 0.84) * l + vec3(0.2) * rim, 1.0);
    }`,
})

// Study 100 (docs/100): a morphological library of continuous temporary tissue, `?anatomy=L` (isolated studies, clay).
// Three families, each one continuous surface shaped by large-scale differential growth (Study 28K: a source, an age
// gradient, folds only from growth; after foliose lichens, kelp blades, Venus' girdle and Floraform, restrained to a
// few broad waves): an excess of length along a margin (e) becomes n broad waves of amplitude (ℓ / πn)·√e.
//   extension  from a line on its parent's surface, continuing it, then peeling away from it;
//   mantle     over the ground from an attached core, its lobes free and lifting unequally;
//   ribbon     a band along a curve between two anchors, twisting and varying in width.
// Growth runs from what is attached outward; dissolution takes the youngest first (free margins; the ribbon's apex).
const GHOST = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false,
  vertexShader: `varying vec3 vN; varying vec3 vW;
    void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec3 vN; varying vec3 vW;
    void main() {
      vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
      float rim = pow(1.0 - abs(dot(n, v)), 2.0);
      gl_FragColor = vec4(vec3(0.62, 0.6, 0.7), 0.06 + 0.22 * rim);
    }`,
})
export const LIBRARY = {
  extension: [
    { name: 'broad lip', att: 1.6, len: 1.3, peel: 1.1, n: 2, e: 0.18, hug: 0.3, skew: 0.4 },
    { name: 'long flange', att: 2.2, len: 1.0, peel: 0.7, n: 3, e: 0.22, hug: 0.5, skew: 0.0 },
    { name: 'separating lobe', att: 1.2, len: 1.8, peel: 1.5, n: 1.5, e: 0.1, hug: 0.15, skew: 0.8 },
  ],
  mantle: [
    { name: 'one lifted side', R: 1.6, lobes: [[3, 0.18, 0.4], [2, 0.1, 1.7]], att: 0.45, H: 0.5, lift: 0.0, n: 3, e: 0.12, asym: 0.2 },
    { name: 'two raised lobes', R: 2.0, lobes: [[5, 0.14, 2.2], [3, 0.12, 0.9]], att: 0.3, H: 0.7, lift: 2.3, n: 4, e: 0.08, asym: 0.0 },
    { name: 'rolling saddle', R: 1.3, lobes: [[2, 0.12, 0.3]], att: 0.55, H: 0.35, lift: 1.1, n: 2, e: 0.15, asym: 0.5 },
  ],
  ribbon: [
    { name: 'high loop, half twist', len: 2.6, H: 1.6, side: 0.6, k: 1, twist: Math.PI, w: [0.12, 0.38, 0.06] },
    { name: 'low S, full twist', len: 3.2, H: 0.7, side: 1.0, k: 1, twist: 2 * Math.PI, w: [0.18, 0.18, 0.04] },
    { name: 'from the arch, flaring', len: 2.2, H: 0.6, side: 0.5, k: 0.5, twist: 1.5 * Math.PI, w: [0.08, 0.5, 0.0], fromArch: true },
  ],
}

export function installAnatomy(version = '1') {
  let pre = null
  let meshes = []
  const diag = { iso: false, saved: null }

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
      m.traverse?.((o) => {
        if (!o.userData.shared) o.geometry?.dispose()
      })
    }
    meshes = []
  }

  // (99B) Everything but the generated tissue hidden; a neutral ground colour; no fog.
  function isolate(on = true) {
    const scene = window.__habitat.scene
    // (Enforced just before every render: the frame loop restores the fog, the sky and some meshes between frames.)
    if (on) {
      const bg = new THREE.Color(0xdedbe4)
      scene.onBeforeRender = () => {
        if (!diag.iso) return
        scene.background = bg
        scene.fog = null
        scene.traverse((o) => {
          if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !o.userData.anatomy && o.visible) {
            diag.saved?.vis.push([o, true])
            o.visible = false
          }
        })
      }
    } else scene.onBeforeRender = () => {}
    if (on && !diag.saved) {
      diag.saved = { bg: scene.background, fog: scene.fog, vis: [] }
      scene.traverse((o) => {
        if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !o.userData.anatomy) {
          diag.saved.vis.push([o, o.visible])
          o.visible = false
        }
      })
      scene.background = new THREE.Color(0xdedbe4)
      scene.fog = null
    } else if (!on && diag.saved) {
      for (const [o, v] of diag.saved.vis) o.visible = v
      scene.background = diag.saved.bg
      scene.fog = diag.saved.fog
      diag.saved = null
    }
    diag.iso = on
    return on
  }

  // (99B) The generated surface (every fourth row and column), its attachment, source and release site, and the arch's
  // footprint (a sample of its vertices), for drawings.
  function exportForm() {
    if (!pre?.g?.grid) return null
    const { NU, NV, pos } = pre.g.grid
    const grid = []
    for (let j = 0; j <= NV; j += 4) {
      const row = []
      for (let i = 0; i <= NU; i += 4) {
        const k = j * (NU + 1) + i
        row.push([pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]].map((v) => +v.toFixed(3)))
      }
      grid.push(row)
    }
    const P = pre.attrs.position.arr
    const arch = []
    for (let i = 0; i < pre.n; i += 29) arch.push([P[3 * i], P[3 * i + 1], P[3 * i + 2]].map((v) => +v.toFixed(2)))
    return { A: pre.g.A.map((v) => +v.toFixed(3)), src: pre.g.src, D: pre.g.D, site: ANATOMY.site, head: pre.g.head, L: pre.g.L, W: pre.g.W, grid, arch }
  }

  // (98C) The organ's frame: rooted on the arch at its point nearest the site, growing out toward the open ground on the
  // site's side (from the arch's centre through the site), turned a little; inward lie the colony's other films.
  function prepareC() {
    if (!pre && !prepare()) return null
    if (pre.c) return pre.c
    const P = pre.attrs.position.arr
    const [sx, sz] = ANATOMY.site
    const r = pre.near
    let ox = sx - pre.cx
    let oz = sz - pre.cz
    const ol = Math.hypot(ox, oz) || 1
    ox /= ol
    oz /= ol
    const [cy, sy] = [Math.cos(ORGAN.yaw), Math.sin(ORGAN.yaw)]
    const f = [ox * cy - oz * sy, 0, oz * cy + ox * sy]
    const side = [-f[2], 0, f[0]]
    // (The organ's own way, turned from the cameras' frame.)
    const [ct, st2] = [Math.cos(ORGAN.turn), Math.sin(ORGAN.turn)]
    const fo = [f[0] * ct - f[2] * st2, 0, f[2] * ct + f[0] * st2]
    const so = [-fo[2], 0, fo[0]]
    const root = [P[3 * r] + ox * 0.03, P[3 * r + 1], P[3 * r + 2] + oz * 0.03]
    pre.c = { root, f, side, fo, so, anchor: root }
    return pre.c
  }

  // A geometry from per-vertex attributes, kept where s > 0, cut smoothly at s = 0 (every attribute interpolated).
  function clipBuild(attrs, n, index, s) {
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
      for (let q = 0; q < 3; q++) {
        V[q] = index[t + q]
        K[q] = s[V[q]] > 0
      }
      if (K[0] && K[1] && K[2]) {
        out.push(V[0], V[1], V[2])
        continue
      }
      if (!K[0] && !K[1] && !K[2]) continue
      poly.length = 0
      for (let q = 0; q < 3; q++) {
        const rr = (q + 1) % 3
        if (K[q]) poly.push(V[q])
        if (K[q] !== K[rr]) poly.push(cut(V[q], V[rr]))
      }
      for (let q = 1; q + 1 < poly.length; q++) out.push(poly[0], poly[q], poly[q + 1])
    }
    if (!out.length) return null
    const geo = new THREE.BufferGeometry()
    for (const [name, { sz, arr }] of Object.entries(attrs)) {
      const o = new Float32Array((n + ei.length) * sz)
      o.set(arr)
      for (let e = 0; e < ei.length; e++)
        for (let c = 0; c < sz; c++) o[(n + e) * sz + c] = arr[ei[e] * sz + c] + et[e] * (arr[ej[e] * sz + c] - arr[ei[e] * sz + c])
      geo.setAttribute(name, new THREE.BufferAttribute(o, sz))
    }
    geo.setIndex(out)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return geo
  }

  function organ(st) {
    const C = prepareC()
    const g = st.grow ?? 0
    const gv = st.give ?? 0
    const { root, fo: f, so: side } = C
    const NU = ORGAN.nu
    const NV = ORGAN.nv
    const n = (NU + 1) * (NV + 1)
    // The ground under the site (the newcomer's foot, once it stands there).
    const l9 = window.__lives?.find((x) => x.colony.index === 9)
    const [sx, sz] = ANATOMY.site
    const nc = l9?.residents.find((r) => r.stage !== 'ended' && Math.hypot(r.desc.p[0] - sx, r.desc.p[2] - sz) < 0.6)
    if (nc && pre.siteY == null) pre.siteY = nc.desc.p[1]
    const ground = pre.siteY ?? 0.41
    // Growth: it unfurls (longer, then wider, then cupped) and gains body as it fills; giving, it bows and thins.
    const L = ORGAN.length * (0.1 + 0.9 * ease(g / 0.9))
    const W = ORGAN.width * ease((g - 0.08) / 0.7)
    const cupK = ORGAN.cup * ease((g - 0.3) / 0.7)
    const th0 = 1.5
    const th1 = 1.3 - 1.65 * ease((g - 0.1) / 0.9)
    const bow = ease(gv / 0.75)
    const fill = ease(g) * (1 - 0.6 * ease(gv))
    const front = 1 - (1 - ORGAN.remnant) * ease((gv - 0.12) / 0.88)
    // Its spine, from the root: steep, arching out, its tip bowing to the ground as it gives.
    const spine = []
    const tang = []
    let [x, y, z] = root
    for (let j = 0; j <= NV; j++) {
      const v = j / NV
      const th = th0 + (th1 - th0) * Math.pow(v, 1.1) - bow * 0.7 * Math.pow(v, 1.3)
      const t = [Math.cos(th) * f[0], Math.sin(th), Math.cos(th) * f[2]]
      spine.push([x, Math.max(y, ground + 0.03), z])
      tang.push(t)
      x += t[0] * (L / NV)
      y += t[1] * (L / NV)
      z += t[2] * (L / NV)
    }
    const pos = new Float32Array(3 * n)
    const uv = new Float32Array(2 * n)
    const look = new Float32Array(4 * n)
    const edge = new Float32Array(n)
    const sway = new Float32Array(n)
    const anchor = new Float32Array(3 * n)
    const s = new Float32Array(n)
    for (let j = 0; j <= NV; j++) {
      const v = j / NV
      const w = W * (0.12 + 0.88 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(v, 0.75))), 0.85))
      const t = tang[j]
      // (Across it: horizontal, square to its spine, turning a little along its length.)
      const tw = ORGAN.twist * Math.pow(v, 1.2)
      let [ax, ay, az] = [side[0], 0, side[2]]
      const nx0 = t[1] * az - t[2] * ay
      const ny0 = t[2] * ax - t[0] * az
      const nz0 = t[0] * ay - t[1] * ax
      ;[ax, ay, az] = [ax * Math.cos(tw) + nx0 * Math.sin(tw), ay * Math.cos(tw) + ny0 * Math.sin(tw), az * Math.cos(tw) + nz0 * Math.sin(tw)]
      const nx = t[1] * az - t[2] * ay
      const ny = t[2] * ax - t[0] * az
      const nz = t[0] * ay - t[1] * ax
      for (let i = 0; i <= NU; i++) {
        const u = (i / NU) * 2 - 1
        const k = j * (NU + 1) + i
        // (Its one fold: cupped along its length, its edges raised from its midline.)
        const roll = ORGAN.roll * ease((g - 0.35) / 0.65) * Math.pow(smooth(0.55, 1, Math.abs(u)), 2)
        const cupO = cupK * (u * u - 0.35) * (w / Math.max(ORGAN.width, 1e-3)) + roll * (w / Math.max(ORGAN.width, 1e-3))
        const p = spine[j]
        pos[3 * k] = p[0] + ax * u * w + nx * cupO
        pos[3 * k + 1] = Math.max(p[1] + ay * u * w + ny * cupO, ground + 0.01)
        pos[3 * k + 2] = p[2] + az * u * w + nz * cupO
        uv[2 * k] = u * w
        uv[2 * k + 1] = v * L
        // Dissolving from its tip toward its root, on a soft front; thinning near it, and as a whole as it gives.
        const sv = front - v + 0.09 * (fbm(u * 1.3 + 7.1, v * 2.2 + 1.3) - 0.5)
        s[k] = j === 0 ? Math.max(sv, 1e-3) : sv
        look[4 * k] = 0.5
        const body = (0.05 + (0.21 - 0.06 * v) * fill)
        look[4 * k + 2] = body * (0.25 + 0.75 * smooth(0, 0.28, sv))
        // (Its outline is a film edge, the arch's own light; its dissolving front is not.)
        edge[k] = Math.min(1, Math.min(w * (1 - Math.abs(u)), (1 - v) * L) / 0.07)
        sway[k] = 0.05 * v * v
        anchor[3 * k] = root[0]
        anchor[3 * k + 1] = root[1]
        anchor[3 * k + 2] = root[2]
      }
    }
    const index = []
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        const a = j * (NU + 1) + i
        const b = a + 1
        const c = a + NU + 1
        const d = c + 1
        index.push(a, c, b, b, c, d)
      }
    const attrs = {
      position: { sz: 3, arr: pos },
      normal: { sz: 3, arr: new Float32Array(3 * n) },
      uv: { sz: 2, arr: uv },
      aAnchor: { sz: 3, arr: anchor },
      aBirth: { sz: 2, arr: new Float32Array(2 * n) },
      aLook: { sz: 4, arr: look },
      aEdge: { sz: 1, arr: edge },
      aSway: { sz: 1, arr: sway },
      aCore: { sz: 1, arr: new Float32Array(n) },
      aRim: { sz: 1, arr: new Float32Array(n).fill(0.5) },
      aPath: { sz: 4, arr: new Float32Array(4 * n) },
      aPathB: { sz: 2, arr: new Float32Array(2 * n) },
    }
    return clipBuild(attrs, n, index, s)
  }

  function stageC(st) {
    if (!prepareC()) return { error: 'no structure' }
    clear()
    if ((st.grow ?? 0) > 0) {
      const geo = organ(st)
      if (geo) {
        // (Diagnostic, st.dbg & 4: the geometry as a red wireframe.)
        const mesh = new THREE.Mesh(geo, (st.dbg ?? 0) & 4 ? new THREE.MeshBasicMaterial({ color: 0xff3030, wireframe: true }) : pre.src.material)
        mesh.userData.anatomy = true
        mesh.renderOrder = pre.src.renderOrder
        pre.src.parent.add(mesh)
        meshes.push(mesh)
      }
    }
    const bb = meshes[0] ? (() => {
      const ix = meshes[0].geometry.index.array
      const q = meshes[0].geometry.attributes.position.array
      const lo = [1e9, 1e9, 1e9]
      const hi = [-1e9, -1e9, -1e9]
      for (let k = 0; k < ix.length; k++) for (let c = 0; c < 3; c++) {
        lo[c] = Math.min(lo[c], q[3 * ix[k] + c])
        hi[c] = Math.max(hi[c], q[3 * ix[k] + c])
      }
      return [...lo, ...hi].map((v) => +v.toFixed(2))
    })() : null
    return { organ: meshes.length, root: pre.c.root.map((v) => +v.toFixed(2)), ground: pre.siteY ?? null, bounds: bb, tris: meshes[0] ? meshes[0].geometry.index.count / 3 : 0 }
  }

  // (99) The organ by the grammar.
  function organG(st) {
    prepareC()
    const P = pre.attrs.position.arr
    const N = pre.attrs.normal.arr
    const r = pre.near
    const [sx, sz] = ANATOMY.site
    const g = st.grow ?? 0
    const gv = st.give ?? 0
    const kappa = st.kappa ?? 0.5
    const M = st.M ?? 0.1
    const D = st.D ?? 3
    const unit = (x, z) => {
      const l = Math.hypot(x, z) || 1
      return [x / l, z / l]
    }
    // Its attachment: the parent's point nearest the release site; out of it, square to the parent's surface (away
    // from the parent's body).
    const A = [P[3 * r], P[3 * r + 1], P[3 * r + 2]]
    let [nx, nz] = unit(N[3 * r], N[3 * r + 2])
    if (nx * (A[0] - pre.cx) + nz * (A[2] - pre.cz) < 0) [nx, nz] = [-nx, -nz]
    const src = [Math.cos((st.dir ?? 0) * Math.PI / 180), Math.sin((st.dir ?? 0) * Math.PI / 180)]
    const rel = unit(sx - A[0], sz - A[2])
    // Heading: from square to the parent toward the source, by kappa; giving, toward the release site.
    const head0 = unit(nx * (1 - kappa) + src[0] * kappa, nz * (1 - kappa) + src[1] * kappa)
    const head1 = unit(head0[0] + (rel[0] - head0[0]) * ease(gv / 0.8), head0[1] + (rel[1] - head0[1]) * ease(gv / 0.8))
    // Extent: area from the matter held; concentrated is long and narrow, dispersed short and broad; never past its source.
    const area = GRAMMAR.area * M
    const elong = 1 + 4 * kappa
    let L = Math.sqrt(area * elong)
    L = Math.max(GRAMMAR.minLen, Math.min(L, 0.9 * D))
    const Wfull = area / L
    const Lg = L * (0.1 + 0.9 * ease(g / 0.9))
    const W = (Wfull / 2) * ease((g - 0.08) / 0.7)
    // Rise: a concentrated source raises a blade; a dispersed one keeps it low, along the ground first (as the
    // Habitat's frills grow), then lifting a little.
    const th0 = (0.3 + 1.05 * kappa) * (0.6 + 0.4 * ease(g / 0.6))
    const th1 = -0.08 - 0.25 * kappa * ease(g)
    const bow = ease(gv / 0.75)
    // Its one fold, as much as it holds; its body from old (the attachment) to young (the tip).
    const fullness = Math.min(1, M / 0.12)
    const cupK = (0.05 + 0.13 * fullness) * ease((g - 0.3) / 0.7)
    const rollK = 0.18 * fullness * ease((g - 0.35) / 0.65)
    const fill = ease(g) * (1 - 0.6 * ease(gv))
    const front = 1 - (1 - GRAMMAR.remnant) * ease((gv - 0.12) / 0.88)
    const ground = pre.siteY ?? 0.41
    const NU = GRAMMAR.nu
    const NV = GRAMMAR.nv
    const n = (NU + 1) * (NV + 1)
    const spine = []
    const frames = []
    let [x, y, z] = [A[0] + nx * 0.03, A[1], A[2] + nz * 0.03]
    for (let j = 0; j <= NV; j++) {
      const v = j / NV
      // (It leaves square to its parent and turns toward its heading over its first two-thirds.)
      const tt = smooth(0, 0.65, v)
      const h = unit(nx + (head1[0] - nx) * tt, nz + (head1[1] - nz) * tt)
      const th = th0 + (th1 - th0) * Math.pow(v, 1.1) - bow * 0.6 * Math.pow(v, 1.3)
      const t = [Math.cos(th) * h[0], Math.sin(th), Math.cos(th) * h[1]]
      const sd = [-h[1], 0, h[0]]
      const nrm = [t[1] * sd[2] - t[2] * sd[1], t[2] * sd[0] - t[0] * sd[2], t[0] * sd[1] - t[1] * sd[0]]
      spine.push([x, Math.max(y, ground + 0.03), z])
      frames.push({ sd, nrm })
      x += t[0] * (Lg / NV)
      y += t[1] * (Lg / NV)
      z += t[2] * (Lg / NV)
    }
    const pos = new Float32Array(3 * n)
    const uv = new Float32Array(2 * n)
    const look = new Float32Array(4 * n)
    const edge = new Float32Array(n)
    const sway = new Float32Array(n)
    const anchor = new Float32Array(3 * n)
    const s = new Float32Array(n)
    for (let j = 0; j <= NV; j++) {
      const v = j / NV
      // Its outline: a blade (widest near its middle) when concentrated, a fan (widest toward its young end) when not.
      const blade = 0.15 + 0.85 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(v, 0.75))), 0.85)
      const fan = (0.2 + 0.8 * Math.pow(smooth(0, 0.75, v), 0.6)) * (1 - 0.55 * smooth(0.82, 1, v))
      const w = W * (fan + (blade - fan) * kappa)
      const { sd, nrm } = frames[j]
      for (let i = 0; i <= NU; i++) {
        const u = (i / NU) * 2 - 1
        const k = j * (NU + 1) + i
        const off = (cupK * (u * u - 0.35) + rollK * Math.pow(smooth(0.55, 1, Math.abs(u)), 2)) * (w / 0.6)
        const p = spine[j]
        pos[3 * k] = p[0] + sd[0] * u * w + nrm[0] * off
        pos[3 * k + 1] = Math.max(p[1] + nrm[1] * off, ground + 0.01)
        pos[3 * k + 2] = p[2] + sd[2] * u * w + nrm[2] * off
        uv[2 * k] = u * w
        uv[2 * k + 1] = v * Lg
        const sv = front - v + 0.09 * (fbm(u * 1.3 + 7.1, v * 2.2 + 1.3) - 0.5)
        s[k] = j === 0 ? Math.max(sv, 1e-3) : sv
        look[4 * k] = 0.5
        look[4 * k + 2] = (0.05 + (0.21 - 0.06 * v) * fill) * (0.25 + 0.75 * smooth(0, 0.28, sv))
        edge[k] = Math.min(1, Math.min(w * (1 - Math.abs(u)), (1 - v) * Lg) / 0.07)
        sway[k] = 0.05 * v * v
        anchor[3 * k] = A[0]
        anchor[3 * k + 1] = A[1]
        anchor[3 * k + 2] = A[2]
      }
    }
    const index = []
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        const a = j * (NU + 1) + i
        index.push(a, a + NU + 1, a + 1, a + 1, a + NU + 1, a + NU + 2)
      }
    const attrs = {
      position: { sz: 3, arr: pos },
      normal: { sz: 3, arr: new Float32Array(3 * n) },
      uv: { sz: 2, arr: uv },
      aAnchor: { sz: 3, arr: anchor },
      aBirth: { sz: 2, arr: new Float32Array(2 * n) },
      aLook: { sz: 4, arr: look },
      aEdge: { sz: 1, arr: edge },
      aSway: { sz: 1, arr: sway },
      aCore: { sz: 1, arr: new Float32Array(n) },
      aRim: { sz: 1, arr: new Float32Array(n).fill(0.5) },
      aPath: { sz: 4, arr: new Float32Array(4 * n) },
      aPathB: { sz: 2, arr: new Float32Array(2 * n) },
    }
    const geo = clipBuild(attrs, n, index, s)
    // (For the cameras and the drawings: where its body lies, at full growth; its source; its surface.)
    pre.g = { A, mid: spine[Math.round(NV * 0.45)], head: head0, L, W: Wfull, src, D, grid: { NU, NV, pos } }
    return geo
  }

  function stageG(st) {
    if (!prepareC()) return { error: 'no structure' }
    clear()
    // (Its form is worked out even before it grows, so its cameras exist from the start.)
    const geo = organG({ ...st, grow: Math.max(st.grow ?? 0, 1e-3) })
    if ((st.grow ?? 0) > 0) {
      if (geo) {
        const mesh = new THREE.Mesh(geo, diag.iso ? CLAY : st.tint ? TINT : pre.src.material)
        mesh.userData.anatomy = true
        mesh.renderOrder = pre.src.renderOrder
        pre.src.parent.add(mesh)
        meshes.push(mesh)
      }
    }
    // (Isolated: a 1 m grid on the ground, the attachment (a dot), the source (an arrow, its length the source's mean
    // distance) and the release site (a ring).)
    if (diag.iso && pre.g) {
      const G = pre.g
      const gy = pre.siteY ?? 0.41
      const add = (o) => {
        o.userData.anatomy = true
        o.traverse((c) => (c.userData.anatomy = true))
        pre.src.parent.add(o)
        meshes.push(o)
      }
      const grid = new THREE.GridHelper(10, 10, 0x9a96a8, 0xc2bece)
      grid.position.set(G.A[0], gy, G.A[2])
      add(grid)
      add(new THREE.ArrowHelper(new THREE.Vector3(G.src[0], 0, G.src[1]), new THREE.Vector3(G.A[0], gy + 0.03, G.A[2]), G.D, 0x6b3fa0, 0.3, 0.16))
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0x2a2440 }))
      dot.position.set(G.A[0], G.A[1], G.A[2])
      add(dot)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 40), new THREE.MeshBasicMaterial({ color: 0x1f8a8a }))
      ring.rotation.x = Math.PI / 2
      ring.position.set(ANATOMY.site[0], gy + 0.02, ANATOMY.site[1])
      add(ring)
    }
    return { organ: meshes.length, form: pre.g ? { L: +pre.g.L.toFixed(2), W: +pre.g.W.toFixed(2), head: pre.g.head.map((v) => +v.toFixed(2)) } : null }
  }

  // (100) The library's frame: the ground, the way out (from the arch's centre through the site), the attachment beside
  // the site, and the arch's surface beside it 0.7–1.0 m up (where an extension leaves it).
  function libFrame() {
    if (!prepareC()) return null
    if (pre.L) return pre.L
    const P = pre.attrs.position.arr
    const [sx, sz] = ANATOMY.site
    const ground = 0.41
    let [ox, oz] = [sx - pre.cx, sz - pre.cz]
    const ol = Math.hypot(ox, oz) || 1
    ox /= ol
    oz /= ol
    let a2 = -1
    let best = 1e9
    for (let i = 0; i < pre.n; i++) {
      const y = P[3 * i + 1] - ground
      if (y < 0.7 || y > 1.0) continue
      const d = Math.hypot(P[3 * i] - sx, P[3 * i + 2] - sz)
      if (d < best) {
        best = d
        a2 = i
      }
    }
    pre.L = { ground, o: [ox, oz], A: [P[3 * pre.near], P[3 * pre.near + 1], P[3 * pre.near + 2]], a2 }
    return pre.L
  }

  // A sheet from a grid of positions (rows j along, columns i across), kept where s > 0, in the film layout.
  function gridSheet(NU, NV, pos, s, anchor) {
    const n = (NU + 1) * (NV + 1)
    const uv = new Float32Array(2 * n)
    const look = new Float32Array(4 * n)
    const edge = new Float32Array(n).fill(1)
    const sway = new Float32Array(n)
    const anc = new Float32Array(3 * n)
    for (let j = 0; j <= NV; j++)
      for (let i = 0; i <= NU; i++) {
        const k = j * (NU + 1) + i
        uv[2 * k] = i / NU
        uv[2 * k + 1] = j / NV
        look[4 * k] = 0.5
        look[4 * k + 2] = 0.18
        sway[k] = 0.02
        anc.set(anchor, 3 * k)
      }
    const index = []
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        const a = j * (NU + 1) + i
        index.push(a, a + NU + 1, a + 1, a + 1, a + NU + 1, a + NU + 2)
      }
    return clipBuild({
      position: { sz: 3, arr: pos }, normal: { sz: 3, arr: new Float32Array(3 * n) }, uv: { sz: 2, arr: uv },
      aAnchor: { sz: 3, arr: anc }, aBirth: { sz: 2, arr: new Float32Array(2 * n) }, aLook: { sz: 4, arr: look },
      aEdge: { sz: 1, arr: edge }, aSway: { sz: 1, arr: sway }, aCore: { sz: 1, arr: new Float32Array(n) },
      aRim: { sz: 1, arr: new Float32Array(n).fill(0.5) }, aPath: { sz: 4, arr: new Float32Array(4 * n) }, aPathB: { sz: 2, arr: new Float32Array(2 * n) },
    }, n, index, s)
  }
  const waveAmp = (len, n, e) => (len / (Math.PI * n)) * Math.sqrt(Math.max(0, e))

  // Surface extension: from a line on the arch's surface (beside the site, 0.7–1.0 m up), continuing the surface up and
  // out, then peeling away from it (rotating from the surface toward its normal); its free margin longer than its
  // attachment, so it waves broadly. It is reabsorbed as it gives: its margin recedes and it lies back onto the arch.
  function extension(V, g, gv) {
    const F = libFrame()
    const P = pre.attrs.position.arr
    const N = pre.attrs.normal.arr
    const c = F.a2
    let n0 = [N[3 * c], N[3 * c + 1], N[3 * c + 2]]
    if (n0[0] * F.o[0] + n0[2] * F.o[1] < 0) n0 = n0.map((x) => -x)
    let T = [-n0[2], 0, n0[0]]
    const tl = Math.hypot(T[0], T[2])
    T = tl > 0.2 ? [T[0] / tl, 0, T[2] / tl] : [-F.o[1], 0, F.o[0]]
    // (Its attachment: a straight line across the arch's surface there, in one frame (the surface's own direction and
    // normal at its middle); projecting every point onto the arch's cellular shell carried its facets into the tissue.)
    const K = 41
    let U0 = [T[1] * n0[2] - T[2] * n0[1], T[2] * n0[0] - T[0] * n0[2], T[0] * n0[1] - T[1] * n0[0]]
    const u0l = Math.hypot(...U0) || 1
    U0 = U0.map((x) => x / u0l)
    if (U0[1] + 0.5 * (U0[0] * F.o[0] + U0[2] * F.o[1]) < 0) U0 = U0.map((x) => -x)
    const pts = []
    const nrm = []
    for (let k = 0; k < K; k++) {
      const q = (k / (K - 1) - 0.5) * V.att
      // (The line bows a little with the surface: its ends set back, as a margin attached across a curved body.)
      const back = -0.12 * q * q
      pts.push([P[3 * c] + T[0] * q + n0[0] * (0.02 + back), P[3 * c + 1] + n0[1] * (0.02 + back), P[3 * c + 2] + T[2] * q + n0[2] * (0.02 + back)])
      nrm.push([...n0])
    }
    const NV = 60
    const NU = K - 1
    const pos = new Float32Array(3 * (NU + 1) * (NV + 1))
    const s = new Float32Array((NU + 1) * (NV + 1))
    const amp = waveAmp(V.att, V.n, V.e) * ease((g - 0.35) / 0.65)
    const keep = 1 - 0.85 * ease(gv / 0.85)
    for (let i = 0; i <= NU; i++) {
      const sa = i / NU
      const nn = nrm[i]
      const nl = Math.hypot(...nn) || 1
      const Nn = nn.map((x) => x / nl)
      const U = U0
      // (As a lichen's margin: it first runs on along its parent's surface (`hug`), then only its free part lifts, more
      // toward one end; its outline longest toward that end too (`skew`).)
      const Lm = V.len * Math.pow(Math.sin(Math.PI * Math.pow(sa, 1 + V.skew)), 0.7) * ease(g / 0.9)
      const endLift = 0.55 + 0.45 * Math.sin(Math.PI * sa + V.skew * 1.2)
      let p = [...pts[i]]
      for (let j = 0; j <= NV; j++) {
        const t = j / NV
        const a = V.peel * endLift * Math.pow(smooth(V.hug, 1, t), 1.3) * ease((g - 0.15) / 0.85) * (1 - 0.7 * ease(gv))
        const D = U.map((x, d) => x * Math.cos(a) + Nn[d] * Math.sin(a))
        const Nd = Nn.map((x, d) => x * Math.cos(a) - U[d] * Math.sin(a))
        const w = amp * t * t * Math.sin(2 * Math.PI * V.n * sa + 0.7)
        const k = j * (NU + 1) + i
        pos[3 * k] = p[0] + Nd[0] * w + Nn[0] * 0.01
        pos[3 * k + 1] = Math.max(F.ground + 0.01, p[1] + Nd[1] * w)
        pos[3 * k + 2] = p[2] + Nd[2] * w + Nn[2] * 0.01
        s[k] = j === 0 ? 1e-3 : keep - t + 0.04 * (fbm(sa * 3.1, t * 2.3) - 0.5)
        p = p.map((x, d) => x + D[d] * (Lm / NV))
      }
    }
    return gridSheet(NU, NV, pos, s, pts[NU >> 1])
  }

  // Ground mantle: from an attached core on the ground beside the arch's foot, a continuous body of a few broad lobes;
  // some lobes lift free, the others stay down; its margin grows longer than its body, so it waves broadly. Giving, its
  // free margins recede toward the core and lower.
  function mantle(V, g, gv) {
    const F = libFrame()
    const C0 = [F.A[0] + F.o[0] * 0.75, F.ground, F.A[2] + F.o[1] * 0.75]
    const NR = 40
    const NT = 120
    const pos = new Float32Array(3 * (NT + 1) * (NR + 1))
    const s = new Float32Array((NT + 1) * (NR + 1))
    const th0 = Math.atan2(F.o[1], F.o[0])
    const keep = 1 - (1 - V.att * 0.8) * ease(gv / 0.85)
    for (let j = 0; j <= NR; j++) {
      const r = j / NR
      for (let i = 0; i <= NT; i++) {
        const th = (i / NT) * 2 * Math.PI
        let R = V.R * (1 + V.lobes.reduce((acc, [k, a, ph]) => acc + a * Math.cos(k * th + ph), 0)) * (1 + V.asym * Math.cos(th - th0))
        R *= ease(g / 0.8)
        const core = V.att * (1 + 0.25 * Math.cos(2 * th + 1.1))
        const free = smooth(core, 1, r)
        const lift = Math.pow(clamp01(0.5 + 0.5 * Math.cos(th - th0 - V.lift) + 0.25 * Math.cos(2 * th + 0.4)), 1.3)
        const wave = waveAmp(2 * Math.PI * r * R, V.n, V.e * free * free) * Math.sin(V.n * th + 0.9)
        const h = V.H * lift * Math.pow(free, 1.7) * ease((g - 0.4) / 0.6) * (1 - ease(gv)) + 0.5 * wave * ease((g - 0.5) / 0.5)
        const k = i * (NR + 1) + j
        pos[3 * k] = C0[0] + Math.cos(th) * r * R
        pos[3 * k + 1] = F.ground + 0.015 + Math.max(0, h)
        pos[3 * k + 2] = C0[2] + Math.sin(th) * r * R
        s[k] = keep - r + 0.03 * (fbm(Math.cos(th) * 2 + 3, Math.sin(th) * 2 + r) - 0.5)
      }
    }
    return gridSheet(NR, NT, pos, s, C0)
  }

  // Ribbon: a band along a smooth curve between two anchors (on the ground, or one on the arch's surface), rising, swaying
  // sideways and twisting along its length, its width varying. It grows from its first anchor along its length; it
  // gives from its apex outward, receding to its two anchors.
  function ribbon(V, g, gv) {
    const F = libFrame()
    const P = pre.attrs.position.arr
    const fw = [F.o[0], 0, F.o[1]]
    const sd = [-F.o[1], 0, F.o[0]]
    const start = V.fromArch ? [P[3 * F.a2], P[3 * F.a2 + 1], P[3 * F.a2 + 2]] : [F.A[0] + fw[0] * 0.2, F.ground + 0.01, F.A[2] + fw[2] * 0.2]
    const NV = 160
    const NU = 12
    const curve = []
    for (let j = 0; j <= NV; j++) {
      const t = j / NV
      const lift = V.fromArch ? (start[1] - F.ground) * (1 - t) : 0
      curve.push([
        start[0] + fw[0] * V.len * t + sd[0] * V.side * Math.sin(2 * Math.PI * V.k * t),
        F.ground + 0.01 + lift + V.H * Math.pow(Math.sin(Math.PI * t), 0.8),
        start[2] + fw[2] * V.len * t + sd[2] * V.side * Math.sin(2 * Math.PI * V.k * t),
      ])
    }
    // Its frame carried along the curve without spin (parallel transport), then turned by its twist.
    const pos = new Float32Array(3 * (NU + 1) * (NV + 1))
    const s = new Float32Array((NU + 1) * (NV + 1))
    let e = null
    const reach = ease(g / 0.9)
    const gap = 0.47 * ease(gv / 0.85)
    for (let j = 0; j <= NV; j++) {
      const t = j / NV
      const a = curve[Math.max(0, j - 1)]
      const b = curve[Math.min(NV, j + 1)]
      let tg = b.map((x, d) => x - a[d])
      const tl = Math.hypot(...tg) || 1
      tg = tg.map((x) => x / tl)
      // (It starts across the way it goes, level.)
      if (!e) e = [sd[0], 0, sd[2]]
      const dp = e[0] * tg[0] + e[1] * tg[1] + e[2] * tg[2]
      e = e.map((x, d) => x - dp * tg[d])
      const el = Math.hypot(...e) || 1
      e = e.map((x) => x / el)
      const bn = [tg[1] * e[2] - tg[2] * e[1], tg[2] * e[0] - tg[0] * e[2], tg[0] * e[1] - tg[1] * e[0]]
      const tw = V.twist * t
      const across = e.map((x, d) => x * Math.cos(tw) + bn[d] * Math.sin(tw))
      const w = Math.max(0.04, V.w[0] + V.w[1] * Math.pow(Math.sin(Math.PI * t), 0.6) + V.w[2] * Math.sin(3 * Math.PI * t + 0.6))
      for (let i = 0; i <= NU; i++) {
        const u = (i / NU) * 2 - 1
        const k = j * (NU + 1) + i
        pos[3 * k] = curve[j][0] + across[0] * u * w
        pos[3 * k + 1] = Math.max(F.ground + 0.01, curve[j][1] + across[1] * u * w)
        pos[3 * k + 2] = curve[j][2] + across[2] * u * w
        s[k] = Math.min(reach - t + 0.002, Math.abs(t - 0.5) - gap + 0.015 * (fbm(u * 2, t * 6) - 0.5))
      }
    }
    return gridSheet(NU, NV, pos, s, start)
  }

  function stageL(st) {
    const F = libFrame()
    if (!F) return { error: 'no structure' }
    clear()
    const fam = st.family ?? 'mantle'
    const V = LIBRARY[fam][st.v ?? 0]
    const g = st.grow ?? 1
    const gv = st.give ?? 0
    const geo = g > 0 ? (fam === 'extension' ? extension(V, g, gv) : fam === 'ribbon' ? ribbon(V, g, gv) : mantle(V, g, gv)) : null
    const scene = window.__habitat.scene
    if (diag.iso) {
      // (Kept isolated: the frame loop restores fog and the sky.)
      scene.background = new THREE.Color(0xdedbe4)
      scene.fog = null
      scene.traverse((o) => {
        if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !o.userData.anatomy && o.visible) {
          diag.saved?.vis.push([o, o.visible])
          o.visible = false
        }
      })
      if (st.ghost !== false) {
        const gh = new THREE.Mesh(pre.src.geometry, GHOST)
        gh.userData.anatomy = true
        gh.userData.shared = true
        pre.src.parent.add(gh)
        meshes.push(gh)
      }
      const grid = new THREE.GridHelper(10, 10, 0x9a96a8, 0xc2bece)
      grid.position.set(F.A[0], F.ground, F.A[2])
      grid.userData.anatomy = true
      pre.src.parent.add(grid)
      meshes.push(grid)
    }
    if (geo) {
      const mesh = new THREE.Mesh(geo, diag.iso ? CLAY : pre.src.material)
      mesh.userData.anatomy = true
      pre.src.parent.add(mesh)
      meshes.push(mesh)
    }
    return { family: fam, v: st.v ?? 0, name: V.name, tris: geo ? geo.index.count / 3 : 0 }
  }

  function stage(st = {}) {
    if (version === 'L') return stageL(st)
    if (version === 'g') return stageG(st)
    if (version === 'c') return stageC(st)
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
      // (98C) Candidates around the organ: elevated three-quarter views from either side, a low side view against the sky,
      // and a higher front overview.
      ...(() => {
        const C = prepareC()
        const M = [C.root[0] + C.f[0] * 0.8, C.root[1] + 0.85, C.root[2] + C.f[2] * 0.8]
        const dir = (a, b) => {
          const v = [a * C.f[0] + b * C.side[0], 0, a * C.f[2] + b * C.side[2]]
          const l = Math.hypot(v[0], v[2]) || 1
          return [v[0] / l, 0, v[2] / l]
        }
        const cam = (d, dist, up, atUp = 0) => ({ p: [M[0] + d[0] * dist, M[1] + up, M[2] + d[2] * dist], at: [M[0], M[1] + atUp, M[2]] })
        return {
          k1: cam(dir(0.75, 0.65), 4.3, 1.15, -0.1),
          k2: cam(dir(0.75, -0.65), 4.3, 1.15, -0.1),
          k5: cam(dir(0.5, -0.87), 4.1, 0.95, -0.1),
          k10: cam(dir(1, -0.35), 3.6, -0.45, 0.3),
          // (99B) Fixed to the attachment, the same for every example: a high oblique from the north-east (review, and
          // the isolated views); two lower obliques (the motion preview's candidates).
          ...(() => {
            const P = pre.attrs.position.arr
            const A = [P[3 * pre.near], P[3 * pre.near + 1], P[3 * pre.near + 2]]
            const at = (x, y, z) => [A[0] + x, A[1] + y, A[2] + z]
            return {
              rv: { p: at(1.6, 4.4, 4.6), at: at(-0.5, 0.35, 1.1) },
              // (100) The library's two views, the same for every form: a raised three-quarter, and a level side.
              ...(() => {
                const F = libFrame()
                const [ox, oz] = F.o
                const [sx2, sz2] = [-oz, ox]
                return {
                  L34: { p: at(ox * 4.4 + sx2 * 3.6, 2.6, oz * 4.4 + sz2 * 3.6), at: at(ox * 1.0, 0.5, oz * 1.0) },
                  Lside: { p: at(ox * 1.1 - sx2 * 6.4, 0.85, oz * 1.1 - sz2 * 6.4), at: at(ox * 1.1, 0.6, oz * 1.1) },
                }
              })(),
              m1: { p: at(3.4, 1.9, 3.2), at: at(-0.6, 0.6, 1.2) },
              m2: { p: at(-4.2, 1.9, 2.6), at: at(-0.4, 0.6, 1.2) },
            }
          })(),
          // (99) Visitor height (eye 1.6 m above the ground), 5 m from where the organ stands, to either side of it.
          ...(() => {
            if (!pre.g) return {}
            const G = pre.g
            const m = [G.A[0] + G.head[0] * 0.45 * G.L, G.A[2] + G.head[1] * 0.45 * G.L]
            const gy = pre.siteY ?? 0.41
            const v = (deg) => {
              const a = Math.atan2(G.head[1], G.head[0]) + (deg * Math.PI) / 180
              return { p: [m[0] + Math.cos(a) * 5, gy + 1.6, m[1] + Math.sin(a) * 5], at: [m[0], gy + 0.6, m[1]] }
            }
            return { v1: v(75), v2: v(-75) }
          })(),
          k11: cam(dir(0.8, 0.6), 3.8, -0.3, 0.25),
        }
      })(),
      // (Framed on the newcomer: the emergence site, the arch's foot behind it.)
      site: { p: [sx + (dx * Math.cos(0.5) - dz * Math.sin(0.5)) * 1.5, gy + 0.55, sz + (dz * Math.cos(0.5) + dx * Math.sin(0.5)) * 1.5], at: [sx - dx * 0.3, gy + 0.3, sz - dz * 0.3] },
    }
  }

  window.__anatomy = { stage, clear, cams, isolate, exportForm, info: () => pre && { side: pre.side, H: pre.H, y0: pre.y0, near: pre.near, c: [pre.cx, pre.cz] } }
}
