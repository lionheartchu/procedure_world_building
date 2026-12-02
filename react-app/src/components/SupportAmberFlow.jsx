import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Study 45f (`look: 'flow'`, M5B6; docs/45-demand-supply-recovery.md §12): B as amber-rich matter flowing through
 * the ground's tissue, the matter first and the tissue clear. M5B5's band, its milky tissue and its swelling
 * travelling with the matter, read as a soft body crawling; here the tissue steps back and the matter carries it.
 *
 * The tissue is a clear membrane lying in the ground along the real route (lib/support.js), shown a long way round a
 * transfer (about 1.2 m ahead of its matter and 4 m behind, faint), so the matter is always seen inside a continuous
 * tissue rather than as a thing with an edge. It is a low, flattened dome across, half sunk; its outline on the ground,
 * its folds and its one inner membrane belong to where they lie on the route and stay. It shows itself only as a clear
 * membrane does: a thin rim where the eye looks along it, the sky's light in a few streaks on its folds, a little
 * shade where it lies in the ground. Where the matter is, it is stretched: a little thicker, its folds deeper, and on
 * its crest a few fine highlights that show the volume beneath.
 *
 * The matter is drawn as a volume in it (each fragment of the skin marches the eye's ray through the band), in two
 * layers that move at different speeds, so it has depth and is seen to flow:
 *   - below, the body: honey-gold, denser, in tones that run along the flow from champagne amber to a deeper amber,
 *     with dark flow lines and a few dark inclusions, slower;
 *   - above, veils: champagne amber, thinner, fine strands drawn out along the way, faster.
 * Its leading edge is ragged and layered (broad fingers, its veils running a little ahead of its body), never a cut
 * edge; it is fullest a little behind it, and thins to a long trail. It absorbs per channel (more gently than the
 * Core's amber, so its depth stays honey-gold rather than orange) and gives back only its own colour, never more than
 * it absorbs: thin, nearly all of it, lit through; thick, less, deep as honey is; the dark inclusions almost nothing.
 *
 * It leaves the donor's root as the simulation sends it (gathering there over `gather` s). At the simulation's
 * arrival its front stays at the receiver's foot; what is behind draws together there and is taken over `absorb` s.
 * How much shows is the parcel's matter. Nothing here is read by the simulation, and nothing here says the receiver
 * has recovered (that is the receiver's own `receive` glow, from its real uptake).
 */
export const FLOW = {
  /** The stretch shown (m): behind the matter's front, and ahead of it. */
  back: 4.0,
  ahead: 1.2,
  rings: 96,
  across: 20,
  /** The band's half width and height (m) where it is relaxed, and how much the matter swells it (for `ref`, by the cube root). */
  wide: 0.11,
  wideSwell: 0.035,
  high: 0.022,
  highSwell: 0.03,
  /** Beyond its sides, the ground it lies in (m). */
  skirt: 0.12,
  /** How far its dome's base lies below the route's line (m); the route lies `lift` above the ground. */
  sink: 0.018,
  lift: 0.012,
  ref: 0.026,
  /** How fast the matter's pattern moves through it, faster than its front (m/s): its body a little slower, its veils faster. */
  flow: 0.2,
  gather: 2.2,
  absorb: 3.2,
  steps: 22,
  /**
   * Its absorption per channel, and its extinction per metre (by the mean). Gentler than the Core's [0.75, 1.5, 3.4],
   * which turned all its depth orange: this keeps honey-gold where it is thick.
   */
  absorption: [0.85, 1.35, 2.6],
  density: 22,
  tissue: 18,
  champagne: '#F1CB8A',
  honey: '#D99A3E',
  deep: '#A8581A',
  inclusion: '#5A3018',
  pearl: '#EEE8FA',
  lilac: '#C8B8E8',
  most: 6,
}

const seen = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace)
const f = (x) => x.toFixed(4)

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
    vec3 q = fract(x);
    q = q * q * (3.0 - 2.0 * q);
    return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), q.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), q.x), q.y),
               mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), q.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), q.x), q.y), q.z);
  }
`

const VERTEX = /* glsl */ `
  attribute float aS;    // along the route from its start (m): where on the ground this is
  attribute float aU;    // from the matter's front (m; ahead positive; drawn together at an arrival)
  attribute vec2 aCross; // across (m, toward its side) and up (m, from the route's line)
  attribute vec2 aSize;  // the band's half width and height here (m)
  attribute vec2 aDir;   // the route's way here (x, z)
  attribute vec4 aLook;  // seed, matter (its share of the reference), shown (fade and ends), drawn together (1 none)
  attribute float aSkirt; // 1 on the ground beside it
  varying float vSkirt;
  varying vec3 vN;
  varying vec3 vW;
  varying float vS;
  varying float vU;
  varying vec2 vCross;
  varying vec2 vSize;
  varying vec2 vDir;
  varying vec4 vLook;
  void main() {
    vN = normal;
    vW = position;
    vS = aS;
    vU = aU;
    vCross = aCross;
    vSize = aSize;
    vDir = aDir;
    vLook = aLook;
    vSkirt = aSkirt;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  ${NOISE}
  uniform float uTime;
  uniform vec3 uChampagne;
  uniform vec3 uHoney;
  uniform vec3 uDeep;
  uniform vec3 uInclusion;
  uniform vec3 uPearl;
  uniform vec3 uLilac;
  uniform vec3 uAbsorb;
  varying vec3 vN;
  varying vec3 vW;
  varying float vS;
  varying float vU;
  varying vec2 vCross;
  varying vec2 vSize;
  varying vec2 vDir;
  varying vec4 vLook;
  varying float vSkirt;

  // The tissue shown: faintly, a long way round the matter.
  float present(float u) {
    return u > 0.0 ? exp(-sq(u / 0.9)) : 0.3 + 0.7 * exp(-sq(u / 1.6));
  }
  // How stretched it is: where the matter is.
  float stretched(float u) {
    return u > 0.0 ? exp(-sq(u / 0.3)) : exp(-sq(u / 0.9));
  }
  // The matter along it: a ragged leading edge, fullest a little behind it, thinning to a long trail.
  float along(float u) {
    float lead = smoothstep(0.22, -0.1, u);
    float d = min(u + 0.3, 0.0);
    return lead * (0.72 * exp(-sq(d / 0.6)) + 0.28 * exp(-sq(d / 1.9)));
  }

  void main() {
    // Beside it, on the ground: a little shade where the tissue lies in it, and a little of the matter's warmth.
    if (vSkirt > 0.5) {
      float e = clamp((abs(vCross.x) - vSize.x) / ${f(FLOW.skirt)}, 0.0, 1.0);
      float warm = along(vU) * min(vLook.y, 1.2) * sq(1.0 - e) * 0.07;
      float shade = present(vU) * sq(1.0 - clamp(e * 3.0, 0.0, 1.0)) * 0.1;
      vec3 col = uHoney * warm + uLilac * 0.35 * shade;
      gl_FragColor = vec4(col * vLook.z, (warm * 0.5 + shade) * vLook.z);
      return;
    }
    vec3 N = normalize(vN);
    vec3 toEye = normalize(cameraPosition - vW);
    float facing = dot(N, toEye);
    // (Its skin toward the eye only: the volume behind is reckoned from there.)
    if (facing <= 0.0) discard;
    float seed = vLook.x;
    float matter = vLook.y;
    float shown = vLook.z;
    float squeeze = vLook.w;
    float W = vSize.x;
    float H = vSize.y;
    float sink = ${f(FLOW.sink)};

    // The route's frame here, and the eye's ray in it.
    vec3 T = normalize(vec3(vDir.x, 0.0, vDir.y));
    vec3 S = vec3(T.z, 0.0, -T.x);
    vec3 ray = -toEye;
    float da = dot(ray, T);
    float dw = dot(ray, S);
    float dh = ray.y;
    float w0 = vCross.x;
    float h0 = vCross.y;

    // Where the ray leaves the band: its dome (an ellipse across, centred \`sink\` below the line), or the ground.
    float y0 = h0 + sink;
    float qa = (dw * dw) / (W * W) + (dh * dh) / (H * H);
    float qb = 2.0 * (w0 * dw / (W * W) + y0 * dh / (H * H));
    float qc = (w0 * w0) / (W * W) + (y0 * y0) / (H * H) - 1.0;
    float disc = qb * qb - 4.0 * qa * qc;
    float tEnd = disc > 0.0 ? (-qb + sqrt(disc)) / (2.0 * qa) : 0.0;
    if (dh < 0.0) tEnd = min(tEnd, (h0 + ${f(FLOW.lift)}) / -dh);
    tEnd = clamp(tEnd, 0.0, 0.6);

    // (Drawn together at an arrival, its body comes closer to the foot, but its pattern keeps its own scale.)
    float uRaw = vU < 0.0 ? vU * squeeze : vU;
    float l1 = H * (0.66 + 0.16 * (vnoise(vec3(vS * 2.4, w0 * 6.0, 1.3)) - 0.5)) - sink;
    float clump = 0.45 + 0.9 * vnoise(vec3((uRaw - uTime * ${f(FLOW.flow)}) * 1.1, seed * 5.0, 0.5));
    float near = 1.0 - smoothstep(1.2, 2.4, length(cameraPosition - vW));
    float k = (uAbsorb.x + uAbsorb.y + uAbsorb.z) / 3.0 * ${f(FLOW.density)};

    float jitter = h3(vec3(gl_FragCoord.xy, seed * 31.0));
    const int STEPS = ${FLOW.steps};
    float ds = tEnd / float(STEPS);
    vec3 Tr = vec3(1.0);
    vec3 C = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      float t = (float(i) + jitter) * ds;
      float h = h0 + dh * t;
      float w = w0 + dw * t;
      float u = vU + da * t / squeeze;
      float ur = uRaw + da * t;
      float hb = clamp((h + sink) / H, 0.0, 1.0);
      // The tissue: one clear inner membrane, seen where the eye looks along it.
      float tis = present(u) * 0.22 * exp(-sq((h - l1) / (0.06 * H))) * ${f(FLOW.tissue)};
      vec3 sig = vec3(tis);
      vec3 em = mix(uLilac, uPearl, 0.4) * tis * 0.8;
      // The matter: its leading edge ragged (broad fingers that run ahead and fall back), its veils running a little
      // ahead of its body, so its front is layered and uneven, never a cut edge; its stream wandering a little.
      float fingers = 0.3 * (vnoise(vec3(w * 7.0, ur * 1.2 - uTime * 0.2, seed * 4.0)) - 0.5);
      float env = along(u + fingers) * matter;
      float envV = along(u - 0.12 + 1.3 * fingers) * matter;
      float wc = 0.45 * W * (vnoise(vec3((ur - uTime * ${f(FLOW.flow)}) * 0.8, seed * 3.0, 4.0)) - 0.5);
      float lat = exp(-sq((w - wc) / (0.72 * W)));
      if (max(env, envV) * lat > 0.004) {
        float baseW = smoothstep(-0.05, 0.12, hb) * (1.0 - smoothstep(0.42, 0.62, hb));
        float veilW = smoothstep(0.3, 0.46, hb) * (1.0 - smoothstep(0.72, 0.9, hb));
        // Below, its body: slower, honey-gold in tones that run along the flow, with dark flow lines and inclusions.
        float fb = ur - uTime * ${f(FLOW.flow * 0.85)};
        vec3 qb3 = vec3(fb * 3.2, w * 11.0, hb * 1.5 + uTime * 0.07) + seed * vec3(3.1, 7.3, 1.7);
        vec2 wb = vec2(vnoise(qb3 * 0.6 + 1.3), vnoise(qb3 * 0.6 + 8.1)) - 0.5;
        float nb = vnoise(qb3 + vec3(2.4 * wb.x, 2.0 * wb.y, 0.0));
        float tone = vnoise(vec3(fb * 1.4 + 2.0 * wb.y, w * 6.5 + 1.5 * wb.x, seed * 2.0 + 0.3));
        float rb = env * lat * baseW * clump * (0.2 + 1.3 * smoothstep(0.3, 0.75, nb)) * (0.5 + 1.0 * tone);
        float vein = pow(1.0 - abs(2.0 * vnoise(qb3 * 1.7 + 5.0) - 1.0), 14.0) * 0.12;
        vec3 ip = vec3(fb * 45.0, w * 45.0, hb * 6.0) + seed * 13.0;
        vec3 ic = fract(ip) - 0.5;
        float incl = step(0.991, h3(floor(ip))) * exp(-dot(ic, ic) * 14.0);
        float dark = (vein + 1.6 * incl) * baseW * env * lat;
        // Above, its veils: faster, champagne, fine strands drawn out along the way.
        float fv = ur - uTime * ${f(FLOW.flow * 1.3)};
        vec3 qv = vec3(fv * 7.0, w * 24.0, hb * 2.5 + uTime * 0.15) + seed * vec3(5.3, 2.9, 8.1);
        float nv = vnoise(qv + vec3(2.6 * wb.x, 2.2 * wb.y, 0.0));
        float strand = pow(1.0 - abs(2.0 * nv - 1.0), 8.0);
        float rv = envV * lat * veilW * (0.08 + 1.2 * strand) * (0.6 + 0.6 * nb);
        vec3 cb = mix(uChampagne, uHoney, smoothstep(0.38, 0.6, tone));
        cb = mix(cb, uDeep, smoothstep(0.68, 0.86, tone));
        vec3 cv = mix(uChampagne, uPearl, 0.25);
        // It absorbs as amber does and gives back its own colour: thin, nearly all of it (lit through, champagne);
        // thick, less (deep, as honey is); its inclusions almost nothing.
        float albedo = mix(1.0, 0.62, smoothstep(0.6, 1.6, rb));
        sig += uAbsorb * (rb + 0.5 * rv) * ${f(FLOW.density)} + vec3(dark * ${f(FLOW.density * 2.5)});
        em += (cb * rb * albedo + cv * rv * 0.8) * k + uInclusion * dark * ${f(FLOW.density * 2.5 * 0.15)};
        // Fine grains in its veils, seen close.
        if (near > 0.0) {
          vec3 gp = vec3(fv * 90.0, w * 90.0, hb * 4.0) + seed * 17.0;
          vec3 gc = fract(gp) - 0.5;
          float g = step(0.988, h3(floor(gp))) * exp(-dot(gc, gc) * 30.0);
          em += mix(uChampagne, uPearl, 0.5) * g * near * envV * lat * veilW * 2.0 * ${f(FLOW.density)};
        }
      }
      C += Tr * em * ds;
      Tr *= exp(-sig * ds);
      if (max(Tr.x, max(Tr.y, Tr.z)) < 0.02) break;
    }
    float aVol = 1.0 - (Tr.x + Tr.y + Tr.z) / 3.0;

    // Its skin: clear; a thin rim where the eye looks along it, the sky's light in a few streaks on its folds (deeper
    // and brighter where the matter stretches it), thinning into the ground at its sides.
    float st = stretched(vU);
    float pr = present(vU);
    float fz = vnoise(vec3(vS * 6.0, w0 * 18.0, 3.3));
    float fa = vnoise(vec3(vS * 6.0 + 0.5, w0 * 18.0, 3.3));
    float fw = vnoise(vec3(vS * 6.0, w0 * 18.0 + 0.5, 3.3));
    vec3 Nf = normalize(N + (0.5 + 1.4 * st) * ((fa - fz) * T + (fw - fz) * S));
    float graze = 1.0 - max(0.0, dot(Nf, toEye));
    float base = smoothstep(-sink, 0.3 * H, h0);
    float skinA = pr * (0.012 + 0.2 * pow(graze, 3.0)) * base;
    float rim = smoothstep(0.86, 0.98, graze) * 0.28 * pr * base;
    vec3 L = normalize(vec3(0.35, 1.0, 0.25));
    float spec = pow(max(0.0, dot(Nf, normalize(L + toEye))), 90.0) * (0.04 + 0.22 * st) * pr * base;
    vec3 col = mix(uPearl, uLilac, 0.4) * (skinA + rim) + mix(uPearl, uChampagne, 0.5 * st) * spec + (1.0 - skinA - rim) * C;
    float a = skinA + rim + (1.0 - skinA - rim) * aVol;
    gl_FragColor = vec4(col * shown, clamp(a, 0.0, 1.0) * shown);
  }
`

/** Where along a parcel's route (m) a point lies: its place, and the route's way there (level). */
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
  dir[2] = b[2] - a[2]
  const l = Math.hypot(dir[0], dir[2]) || 1
  dir[0] /= l
  dir[1] = 0
  dir[2] /= l
}

export default function SupportAmberFlow({ support, rules = FLOW }) {
  const A = rules
  const camera = useThree((s) => s.camera)
  const parts = useMemo(() => {
    const R = A.rings
    const M = A.across
    // Each ring: its dome across (M + 1), then the ground beside it, two on each side.
    const K = M + 5
    const V = A.most * R * K
    const geo = new THREE.BufferGeometry()
    const attr = (k, n) => {
      const a = new THREE.BufferAttribute(new Float32Array(V * n), n)
      a.setUsage(THREE.DynamicDrawUsage)
      geo.setAttribute(k, a)
    }
    attr('position', 3)
    attr('normal', 3)
    attr('aS', 1)
    attr('aU', 1)
    attr('aCross', 2)
    attr('aSize', 2)
    attr('aDir', 2)
    attr('aLook', 4)
    attr('aSkirt', 1)
    const index = []
    const quad = (a, b) => index.push(a, a + K, b, b, a + K, b + K)
    for (let v = 0; v < A.most; v++) {
      const base = v * R * K
      for (let i = 0; i < R - 1; i++) {
        const a = base + i * K
        for (let j = 0; j < M; j++) quad(a + j, a + j + 1)
        quad(a + M + 1, a + M + 2)
        quad(a + M + 3, a + M + 4)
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
        uHoney: { value: seen(A.honey) },
        uDeep: { value: seen(A.deep) },
        uInclusion: { value: seen(A.inclusion) },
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
    // Each moving parcel's route, kept so its last stretch can still be drawn as it arrives.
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
    const fr = S.frac ?? 1
    const now = (S.n ?? 0) + fr
    const { mesh, routes } = parts
    mesh.material.uniforms.uTime.value = state.clock.elapsedTime
    const R = A.rings
    const M = A.across
    const at = mesh.geometry.attributes
    const P = at.position.array
    const Nn = at.normal.array
    const AS = at.aS.array
    const AU = at.aU.array
    const CR = at.aCross.array
    const SZ = at.aSize.array
    const DR = at.aDir.array
    const LK = at.aLook.array
    const SK = at.aSkirt.array
    const K = M + 5
    // The transfers to draw: moving parcels, and those arrived within `absorb` s; nearest the eye first.
    const list = []
    const kept = new Set()
    for (const q of S.parcels) {
      if (q.state !== 'moving') continue
      let route = routes.get(q.id)
      if (!route) {
        route = { segs: q.segs, total: q.segs.reduce((s, g) => s + g.part.len, 0) }
        routes.set(q.id, route)
      }
      kept.add(q.id)
      let done = 0
      for (let i = 0; i < q.seg; i++) done += q.segs[i].part.len
      const g = done + q.s + (fr - 1) * S.S.speed * 0.1
      const age = (now - q.born) * 0.1
      list.push({ route, g, matter: q.amount, seed: (q.id * 0.6180339) % 1, gathered: smooth(clamp01(age / A.gather)), drained: 0, at: q.p })
    }
    for (let i = S.arrivals.length - 1; i >= 0; i--) {
      const a = S.arrivals[i]
      const age = (now - a.n) * 0.1
      if (age > A.absorb) break
      const route = routes.get(a.id)
      if (!route || age < 0) continue
      kept.add(a.id)
      // Its front has reached the receiver's foot and stays there: what is behind it draws together there, and is taken.
      list.push({ route, g: route.total, matter: a.amount, seed: (a.id * 0.6180339) % 1, gathered: 1, drained: age / A.absorb, at: [a.at[0], 0, a.at[1]] })
    }
    if (routes.size > 64) for (const id of [...routes.keys()]) if (!kept.has(id)) routes.delete(id)
    const cam = camera.position
    list.sort((p, q) => Math.hypot(p.at[0] - cam.x, p.at[2] - cam.z) - Math.hypot(q.at[0] - cam.x, q.at[2] - cam.z))
    const n = Math.min(list.length, A.most)
    const c = [0, 0, 0]
    const d = [0, 0, 0]
    for (let v = 0; v < n; v++) {
      const T = list[v]
      const g0 = Math.max(0, T.g - A.back)
      const g1 = Math.min(T.route.total, T.g + A.ahead)
      const pool = smooth(clamp01(T.drained / 0.45))
      const taken = smooth(clamp01((T.drained - 0.3) / 0.7))
      const squeeze = 1 - 0.75 * pool
      const swell = Math.cbrt(T.matter / A.ref) * T.gathered * (1 + 0.4 * pool) * (1 - 0.8 * taken)
      const share = Math.min(1.6, T.matter / A.ref) * T.gathered * (1 + 0.6 * pool) * (1 - taken)
      const fade = 1 - smooth(clamp01((T.drained - 0.6) / 0.4))
      const startEnd = g0 <= 1e-6
      const footEnd = g1 >= T.route.total - 1e-6
      for (let i = 0; i < R; i++) {
        const k = i / (R - 1)
        const gi = g0 + (g1 - g0) * k
        const uu = gi - T.g
        const us = uu < 0 ? uu / squeeze : uu
        routeAt(S, T.route, gi, c, d)
        // Fuller where the matter is (most just behind its front), relaxing behind it; never quite even, in places that
        // stay where they are; at an arrival, spreading round the receiver's foot.
        // (A gentle, broad swell, more in thickness than in width: its outline on the ground stays nearly where it is.)
        const bump = us > 0 ? Math.exp(-((us / 0.3) ** 2)) : Math.exp(-((us / 0.8) ** 2))
        let W = (A.wide + A.wideSwell * swell * bump) * (0.85 + 0.3 * wobble(gi * 1.3))
        const H = (A.high + A.highSwell * swell * bump) * (0.85 + 0.3 * wobble(gi * 2.1 + 7))
        if (footEnd && T.drained > 0) W *= 1 + 0.3 * pool * smooth(clamp01(1 - (g1 - gi) / 0.6))
        // Its ends fade: shortly where it meets a resident's foot, over longer where it only stops being shown.
        const edge = Math.min(1, (gi - g0) / (startEnd ? 0.05 : 0.5), (g1 - gi) / (footEnd ? 0.05 : 0.5))
        const sx = d[2]
        const sz = -d[0]
        for (let j = 0; j <= M; j++) {
          // Across: a flattened dome from side to side, its base `sink` below the route's line.
          const th = (j / M) * Math.PI
          const ca = Math.cos(th)
          const sa = Math.sin(th)
          const w = W * ca
          const h = H * sa - A.sink
          let nx = sx * (ca / W)
          let ny = sa / H
          let nz = sz * (ca / W)
          const nl = Math.hypot(nx, ny, nz) || 1
          nx /= nl
          ny /= nl
          nz /= nl
          const vi = (v * R + i) * K + j
          P[3 * vi] = c[0] + sx * w
          P[3 * vi + 1] = c[1] + h
          P[3 * vi + 2] = c[2] + sz * w
          Nn[3 * vi] = nx
          Nn[3 * vi + 1] = ny
          Nn[3 * vi + 2] = nz
          AS[vi] = gi
          AU[vi] = us
          CR[2 * vi] = w
          CR[2 * vi + 1] = h
          SZ[2 * vi] = W
          SZ[2 * vi + 1] = H
          DR[2 * vi] = d[0]
          DR[2 * vi + 1] = d[2]
          LK[4 * vi] = T.seed
          LK[4 * vi + 1] = share
          LK[4 * vi + 2] = fade * Math.max(0, edge)
          LK[4 * vi + 3] = squeeze
          SK[vi] = 0
        }
        // The ground beside it: flat, just above the ground, from its sides outward.
        const ws = [-(W + A.skirt), -W, W, W + A.skirt]
        for (let j = 0; j < 4; j++) {
          const vi = (v * R + i) * K + M + 1 + j
          const w = ws[j]
          const h = A.lift * -0.35
          P[3 * vi] = c[0] + sx * w
          P[3 * vi + 1] = c[1] + h
          P[3 * vi + 2] = c[2] + sz * w
          Nn[3 * vi] = 0
          Nn[3 * vi + 1] = 1
          Nn[3 * vi + 2] = 0
          AS[vi] = gi
          AU[vi] = us
          CR[2 * vi] = w
          CR[2 * vi + 1] = h
          SZ[2 * vi] = W
          SZ[2 * vi + 1] = H
          DR[2 * vi] = d[0]
          DR[2 * vi + 1] = d[2]
          LK[4 * vi] = T.seed
          LK[4 * vi + 1] = share
          LK[4 * vi + 2] = fade * Math.max(0, edge)
          LK[4 * vi + 3] = squeeze
          SK[vi] = 1
        }
      }
    }
    mesh.geometry.setDrawRange(0, n * (R - 1) * (M + 2) * 6)
    for (const k of ['position', 'normal', 'aS', 'aU', 'aCross', 'aSize', 'aDir', 'aLook', 'aSkirt']) at[k].needsUpdate = true
  })

  return <primitive object={parts.mesh} />
}

/** A smooth, uneven value along a route (0..1), the same wherever on the ground it is read. */
function wobble(x) {
  const i = Math.floor(x)
  const t = smooth(x - i)
  const h = (k) => {
    const s = Math.sin(k * 127.1 + 311.7) * 43758.5453
    return s - Math.floor(s)
  }
  return h(i) * (1 - t) + h(i + 1) * t
}

function clamp01(x) {
  return Math.min(1, Math.max(0, x))
}

function smooth(x) {
  return x * x * (3 - 2 * x)
}
