import * as THREE from 'three'
import { spaceColonize, foragingVeil, buddingChainField } from './tissueMorph'
import { surfaceNets as isoNets } from './isosurface'
import { chamber, ellipsoid, opening, openingsField } from './morphologyCellular'
import { createSheet, pin, solveSheet, smoothSheet, refineSheet, sheetNormals } from './sheetSolver'
import { recordCells, cellPoints, forage, anastomose, growBody, growVelum, lifeOf, LIFE, applyEco, ECO, ORGS, sdPolyOf, roleOf } from './foragingBody'
import { GATHERING_RECORDS } from './gatheringRecords'
import { EPISODES_106 } from './episodes106'

// (101) Direction A, the outgrowth: a region of the arch's own surface re-grown by the Habitat's sheet solver (Study 28K).
// Laid on the arch, held across part of it (`attach`, an ellipse in the region's own coordinates a along, b up), it
// remembers the parent near that hold and forgets it with distance; its growth field differs by variant only: two
// growth centres with a slow vein between them (28K), a growing margin (lichens), or a basal meristem (kelp).
const OUTGROWTH = [
  // (The lifting skin: a region of the arch's own skin, held round its edge except a free mouth toward the site and at a
  // few points inside (as a lichen's rhizines), swelling between its holds over cavities, opening where it has risen
  // furthest.)
  { name: 'lifting skin', skin: true, mouth: [-0.35, 0.95], holds: [[-0.3, 0.25, 0.07], [0.35, 0.3, 0.06], [0.05, -0.35, 0.07]], swell: 0.0035, base: 0.22, windows: 2 },
  { name: 'two lobes and a vein', attach: [-0.35, -0.5, 0.75, 0.3], lobes: [[0.5, 0.5, 0.42, 0.62, 1.25], [-0.62, 0.62, 0.36, 0.52, 0.8]], veins: true, margin: 0.08, base: 0.05 },
  { name: 'growing margin', attach: [0, -0.62, 1.3, 0.22], lobes: [], veins: false, margin: 0.5, base: 0.04, skew: 0.35 },
  { name: 'basal meristem', attach: [0.1, -0.6, 0.38, 0.22], lobes: [], veins: false, margin: 0.05, base: 0.0, meristem: 0.62 },
]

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
// (107) Context drawn faintly behind a studied tissue.
const CONTEXT = new THREE.MeshBasicMaterial({ color: 0xb8b4c8, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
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
  // (106) The world's lifecycles: the Habitat's own (`window.__habitat.lifecycles`), unless a capture script set its own
  // list; without this, an ordinary visit had none and the live tissue never formed.
  if (!Object.getOwnPropertyDescriptor(window, '__lives')?.get) {
    let own = window.__lives
    Object.defineProperty(window, '__lives', { configurable: true, get: () => own ?? window.__habitat?.lifecycles, set: (v) => (own = v) })
  }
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
      // (102: and a neutral backdrop around the camera, since on some frames the background is set again after this.)
      if (!diag.backdrop) {
        diag.backdrop = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ color: 0xdedbe4, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }))
        diag.backdrop.userData.anatomy = true
        diag.backdrop.renderOrder = -1000
        scene.add(diag.backdrop)
      }
      scene.onBeforeRender = (renderer, sc, camera) => {
        if (!diag.iso) return
        diag.backdrop?.position.copy(camera.position)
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
      if (diag.backdrop) {
        scene.remove(diag.backdrop)
        diag.backdrop.geometry.dispose()
        diag.backdrop.material.dispose()
        diag.backdrop = null
      }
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

  // (102) A thin shell from a sheet: its two faces, each `half[k]` from the surface along its normal, cut at s = 0. Its
  // half-thickness is zero at the cut, so the faces meet there in a rounded edge. In the film layout.
  function gridShell(NU, NV, pos, nrm, half, s, anchor, look0 = null) {
    const n = (NU + 1) * (NV + 1)
    const P = new Float32Array(6 * n)
    const mid = new Float32Array(6 * n)
    for (let k = 0; k < n; k++)
      for (let c = 0; c < 3; c++) {
        P[3 * k + c] = pos[3 * k + c] + nrm[3 * k + c] * half[k]
        P[3 * (n + k) + c] = pos[3 * k + c] - nrm[3 * k + c] * half[k]
        mid[3 * k + c] = mid[3 * (n + k) + c] = pos[3 * k + c]
      }
    const uv = new Float32Array(4 * n)
    const look = new Float32Array(8 * n)
    const anc = new Float32Array(6 * n)
    for (let j = 0; j <= NV; j++)
      for (let i = 0; i <= NU; i++) {
        const k = j * (NU + 1) + i
        for (const o of [k, n + k]) {
          uv[2 * o] = i / NU
          uv[2 * o + 1] = j / NV
          look[4 * o] = 0.5
          // (Its density: the film's own, or where given, fuller along its canals.)
          look[4 * o + 2] = look0 ? look0.dens[k] : 0.18
          anc.set(anchor, 3 * o)
        }
      }
    const index = []
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        const a = j * (NU + 1) + i
        index.push(a, a + NU + 1, a + 1, a + 1, a + NU + 1, a + NU + 2)
        index.push(n + a, n + a + 1, n + a + NU + 1, n + a + 1, n + a + NU + 2, n + a + NU + 1)
      }
    const s2 = new Float32Array(2 * n)
    s2.set(s)
    s2.set(s, n)
    const geo = clipBuild({
      position: { sz: 3, arr: P }, aMid: { sz: 3, arr: mid }, normal: { sz: 3, arr: new Float32Array(6 * n) }, uv: { sz: 2, arr: uv },
      aAnchor: { sz: 3, arr: anc }, aBirth: { sz: 2, arr: new Float32Array(4 * n) }, aLook: { sz: 4, arr: look },
      aEdge: { sz: 1, arr: look0 ? Float32Array.from([...look0.edge, ...look0.edge]) : new Float32Array(2 * n).fill(1) }, aSway: { sz: 1, arr: new Float32Array(2 * n).fill(0.02) }, aCore: { sz: 1, arr: new Float32Array(2 * n) },
      aRim: { sz: 1, arr: new Float32Array(2 * n).fill(0.5) }, aPath: { sz: 4, arr: new Float32Array(8 * n) }, aPathB: { sz: 2, arr: new Float32Array(4 * n) },
      // (105: its own slow motion, the same for both faces, so the tissue moves as one.)
      ...(look0?.breath ? { aBreath: { sz: 4, arr: Float32Array.from([...look0.breath, ...look0.breath]) } } : {}),
    }, 2 * n, index, s2)
    if (!geo) return null
    // (The cut's own vertices on the surface itself, so the two faces close.)
    const pa = geo.attributes.position
    const ma = geo.attributes.aMid
    for (let v = 2 * n; v < pa.count; v++) pa.setXYZ(v, ma.getX(v), ma.getY(v), ma.getZ(v))
    geo.deleteAttribute('aMid')
    geo.computeVertexNormals()
    return geo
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

  // (101) Attractors: where matter lies around the attachment, beyond every colony's reach. Real: the live ground's
  // residue (all lifecycles), sampled in proportion to it; staged: a dispersed ring, or two sources.
  function attractors(kind, seed = 1) {
    const F = libFrame()
    let rs = seed * 9301 + 49297
    const rnd = () => ((rs = (rs * 9301 + 49297) % 233280) / 233280)
    const root = F.A
    const out = []
    if (kind === 'real') {
      const l0 = window.__lives[0]
      const { size, res } = l0.world
      const cs = size / res
      const cols = window.__lives.map((l) => l.colony)
      const cells = []
      let total = 0
      for (let j = 0; j < res; j++)
        for (let i = 0; i < res; i++) {
          const x = (i + 0.5) * cs - size / 2
          const z = (j + 0.5) * cs - size / 2
          if (Math.hypot(x - root[0], z - root[2]) > 5.5) continue
          if (cols.some((c) => Math.hypot(x - c.x, z - c.z) <= c.radius + 1.2)) continue
          const k = j * res + i
          let m = 0
          for (const l of window.__lives) m += Math.max(0, l.residual[k])
          if (m <= 1e-6) continue
          const w = Math.pow(m, 0.7)
          cells.push([x, z, w])
          total += w
        }
      for (let n = 0; n < 220 && total > 0; n++) {
        let r = rnd() * total
        let c = cells[0]
        for (const cc of cells) {
          r -= cc[2]
          if (r <= 0) {
            c = cc
            break
          }
        }
        out.push([c[0] + (rnd() - 0.5) * cs, F.ground, c[1] + (rnd() - 0.5) * cs])
      }
    } else if (kind === 'ring') {
      const th0 = Math.atan2(F.o[1], F.o[0])
      for (let n = 0; n < 220; n++) {
        const th = th0 + (rnd() - 0.5) * 2.4
        const r = 1.6 + 2.4 * Math.sqrt(rnd())
        out.push([root[0] + Math.cos(th) * r, F.ground, root[2] + Math.sin(th) * r])
      }
    } else {
      const th0 = Math.atan2(F.o[1], F.o[0])
      for (const [dth, R, nn] of [[-0.75, 3.2, 120], [0.85, 2.6, 100]])
        for (let n = 0; n < nn; n++) {
          const th = th0 + dth + (rnd() - 0.5) * 0.35
          const r = R + (rnd() - 0.5) * 0.9
          out.push([root[0] + Math.cos(th) * r, F.ground, root[2] + Math.sin(th) * r])
        }
    }
    return out
  }

  // (101) Direction A: the region's frame on the arch (beside the site, 0.8-1.3 m up, facing the open side), and the
  // arch's vertices near it, for laying the region on its surface.
  function outFrame() {
    if (pre.O) return pre.O
    const F = libFrame()
    const P = pre.attrs.position.arr
    const N = pre.attrs.normal.arr
    const [sx, sz] = ANATOMY.site
    let best = -1
    let bd = 1e9
    for (let i = 0; i < pre.n; i++) {
      const y = P[3 * i + 1] - F.ground
      if (y < 0.8 || y > 1.3) continue
      const nl = Math.hypot(N[3 * i], N[3 * i + 2]) || 1
      if ((N[3 * i] * F.o[0] + N[3 * i + 2] * F.o[1]) / nl < 0.35) continue
      const d = Math.hypot(P[3 * i] - sx, P[3 * i + 2] - sz)
      if (d < bd) {
        bd = d
        best = i
      }
    }
    const S0 = [P[3 * best], P[3 * best + 1], P[3 * best + 2]]
    let N0 = [0, 0, 0]
    const ns = [N[3 * best], N[3 * best + 1], N[3 * best + 2]]
    const cand = []
    for (let i = 0; i < pre.n; i++) {
      const d = Math.hypot(P[3 * i] - S0[0], P[3 * i + 1] - S0[1], P[3 * i + 2] - S0[2])
      if (d > 2.2) continue
      const dn = N[3 * i] * ns[0] + N[3 * i + 1] * ns[1] + N[3 * i + 2] * ns[2]
      if (dn < 0.2) continue
      cand.push(i)
      if (d < 0.35) N0 = N0.map((v, c) => v + N[3 * i + c])
    }
    const nl = Math.hypot(...N0) || 1
    N0 = N0.map((v) => v / nl)
    let T = [-N0[2], 0, N0[0]]
    const tl = Math.hypot(T[0], T[2])
    T = tl > 0.2 ? [T[0] / tl, 0, T[2] / tl] : [-F.o[1], 0, F.o[0]]
    let U = [T[1] * N0[2] - T[2] * N0[1], T[2] * N0[0] - T[0] * N0[2], T[0] * N0[1] - T[1] * N0[0]]
    if (U[1] < 0) U = U.map((v) => -v)
    pre.O = { S0, N0, T, U, cand }
    return pre.O
  }

  // The region laid on the arch: each grid point found on the arch's surface along the region's normal (or, where the
  // surface is not there, kept in the region's plane), then calmed.
  function layRegion(nu, nv, A0, A1, B0, B1) {
    const O = outFrame()
    const P = pre.attrs.position.arr
    const N = pre.attrs.normal.arr
    const laid = []
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = A0 + ((A1 - A0) * i) / (nu - 1)
        const b = B0 + ((B1 - B0) * j) / (nv - 1)
        const q = [0, 1, 2].map((c) => O.S0[c] + O.T[c] * a + O.U[c] * b)
        let bi = -1
        let bp = 0.12
        let bs = 0
        for (const v of O.cand) {
          const e = [P[3 * v] - q[0], P[3 * v + 1] - q[1], P[3 * v + 2] - q[2]]
          const sn = e[0] * O.N0[0] + e[1] * O.N0[1] + e[2] * O.N0[2]
          if (Math.abs(sn) > 0.8) continue
          const perp = Math.hypot(e[0] - O.N0[0] * sn, e[1] - O.N0[1] * sn, e[2] - O.N0[2] * sn)
          if (perp < bp) {
            bp = perp
            bi = v
            bs = sn
          }
        }
        laid.push(bi >= 0 ? q.map((x, c) => x + O.N0[c] * bs + N[3 * bi + c] * 0.015) : q)
        laid[laid.length - 1].found = bi >= 0
      }
    // (Calmed: the cellular shell's facets are not carried into the tissue.)
    for (let pass = 0; pass < 3; pass++) {
      const cp = laid.map((p) => [...p])
      cp.forEach((p, k) => (p.found = laid[k].found))
      for (let j = 1; j < nv - 1; j++)
        for (let i = 1; i < nu - 1; i++) {
          const k = j * nu + i
          for (let c = 0; c < 3; c++) laid[k][c] = 0.5 * cp[k][c] + 0.125 * (cp[k - 1][c] + cp[k + 1][c] + cp[k - nu][c] + cp[k + nu][c])
        }
    }
    return laid
  }

  const outCache = new Map()
  // The lifting skin: laid on the arch where the arch is, held round its edge (but its mouth) and at its holds, swelling
  // between them (pressure away from the arch, a little growth), solved coarse (0.16 m) and drawn fine.
  function skinSheet(V, level, vi) {
    const key = `skin|${vi}|${level}`
    if (outCache.has(key)) return outCache.get(key)
    const NU = 17
    const NV = 15
    const [A0, A1, B0, B1] = [-1.25, 1.25, -0.85, 1.15]
    const laid = outCache.get('laidSkin') ?? layRegion(NU, NV, A0, A1, B0, B1)
    outCache.set('laidSkin', laid)
    const sheet = createSheet(NU, NV, (i, j) => laid[j * NU + i])
    const ab = (n) => [A0 + ((A1 - A0) * (n % NU)) / (NU - 1), B0 + ((B1 - B0) * Math.floor(n / NU)) / (NV - 1)]
    // (Its outline: an ellipse fitted inside where the region found the arch's surface.)
    let fa0 = 1e9, fa1 = -1e9, fb0 = 1e9, fb1 = -1e9
    for (let n = 0; n < NU * NV; n++)
      if (laid[n].found) {
        const [a, b] = ab(n)
        fa0 = Math.min(fa0, a); fa1 = Math.max(fa1, a); fb0 = Math.min(fb0, b); fb1 = Math.max(fb1, b)
      }
    const [ex, ey, erx, ery] = [(fa0 + fa1) / 2, (fb0 + fb1) / 2, 0.44 * (fa1 - fa0), 0.44 * (fb1 - fb0)]
    const er = (a, b) => Math.hypot((a - ex) / erx, (b - ey) / ery)
    const hold = V.holds.map(([ha, hb, hr]) => [ex + ha * erx, ey + hb * ery, hr])
    const mouth = (a, b) => {
      const th = Math.atan2((b - ey) / ery, (a - ex) / erx)
      const d = Math.atan2(Math.sin(th - Math.atan2(V.mouth[1], V.mouth[0])), Math.cos(th - Math.atan2(V.mouth[1], V.mouth[0])))
      return Math.abs(d) < 0.55
    }
    const N = sheet.N
    const keep = new Uint8Array(N)
    const pressure = new Float32Array(N)
    const lift = new Float32Array(N)
    const n0 = sheetNormals(sheet.x, sheet.tri)
    const O = outFrame()
    let away = 0
    for (let n = 0; n < N; n++) away += n0[3 * n] * O.N0[0] + n0[3 * n + 1] * O.N0[1] + n0[3 * n + 2] * O.N0[2]
    away = away >= 0 ? 1 : -1
    for (let n = 0; n < N; n++) {
      const [a, b] = ab(n)
      const r = er(a, b)
      keep[n] = 1
      const onEdge = r > 0.88 && r < 1.2 && !mouth(a, b)
      const atHold = hold.some(([ha, hb, hr]) => Math.hypot(a - ha, b - hb) < hr + 0.1)
      if (onEdge || atHold || r >= 1.2) pin(sheet, n, laid[n])
      pressure[n] = r < 0.9 ? away * V.swell * level : 0
      lift[n] = 0.0003
    }
    const growth = (i, j, t) => {
      const g = V.base * level
      return [1 + t * g * 0.85, 1 + t * g * 1.15]
    }
    solveSheet(sheet, { steps: 240, iterations: 6, gravity: 0.0003, damping: 0.9, bend: 0.55, growth, growEvery: 8, ground: () => libFrame().ground, friction: 0.9, thickness: 0.08, selfEvery: 2, lift, pressure })
    smoothSheet(sheet, { passes: 2, ground: () => libFrame().ground })
    const fine = refineSheet(sheet, 5, { basis: 'bspline' })
    const out = { fine, A0, A1, B0, B1, held: (a, b) => (er(a, b) > 0.9 && !mouth(a, b) ? 0 : 2), fromHold: (a, b) => Math.max(0, 0.9 - er(a, b)), er, mouth, laid }
    outCache.set(key, out)
    return out
  }

  function outgrowthSheet(V, level, vi) {
    if (V.skin) return skinSheet(V, level, vi)
    const key = `${vi}|${level}`
    if (outCache.has(key)) return outCache.get(key)
    const NU = 26
    const NV = 20
    const [A0, A1, B0, B1] = [-1.2, 1.2, -0.75, 1.05]
    const laid = outCache.get('laid') ?? layRegion(NU, NV, A0, A1, B0, B1)
    outCache.set('laid', laid)
    const sheet = createSheet(NU, NV, (i, j) => laid[j * NU + i])
    const ab = (n) => [A0 + ((A1 - A0) * (n % NU)) / (NU - 1), B0 + ((B1 - B0) * Math.floor(n / NU)) / (NV - 1)]
    const [ax, ay, rx, ry] = V.attach
    const held = (a, b) => ((a - ax) / rx) ** 2 + ((b - ay) / ry) ** 2
    const fromHold = (a, b) => Math.max(0, Math.sqrt(held(a, b)) - 1) * Math.min(rx, ry)
    const N = sheet.N
    const memory = new Float32Array(N)
    const lift = new Float32Array(N)
    const pressure = new Float32Array(N)
    // (Which way is away from the arch, on this sheet's own winding.)
    const n0 = sheetNormals(sheet.x, sheet.tri)
    const c = Math.floor(N / 2)
    const away = n0[3 * c] * outFrame().N0[0] + n0[3 * c + 1] * outFrame().N0[1] + n0[3 * c + 2] * outFrame().N0[2] >= 0 ? 1 : -1
    for (let n = 0; n < N; n++) {
      const [a, b] = ab(n)
      if (held(a, b) < 1) pin(sheet, n, laid[n])
      const free = 1 - Math.exp(-((fromHold(a, b) / 0.35) ** 2))
      memory[n] = 0.06 * (1 - free)
      lift[n] = 0.00038 * free
      pressure[n] = away * 0.0007 * free
    }
    const veinD = (a, b) => {
      if (!V.veins) return 1
      let d = 1e9
      for (const [lx, ly] of V.lobes) {
        const ex = lx - ax
        const ey = ly - ay
        const t = Math.max(0, Math.min(1, ((a - ax) * ex + (b - ay) * ey) / (ex * ex + ey * ey)))
        d = Math.min(d, Math.hypot(a - ax - ex * t, b - ay - ey * t))
      }
      return d
    }
    const G = (a, b) => {
      let g = V.base
      for (const [lx, ly, sg, amp] of V.lobes) g += amp * Math.exp(-(((a - lx) ** 2 + (b - ly) ** 2) / (sg * sg)))
      const far = Math.min(1, fromHold(a, b) / 1.4)
      g += V.margin * smooth(0.45, 1, far) * (1 + (V.skew ?? 0) * a)
      if (V.meristem) g += V.meristem * Math.exp(-((fromHold(a, b) / 0.32) ** 2)) * (1 - Math.exp(-((fromHold(a, b) / 0.06) ** 2)))
      if (V.veins) g *= 1 - 0.75 * Math.exp(-((veinD(a, b) / 0.08) ** 2))
      return g
    }
    const growth = (i, j, t) => {
      const [a, b] = ab(j * NU + i)
      const g = G(a, b) * level
      const aniso = V.lobes.length ? 1 : V.meristem ? 0.55 : 0.9
      return [1 + t * g * aniso, 1 + t * g]
    }
    const veinStiff = (p, q, kind) => (V.veins && kind >= 3 && veinD(...ab(p)) < 0.08 && veinD(...ab(q)) < 0.08 ? 0.95 : undefined)
    solveSheet(sheet, { steps: 260, iterations: 6, gravity: 0.0003, damping: 0.9, bend: 0.5, growth, growEvery: 8, ground: () => libFrame().ground, friction: 0.9, thickness: 0.06, selfEvery: 2, memory, lift, pressure, stiffOf: veinStiff })
    smoothSheet(sheet, { passes: 2, ground: () => libFrame().ground })
    const fine = refineSheet(sheet, 3)
    const out = { fine, A0, A1, B0, B1, held, fromHold }
    outCache.set(key, out)
    return out
  }

  // The outgrowth at a growth (0..1, between solved levels) and giving (0..1): its outline an organic blob in the region
  // containing its hold; growing, it extends out from the hold; giving, its youngest tissue (furthest from the hold)
  // goes first while what remains settles back toward the arch.
  function outgrowth(st) {
    const vi = st.v ?? 0
    const V = OUTGROWTH[vi]
    const g = clamp01(st.grow ?? 1)
    const gv = clamp01(st.give ?? 0)
    const levels = [0, 0.25, 0.5, 0.75, 1]
    const lv = Math.min(3, Math.floor(g * 4))
    const lt = g * 4 - lv
    const S0 = outgrowthSheet(V, levels[lv], vi)
    const S1 = outgrowthSheet(V, levels[lv + 1], vi)
    const Sz = outgrowthSheet(V, 0, vi)
    const { fine } = S1
    const fu = fine.nu
    const fv = fine.nv
    const pos = new Float32Array(3 * fu * fv)
    const s = new Float32Array(fu * fv)
    const back = gv * gv
    for (let J = 0; J < fv; J++)
      for (let I = 0; I < fu; I++) {
        const k = J * fu + I
        const a = S1.A0 + ((S1.A1 - S1.A0) * I) / (fu - 1)
        const b = S1.B0 + ((S1.B1 - S1.B0) * J) / (fv - 1)
        for (let c2 = 0; c2 < 3; c2++) {
          const grown = S0.fine.x[3 * k + c2] + lt * (S1.fine.x[3 * k + c2] - S0.fine.x[3 * k + c2])
          pos[3 * k + c2] = grown + back * (Sz.fine.x[3 * k + c2] - grown)
        }
        const blob = 1 - Math.hypot((a - 0.05) / 1.12, (b - 0.12) / 0.86) + 0.14 * (fbm(a * 1.3 + 4.1, b * 1.3 + 2.7) - 0.5)
        const far = Math.min(1, S1.fromHold(a, b) / 1.5)
        s[k] = Math.min(blob - (1 - g) * 1.1 * far, 1.15 - 1.25 * gv - far)
        if (S1.held(a, b) < 1) s[k] = Math.max(s[k], 0.02 * (1 - gv))
      }
    if (V.skin) {
      // The skin: its outline its own (where the arch is, within its ellipse); windows open where it has risen furthest
      // from the arch (the highest of its cushions), wider as it gives.
      const O = outFrame()
      const rise = new Float32Array(fu * fv)
      for (let k = 0; k < fu * fv; k++) rise[k] = (pos[3 * k] - Sz.fine.x[3 * k]) * O.N0[0] + (pos[3 * k + 1] - Sz.fine.x[3 * k + 1]) * O.N0[1] + (pos[3 * k + 2] - Sz.fine.x[3 * k + 2]) * O.N0[2]
      // (The highest points of its cushions, apart from one another.)
      const peaks = []
      const order = [...rise.keys()].sort((p, q) => rise[q] - rise[p])
      for (const k of order) {
        if (peaks.length >= V.windows) break
        const I = k % fu
        const J = Math.floor(k / fu)
        if (peaks.every(([pi, pj]) => Math.hypot(pi - I, pj - J) > fu * 0.3)) peaks.push([I, J, rise[k]])
      }
      for (let J = 0; J < fv; J++)
        for (let I = 0; I < fu; I++) {
          const k = J * fu + I
          const a = S1.A0 + ((S1.A1 - S1.A0) * I) / (fu - 1)
          const b = S1.B0 + ((S1.B1 - S1.B0) * J) / (fv - 1)
          // (Its edge held a little beyond where it is pinned, so the seam lies on the arch; its mouth open.)
          let sk = (S1.mouth(a, b) ? 0.98 : 1.04) - S1.er(a, b) + 0.05 * (fbm(a * 1.7, b * 1.7) - 0.5)
          for (const [pi, pj, pr] of peaks) {
            const d = Math.hypot((I - pi) / fu, (J - pj) / fv)
            const wr = (0.05 + 0.04 * clamp01(pr / 0.25)) * (0.6 + 0.4 * g) * (1 + 1.8 * gv)
            sk = Math.min(sk, d - wr + 0.012 * (fbm(I * 0.2, J * 0.2) - 0.5))
          }
          s[k] = Math.min(sk, 1.15 - 1.3 * gv)
        }
      return gridSheet(fu - 1, fv - 1, pos, s, O.S0)
    }
    const O = outFrame()
    return gridSheet(fu - 1, fv - 1, pos, s, O.S0)
  }

  // (101) Direction D, the grown course: the native grown-course grammar (C01 and Study 28K) as a temporary organ. A sheet
  // laid from a seam on the arch's skin (beside the site, 0.8-1.0 m up) along a course that arches out and comes down
  // to root in the ground beyond the release site (variant 0), or reaches out free and curls up (variant 1). Held at
  // its seam (and its rooted end); its margins grow more than its middle, so it saddles; its midline (a vein) barely
  // grows; a lobe swells where it is most mature; young tissue is lighter than air. A second layer is laid from one
  // margin and grown at its free edge so it curls under (28K/C01's secondLayer); windows open where it is youngest.
  const COURSE = [
    { name: 'bridge to the ground', len: 2.7, rise: 0.55, side: 0.5, rooted: true, lobeAt: 0.62, w: [0.38, 0.85, 0.6] },
    { name: 'free tongue', len: 2.3, rise: 0.75, side: -0.45, rooted: false, lobeAt: 0.7, w: [0.36, 0.8, 0.66] },
  ]
  const courseCache = new Map()
  function courseFrame(V) {
    const F = libFrame()
    const P = pre.attrs.position.arr
    const N = pre.attrs.normal.arr
    const c = F.a2
    const a2 = [P[3 * c], P[3 * c + 1], P[3 * c + 2]]
    let n0 = [N[3 * c], 0, N[3 * c + 2]]
    const nl = Math.hypot(n0[0], n0[2]) || 1
    n0 = [n0[0] / nl, 0, n0[2] / nl]
    if (n0[0] * F.o[0] + n0[2] * F.o[1] < 0) n0 = n0.map((x) => -x)
    // Its way out: between the arch's own normal there and the way to the open ground.
    let fw = [n0[0] + F.o[0], 0, n0[2] + F.o[1]]
    const fl = Math.hypot(fw[0], fw[2]) || 1
    fw = [fw[0] / fl, 0, fw[2] / fl]
    const sd = [-fw[2], 0, fw[0]]
    const g = F.ground
    // Its course: centre, half-width and the way across, for t in 0..1.
    const at = (t) => {
      const lift = V.rooted ? V.rise * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - 0.2 * t) : V.rise * Math.sin(Math.PI * 0.5 * t)
      const y = V.rooted ? a2[1] + (g + 0.03 - a2[1]) * (t * t * (3 - 2 * t)) + lift : a2[1] + lift - 0.15 * t
      return [a2[0] + fw[0] * V.len * t + sd[0] * V.side * Math.sin(Math.PI * t * 0.9), Math.max(g + 0.03, y), a2[2] + fw[2] * V.len * t + sd[2] * V.side * Math.sin(Math.PI * t * 0.9)]
    }
    const width = (t) => (t < 0.5 ? V.w[0] + (V.w[1] - V.w[0]) * Math.sin(Math.PI * t) : V.w[2] + (V.w[1] - V.w[2]) * Math.sin(Math.PI * t))
    const across = (t) => {
      const a = at(Math.max(0, t - 0.02))
      const b = at(Math.min(1, t + 0.02))
      const tg = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      let ac = [tg[2], 0, -tg[0]]
      const l = Math.hypot(ac[0], ac[2]) || 1
      ac = [ac[0] / l, 0, ac[2] / l]
      return ac
    }
    return { at, width, across, fw, sd }
  }
  function courseSolve(V, level, vi) {
    const key = `c|${vi}|${level}`
    if (courseCache.has(key)) return courseCache.get(key)
    const F = libFrame()
    const C = courseFrame(V)
    const NU = 9
    const NV = 16
    const lay = (i, j) => {
      const t = j / (NV - 1)
      const u = (i / (NU - 1)) * 2 - 1
      const c = C.at(t)
      const ac = C.across(t)
      const w = C.width(t)
      // (Laid a little banked and drooping at its margins.)
      return [c[0] + ac[0] * u * w, Math.max(F.ground + 0.03, c[1] - 0.12 * u * u * w + 0.08 * u * w), c[2] + ac[2] * u * w]
    }
    const sheet = createSheet(NU, NV, lay)
    for (let i = 0; i < NU; i++) pin(sheet, i, lay(i, 0))
    if (V.rooted) for (let i = 3; i <= 5; i++) pin(sheet, (NV - 1) * NU + i, lay(i, NV - 1))
    const mid = (NU - 1) / 2
    const N = sheet.N
    const lift = new Float32Array(N)
    for (let n = 0; n < N; n++) lift[n] = 0.00042 * Math.min(1, Math.floor(n / NU) / (NV - 1) * 1.6)
    const growth = (i, j, t) => {
      const v = j / (NV - 1)
      const u = Math.abs(i - mid) / mid
      const lobe = Math.exp(-(((v - V.lobeAt) / 0.16) ** 2)) * (1 - 0.4 * u)
      const vein = Math.exp(-((u / 0.18) ** 2))
      const ga = (0.08 + 0.62 * u ** 1.5 + 0.45 * lobe) * (1 - 0.8 * vein) * level
      const gb = (0.12 + 0.3 * lobe + 0.14 * u) * (1 - 0.7 * vein) * level
      return [1 + t * ga, 1 + t * gb]
    }
    const stiffOf = (p, q, kind) => (Math.abs((p % NU) - mid) < 0.5 && Math.abs((q % NU) - mid) < 0.5 && (kind === 1 || kind === 4) ? 1 : undefined)
    solveSheet(sheet, { steps: 260, iterations: 6, gravity: 0.0003, damping: 0.9, bend: 0.45, growth, growEvery: 8, ground: () => F.ground, friction: 0.9, thickness: 0.09, selfEvery: 2, lift, stiffOf })
    smoothSheet(sheet, { passes: 2, ground: () => F.ground })
    const fine = refineSheet(sheet, 5, { basis: 'bspline' })
    // Its second layer: laid as an arc from its +u margin (in the settled course), held along that margin, its free edge
    // grown so it curls under.
    const NU2 = 6
    const NV2 = 13
    const marg = (j2) => {
      const j = Math.round((j2 / (NV2 - 1)) * (NV - 1) * 0.8 + (NV - 1) * 0.1)
      const p = [0, 1, 2].map((c2) => sheet.x[3 * (j * NU + NU - 1) + c2])
      const q = [0, 1, 2].map((c2) => sheet.x[3 * (j * NU + NU - 2) + c2])
      return { p, out: [p[0] - q[0], p[1] - q[1], p[2] - q[2]] }
    }
    const lay2 = (i, j2) => {
      const { p, out } = marg(j2)
      const ol = Math.hypot(...out) || 1
      const o = out.map((x) => x / ol)
      const s2 = i / (NU2 - 1)
      const ang = s2 * 1.4
      const r = 0.34 * Math.sin(Math.PI * (j2 / (NV2 - 1))) + 0.06
      return [p[0] + o[0] * r * Math.sin(ang), Math.max(F.ground + 0.03, p[1] - r * (1 - Math.cos(ang)) - 0.02), p[2] + o[2] * r * Math.sin(ang)]
    }
    const layer = createSheet(NU2, NV2, lay2)
    for (let j2 = 0; j2 < NV2; j2++) pin(layer, j2 * NU2, lay2(0, j2))
    solveSheet(layer, { steps: 180, iterations: 6, gravity: 0.0003, damping: 0.9, bend: 0.55, growth: (i, j2, t) => [1 + t * 0.14 * level, 1 + t * (0.05 + 0.55 * (i / (NU2 - 1)) ** 1.5) * level], growEvery: 8, ground: () => F.ground, thickness: 0.07, selfEvery: 2 })
    smoothSheet(layer, { passes: 2 })
    const fine2 = refineSheet(layer, 5, { basis: 'bspline' })
    const out = { fine, fine2, NU, NV }
    courseCache.set(key, out)
    return out
  }
  function course(st) {
    const vi = st.v ?? 0
    const V = COURSE[vi]
    const g = clamp01(st.grow ?? 1)
    const gv = clamp01(st.give ?? 0)
    const levels = [0, 0.25, 0.5, 0.75, 1]
    const lv = Math.min(3, Math.floor(g * 4))
    const lt = g * 4 - lv
    const A = courseSolve(V, levels[lv], vi)
    const B = courseSolve(V, levels[lv + 1], vi)
    const build1 = (fa, fb, isLayer) => {
      const fu = fb.nu
      const fv = fb.nv
      const pos = new Float32Array(3 * fu * fv)
      const s = new Float32Array(fu * fv)
      for (let J = 0; J < fv; J++)
        for (let I = 0; I < fu; I++) {
          const k = J * fu + I
          for (let c2 = 0; c2 < 3; c2++) pos[3 * k + c2] = fa.x[3 * k + c2] + lt * (fb.x[3 * k + c2] - fa.x[3 * k + c2])
          const v = J / (fv - 1)
          const u = (I / (fu - 1)) * 2 - 1
          // Growing, it extends along its course; giving, its youngest (the far end, and the second layer first) go.
          let sk = g * 1.02 - v * (isLayer ? 1 : 1.0) + 0.03 * (fbm(u * 2, v * 3) - 0.5)
          sk = Math.min(sk, (isLayer ? 0.85 - 1.6 * gv : 1.1 - 1.15 * gv) - (isLayer ? 0 : v * 0.9) + (isLayer ? 0 : 0.0))
          if (!isLayer) {
            // (Its youngest tissue, toward its tip, opens: small openings stretched along its growth, more toward the tip,
            // never a pair of holes (the native film's rule: a pair reads as a face). Giving widens them.)
            // (Off by default (`lace`): at this scale they read as a torn fringe, decay rather than young open tissue.)
            const open = V.lace ? smooth(0.62, 1.0, v) * (0.5 + 0.5 * g) + 0.6 * gv : 0
            if (open > 0.01) {
              const wq = worley(u * 4.2 * (0.5 + 0.5 * V.w[1]) + 3.1, v * 5.2 + 1.7)
              const w2 = worley(u * 4.2 * (0.5 + 0.5 * V.w[1]) * 1.0 + 9.4, v * 5.2 * 0.62 + 4.3)
              const cellOpen = Math.min(wq, w2 + 0.08)
              sk = Math.min(sk, cellOpen - 0.32 * open * (0.7 + 0.3 * Math.abs(u)))
            }
          }
          s[k] = sk
        }
      return gridSheet(fu - 1, fv - 1, pos, s, pos.slice(0, 3))
    }
    return [build1(A.fine, B.fine, false), build1(A.fine2, B.fine2, true)]
  }

  // (101) Direction C, the budding chain: its path from the arch's surface beside the site, by variant (a cascade down to
  // the ground and out, a chain creeping along the ground toward where matter lay, one rising up the arch), meshed by the
  // native surface nets, in the film layout.
  function chainPath(vi) {
    const F = libFrame()
    const P = pre.attrs.position.arr
    const a2 = [P[3 * F.a2], P[3 * F.a2 + 1], P[3 * F.a2 + 2]]
    const fw = [F.o[0], 0, F.o[1]]
    const sd = [-F.o[1], 0, F.o[0]]
    const g = F.ground
    const at = (b, f, s2, y) => [b[0] + fw[0] * f + sd[0] * s2, y, b[2] + fw[2] * f + sd[2] * s2]
    if (vi === 1) return (t) => at(F.A, 0.25 + 2.6 * t, 0.7 * Math.sin(2.2 * t + 0.3) - 0.2, g + 0.32 * (1 - 0.35 * t) + 0.05 * Math.sin(6 * t))
    if (vi === 2) return (t) => at(a2, 0.15 + 0.35 * Math.sin(Math.PI * t), 0.5 * t, a2[1] - 0.45 + 2.0 * t)
    return (t) => {
      const drop = Math.min(1, t / 0.45)
      return at(a2, 0.2 + 2.3 * t, 0.45 * Math.sin(3.1 * t), a2[1] + (g + 0.3 - a2[1]) * (drop * drop * (3 - 2 * drop)) + 0.12 * Math.max(0, t - 0.75) * 4)
    }
  }
  const chainCache = new Map()
  function chain(st) {
    const vi = st.v ?? 0
    const g = Math.round(clamp01(st.grow ?? 1) * 40) / 40
    const gv = Math.round(clamp01(st.give ?? 0) * 40) / 40
    const key = `${vi}|${g}|${gv}`
    if (chainCache.has(key)) return chainCache.get(key).clone()
    const F = libFrame()
    const path = chainPath(vi)
    const counts = [9, 11, 8][vi]
    const r0s = [0.42, 0.34, 0.36][vi]
    const field = buddingChainField({ path, count: counts, r0: r0s, taper: 0.62, toward: [ANATOMY.site[0], F.ground + 0.2, ANATOMY.site[1]], grow: g, give: gv, ground: F.ground, C: { chamber, ellipsoid, opening, openingsField } })
    if (!field) return null
    let lo = [1e9, 1e9, 1e9]
    let hi = [-1e9, -1e9, -1e9]
    for (let t = 0; t <= 1.0001; t += 0.02) {
      const p = path(t)
      lo = lo.map((v, c) => Math.min(v, p[c]))
      hi = hi.map((v, c) => Math.max(v, p[c]))
    }
    const pad = 0.6
    const m = isoNets(field, [lo[0] - pad, Math.max(F.ground - 0.05, lo[1] - pad), lo[2] - pad, hi[0] + pad, hi[1] + pad, hi[2] + pad], st.cell ?? 0.035, { project: 2 })
    const geo = meshFilm(m.position, m.normal, m.index, path(0))
    chainCache.set(key, geo)
    return geo.clone()
  }
  // A mesh in the film layout (the native film material's attributes, plain values).
  function meshFilm(position, normal, index, anchor) {
    const n = position.length / 3
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(position), 3))
    geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(normal), 3))
    const uv = new Float32Array(2 * n)
    for (let i = 0; i < n; i++) {
      uv[2 * i] = position[3 * i] + position[3 * i + 2] * 0.3
      uv[2 * i + 1] = position[3 * i + 1]
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    const anc = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) anc.set(anchor, 3 * i)
    geo.setAttribute('aAnchor', new THREE.BufferAttribute(anc, 3))
    geo.setAttribute('aBirth', new THREE.BufferAttribute(new Float32Array(2 * n), 2))
    const look = new Float32Array(4 * n)
    for (let i = 0; i < n; i++) {
      look[4 * i] = 0.5
      look[4 * i + 2] = 0.16
    }
    geo.setAttribute('aLook', new THREE.BufferAttribute(look, 4))
    geo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1))
    geo.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(n).fill(0.01), 1))
    geo.setAttribute('aCore', new THREE.BufferAttribute(new Float32Array(n), 1))
    geo.setAttribute('aRim', new THREE.BufferAttribute(new Float32Array(n).fill(0.5), 1))
    geo.setAttribute('aPath', new THREE.BufferAttribute(new Float32Array(4 * n), 4))
    geo.setAttribute('aPathB', new THREE.BufferAttribute(new Float32Array(2 * n), 2))
    geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(index), 1))
    geo.computeBoundingSphere()
    return geo
  }

  // (101) Direction B, the foraging veil: its skeleton grown once per source (cached), its tissue rebuilt per state.
  const skeletons = new Map()
  function veil(st) {
    const F = libFrame()
    const key = st.src ?? 'real'
    if (!skeletons.has(key)) {
      const pts = attractors(key, st.seed ?? 3)
      let rs = 7
      const rng = () => ((rs = (rs * 16807) % 2147483647) / 2147483647)
      skeletons.set(key, { pts, nodes: spaceColonize([F.A[0], F.ground, F.A[2]], pts, { step: 0.06, influence: 8, kill: 0.11, steps: 110, rng }) })
    }
    const { nodes } = skeletons.get(key)
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9
    for (const nd of nodes) {
      x0 = Math.min(x0, nd.p[0]); x1 = Math.max(x1, nd.p[0]); z0 = Math.min(z0, nd.p[2]); z1 = Math.max(z1, nd.p[2])
    }
    const m = 0.45
    const V = foragingVeil(nodes, { lo: [x0 - m, z0 - m], hi: [x1 + m, z1 + m], cell: 0.03, ground: F.ground, grow: st.grow ?? 1, give: st.give ?? 0, ...(st.veil ?? {}) })
    pre.M = { centre: [(x0 + x1) / 2, F.ground, (z0 + z1) / 2], span: Math.max(x1 - x0, z1 - z0), nodes: nodes.length }
    return gridSheet(V.NX, V.NZ, V.pos, V.keep, F.A)
  }

  function stageM(st) {
    const F = libFrame()
    if (!F) return { error: 'no structure' }
    clear()
    const dirn = st.dir ?? 'veil'
    const made = (st.grow ?? 1) > 0 ? (dirn === 'outgrowth' ? outgrowth(st) : dirn === 'chain' ? chain(st) : dirn === 'course' ? course(st) : veil(st)) : null
    const geos = Array.isArray(made) ? made.filter(Boolean) : made ? [made] : []
    const geo = geos[0] ?? null
    if (diag.iso) {
      // (Review only, `native`: colony 9's own architecture in the same clay, for comparing forms.)
      if (st.native) {
        const C9 = window.__lives.find((l) => l.colony.index === 9).colony
        window.__habitat.scene.traverse((o) => {
          const a = o.isMesh && !o.userData.anatomy && o.geometry?.attributes?.aAnchor
          if (!a || a.count < 200) return
          if (Math.hypot(a.getX(0) - C9.x, a.getZ(0) - C9.z) > C9.radius + 1.5) return
          const m = new THREE.Mesh(o.geometry, CLAY)
          m.matrix.copy(o.matrixWorld)
          m.matrixAutoUpdate = false
          m.userData.anatomy = true
          m.userData.shared = true
          pre.src.parent.add(m)
          meshes.push(m)
        })
      } else if (st.ghost !== false) {
        const gh = new THREE.Mesh(pre.src.geometry, GHOST)
        gh.userData.anatomy = true
        gh.userData.shared = true
        pre.src.parent.add(gh)
        meshes.push(gh)
      }
      const grid = new THREE.GridHelper(12, 12, 0x9a96a8, 0xc2bece)
      grid.position.set(F.A[0], F.ground, F.A[2])
      grid.userData.anatomy = true
      pre.src.parent.add(grid)
      meshes.push(grid)
    }
    for (const gg of geos) {
      const mesh = new THREE.Mesh(gg, diag.iso ? CLAY : st.tint ? TINT : pre.src.material)
      mesh.userData.anatomy = true
      pre.src.parent.add(mesh)
      meshes.push(mesh)
    }
    return { dir: dirn, v: st.v ?? 0, src: st.src ?? 'real', nodes: pre.M?.nodes, tris: geo ? geo.index.count / 3 : 0 }
  }

  // (102) Spatial foraging anatomy: the network grown once per source, its body once per role (cached); drawn as the
  // body (the refined sheet, cut at its web), the network alone (tubes carried into the body, or flat on the ground as
  // it was laid), or both.
  const nets102 = new Map()
  const bodies102 = new Map()
  function net102(src, rootAt = 'site', ring = null) {
    const key = `${src}|${rootAt}|${JSON.stringify(ring)}`
    if (nets102.has(key)) return nets102.get(key)
    const F = libFrame()
    // (The actual record: every cell of colony 9's band that held matter at 0 h, carrying it. Or a staged distribution:
    // 101's dispersed ring or two sources (every other point, equal shares), or three patches of unequal matter.)
    const pts = src === 'record' ? cellPoints(recordCells(), { min: 2e-4, per: 1, seed: 3, y: F.ground }) : src === 'patches' ? patches102(F) : src === 'cluster' ? cluster102(F) : src === 'cluster-spent' ? cluster102(F, true) : attractors(src, 3).filter((_, i) => i % 2 === 0)
    // Its root: the arch's point nearest the release site (101), or (matter) the arch's foot nearest where the matter
    // lies (its centre).
    let root = [F.A[0], F.ground, F.A[2]]
    if (rootAt === 'matter') {
      const c = pts.reduce((acc, q) => [acc[0] + q[0] / pts.length, acc[1] + q[2] / pts.length], [0, 0])
      const Pa = pre.attrs.position.arr
      let bd = 1e9
      for (let i = 0; i < pre.n; i++) {
        if (Pa[3 * i + 1] > F.ground + 0.2) continue
        const d = Math.hypot(Pa[3 * i] - c[0], Pa[3 * i + 2] - c[1])
        if (d < bd) {
          bd = d
          root = [Pa[3 * i], F.ground, Pa[3 * i + 2]]
        }
      }
    }
    let rs = 7
    const rng = () => ((rs = (rs * 16807) % 2147483647) / 2147483647)
    const net = forage(root, pts, { step: 0.08, influence: 8, kill: 0.2, steps: 160, rng })
    if (ring) anastomose(net, ring)
    nets102.set(key, net)
    return net
  }
  // (Staged: four patches around a place 2 m out in the open ground, in unequal amounts, so the network divides around it.)
  function cluster102(F, spent = false) {
    let rs = 13
    const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647)
    const th0 = Math.atan2(F.o[1], F.o[0])
    const C = [F.A[0] + F.o[0] * 2.0, F.A[2] + F.o[1] * 2.0]
    const out = []
    // (Each: direction, distance, amount, radius, points, and the share still lying there: `spent` takes one patch as
    // already gathered.)
    // (And, sixth, which patch each point belongs to: 103's staged depletion takes one patch.)
    let patch = 0
    for (const [deg, R, amount, rad, nn, left] of [[10, 1.45, 0.35, 0.36, 22, 1], [100, 1.2, 0.25, 0.32, 18, 1], [235, 1.25, 0.25, 0.3, 18, 1], [300, 1.55, 0.15, 0.28, 12, spent ? 0.05 : 1]]) {
      const th = th0 + (deg * Math.PI) / 180
      for (let k = 0; k < nn; k++) {
        const a = rnd() * Math.PI * 2
        const r = rad * Math.sqrt(rnd())
        out.push([C[0] + Math.cos(th) * R + Math.cos(a) * r, F.ground, C[1] + Math.sin(th) * R + Math.sin(a) * r, amount / nn, left, patch])
      }
      patch++
    }
    return out
  }
  // (Staged: three patches in the open ground beyond the arch's foot, in different directions, distances and amounts.)
  function patches102(F) {
    let rs = 11
    const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647)
    const th0 = Math.atan2(F.o[1], F.o[0])
    const out = []
    for (const [dth, R, amount, rad, nn] of [[-0.95, 2.3, 0.5, 0.42, 26], [0.15, 2.9, 0.3, 0.36, 20], [1.05, 1.9, 0.2, 0.3, 14]])
      for (let k = 0; k < nn; k++) {
        const a = rnd() * Math.PI * 2
        const r = rad * Math.sqrt(rnd())
        out.push([F.A[0] + Math.cos(th0 + dth) * R + Math.cos(a) * r, F.ground, F.A[2] + Math.sin(th0 + dth) * R + Math.sin(a) * r, amount / nn])
      }
    return out
  }
  function body102(src, rootAt, org, opt = {}) {
    const key = `${src}|${rootAt}|${org}|${JSON.stringify(opt)}`
    if (bodies102.has(key)) return bodies102.get(key)
    const F = libFrame()
    const net = net102(src, rootAt, ORGS[org].ring ?? null)
    const B = growBody(net, ORGS[org], { ground: () => F.ground, ...opt })
    // (103: its inner lip, where its role has one.)
    if (ORGS[org].velum) B.velum = growVelum(net, B.skel, () => F.ground, ORGS[org].velum)
    bodies102.set(key, B)
    return B
  }
  // The network as tubes (r by the pipe model), each unbranched run one tube, placed by `place(node)` -> [x, y, z].
  function tubes102(net, place, only = null, scale = 1) {
    const { nodes } = net
    const pos = []
    const index = []
    const SEG = 8
    const chains = []
    for (let i = 1; i < nodes.length; i++) {
      if (nodes[i].ring) continue
      const par = nodes[i].parent
      if (nodes[par].kids.length === 1 && par !== 0) continue
      const chain = [par, i]
      let c = i
      while (nodes[c].kids.length === 1) {
        c = nodes[c].kids[0]
        chain.push(c)
      }
      chains.push(chain)
    }
    // (Its ring canal, where it has one.)
    if (!only) for (const arc of net.ring?.arcs ?? []) chains.push(arc)
    for (const chain0 of chains) {
      // (`only`: just the runs of the nodes it names.)
      const chain = only ? chain0.filter((k, q) => only(nodes[k]) || (q + 1 < chain0.length && only(nodes[chain0[q + 1]]))) : chain0
      if (chain.length < 2) continue
      let P = chain.map((k) => place(nodes[k], k))
      // (One pass of smoothing, the ends kept.)
      P = P.map((p, k) => (k === 0 || k === P.length - 1 ? p : p.map((v, d) => 0.25 * P[k - 1][d] + 0.5 * v + 0.25 * P[k + 1][d])))
      const R = chain.map((k) => (0.007 + 0.04 * nodes[k].w) * scale)
      let nPrev = null
      const base = pos.length / 3
      for (let k = 0; k < P.length; k++) {
        const a = P[Math.max(0, k - 1)]
        const b = P[Math.min(P.length - 1, k + 1)]
        let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
        const tl = Math.hypot(...t) || 1
        t = t.map((v) => v / tl)
        // (Frames carried along without spin.)
        let n = nPrev ?? (Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])
        const dn = n[0] * t[0] + n[1] * t[1] + n[2] * t[2]
        n = [n[0] - dn * t[0], n[1] - dn * t[1], n[2] - dn * t[2]]
        const nl = Math.hypot(...n) || 1
        n = n.map((v) => v / nl)
        nPrev = n
        const bn = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]
        for (let q = 0; q < SEG; q++) {
          const th = (q / SEG) * Math.PI * 2
          const cs = Math.cos(th) * R[k]
          const sn = Math.sin(th) * R[k]
          pos.push(P[k][0] + n[0] * cs + bn[0] * sn, P[k][1] + n[1] * cs + bn[1] * sn, P[k][2] + n[2] * cs + bn[2] * sn)
        }
        if (k > 0)
          for (let q = 0; q < SEG; q++) {
            const a0 = base + (k - 1) * SEG + q
            const a1 = base + (k - 1) * SEG + ((q + 1) % SEG)
            index.push(a0, a0 + SEG, a1, a1, a0 + SEG, a1 + SEG)
          }
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return geo
  }
  // (103) The body's life: its own network (its nodes carry the moment's state), solved at moments of its life once
  // (cached), and drawn between them by interpolation.
  const lives102 = new Map()
  function life102(src, org) {
    const key = `${src}|${org}`
    if (lives102.has(key)) return lives102.get(key)
    const F = libFrame()
    const base = net102(src, 'site', ORGS[org].ring ?? null)
    const pts = base.pts
    let rs = 7
    const rng = () => ((rs = (rs * 16807) % 2147483647) / 2147483647)
    const net = forage(base.root.slice(), pts, { step: 0.08, influence: 8, kill: 0.2, steps: 160, rng })
    if (ORGS[org].ring) anastomose(net, ORGS[org].ring)
    const life = lifeOf(net, ORGS[org], LIFE, { ground: () => F.ground, samples: 56 })
    life.net = net
    lives102.set(key, life)
    return life
  }
  function lifeGeo(life, L, st) {
    const S = life.samples
    let k = 0
    while (k < S.length - 2 && S[k + 1].L <= L) k++
    const a = S[k]
    const b = S[k + 1]
    const t = Math.max(0, Math.min(1, (L - a.L) / Math.max(1e-6, b.L - a.L)))
    const lerp = (A, B) => {
      const o = new Float32Array(A.length)
      for (let i = 0; i < A.length; i++) o[i] = A[i] + (B[i] - A[i]) * t
      return o
    }
    const x = lerp(a.x, b.x)
    const sc = lerp(a.s, b.s)
    const tube = lerp(a.tube, b.tube)
    const vein = lerp(a.vein, b.vein)
    const nrm = sheetNormals(x, life.tri)
    const T = { panel: 0.005, tube: 1, bead: 0.005, round: 0.03, ...(st.shell ?? {}) }
    const nf = life.fu * life.fv
    const half = new Float32Array(nf)
    const dens = new Float32Array(nf)
    const edge = new Float32Array(nf)
    for (let q = 0; q < nf; q++) {
      const sk = Math.max(0, sc[q])
      const pan = T.panel + T.bead * Math.exp(-(((sk - 0.045) / 0.03) ** 2))
      half[q] = Math.sqrt(Math.min(1, sk / T.round)) * (pan ** 2.5 + (T.tube * tube[q]) ** 2.5) ** 0.4
      dens[q] = (st.dens ?? 0.16) + (st.densCanal ?? 0.12) * vein[q]
      edge[q] = Math.min(1, Math.max(0, sc[q] / 0.3))
    }
    // (105) Its own slow motion: an expansion and relaxation along its surface (outward is against the grid's normal),
    // most in the membrane between its veins (the veins taut), little at its margins and where it meets the ground, as
    // much as its store is full; a slow wave outward from its hub. Drawn, not solved.
    let breath = null
    const Bt = st.breath
    if (Bt) {
      breath = new Float32Array(4 * nf)
      for (let q = 0; q < nf; q++) {
        const I = q % life.fu
        const J = Math.floor(q / life.fu)
        const mx = Bt.x0 + I * Bt.fh
        const mz = Bt.z0 + J * Bt.fh
        const y = x[3 * q + 1] - Bt.ground(x[3 * q], x[3 * q + 2])
        const body = Bt.inBody(mx, mz)
        const a = Bt.amp * Bt.full * (0.3 + 0.7 * body) * (1 - 0.75 * Math.min(1, vein[q] * 1.5)) * Math.min(1, Math.max(0, sc[q] / 0.12)) * Math.min(1, Math.max(0, (y - 0.03) / 0.25))
        breath[4 * q] = -nrm[3 * q] * a
        breath[4 * q + 1] = -nrm[3 * q + 1] * a
        breath[4 * q + 2] = -nrm[3 * q + 2] * a
        breath[4 * q + 3] = -Bt.k * Math.hypot(mx - Bt.hub[0], mz - Bt.hub[1])
      }
    }
    return gridShell(life.fu - 1, life.fv - 1, x, nrm, half, sc, life.net.root, { dens, edge, breath })
  }
  function stageF(st) {
    const F = libFrame()
    if (!F) return { error: 'no structure' }
    clear()
    if (st.life != null || st.clock != null) return stageLife(st)
    const src = st.src ?? 'record'
    const rootAt = st.root ?? 'site'
    const org = st.org ?? 'cap'
    const net = net102(src, rootAt, ORGS[org].ring ?? null)
    const B = body102(src, rootAt, org, st.opt ?? {})
    const show = st.show ?? 'body'
    const geos = []
    if (show === 'flat') geos.push(tubes102(net, (nd) => [nd.p[0], F.ground + 0.007 + 0.04 * nd.w, nd.p[2]]))
    // (The structure: the network where its own stage placed it.)
    if (show === 'net' || show === 'both') geos.push(tubes102(net, (nd, k) => [B.skel[3 * k], B.skel[3 * k + 1], B.skel[3 * k + 2]]))
    if (show === 'body' || show === 'both') {
      // A thin shell: its panels a little over a centimetre thick, swelling along its canals (the veins, by strength), with
      // a soft bead just inside its rounded rim.
      const T = { panel: 0.005, tube: 1, bead: 0.005, round: 0.03, ...(st.shell ?? {}) }
      const nf = B.fu * B.fv
      const half = new Float32Array(nf)
      for (let k = 0; k < nf; k++) {
        const sk = Math.max(0, B.s[k])
        // (Panel and tube blended by a smooth maximum, so a canal is a round tube within the tissue.)
        const pan = T.panel + T.bead * Math.exp(-(((sk - 0.045) / 0.03) ** 2))
        half[k] = Math.sqrt(Math.min(1, sk / T.round)) * (pan ** 2.5 + (T.tube * B.tube[k]) ** 2.5) ** 0.4
      }
      // (For the native film: denser along its canals, its edge measured from its outline.)
      const dens = new Float32Array(nf)
      const edge = new Float32Array(nf)
      for (let k = 0; k < nf; k++) {
        dens[k] = (st.dens ?? 0.16) + (st.densCanal ?? 0.12) * B.vein[k]
        edge[k] = Math.min(1, Math.max(0, B.s[k] / 0.3))
      }
      geos.push(st.sheet ? gridSheet(B.fu - 1, B.fv - 1, B.fine.x, B.s, net.root) : gridShell(B.fu - 1, B.fv - 1, B.fine.x, B.nrm, half, B.s, net.root, { dens, edge }))
      // (Its inner lip: a thinner shell, its rim rounded.)
      for (const V of B.velum ?? []) {
        const vn = sheetNormals(V.fine.x, V.fine.tri)
        const vh = new Float32Array(V.nu * V.nv)
        for (let k = 0; k < vh.length; k++) vh[k] = Math.sqrt(Math.min(1, Math.max(0, V.s[k]) / 0.08)) * 0.004
        geos.push(gridShell(V.nu - 1, V.nv - 1, V.fine.x, vn, vh, V.s, net.root, { dens: new Float32Array(V.nu * V.nv).fill(st.dens ?? 0.16), edge: Float32Array.from(V.s, (v) => Math.min(1, Math.max(0, v / 0.3))) }))
      }
      // (The trunk where it passes inside the body: its own stalk.)
      if (net.nodes.some((nd) => nd.internal)) geos.push(tubes102(net, (nd, k) => [B.skel[3 * k], B.skel[3 * k + 1], B.skel[3 * k + 2]], (nd) => nd.internal, 0.6))
    }
    // (Its frame, for the cameras: the network's centre and extent, and its axis from the root to its tips.)
    const [x0, z0, x1, z1] = net.box
    const tips = net.nodes.filter((n) => n.kids.length === 0)
    const tc = tips.reduce((acc, n) => [acc[0] + n.p[0] / tips.length, acc[1] + n.p[2] / tips.length], [0, 0])
    pre.F102 = { centre: [(x0 + x1) / 2, F.ground, (z0 + z1) / 2], span: Math.max(x1 - x0, z1 - z0), axis: Math.atan2(tc[1] - net.root[2], tc[0] - net.root[0]), top: B.top }
    if (diag.iso) {
      // (Review only, `native`: colony 9's own architecture in the same clay, for comparing forms.)
      if (st.native) {
        const C9 = window.__lives.find((l) => l.colony.index === 9).colony
        window.__habitat.scene.traverse((o) => {
          const a = o.isMesh && !o.userData.anatomy && o.geometry?.attributes?.aAnchor
          if (!a || a.count < 200) return
          if (Math.hypot(a.getX(0) - C9.x, a.getZ(0) - C9.z) > C9.radius + 1.5) return
          const m = new THREE.Mesh(o.geometry, CLAY)
          m.matrix.copy(o.matrixWorld)
          m.matrixAutoUpdate = false
          m.userData.anatomy = true
          m.userData.shared = true
          pre.src.parent.add(m)
          meshes.push(m)
        })
      } else if (st.ghost !== false) {
        const gh = new THREE.Mesh(pre.src.geometry, GHOST)
        gh.userData.anatomy = true
        gh.userData.shared = true
        pre.src.parent.add(gh)
        meshes.push(gh)
      }
      if (st.grid !== false) {
        const grid = new THREE.GridHelper(12, 12, 0x9a96a8, 0xc2bece)
        grid.position.set(F.A[0], F.ground, F.A[2])
        grid.userData.anatomy = true
        pre.src.parent.add(grid)
        meshes.push(grid)
      }
    }
    for (const gg of geos) {
      if (!gg) continue
      const mesh = new THREE.Mesh(gg, diag.iso ? CLAY : st.tint ? TINT : pre.src.material)
      mesh.userData.anatomy = true
      pre.src.parent.add(mesh)
      meshes.push(mesh)
    }
    return { frame: { A: F.A.map((v) => +v.toFixed(3)), o: F.o.map((v) => +v.toFixed(4)), ground: F.ground }, lobeStats: [...new Set(net.nodes.map((n) => n.lobe))].map((l) => net.nodes.filter((n) => n.lobe === l).length), src, root: net.root.map((v) => +v.toFixed(2)), org, show, nodes: net.nodes.length, tips: tips.length, lobes: net.lobes, top: +B.top.toFixed(2), skTop: +B.skTop.toFixed(2), kept: B.kept, held: B.held, box: net.box.map((v) => +v.toFixed(2)) }
  }

  function stageLife(st) {
    const F = libFrame()
    const src = st.src ?? 'cluster'
    const org = st.org ?? 'lobedLife'
    const life = life102(src, org)
    // (A clock paced onto life time by a table [[clock, L], ...], so each phase has its own share of a clip.)
    let L = st.life ?? 0
    if (st.clock != null && st.pace) {
      const P = st.pace
      let k = 0
      while (k < P.length - 2 && P[k + 1][0] <= st.clock) k++
      const u = Math.max(0, Math.min(1, (st.clock - P[k][0]) / Math.max(1e-6, P[k + 1][0] - P[k][0])))
      L = P[k][1] + u * (P[k + 1][1] - P[k][1])
    }
    L = Math.max(0, Math.min(1, L))
    const geo = lifeGeo(life, L, st)
    const [x0, z0, x1, z1] = life.net.box
    const tips = life.net.nodes.filter((n) => n.kids.length === 0 && !n.ring)
    const tc = tips.reduce((acc, n) => [acc[0] + n.p0[0] / tips.length, acc[1] + n.p0[2] / tips.length], [0, 0])
    pre.F102 = { centre: [(x0 + x1) / 2, F.ground, (z0 + z1) / 2], span: Math.max(x1 - x0, z1 - z0), axis: Math.atan2(tc[1] - life.net.root[2], tc[0] - life.net.root[0]) }
    if (diag.iso) {
      if (st.ghost !== false) {
        const gh = new THREE.Mesh(pre.src.geometry, GHOST)
        gh.userData.anatomy = true
        gh.userData.shared = true
        pre.src.parent.add(gh)
        meshes.push(gh)
      }
      if (st.grid !== false) {
        const grid = new THREE.GridHelper(12, 12, 0x9a96a8, 0xc2bece)
        grid.position.set(F.A[0], F.ground, F.A[2])
        grid.userData.anatomy = true
        pre.src.parent.add(grid)
        meshes.push(grid)
      }
    }
    if (geo) {
      const mesh = new THREE.Mesh(geo, diag.iso ? CLAY : st.tint ? TINT : pre.src.material)
      mesh.userData.anatomy = true
      pre.src.parent.add(mesh)
      meshes.push(mesh)
    }
    const smp = life.samples.reduce((b, q) => (Math.abs(q.L - L) < Math.abs(b.L - L) ? q : b))
    // (Diagnostic: a newcomer at the release site, if one stands there.)
    const l9 = window.__lives?.find((x) => x.colony.index === 9)
    const [sx, sz] = ANATOMY.site
    const nc = l9?.residents.filter((r) => r.stage !== 'ended' && Math.hypot(r.desc.p[0] - sx, r.desc.p[2] - sz) < 0.6).map((r) => ({ id: r.id, stage: r.stage, h: +(r.desc.height ?? 0).toFixed(2) }))
    return { life: +L.toFixed(3), newcomer: nc, samples: life.samples.length, near: { L: +smp.L.toFixed(3), b: +smp.st.b.toFixed(1), ring: +smp.st.ringGrow.toFixed(2), fill: +smp.st.fill.toFixed(2), spent: +(1 - smp.st.rX).toFixed(2), give: +smp.st.give.toFixed(2), top: +smp.top.toFixed(2) } }
  }

  // (105) The native film, with the tissue's own slow motion added to its vertex stage (aBreath: direction × amplitude,
  // phase; uBreathRate). Cloned once, sharing the native uniforms, so the arch's own material is untouched.
  let breathMat = null
  function breathingFilm() {
    if (breathMat) return breathMat
    const src = pre.src.material
    const m = src.clone()
    // (107D: its own answer to Flourishing's optics, a living tissue's, not the arch's whose material it copies.)
    m.uniforms = { ...src.uniforms, uBreathRate: { value: 0.4 }, uEcoLive: { value: 1 } }
    m.vertexShader = src.vertexShader
      .replace('attribute float aSway;', 'attribute float aSway;\n  attribute vec4 aBreath;\n  uniform float uBreathRate;')
      .replace('vec4 world = modelMatrix * vec4(p, 1.0);', 'p += aBreath.xyz * (0.5 + 0.5 * sin(uTime * uBreathRate + aBreath.w));\n    vec4 world = modelMatrix * vec4(p, 1.0);')
    m.needsUpdate = true
    breathMat = m
    return m
  }

  // (104) The lobed body living by C2's actual ecology (`?anatomy=live`, with `?reach=nurse`): colony 9's own network,
  // grown toward where its band's matter lay at 0 h (the record), and each moment the live drivers (see applyEco):
  //   - gathered: C2's intake (cumulative) over the band's matter at 0 h;
  //   - full: what C2 holds now, over half that matter;
  //   - given: what C2 has given (cumulative) over its intake;
  //   - avail: the live ground's residue at each point's cell, over what lay there at 0 h.
  // Re-solved, from where it was, only when these move; nothing here writes to the simulation.
  const M0 = 0.1338
  let eco = null
  function ecoNet() {
    if (eco) return eco
    const F = libFrame()
    const pts = cellPoints(recordCells(), { min: 2e-4, per: 1, seed: 3, y: F.ground })
    let rs = 7
    const rng = () => ((rs = (rs * 16807) % 2147483647) / 2147483647)
    const net = forage([F.A[0], F.ground, F.A[2]], pts, { step: 0.08, influence: 8, kill: 0.2, steps: 160, rng })
    anastomose(net, ORGS.lobedEco.ring)
    const cs = 48 / 256
    const cells = pts.map((q) => Math.floor((q[2] + 24) / cs) * 256 + Math.floor((q[0] + 24) / cs))
    eco = { net, cells, warm: null, last: null, geo: null, B: null }
    return eco
  }
  function ecoDrivers() {
    const l9 = window.__lives?.find((l) => l.colony.index === 9)
    const S = l9?.c2
    if (!S) return null
    const E = ecoNet()
    const lives = window.__lives
    const avail = E.cells.map((c, k) => {
      let m = 0
      for (const l of lives) m += Math.max(0, l.residual[c])
      return m / Math.max(1e-9, E.net.pts[k][3])
    })
    return { gathered: S.in / M0, full: Math.min(1, S.held / (0.5 * M0)), given: S.in > 1e-9 ? S.out / S.in : 0, avail, held: S.held, cumIn: S.in, cumOut: S.out, t: l9.t }
  }
  function stageLive(st = {}) {
    // (The route's timer leaves a recorded-input colony study in place until the live tissue is asked for again.)
    if (st.auto && colonyShown) return null
    colonyShown = false
    const F = libFrame()
    if (!F) return { error: 'no structure' }
    const drv = ecoDrivers()
    if (!drv) return { error: 'no C2 (open with ?reach=nurse)' }
    const E = ecoNet()
    const moved = !E.last || Math.abs(drv.gathered - E.last.gathered) > 0.002 || Math.abs(drv.full - E.last.full) > 0.004 || Math.abs(drv.given - E.last.given) > 0.002 || drv.avail.some((a, k) => Math.abs(a - E.last.avail[k]) > 0.01)
    // (On the Habitat's own terrain: the record's strip lies higher than the release site.)
    const land = window.__lives[0]
    const ground = (x, z) => land.groundAt(x, z)
    if (moved || !E.geo) {
      const state = applyEco(E.net, ECO, drv)
      const B = growBody(E.net, ORGS.lobedEco, { ground, warm: E.warm })
      E.warm = { skel: { x: B.skel, on: Float32Array.from(E.net.nodes, (n) => n.on ?? 1) }, x: B.sheetX }
      E.last = { ...drv, avail: drv.avail.slice(), state }
      E.B = B
      const H = E.net.nodes[E.net.hub].p0
      const [bx0, bz0] = E.net.box
      const breath = st.still ? null : { amp: 0.05, k: 1.2, full: E.net.full ?? 1, hub: [H[0], H[2]], x0: bx0 - 0.7, z0: bz0 - 0.7, fh: 0.13 / 5, ground, inBody: (mx, mz) => (E.net.ring ? (sdPolyOf(E.net, mx, mz) < 0 ? 1 : 0) : 0) }
      E.geo = lifeGeo({ samples: [{ L: 0, x: B.fine.x, s: B.s, tube: B.tube, vein: B.vein }, { L: 1, x: B.fine.x, s: B.s, tube: B.tube, vein: B.vein }], fu: B.fu, fv: B.fv, tri: B.fine.tri, net: E.net }, 0, { densCanal: 0.2, ...st, breath })
      clear()
      const [x0, z0, x1, z1] = E.net.box
      const tips = E.net.nodes.filter((n) => n.kids.length === 0 && !n.ring)
      const tc = tips.reduce((acc, n) => [acc[0] + n.p0[0] / tips.length, acc[1] + n.p0[2] / tips.length], [0, 0])
      pre.F102 = { centre: [(x0 + x1) / 2, ground((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2], span: Math.max(x1 - x0, z1 - z0), axis: Math.atan2(tc[1] - E.net.root[2], tc[0] - E.net.root[0]), root: E.net.root.slice() }
      if (E.geo) {
        const mesh = new THREE.Mesh(E.geo, pre.src.material)
        mesh.userData.anatomy = true
        pre.src.parent.add(mesh)
        meshes.push(mesh)
      }
    }
    // (Its material as last asked, whether or not it was re-solved: clay when isolated, the tint as a review aid. The
    // route's own timer (auto) keeps what was last asked.)
    if (!st.auto) E.look = { tint: !!st.tint }
    const tint = E.look?.tint ?? false
    for (const m of meshes) if (m.geometry === E.geo) m.material = diag.iso ? CLAY : tint ? TINT : E.geo.attributes.aBreath ? breathingFilm() : pre.src.material
    const s = E.last.state
    // (Diagnostic: a newcomer at the release site, if one stands there.)
    const l9 = window.__lives.find((x) => x.colony.index === 9)
    const [sx, sz] = ANATOMY.site
    const nc = l9.residents.filter((r) => r.stage !== 'ended' && Math.hypot(r.desc.p[0] - sx, r.desc.p[2] - sz) < 0.6).map((r) => ({ id: r.id, stage: r.stage, h: +(r.desc.height ?? 0).toFixed(2) }))
    return { breathing: !!E.geo?.attributes?.aBreath && breathingFilm().vertexShader.includes('aBreath.xyz'), groundAtCentre: +pre.F102.centre[1].toFixed(2), groundAtRoot: +ground(E.net.root[0], E.net.root[2]).toFixed(2), t: +drv.t.toFixed(0), held: +drv.held.toFixed(4), cumIn: +drv.cumIn.toFixed(4), cumOut: +drv.cumOut.toFixed(4), gathered: +drv.gathered.toFixed(3), full: +drv.full.toFixed(3), given: +drv.given.toFixed(3), avail: +(drv.avail.reduce((a, b) => a + b, 0) / drv.avail.length).toFixed(3), Ldev: +s.Ldev.toFixed(3), front: +s.front.toFixed(3), top: +E.B.top.toFixed(2), resolved: moved, newcomer: nc }
  }

  // (105) Gathering tissue beyond colony 9, from recorded inputs (GATHERING_RECORDS): a geometry study, not live. Each
  // colony's network grown toward its band's matter at 0 h from the colony's edge facing it (the representational
  // root: toward its matter's centre, or its richest cell when that centre lies within the colony); its drivers at a
  // recorded minute, from the record's store and its residue maps (interpolated between 0, 6 and 12 h).
  const studies105 = new Map()
  let colonyShown = false
  function colonyStudy(k) {
    if (studies105.has(k)) return studies105.get(k)
    const R = GATHERING_RECORDS[k]
    const land = window.__lives[0]
    const cs = 48 / 256
    const v = R.cells.split(',').map(Number)
    const cells = []
    for (let q = 0; q + 4 < v.length; q += 5) cells.push({ x: (v[q] + 0.5) * cs - 24, z: (v[q + 1] + 0.5) * cs - 24, m0: v[q + 2] * 1e-5, m6: v[q + 3] * 1e-5, m12: v[q + 4] * 1e-5, cell: v[q + 1] * 256 + v[q] })
    const C = R.colony
    let gx = 0
    let gz = 0
    let W = 0
    for (const c of cells) {
      gx += c.x * c.m0
      gz += c.z * c.m0
      W += c.m0
    }
    gx /= W || 1
    gz /= W || 1
    let dx = gx - C.x
    let dz = gz - C.z
    if (Math.hypot(dx, dz) < C.radius) {
      const best = cells.reduce((b, c) => (c.m0 > b.m0 ? c : b))
      dx = best.x - C.x
      dz = best.z - C.z
    }
    const dl = Math.hypot(dx, dz) || 1
    const root = [C.x + (dx / dl) * (C.radius + 0.3), 0, C.z + (dz / dl) * (C.radius + 0.3)]
    root[1] = land.groundAt(root[0], root[2])
    const pts = cellPoints(cells, { min: 2e-4, per: 1, seed: 3, y: 0 }).map((q) => [q[0], land.groundAt(q[0], q[2]), q[2], q[3]])
    const ptCell = pts.map((q) => cells.reduce((b, c) => (Math.hypot(c.x - q[0], c.z - q[2]) < Math.hypot(b.x - q[0], b.z - q[2]) ? c : b)))
    let rs = 7
    const rng = () => ((rs = (rs * 16807) % 2147483647) / 2147483647)
    const net = pts.length ? forage(root, pts, { step: 0.08, influence: 8, kill: 0.2, steps: 160, rng }) : null
    if (net) anastomose(net, ORGS.lobedEco.ring)
    const S = { R, cells, pts, ptCell, net, root, dir: [dx / dl, dz / dl], centre: [gx, gz] }
    studies105.set(k, S)
    return S
  }
  function recordAt(S, minute) {
    const sr = S.R.series
    let k = 0
    while (k < sr.length - 2 && sr[k + 1][0] <= minute) k++
    const u = Math.max(0, Math.min(1, (minute - sr[k][0]) / (sr[k + 1][0] - sr[k][0])))
    const at = (c) => sr[k][c] + u * (sr[k + 1][c] - sr[k][c])
    const lay = (c) => (minute <= 360 ? c.m0 + (c.m6 - c.m0) * (minute / 360) : c.m6 + (c.m12 - c.m6) * Math.min(1, (minute - 360) / 360))
    return { cumIn: at(1), held: at(2), cumOut: at(3), avail: S.ptCell.map((c) => lay(c) / Math.max(1e-9, c.m0)) }
  }
  function stageColony(st) {
    const F = libFrame()
    if (!F) return { error: 'no structure' }
    clear()
    colonyShown = true
    const k = st.col
    const S = colonyStudy(k)
    const rec = recordAt(S, st.minute ?? 360)
    const M0 = S.R.m0
    const drv = { gathered: rec.cumIn / M0, full: Math.min(1, rec.held / (0.5 * M0)), given: rec.cumIn > 1e-9 ? rec.cumOut / rec.cumIn : 0, avail: rec.avail }
    const land = window.__lives[0]
    const ground = (x, z) => land.groundAt(x, z)
    const C = S.R.colony
    // (Its frame for the cameras: between the colony and its matter.)
    // (On the tissue's own extent and its root, from beside the line from the colony to it.)
    const bx = S.net ? S.net.box : [S.root[0], S.root[2], S.root[0], S.root[2]]
    const mid = [(bx[0] + bx[2]) / 2 * 0.7 + S.root[0] * 0.3, (bx[1] + bx[3]) / 2 * 0.7 + S.root[2] * 0.3]
    const bc = [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2]
    pre.C105 = { mid: [mid[0], ground(mid[0], mid[1]), mid[1]], dir: S.dir, reach: Math.max(1.2, Math.max(bx[2] - bx[0], bx[3] - bx[1]) * 0.75), box: [bc[0], ground(bc[0], bc[1]), bc[1], Math.hypot(bx[2] - bx[0], bx[3] - bx[1])] }
    let state = null
    let top = 0
    if (S.net) {
      state = applyEco(S.net, ECO, drv)
      // (106, the blade: the body's constants varied, `org`: 'nolift' its ribs and ring not lifted; 'lowgrow' its ribs
      // lengthened 1.15 rather than 1.4.)
      const base = ORGS.lobedEco
      const org = st.org === 'nolift' ? { ...base, skel: { ...base.skel, lift: () => 0 } } : st.org === 'lowgrow' ? { ...base, skel: { ...base.skel, grow: (nd) => 1 + (base.skel.grow(nd) - 1) * (nd.inRing && roleOf(nd) !== 'ring' && !nd.internal ? 0.375 : 1) } } : base
      const B = growBody(S.net, org, { ground })
      top = B.top
      const geo = lifeGeo({ samples: [{ L: 0, x: B.fine.x, s: B.s, tube: B.tube, vein: B.vein }, { L: 1, x: B.fine.x, s: B.s, tube: B.tube, vein: B.vein }], fu: B.fu, fv: B.fv, tri: B.fine.tri, net: S.net }, 0, { densCanal: 0.2 })
      if (geo) {
        const mesh = new THREE.Mesh(geo, diag.iso || st.tint ? TINT : pre.src.material)
        mesh.userData.anatomy = true
        pre.src.parent.add(mesh)
        meshes.push(mesh)
      }
    }
    // (Isolated: the colony's own architecture in clay, as context.)
    if (diag.iso)
      window.__habitat.scene.traverse((o) => {
        const a = o.isMesh && !o.userData.anatomy && o.geometry?.attributes?.aAnchor
        if (!a || a.count < 200) return
        if (Math.hypot(a.getX(0) - C.x, a.getZ(0) - C.z) > C.radius + 1.5) return
        const m = new THREE.Mesh(o.geometry, CLAY)
        m.matrix.copy(o.matrixWorld)
        m.matrixAutoUpdate = false
        m.userData.anatomy = true
        m.userData.shared = true
        pre.src.parent.add(m)
        meshes.push(m)
      })
    return { box: S.net?.box?.map((v) => +v.toFixed(2)), rootY: +S.root[1].toFixed(2), members: S.net?.ring?.members?.length ?? 0, closed: S.net?.ring?.closed ?? null, col: k, minute: st.minute, recorded: { cumIn: +rec.cumIn.toFixed(4), held: +rec.held.toFixed(4), cumOut: +rec.cumOut.toFixed(4) }, gathered: +drv.gathered.toFixed(2), full: +drv.full.toFixed(2), given: +drv.given.toFixed(2), points: S.pts.length, nodes: S.net?.nodes.length ?? 0, ring: !!S.net?.ring, Ldev: state ? +state.Ldev.toFixed(2) : null, top: +top.toFixed(2) }
  }

  // (106) The gathering tissue across the world, live (`?eco=1`): every colony's own C2 tissue, episode by episode. An
  // episode (C2's: from an empty store's first intake until it is empty again) grows its own network toward the matter
  // lying where it gathers when it begins (its band beyond the colony's ground; the ground itself too while the colony
  // stands empty), from the colony's edge facing that matter (representational, as Study 105's). Its drivers are that
  // episode's: its intake over the matter there at its start (development), its store (fullness), its giving over its
  // intake (dissolution), the residue left at each place it grew toward (its lobes). A colony with almost nothing to
  // gather has a small tissue or none. A colony is re-solved only when its drivers have moved, and at most one a second
  // (the one that has moved most), so the page never solves every colony at once.
  const T106 = new Map()
  const W106 = { tint: false, solves: 0, ms: 0, on: true, mode: '107' }
  const lyingAt = (lives, cell) => lives.reduce((m, l) => m + Math.max(0, l.residual[cell]), 0)
  // (107) The network an episode grows, from the cells it gathers ({ x, z, cell, m0 }), shared by the live world and the
  // recorded studies. `mode` '106': up to 90 places, one a cell (Study 106). '107': the matter grouped into a few larger
  // regions (weighted k-means, 1–4 by its spread), each represented by a handful of places spread over it, none in the
  // colony's core; each place reads its own share of its region's cells, so every lobe still answers what remains where
  // it collects. Complex rules, simple form: a body and a few major lobes, not a lobe for every patch.
  function episodeNet(C, cells, land, mode, seedN) {
    let pts
    let pointCells
    if (mode === '106') {
      let pick = cells
      if (cells.length > 90) {
        let rs = 11 + seedN
        const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647)
        pick = cells.map((c) => ({ c, key: Math.pow(rnd(), 1 / Math.pow(c.m0, 0.7)) })).sort((a, b) => b.key - a.key).slice(0, 90).map((e) => e.c)
      }
      pts = pick.map((c) => [c.x + 0.05 * Math.sin(c.cell), land.groundAt(c.x, c.z), c.z + 0.05 * Math.cos(c.cell), c.m0])
      pointCells = pick.map((c) => [c])
    } else {
      const M = cells.reduce((m, c) => m + c.m0, 0)
      const cx = cells.reduce((m, c) => m + c.x * c.m0, 0) / M
      const cz = cells.reduce((m, c) => m + c.z * c.m0, 0) / M
      const rms = Math.sqrt(cells.reduce((m, c) => m + c.m0 * ((c.x - cx) ** 2 + (c.z - cz) ** 2), 0) / M)
      const K = Math.max(1, Math.min(3, Math.round(rms / 0.75)))
      // Farthest-point seeds (deterministic), then weighted k-means.
      const cent = [cells.reduce((b, c) => (c.m0 > b.m0 ? c : b))].map((c) => [c.x, c.z])
      while (cent.length < K) {
        let best = null
        for (const c of cells) {
          const d = Math.min(...cent.map(([x, z]) => Math.hypot(c.x - x, c.z - z))) * Math.pow(c.m0, 0.3)
          if (!best || d > best.d) best = { d, c }
        }
        cent.push([best.c.x, best.c.z])
      }
      let lab = new Array(cells.length).fill(0)
      for (let it = 0; it < 10; it++) {
        lab = cells.map((c) => cent.reduce((b, [x, z], r) => (Math.hypot(c.x - x, c.z - z) < Math.hypot(c.x - cent[b][0], c.z - cent[b][1]) ? r : b), 0))
        for (let r = 0; r < K; r++) {
          let w = 0
          let x = 0
          let z = 0
          cells.forEach((c, i) => {
            if (lab[i] !== r) return
            w += c.m0
            x += c.x * c.m0
            z += c.z * c.m0
          })
          if (w > 0) cent[r] = [x / w, z / w]
        }
      }
      pts = []
      pointCells = []
      const core = 0.55 * C.radius
      for (let r = 0; r < K; r++) {
        const mine = cells.filter((c, i) => lab[i] === r)
        if (!mine.length) continue
        const mr = mine.reduce((m, c) => m + c.m0, 0)
        const n = Math.max(5, Math.min(14, Math.round(5 + 14 * (mr / M))))
        // Places spread over the region (farthest-point, weighed by matter), so the lobe keeps the region's extent.
        const chosen = [mine.reduce((b, c) => (c.m0 > b.m0 ? c : b))]
        while (chosen.length < Math.min(n, mine.length)) {
          let best = null
          for (const c of mine) {
            const d = Math.min(...chosen.map((q) => Math.hypot(c.x - q.x, c.z - q.z))) * Math.pow(c.m0, 0.25)
            if (!best || d > best.d) best = { d, c }
          }
          if (!best || best.d <= 0) break
          chosen.push(best.c)
        }
        const own = chosen.map(() => [])
        for (const c of mine) own[chosen.reduce((b, q, i) => (Math.hypot(c.x - q.x, c.z - q.z) < Math.hypot(c.x - chosen[b].x, c.z - chosen[b].z) ? i : b), 0)].push(c)
        chosen.forEach((q, i) => {
          // (Out of the colony's core, where its own architecture stands.)
          let x = q.x
          let z = q.z
          const dc = Math.hypot(x - C.x, z - C.z)
          if (dc < core) {
            const u = dc > 1e-6 ? [(x - C.x) / dc, (z - C.z) / dc] : [1, 0]
            x = C.x + u[0] * core
            z = C.z + u[1] * core
          }
          pts.push([x, land.groundAt(x, z), z, own[i].reduce((m, c) => m + c.m0, 0)])
          pointCells.push(own[i])
        })
      }
    }
    let gx = 0
    let gz = 0
    let W = 0
    for (const q of pts) {
      gx += q[0] * q[3]
      gz += q[2] * q[3]
      W += q[3]
    }
    gx /= W
    gz /= W
    let dx = gx - C.x
    let dz = gz - C.z
    if (Math.hypot(dx, dz) < C.radius) {
      const best = pts.reduce((b, q) => (q[3] > b[3] ? q : b))
      dx = best[0] - C.x
      dz = best[2] - C.z
    }
    const dl = Math.hypot(dx, dz) || 1
    const root = [C.x + (dx / dl) * (C.radius + 0.3), 0, C.z + (dz / dl) * (C.radius + 0.3)]
    root[1] = land.groundAt(root[0], root[2])
    let rs2 = 7
    const rng = () => ((rs2 = (rs2 * 16807) % 2147483647) / 2147483647)
    const net = forage(root, pts, { step: 0.08, influence: 8, kill: 0.2, steps: 160, rng })
    if (net) anastomose(net, ORGS.lobedEco.ring)
    return { net, cells: pointCells.map((cs) => cs.map((c) => c.cell)), ref: pointCells.map((cs) => cs.reduce((m, c) => m + c.m0, 0)), dir: [dx / dl, dz / dl], points: pts.length }
  }

  function worldEpisode(l, lives) {
    const k = l.colony.index
    const S = l.c2
    const ep = S?.ep
    if (!ep) return T106.get(k) ?? null
    const old = T106.get(k)
    if (old && old.ep === ep.n) return old
    const cs = window.__c2?.cellsOf?.(k)
    if (!cs) return null
    const land = lives[0]
    const C = l.colony
    // (107) Its field: what lies there now, and what this episode has already taken from each cell (C2's record), so a
    // tissue first seen late in its episode still grows toward the whole field it gathered, not only the remainder.
    const took = S.took ?? new Map()
    const all = (S.ownNow ? cs.band.concat(cs.ground) : cs.band).map((b) => ({ x: b.x, z: b.z, cell: b.cell, m0: lyingAt(lives, b.cell) + (took.get(b.cell) ?? 0) })).filter((c) => c.m0 >= 2e-4)
    const M0 = all.reduce((m, c) => m + c.m0, 0)
    const T = { ep: ep.n, k, M0, own: S.ownNow, net: null, mesh: null, last: null, warm: null, B: null }
    if (old?.mesh) {
      old.mesh.removeFromParent()
      old.mesh.geometry.dispose()
      meshes = meshes.filter((m) => m !== old.mesh)
    }
    T106.set(k, T)
    if (all.length === 0 || M0 < 0.004) return T
    const E = episodeNet(C, all, land, W106.mode, ep.n)
    Object.assign(T, E)
    return T
  }
  function worldDrivers(T, l, lives) {
    const S = l.c2
    const ep = S.ep
    const epIn = ep && ep.n === T.ep ? S.in - ep.in0 : 0
    const epOut = ep && ep.n === T.ep ? S.out - ep.out0 : 0
    return { gathered: Math.min(1.5, epIn / T.M0), full: Math.min(1, S.held / (0.5 * T.M0)), given: epIn > 1e-9 ? Math.min(1, epOut / epIn) : 0, avail: T.cells.map((cs, i) => cs.reduce((m, c) => m + lyingAt(lives, c), 0) / Math.max(1e-9, T.ref[i])) }
  }
  function worldTick() {
    const lives = window.__lives
    if (!W106.on || !lives?.[0]?.c2 || !window.__habitat?.scene) return null
    const F = libFrame()
    if (!F) return null
    const land = lives[0]
    const ground = (x, z) => land.groundAt(x, z)
    let pick = null
    for (const l of lives) {
      const T = worldEpisode(l, lives)
      if (!T?.net) continue
      const drv = worldDrivers(T, l, lives)
      const L = T.last
      const move = !L ? 10 : Math.max(Math.abs(drv.gathered - L.gathered) / 0.01, Math.abs(drv.full - L.full) / 0.02, Math.abs(drv.given - L.given) / 0.01, ...drv.avail.map((a, i) => Math.abs(a - L.avail[i]) / 0.05))
      if (move >= 1 && (!pick || move > pick.move)) pick = { T, drv, move }
    }
    if (pick) {
      const t0 = performance.now()
      const { T, drv } = pick
      const state = applyEco(T.net, ECO, drv)
      const B = growBody(T.net, W106.mode === '106' ? ORGS.lobedEco : W106.mode === '107B' ? ORGS.lobedEco107B : ORGS.lobedEco107, { ground, warm: T.warm })
      T.warm = { skel: { x: B.skel, on: Float32Array.from(T.net.nodes, (n) => n.on ?? 1) }, x: B.sheetX }
      T.last = { ...drv, avail: drv.avail.slice(), state }
      T.B = B
      const H = T.net.nodes[T.net.hub].p0
      const [bx0, bz0] = T.net.box
      const breath = { amp: 0.05, k: 1.2, full: T.net.full ?? 1, hub: [H[0], H[2]], x0: bx0 - 0.7, z0: bz0 - 0.7, fh: 0.13 / 5, ground, inBody: (mx, mz) => (T.net.ring ? (sdPolyOf(T.net, mx, mz) < 0 ? 1 : 0) : 0) }
      const geo = lifeGeo({ samples: [{ L: 0, x: B.fine.x, s: B.s, tube: B.tube, vein: B.vein }, { L: 1, x: B.fine.x, s: B.s, tube: B.tube, vein: B.vein }], fu: B.fu, fv: B.fv, tri: B.fine.tri, net: T.net }, 0, { densCanal: W106.mode === '107B' ? 0.1 : 0.2, breath })
      if (T.mesh) {
        T.mesh.geometry.dispose()
        if (geo) T.mesh.geometry = geo
        else {
          T.mesh.removeFromParent()
          meshes = meshes.filter((m) => m !== T.mesh)
          T.mesh = null
        }
      } else if (geo) {
        T.mesh = new THREE.Mesh(geo, pre.src.material)
        T.mesh.userData.anatomy = true
        T.mesh.userData.colony = T.k
        pre.src.parent.add(T.mesh)
        meshes.push(T.mesh)
      }
      if (T.k === 9) {
        const [x0, z0, x1, z1] = T.net.box
        const tips = T.net.nodes.filter((n) => n.kids.length === 0 && !n.ring)
        const tc = tips.reduce((acc, n) => [acc[0] + n.p0[0] / tips.length, acc[1] + n.p0[2] / tips.length], [0, 0])
        pre.F102 = { centre: [(x0 + x1) / 2, ground((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2], span: Math.max(x1 - x0, z1 - z0), axis: Math.atan2(tc[1] - T.net.root[2], tc[0] - T.net.root[0]), root: T.net.root.slice() }
      }
      W106.solves++
      W106.ms = performance.now() - t0
    }
    for (const T of T106.values()) if (T.mesh) T.mesh.material = diag.iso ? CLAY : W106.tint ? TINT : T.mesh.geometry.attributes.aBreath ? breathingFilm() : pre.src.material
    return pick ? { solved: pick.T.k, ms: +W106.ms.toFixed(0) } : null
  }
  // (107) Study 106's actual episodes for colonies 9 and 11, recorded (episodes106.js), staged with the same builder as
  // the live world, so the form is refined and compared on its real inputs, `mode` '106' or '107'. The live tissues
  // pause while one is shown (`stage({ live: true })` resumes them).
  const rec107 = new Map()
  function stageEpisode(st) {
    const F = libFrame()
    if (!F) return { error: 'no structure' }
    W106.on = false
    clear()
    T106.clear()
    const R = EPISODES_106[st.rec]
    const lives = window.__lives
    const land = lives[0]
    const ground = (x, z) => land.groundAt(x, z)
    const C = lives.find((l) => l.colony.index === st.rec).colony
    const cs = 48 / 256
    const cells = R.cells.split(';').map((t) => {
      const [i, j, m0, a, b] = t.slice(1).split(',').map(Number)
      return { x: (i + 0.5) * cs - 24, z: (j + 0.5) * cs - 24, cell: j * 256 + i, m0: m0 * 1e-5, at: [a * 1e-5, b * 1e-5], own: t[0] === 'g' }
    })
    const byCell = new Map(cells.map((c) => [c.cell, c]))
    const mode = st.mode ?? W106.mode
    const key = `${st.rec}:${mode}`
    if (!rec107.has(key)) rec107.set(key, episodeNet(C, cells, land, mode, 1))
    const E = rec107.get(key)
    const mi = Math.max(0, R.moments.indexOf(st.moment))
    const D = R.drivers[R.moments[mi]]
    const M0 = cells.reduce((m, c) => m + c.m0, 0)
    const drv = { gathered: D.epIn / M0, full: Math.min(1, D.held / (0.5 * M0)), given: D.epIn > 1e-9 ? D.epOut / D.epIn : 0, avail: E.cells.map((cl, i) => cl.reduce((m, c) => m + byCell.get(c).at[mi], 0) / Math.max(1e-9, E.ref[i])) }
    const state = applyEco(E.net, ECO, drv)
    const B = growBody(E.net, mode === '106' ? ORGS.lobedEco : mode === '107B' ? ORGS.lobedEco107B : ORGS.lobedEco107, { ground })
    // (Diagnostic: where it stands tallest, and how far the ground falls away under it.)
    let hi = null
    let gmin = Infinity
    let gmax = -Infinity
    for (let q = 0; q < B.fine.x.length / 3; q++) {
      if (B.s[q] <= 0) continue
      const X = B.fine.x[3 * q]
      const Z = B.fine.x[3 * q + 2]
      const g = ground(X, Z)
      gmin = Math.min(gmin, g)
      gmax = Math.max(gmax, g)
      const h = B.fine.x[3 * q + 1] - g
      if (!hi || h > hi.h) hi = { h: +h.toFixed(2), y: +B.fine.x[3 * q + 1].toFixed(2), g: +g.toFixed(2) }
    }
    const geo = lifeGeo({ samples: [{ L: 0, x: B.fine.x, s: B.s, tube: B.tube, vein: B.vein }, { L: 1, x: B.fine.x, s: B.s, tube: B.tube, vein: B.vein }], fu: B.fu, fv: B.fv, tri: B.fine.tri, net: E.net }, 0, { densCanal: mode === '107B' ? 0.1 : 0.2 })
    if (geo) {
      const mesh = new THREE.Mesh(geo, diag.iso ? CLAY : st.tint ? TINT : pre.src.material)
      mesh.userData.anatomy = true
      pre.src.parent.add(mesh)
      meshes.push(mesh)
    }
    // (Isolated: the colony's own architecture as a faint ghost, so the tissue's own form reads.)
    if (diag.iso)
      window.__habitat.scene.traverse((o) => {
        const a = o.isMesh && !o.userData.anatomy && o.geometry?.attributes?.aAnchor
        if (!a || a.count < 200) return
        if (Math.hypot(a.getX(0) - C.x, a.getZ(0) - C.z) > C.radius + 1.5) return
        const m = new THREE.Mesh(o.geometry, CONTEXT)
        m.matrix.copy(o.matrixWorld)
        m.matrixAutoUpdate = false
        m.userData.anatomy = true
        m.userData.shared = true
        pre.src.parent.add(m)
        meshes.push(m)
      })
    // (Its views: from beside the line from its colony to it, low and raised.)
    {
      const [x0, z0, x1, z1] = E.net.box
      const cx = (x0 + x1) / 2
      const cz = (z0 + z1) / 2
      pre.R107 = { c: [cx, ground(cx, cz), cz], diag: Math.hypot(x1 - x0, z1 - z0), dir: E.dir }
    }
    const tips = E.net.nodes.filter((n) => n.kids.length === 0 && !n.ring).length
    return { tallest: hi, groundRange: +(gmax - gmin).toFixed(2), rec: st.rec, moment: R.moments[mi], mode, points: E.points, nodes: E.net.nodes.length, tips, lobes: E.net.lobes, ring: !!E.net.ring, closed: E.net.ring?.closed ?? null, top: +B.top.toFixed(2), gathered: +drv.gathered.toFixed(2), full: +drv.full.toFixed(2), given: +drv.given.toFixed(2), front: +state.front.toFixed(2) }
  }

  /** (106) Each colony's tissue now: its episode, its drivers, its size. */
  function worldState() {
    const lives = window.__lives ?? []
    return lives.map((l) => {
      const T = T106.get(l.colony.index)
      const S = l.c2
      return { colony: l.colony.index, held: +(S?.held ?? 0).toFixed(4), ep: S?.ep?.n ?? 0, own: !!S?.ownNow, founding: !!S?.founding, tissue: T?.net ? { M0: +T.M0.toFixed(3), points: T.cells.length, nodes: T.net.nodes.length, ring: !!T.net.ring, top: T.B ? +T.B.top.toFixed(2) : null, drawn: !!T.mesh, ...(T.last ? { gathered: +T.last.gathered.toFixed(2), full: +T.last.full.toFixed(2), given: +T.last.given.toFixed(2) } : {}) } : null }
    })
  }

  function stage(st = {}) {
    if (version === 'world' && st.col != null) return stageColony(st)
    if (version === 'world' && st.rec != null) return stageEpisode(st)
    if (version === 'world' && st.live) {
      clear()
      T106.clear()
      W106.on = true
      if (st.mode) W106.mode = st.mode
    }
    if (version === 'world') {
      if (st.tint != null) W106.tint = !!st.tint
      if (st.on != null) W106.on = !!st.on
      // (A staged atmosphere for review, `atmo`: a condition's key, or 'live' to give it back to the ecology.)
      if (st.atmo !== undefined) window.__ecoAtmosphere?.stage(st.atmo === 'live' ? null : st.atmo, st.amount ?? 1)
      // (A recording's frame, `quick`: at most one colony re-solved, as the route's own timer does.)
      if (st.quick) {
        worldTick()
        return { quick: true }
      }
      // (Asked explicitly: every colony that has moved is solved now, not one a second.)
      for (let k = 0; k < 14 && worldTick(); k++);
      // (Diagnostic: what the sky's material holds now.)
      let sky = null
      window.__habitat?.scene?.traverse((o) => {
        const u = o.material?.uniforms
        if (u?.uMid && u.uGlow && u.uHorizon) sky = { mid: u.uMid.value.getHexString(), horizon: u.uHorizon.value.getHexString(), glow: +u.uGlowGain.value.toFixed(2), stars: +(u.uStars?.value ?? -1).toFixed(2), n: (sky?.n ?? 0) + 1 }
      })
      return { sky, colonies: worldState(), ecology: window.__ecology?.state() ?? null, atmosphere: window.__ecoAtmosphere?.drawn() ?? null }
    }
    if (version === 'live' && st.col != null) return stageColony(st)
    if (version === 'live') return stageLive(st)
    if (version === 'F') return stageF(st)
    if (version === 'M') return stageM(st)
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
                // (101) Around the veil's own extent: a raised three-quarter, a high view, and a visitor's eye.
                const Mc = pre.M ? [pre.M.centre[0] - A[0], pre.M.centre[2] - A[2]] : [ox * 1.5, oz * 1.5]
                const span = pre.M?.span ?? 4
                const mv = (az, dist, h, ah) => ({ p: at(Mc[0] + Math.cos(az) * dist, h, Mc[1] + Math.sin(az) * dist), at: at(Mc[0], ah, Mc[1]) })
                const baseAz = Math.atan2(oz, ox) + 0.9
                // (101) Around the outgrowth's region on the arch: a raised three-quarter, from its side, and from in front.
                const O = outFrame()
                const ov = (n, t, up, ah) => {
                  const pp = [0, 1, 2].map((c) => O.S0[c] + O.N0[c] * n + O.T[c] * t)
                  return { p: [pp[0], O.S0[1] + up, pp[2]], at: [O.S0[0] + O.N0[0] * 0.35, O.S0[1] + ah, O.S0[2] + O.N0[2] * 0.35] }
                }
                // (101) Around the budding chain: from its side, raised; from the open ground; low, near eye height.
                const a2p = [pre.attrs.position.arr[3 * libFrame().a2], pre.attrs.position.arr[3 * libFrame().a2 + 1], pre.attrs.position.arr[3 * libFrame().a2 + 2]]
                const cc = [a2p[0] + ox * 1.3, libFrame().ground, a2p[2] + oz * 1.3]
                const cv = (az, dist, h, ah) => ({ p: [cc[0] + Math.cos(az) * dist, cc[1] + h, cc[2] + Math.sin(az) * dist], at: [cc[0], cc[1] + ah, cc[2]] })
                const az0 = Math.atan2(oz, ox)
                return {
                  C34: cv(az0 + 1.2, 4.6, 2.4, 0.45),
                  Cside: cv(az0 - 1.45, 4.4, 1.0, 0.55),
                  Clow: cv(az0 + 0.35, 4.2, 1.35, 0.5),
                  O34: ov(3.4, 2.4, 1.6, 0.1),
                  Oside: ov(1.2, 4.6, 0.3, 0.1),
                  Ofront: ov(4.4, -0.6, 0.6, 0.1),
                  M34: mv(baseAz, 0.95 * span + 2.2, 2.3, 0.1),
                  Mtop: mv(baseAz + 0.4, 0.45 * span + 0.8, 0.9 * span + 2.5, 0),
                  Meye: mv(baseAz - 0.5, 0.8 * span + 2.4, 1.5, 0.25),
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
      // (107) The atmosphere: at a visitor's height beyond colony 9, looking level toward the light's side (the sky's
      // glow), the colony before it and the horizon across the middle of the frame.
      ...(() => {
        const l9 = (window.__lives ?? []).find((l) => l.colony.index === 9)
        if (!l9) return {}
        const c = l9.colony
        const u = [0.74, 0.68]
        const p = [c.x + u[0] * (c.radius + 3.2), 0, c.z + u[1] * (c.radius + 3.2)]
        p[1] = l9.groundAt(p[0], p[2]) + 1.7
        return { Atmo: { p, at: [c.x - u[0] * 16, p[1] + 0.9, c.z - u[1] * 16] } }
      })(),
      // (107) A recorded episode's tissue: from beside it, low (Rec) and raised (RecHigh).
      ...(() => {
        const G = pre.R107
        if (!G) return {}
        const [cx, cy, cz] = G.c
        const px = -G.dir[1]
        const pz = G.dir[0]
        const D = 0.9 * G.diag + 1.6
        return { Rec: { p: [cx + px * D - G.dir[0] * 0.8, cy + 1.1, cz + pz * D - G.dir[1] * 0.8], at: [cx, cy + 0.25, cz] }, RecHigh: { p: [cx + px * D * 0.8 - G.dir[0] * 1.4, cy + 2.6, cz + pz * D * 0.8 - G.dir[1] * 1.4], at: [cx, cy, cz] } }
      })(),
      // (106) Every colony from beyond its edge, raised (C<k>); each live tissue's view (T<k>), from beside the line
      // from its colony to it, raised a little.
      ...Object.fromEntries(
        (window.__lives ?? []).map((l) => {
          const c = l.colony
          const gy = l.groundAt(c.x, c.z)
          const D = c.radius + 4.2
          return [`C${c.index}`, { p: [c.x + D * 0.6, gy + 2.6, c.z + D * 0.8], at: [c.x, gy + 0.4, c.z] }]
        }),
      ),
      ...Object.fromEntries(
        [...T106.values()].filter((T) => T.net).map((T) => {
          const [x0, z0, x1, z1] = T.net.box
          const cx = (x0 + x1) / 2
          const cz = (z0 + z1) / 2
          const gy = window.__lives[0].groundAt(cx, cz)
          const D = 1.1 * Math.hypot(x1 - x0, z1 - z0) + 2.2
          return [`T${T.k}`, { p: [cx - T.dir[1] * D - T.dir[0] * 1.2, gy + 1.6, cz + T.dir[0] * D - T.dir[1] * 1.2], at: [cx, gy + 0.25, cz] }]
        }),
      ),
      // (105) A colony study's view: from beside the line from the colony to its matter, raised, so the colony and its
      // tissue are both in view.
      ...(() => {
        const G = pre.C105
        if (!G) return {}
        const [mx, my, mz] = G.mid
        const px = -G.dir[1]
        const pz = G.dir[0]
        const D = G.reach + 2.4
        const [bx, by, bz, bd] = G.box
        const Dn = 1.1 * bd + 1
        return { Col: { p: [mx + px * D - G.dir[0] * 1.2, my + 2.6, mz + pz * D - G.dir[1] * 1.2], at: [mx, my + 0.2, mz] }, ColNear: { p: [bx + px * Dn, by + 0.9, bz + pz * Dn], at: [bx, by + 0.45, bz] } }
      })(),
      // (102) Around the body's own extent: raised three-quarters from either side, a low side, from beyond its tips
      // looking back, a high view, and a visitor's eye (1.6 m, 5 m from its centre).
      ...(() => {
        const G = pre.F102
        if (!G) return {}
        const F102root = () => G.root ?? [cxOf(G), 0, 0]
        const cxOf = (g) => g.centre[0]
        const [cx, gy, cz] = G.centre
        const v = (dAz, dist, hgt, ah) => ({ p: [cx + Math.cos(G.axis + dAz) * dist, gy + hgt, cz + Math.sin(G.axis + dAz) * dist], at: [cx, gy + ah, cz] })
        return {
          F34: v(0.95, 0.85 * G.span + 2.6, 2.5, 0.25),
          F34b: v(-0.95, 0.85 * G.span + 2.6, 2.5, 0.25),
          Fside: v(Math.PI / 2, G.span + 2.4, 0.75, 0.35),
          Fsideb: v(-Math.PI / 2, G.span + 2.4, 0.75, 0.35),
          Ffront: v(0.15, 0.6 * G.span + 2.8, 1.3, 0.3),
          Ftop: v(0.5, 0.35 * G.span + 0.6, 1.15 * G.span + 2.8, 0),
          Feye: v(-0.55, 5.2, 1.6, 0.4),
          // (Closer: a three-quarter, a low view near the ground, and from beyond it, low.)
          Fc34: v(0.85, 0.45 * G.span + 1.9, 1.5, 0.3),
          Fclow: v(-0.75, 0.45 * G.span + 1.7, 0.55, 0.35),
          Fcback: v(Math.PI - 0.5, 0.45 * G.span + 1.9, 1.1, 0.3),
          // (104) The living body on colony 9's record, from north of its strip, looking south across it toward its root
          // (the release site, at the arch's foot) with the arch beyond; colony 12 lies behind these cameras.
          ...(() => {
            const r = [F102root()[0], F102root()[2]]
            const at = [(cx + r[0]) / 2, gy + 0.35, (cz + r[1]) / 2]
            const c = (dx, h, dz) => ({ p: [cx + dx, gy + h, cz + dz], at })
            // (EcoV, the video's: from further north-east and higher, aimed between the strip and the root, so the whole
            // body, its trunk and its root at the arch's foot are in view.)
            return { EcoN: c(0.3, 2.1, 3.0), EcoNE: c(2.6, 2.0, 2.9), EcoNW: c(-2.4, 2.0, 2.6), EcoV: { p: [cx + 3.57, gy + 2.3, cz + 4.12], at: [cx + 0.17, gy + 0.1, cz + 0.02] } }
          })(),
          // (103) The life's candidates: from the low view's side, a little higher, so the network's spread reads.
          FvidA: v(-0.75, 0.45 * G.span + 2.3, 0.9, 0.3),
          FvidB: v(-0.6, 0.45 * G.span + 2.7, 1.2, 0.25),
        }
      })(),
      // (Framed on the newcomer: the emergence site, the arch's foot behind it.)
      site: { p: [sx + (dx * Math.cos(0.5) - dz * Math.sin(0.5)) * 1.5, gy + 0.55, sz + (dz * Math.cos(0.5) + dx * Math.sin(0.5)) * 1.5], at: [sx - dx * 0.3, gy + 0.3, sz - dz * 0.3] },
    }
  }

  window.__anatomy = { stage, clear, cams, isolate, exportForm, info: () => pre && { side: pre.side, H: pre.H, y0: pre.y0, near: pre.near, c: [pre.cx, pre.cz] } }
  // (104) On the route, the living body keeps itself current as the world runs: re-staged once a second, re-solved only
  // when C2's quantities have moved.
  if (version === 'world') {
    window.__anatomy.world = { state: worldState, tint: (on = true) => ((W106.tint = !!on), worldTick(), worldState()), on: (on = true) => (W106.on = !!on), mode: (m) => stage({ live: true, mode: m }), stats: () => ({ ...W106 }) }
    setInterval(() => {
      try {
        worldTick()
      } catch (e) {
        W106.error = String(e?.message ?? e)
      }
    }, 1000)
  }
  if (version === 'live') setInterval(() => {
    try {
      if (window.__habitat?.scene) stageLive({ auto: true })
    } catch {
      // (Not ready yet: the structure, or C2, is still building.)
    }
  }, 1000)
}
