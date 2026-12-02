import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Study 45e (`look: 'infused'`, M5B5; docs/45-demand-supply-recovery.md §11): B as amber-rich matter flowing within
 * the ground's own tissue (docs/references/M5-transmission/M5B4_ Matter Through Tissue.png).
 *
 * During a transfer, and only around its matter, the ground's tissue along the real route (lib/support.js: the
 * donor's root, the strands, the receiver's root) shows as a broad, low band half sunk in the ground: a flattened
 * dome across, wider and fuller where the matter is, relaxing behind it, thinning into the ground at its sides. Its
 * unevenness, its fibres and the two inner layers that fold through it belong to where they lie on the route, so the
 * tissue stays where it is; only how much of it shows follows the matter, a little ahead and fading over metres
 * behind (the tissue still a little roused where the matter has been). The whole route never shows at once.
 *
 * The band is drawn as a volume. Each fragment of its skin marches the eye's ray through it, in the route's frame
 * there, to where the ray leaves it or meets the ground. In it:
 *   - the tissue: a faint body, a little milky round the matter, and two thin inner layers, lilac and pearl, brighter
 *     where the eye looks along them. Its skin is folded a little, so the sky's light lies on it in streaks;
 *   - the matter, wandering a little across the band's lower middle: densest at its front, an uneven body behind it and
 *     a long thin trail. It is an amber haze in uneven patches with fine strands through it (ridges of warped noise,
 *     drawn out along the way and curling), moving through the band a little faster than its front and slowly
 *     changing, with fine grains in it seen close;
 *   - light: the matter absorbs as the Core's amber does, per channel, so where the eye looks through more of it it
 *     is deeper. It gives back its own colour, amber deepening to honey where there is most, its strands' cores lit
 *     through gold, never more than it absorbs: substance, not light.
 * Beside it, the ground takes a little of the matter's warmth round it, and a little shade where the tissue lies in it.
 *
 * It leaves the donor's root as the simulation sends it (gathering there over `gather` s). At the simulation's
 * arrival its front stays at the receiver's foot; what is behind draws together there, the band widening a little
 * round the foot, and is taken over `absorb` s. How much shows is the parcel's matter. Nothing here is read by the simulation,
 * and nothing here says the receiver has recovered: that stays the receiver's own (LifecycleLayer `receive`).
 */
export const INFUSION = {
  /** The stretch shown (m): behind the matter's front, and ahead of it. */
  back: 3.0,
  ahead: 0.45,
  rings: 72,
  across: 20,
  /** The band's half width and height (m) where it is relaxed, and how much the matter swells it (for `ref`, by the cube root). */
  wide: 0.065,
  wideSwell: 0.1,
  high: 0.024,
  highSwell: 0.05,
  /** Beyond its sides, the ground it lies in: how far its warmth reaches round the matter (m). */
  skirt: 0.14,
  /** How far its dome's base lies below the route's line (m); the route lies `lift` above the ground. */
  sink: 0.018,
  lift: 0.012,
  ref: 0.026,
  /** The matter along it (m, e-folding): its front, its body, its trail. */
  head: 0.11,
  body: 0.75,
  trail: 2.0,
  /** How fast its marbling moves through the band, faster than its front (m/s). */
  flow: 0.22,
  gather: 2.2,
  absorb: 3.2,
  steps: 22,
  /** The Core's mass amber (per channel), and the matter's extinction per metre at its densest (by the mean). */
  absorption: [0.75, 1.5, 3.4],
  density: 18,
  tissue: 30,
  pale: '#F6E3B8',
  gold: '#ECAA4A',
  amber: '#DB8A35',
  honey: '#A9521A',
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
  attribute vec4 aLook;  // seed, matter (its share of \`ref\`), shown (fade and ends), drawn together (1 none)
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
  uniform vec3 uPale;
  uniform vec3 uGold;
  uniform vec3 uAmber;
  uniform vec3 uHoney;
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

  // How roused the tissue is: a little ahead of the matter, most where it is, fading over metres behind.
  float roused(float u) {
    return u > 0.0 ? exp(-sq(u / 0.3)) : 0.75 * exp(-sq(u / 0.9)) + 0.15 * exp(-sq(u / 2.2)) + 0.1;
  }
  // The matter along the band: a clear front, its body, a long thin trail.
  float along(float u) {
    return u > 0.0 ? exp(-sq(u / ${f(INFUSION.head)}))
                   : 0.8 * exp(-sq(u / ${f(INFUSION.body)})) + 0.2 * exp(-sq(u / ${f(INFUSION.trail)}));
  }
  // Amber, deepening to honey where there is most of it; the cores of its strands lit through, gold.
  vec3 matterColour(float r, float core) {
    vec3 c = mix(uAmber, uHoney, 0.55 * smoothstep(0.9, 2.0, r));
    return mix(c, uGold, 0.65 * core);
  }

  void main() {
    // Beside it, on the ground: a little of the matter's warmth round it, and of the tissue's lilac, fading outward.
    if (vSkirt > 0.5) {
      float e = clamp((abs(vCross.x) - vSize.x) / ${f(INFUSION.skirt)}, 0.0, 1.0);
      float k = sq(1.0 - e);
      float warm = along(vU) * min(vLook.y, 1.2) * k * 0.16;
      // (and, close to it, the ground a little shaded where the tissue lies in it)
      float shade = roused(vU) * sq(1.0 - clamp(e * 3.0, 0.0, 1.0)) * 0.12;
      vec3 col = uGold * warm + uLilac * 0.35 * shade;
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
    float sink = ${f(INFUSION.sink)};

    // The route's frame here: along, across, up; and the eye's ray in it.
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
    if (dh < 0.0) tEnd = min(tEnd, (h0 + ${f(INFUSION.lift)}) / -dh);
    tEnd = clamp(tEnd, 0.0, 0.6);

    // Its inner layers, where they lie here (they belong to the ground, as its fibres do).
    float l1 = H * (0.74 + 0.18 * (vnoise(vec3(vS * 2.4, w0 * 6.0, 1.3)) - 0.5)) - sink;
    float l2 = H * (0.4 + 0.22 * (vnoise(vec3(vS * 1.6 + 4.0, w0 * 4.5, 2.7)) - 0.5)) - sink;
    // (Drawn together at an arrival, its body comes closer to the foot, but its marbling keeps its own scale.)
    float uRaw = vU < 0.0 ? vU * squeeze : vU;
    float clump = 0.25 + 1.2 * vnoise(vec3((uRaw - uTime * ${f(INFUSION.flow)}) * 1.3, seed * 5.0, 0.5));
    float near = 1.0 - smoothstep(1.2, 2.6, length(cameraPosition - vW));

    float jitter = h3(vec3(gl_FragCoord.xy, seed * 31.0));
    const int STEPS = ${INFUSION.steps};
    float ds = tEnd / float(STEPS);
    vec3 Tr = vec3(1.0);
    vec3 C = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      float t = (float(i) + jitter) * ds;
      float h = h0 + dh * t;
      float w = w0 + dw * t;
      float u = vU + da * t / squeeze;
      float ur = uRaw + da * t;
      float s = vS + da * t;
      float act = roused(u);
      // The tissue: a faint body, and its two thin layers.
      float lay = 0.55 * exp(-sq((h - l1) / (0.07 * H))) + 0.4 * exp(-sq((h - l2) / (0.1 * H)));
      // (Most roused round the matter, where it is fuller and a little milky; only faintly behind.)
      float tis = act * (0.03 + 0.06 * act + lay) * ${f(INFUSION.tissue)};
      // The matter: in the band's lower middle, under its layers.
      float env = along(u) * matter;
      // (Its stream wanders a little across the band as it goes.)
      float wc = 0.5 * W * (vnoise(vec3((ur - uTime * ${f(INFUSION.flow)}) * 0.9, seed * 3.0, 4.0)) - 0.5);
      float prof = exp(-sq((w - wc) / (0.62 * W))) * smoothstep(-sink - 0.1 * H, 0.2 * H - sink, h) * (1.0 - smoothstep(0.45 * H, 0.85 * H, h + sink));
      float r = 0.0;
      float core = 0.0;
      if (env * prof > 0.004) {
        float fu = ur - uTime * ${f(INFUSION.flow)};
        // (Its marbling runs through the band's depth, slowly turning, so seen from above it keeps its strands and gaps.)
        vec3 q = vec3(fu * 6.0, w * 26.0, (h + sink) * 6.0 + uTime * 0.15) + seed * vec3(3.1, 7.3, 1.7);
        vec2 wq = vec2(vnoise(q * 0.5 + 1.3), vnoise(q * 0.5 + 8.1)) - 0.5;
        vec3 qq = q + vec3(3.0 * wq.x, 2.6 * wq.y, 0.0);
        // An amber haze in uneven patches, and through it fine strands, drawn out along the way and curling: where the
        // warped noise crosses its middle (a ridge), thin and dense, lit gold.
        float n1 = vnoise(qq);
        float ridge = 1.0 - abs(2.0 * n1 - 1.0);
        float fil = pow(ridge, 7.0);
        float haze = smoothstep(0.32, 0.75, vnoise(qq * 0.45 + 3.7));
        core = fil;
        r = env * prof * clump * (0.05 + 0.85 * haze + 1.5 * fil);
        // Fine grains in it, seen close.
        if (near > 0.0) {
          vec3 gp = vec3(fu * 90.0, w * 90.0, (h + sink) * 90.0) + seed * 17.0;
          vec3 gc = fract(gp) - 0.5;
          float g = step(0.986, h3(floor(gp))) * exp(-dot(gc, gc) * 30.0);
          C += Tr * mix(uGold, uPale, 0.5) * g * near * env * prof * 2.6 * ${f(INFUSION.density)} * ds;
        }
      }
      // Light: the matter absorbs as amber does and gives back its own colour; the tissue scatters pearl and lilac.
      vec3 sigma = uAbsorb * r * ${f(INFUSION.density)} + vec3(tis);
      float sm = (uAbsorb.x + uAbsorb.y + uAbsorb.z) / 3.0 * r * ${f(INFUSION.density)};
      vec3 tisCol = mix(uLilac, uPearl, 0.25 + 0.3 * (h + sink) / H);
      C += Tr * (matterColour(r, core) * sm * (1.0 + 0.3 * core) + tisCol * tis * 0.85) * ds;
      Tr *= exp(-sigma * ds);
      if (max(Tr.x, max(Tr.y, Tr.z)) < 0.02) break;
    }
    float aVol = 1.0 - (Tr.x + Tr.y + Tr.z) / 3.0;

    // Its skin: brighter where the eye looks along it, with fibres along the way; thinning into the ground at its sides.
    // (Its surface is folded a little, in folds that stay where they are, so the sky's light lies on it in streaks.)
    float fz = vnoise(vec3(vS * 6.0, w0 * 18.0, 3.3));
    float fa = vnoise(vec3(vS * 6.0 + 0.5, w0 * 18.0, 3.3));
    float fw = vnoise(vec3(vS * 6.0, w0 * 18.0 + 0.5, 3.3));
    vec3 Nf = normalize(N + 1.1 * ((fa - fz) * T + (fw - fz) * S));
    float graze = 1.0 - max(0.0, dot(Nf, toEye));
    float act0 = roused(vU);
    float fib = 0.7 + 0.45 * vnoise(vec3(vS * 3.0, w0 * 22.0, 2.0));
    float base = smoothstep(-sink, 0.3 * H, h0);
    float skinA = act0 * (0.05 + 0.6 * pow(graze, 2.2)) * fib * base;
    vec3 skin = mix(uPearl, uLilac, 0.35) * (0.9 + 0.2 * graze);
    vec3 L = normalize(vec3(0.35, 1.0, 0.25));
    float sheen = pow(max(0.0, dot(Nf, normalize(L + toEye))), 30.0) * 0.3 * act0 * base;
    vec3 col = skin * skinA + mix(uPearl, uLilac, 0.3) * sheen + (1.0 - skinA) * C;
    float a = skinA + (1.0 - skinA) * aVol;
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

export default function SupportInfusion({ support, rules = INFUSION }) {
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
        uPale: { value: seen(A.pale) },
        uGold: { value: seen(A.gold) },
        uAmber: { value: seen(A.amber) },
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
        const bump = us > 0 ? Math.exp(-((us / 0.16) ** 2)) : Math.exp(-((us / 0.55) ** 2))
        let W = (A.wide + A.wideSwell * swell * bump) * (0.8 + 0.4 * wobble(gi * 1.7))
        const H = (A.high + A.highSwell * swell * bump) * (0.85 + 0.3 * wobble(gi * 2.3 + 7))
        if (footEnd && T.drained > 0) W *= 1 + 0.3 * pool * smooth(clamp01(1 - (g1 - gi) / 0.6))
        // Its ends fade: shortly where it meets a resident's foot, over longer where it only stops being shown.
        const edge = Math.min(1, (gi - g0) / (startEnd ? 0.05 : 0.25), (g1 - gi) / (footEnd ? 0.05 : 0.25))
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
