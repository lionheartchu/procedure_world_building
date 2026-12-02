import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Study 45d (`look: 'vein'`, M5B4; docs/45-demand-supply-recovery.md §9): B as matter flowing through the ground's
 * tissue. The tissue stays where it is, part of the ground; the matter passes through it.
 *
 * During a transfer, and only around it, the stretch of the real route (lib/support.js: the donor's root, strands,
 * the receiver's root) the matter is passing through shows as a vein half sunk in the ground: a translucent channel
 * of tissue, thicker where the matter is (stretched by it) and relaxing behind. Its fibres and its uneven thickness
 * belong to where they lie on the route, so the tissue stays where it is. Inside it the matter flows: a clear front
 * and an uneven, longer body behind it, with warm strata and denser and thinner places, moving forward through the
 * channel a little faster than the front itself, so the way it goes reads. Its colour is the Core's amber, absorbed
 * through as much of the channel's middle as the eye looks through there; the tissue's skin is what shows at its
 * edges. Nowhere else is any route drawn.
 *
 * It leaves the donor's root as the simulation sends it (the channel filling from there). At the simulation's
 * arrival its front stays at the receiver's foot: what is behind it draws together there and is taken over `absorb`
 * s (about as long as a dormant receiver takes to take it up). How much shows is its matter. Nothing here is read by
 * the simulation.
 */
export const VEIN = {
  /** The stretch shown (m): behind the matter's front, and ahead of it. */
  back: 1.9,
  ahead: 0.55,
  rings: 80,
  sides: 12,
  /** The tissue's radius where nothing passes (m), and how much the matter stretches it (m, for `ref` matter, by the cube root). */
  relaxed: 0.02,
  swell: 0.04,
  ref: 0.026,
  /** The matter along the channel: its front's sharpness and its body's length (m, e-folding). */
  front: 0.09,
  body: 0.7,
  /** How fast its strata move through it, faster than its front (m/s). */
  flow: 0.32,
  gather: 2.2,
  absorb: 3.2,
  /** The Core's mass amber (per metre), and how dense the matter is in the channel. */
  absorption: [0.75, 1.5, 3.4],
  density: 26,
  champagne: '#EFB75A',
  mid: '#F2BE62',
  honey: '#D8741C',
  pearl: '#E6DDF8',
  lilac: '#C8B8E8',
  most: 8,
}

const seen = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace)

const NOISE = /* glsl */ `
  float sq(float x) {
    return x * x;
  }
  float h3(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float vnoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
`

const VERTEX = /* glsl */ `
  attribute float aU;    // along the channel, from the matter's front (m; ahead positive)
  attribute float aG;    // along the route, from its start (m): where on the ground this is
  attribute float aR;    // the channel's radius here (m)
  attribute float aSide; // around it (0..1)
  attribute vec4 aLook;  // seed, matter (share), fade, edge
  varying vec3 vN;
  varying vec3 vW;
  varying float vU;
  varying float vG;
  varying float vR;
  varying float vSide;
  varying vec4 vLook;
  void main() {
    vN = normal;
    vW = position;
    vU = aU;
    vG = aG;
    vR = aR;
    vSide = aSide;
    vLook = aLook;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  ${NOISE}
  uniform float uTime;
  uniform vec3 uChampagne;
  uniform vec3 uMid;
  uniform vec3 uHoney;
  uniform vec3 uPearl;
  uniform vec3 uLilac;
  uniform vec3 uAbsorb;
  varying vec3 vN;
  varying vec3 vW;
  varying float vU;
  varying float vG;
  varying float vR;
  varying float vSide;
  varying vec4 vLook;
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(cameraPosition - vW);
    float facing = dot(N, V);
    // (Only the wall toward the eye: the channel's depth is reckoned from it, not drawn twice.)
    if (facing <= 0.0) discard;
    float graze = 1.0 - facing;
    float seed = vLook.x;
    float matter = vLook.y;
    float fade = vLook.z * vLook.w;
    float u = vU;
    // Round the channel, without a seam.
    vec2 ang = vec2(cos(6.2831853 * vSide), sin(6.2831853 * vSide));
    // The matter along the channel: a clear front, an uneven body behind it, warm strata moving forward through it.
    // (Irregular strata and breaks: even bands read as a striped creature.) Behind the front the stream thins and
    // breaks into uneven runs, as matter does that is being drawn along.
    float c = u > 0.0 ? exp(-sq(u / ${VEIN.front.toFixed(3)})) : exp(-sq(u / ${VEIN.body.toFixed(3)}));
    float fu = u - uTime * ${VEIN.flow.toFixed(3)};
    float n1 = vnoise(vec3(fu * 4.2 + seed * 7.0, ang * 0.4));
    float strata = smoothstep(0.3, 0.8, vnoise(vec3(fu * 7.0 + seed * 3.0 + 5.0, ang * 0.2)));
    float breaks = mix(1.0, smoothstep(0.3, 0.62, vnoise(vec3(fu * 2.6, 0.5, seed * 9.0))), smoothstep(-0.12, -0.4, u));
    c *= (0.35 + 0.9 * n1) * (0.55 + 0.6 * strata) * breaks * matter;
    // Only its middle carries the matter (its share of the channel's radius): through it, as much as the eye looks
    // through there; the rest is the tissue's own wall.
    float b2 = 1.0 - facing * facing;
    float inner = 2.0 * vR * sqrt(max(0.0, 0.38 - b2));
    float load = c * inner * ${VEIN.density.toFixed(1)};
    vec3 T = exp(-uAbsorb * load);
    float amberA = 1.0 - (T.r + T.g + T.b) / 3.0;
    vec3 glow = mix(uChampagne, uMid, smoothstep(0.1, 0.5, c));
    glow = mix(glow, uHoney, smoothstep(0.55, 1.1, c) * 0.75);
    glow = mix(glow, uHoney, 0.3 * strata * smoothstep(0.2, 0.8, c));
    // Where it is densest, deeper.
    glow = mix(glow, uHoney * 0.62, 0.5 * smoothstep(1.1, 2.3, c));
    glow *= 1.0 + 0.25 * strata;
    // The tissue: its skin, in uneven fibres along it, showing at its edges, and only around where matter passes.
    // Its fibres belong to the ground (where on the route they are), so the tissue stays where it is and only the
    // matter moves through it.
    float near = u > 0.0 ? exp(-sq(u / 0.35)) : exp(-sq(u / 1.25));
    float fib = 0.65 + 0.5 * vnoise(vec3(vG * 3.0, ang * 2.2));
    // (Toward the ground it thins into it.)
    float skinA = (0.14 + 0.6 * graze * graze) * fib * near * (0.45 + 0.55 * smoothstep(-0.5, 0.4, N.y));
    vec3 skin = mix(uPearl, uLilac, 0.35) * (0.85 + 0.3 * graze);
    skin = mix(skin, uChampagne, 0.25 * smoothstep(0.05, 0.5, c));
    vec3 col = skin * skinA * (1.0 - amberA) + glow * amberA;
    float a = skinA + amberA * (1.0 - skinA);
    gl_FragColor = vec4(col * fade, a * fade);
  }
`

/** Where along a parcel's route (its whole length, m) a point lies: its place and the route's direction there. */
function routeAt(support, route, g, out, dir) {
  let s = Math.max(0, Math.min(route.total, g))
  let i = 0
  while (i < route.segs.length - 1 && s > route.segs[i].part.len) {
    s -= route.segs[i].part.len
    i++
  }
  const seg = route.segs[i]
  support.pointOn(seg, s, out)
  const a = [0, 0, 0]
  const b = [0, 0, 0]
  support.pointOn(seg, Math.max(0, s - 0.04), a)
  support.pointOn(seg, Math.min(seg.part.len, s + 0.04), b)
  dir[0] = b[0] - a[0]
  dir[1] = b[1] - a[1]
  dir[2] = b[2] - a[2]
  const l = Math.hypot(dir[0], dir[2]) || 1
  dir[0] /= l
  dir[1] = 0
  dir[2] /= l
}

export default function SupportVein({ support, rules = VEIN }) {
  const A = rules
  const camera = useThree((s) => s.camera)
  const parts = useMemo(() => {
    const R = A.rings
    const M = A.sides
    // (One column more than its sides: the first again, so nothing round it is drawn across a seam.)
    const V = A.most * R * (M + 1)
    const geo = new THREE.BufferGeometry()
    const attr = (k, n) => {
      const a = new THREE.BufferAttribute(new Float32Array(V * n), n)
      a.setUsage(THREE.DynamicDrawUsage)
      geo.setAttribute(k, a)
    }
    attr('position', 3)
    attr('normal', 3)
    attr('aU', 1)
    attr('aG', 1)
    attr('aR', 1)
    attr('aSide', 1)
    attr('aLook', 4)
    const index = []
    for (let v = 0; v < A.most; v++) {
      const base = v * R * (M + 1)
      for (let i = 0; i < R - 1; i++) {
        for (let j = 0; j < M; j++) {
          const a = base + i * (M + 1) + j
          const b = a + 1
          index.push(a, a + M + 1, b, b, a + M + 1, b + M + 1)
        }
      }
    }
    geo.setIndex(index)
    geo.setDrawRange(0, 0)
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uChampagne: { value: seen(A.champagne) },
        uMid: { value: seen(A.mid) },
        uHoney: { value: seen(A.honey) },
        uPearl: { value: seen(A.pearl) },
        uLilac: { value: seen(A.lilac) },
        uAbsorb: { value: new THREE.Vector3(...A.absorption) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
    const mesh = new THREE.Mesh(geo, material)
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    // Each moving parcel's route, kept here so its last stretch can still be drawn as it arrives.
    return { mesh, routes: new Map() }
  }, [A])
  useEffect(
    () => () => {
      parts.mesh.geometry.dispose()
      parts.mesh.material.dispose()
    },
    [parts],
  )

  useFrame((state) => {
    const S = support
    const f = S.frac ?? 1
    const now = (S.n ?? 0) + f
    const { mesh, routes } = parts
    mesh.material.uniforms.uTime.value = state.clock.elapsedTime
    const R = A.rings
    const M = A.sides
    const at = mesh.geometry.attributes
    const P = at.position.array
    const Nn = at.normal.array
    const U = at.aU.array
    const G = at.aG.array
    const RR = at.aR.array
    const SD = at.aSide.array
    const LK = at.aLook.array
    // The transfers to draw: moving parcels, and those arrived in the last `absorb` s, nearest the eye first.
    const list = []
    const seenIds = new Set()
    for (const q of S.parcels) {
      if (q.state !== 'moving') continue
      let route = routes.get(q.id)
      if (!route) {
        route = { segs: q.segs, total: q.segs.reduce((s, g) => s + g.part.len, 0) }
        routes.set(q.id, route)
      }
      seenIds.add(q.id)
      let done = 0
      for (let i = 0; i < q.seg; i++) done += q.segs[i].part.len
      const g = done + q.s + (f - 1) * S.S.speed * 0.1
      const age = (now - q.born) * 0.1
      list.push({ route, g, matter: q.amount, seed: (q.id * 0.6180339) % 1, gathered: smooth(Math.min(1, Math.max(0, age / A.gather))), drained: 0, at: q.p })
    }
    for (let i = S.arrivals.length - 1; i >= 0; i--) {
      const a = S.arrivals[i]
      const age = (now - a.n) * 0.1
      if (age > A.absorb) break
      const route = routes.get(a.id)
      if (!route || age < 0) continue
      seenIds.add(a.id)
      const u = age / A.absorb
      // Its front has reached the receiver's foot and stays there: what is behind it draws together there, and is taken.
      list.push({ route, g: route.total, matter: a.amount, seed: (a.id * 0.6180339) % 1, gathered: 1, drained: u, at: [a.at[0], 0, a.at[1]] })
    }
    for (const id of [...routes.keys()]) if (!seenIds.has(id) && routes.size > 64) routes.delete(id)
    const cam = camera.position
    list.sort((p, q) => Math.hypot(p.at[0] - cam.x, p.at[2] - cam.z) - Math.hypot(q.at[0] - cam.x, q.at[2] - cam.z))
    const n = Math.min(list.length, A.most)
    const c = [0, 0, 0]
    const d = [0, 0, 0]
    for (let v = 0; v < n; v++) {
      const T = list[v]
      const g0 = Math.max(0, T.g - A.back)
      const g1 = Math.min(T.route.total, T.g + A.ahead)
      // At the receiver: its body draws together at the foot (`pool`), denser there, and then is taken (`taken`).
      const pool = smooth(Math.min(1, T.drained / 0.45))
      const taken = smooth(Math.max(0, (T.drained - 0.3) / 0.7))
      const squeeze = 1 - 0.75 * pool
      const swell = A.swell * Math.cbrt(T.matter / A.ref) * T.gathered * (1 + 0.5 * pool) * (1 - 0.85 * taken)
      const share = Math.min(1.6, T.matter / A.ref) * T.gathered * (1 + 0.6 * pool) * (1 - taken)
      const atFoot = g1 >= T.route.total - 1e-6
      for (let i = 0; i < R; i++) {
        const k = i / (R - 1)
        const gi = g0 + (g1 - g0) * k
        const uu = gi - T.g
        const us = uu < 0 ? uu / squeeze : uu
        routeAt(S, T.route, gi, c, d)
        // Stretched where the matter is (more just behind its front), relaxing behind it; and, being tissue, never
        // quite even: thicker and thinner in places that stay where they are.
        const bump = us > 0 ? Math.exp(-((us / 0.14) ** 2)) : Math.exp(-((us / 0.42) ** 2))
        const r = (A.relaxed + swell * bump) * (0.82 + 0.36 * wobble(gi * 2.1))
        // Its ends fade, so the channel never looks cut (shortly at the receiver's foot, where the matter goes in).
        const edge = Math.min(1, (gi - g0) / 0.18, (g1 - gi) / (atFoot ? 0.06 : 0.18), g1 - g0 > 1e-3 ? 1 : 0)
        // A frame across the way it goes: sideways and up.
        const sx = d[2]
        const sz = -d[0]
        for (let j = 0; j <= M; j++) {
          // A little wider than it is high, half sunk in the ground.
          const th = (j / M) * Math.PI * 2
          const ca = Math.cos(th)
          const sa = Math.sin(th)
          const nl = Math.hypot(ca / 1.12, sa / 0.8)
          const nx = (sx * ca) / 1.12 / nl
          const ny = sa / 0.8 / nl
          const nz = (sz * ca) / 1.12 / nl
          const vi = (v * R + i) * (M + 1) + j
          P[3 * vi] = c[0] + sx * ca * r * 1.12
          P[3 * vi + 1] = c[1] + r * 0.3 + sa * r * 0.8
          P[3 * vi + 2] = c[2] + sz * ca * r * 1.12
          Nn[3 * vi] = nx
          Nn[3 * vi + 1] = ny
          Nn[3 * vi + 2] = nz
          U[vi] = us
          G[vi] = gi
          RR[vi] = r
          SD[vi] = j / M
          LK[4 * vi] = T.seed
          LK[4 * vi + 1] = share
          LK[4 * vi + 2] = 1 - smooth(Math.max(0, (T.drained - 0.6) / 0.4))
          LK[4 * vi + 3] = Math.max(0, edge)
        }
      }
    }
    mesh.geometry.setDrawRange(0, n * (R - 1) * M * 6)
    for (const k of ['position', 'normal', 'aU', 'aG', 'aR', 'aSide', 'aLook']) at[k].needsUpdate = true
  })

  return <primitive object={parts.mesh} />
}

/** A smooth, uneven value along a route (0..1), the same wherever on the ground it is read. */
function wobble(x) {
  const i = Math.floor(x)
  const f = x - i
  const t = f * f * (3 - 2 * f)
  const h = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
    return s - Math.floor(s)
  }
  return h(i) * (1 - t) + h(i + 1) * t
}

function smooth(x) {
  return x * x * (3 - 2 * x)
}
