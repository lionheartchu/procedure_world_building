import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Study 45b (`look: 'amber'`, M5B2; docs/45-demand-supply-recovery.md §7): the matter B moves, drawn as matter.
 *
 * Each parcel the simulation moves through the ground's tissue (lib/support.js) is a small, irregular lump of
 * amber-like matter: a thin lavender skin, and within it a honey body whose colour deepens with the thickness the
 * eye looks through (the mature Core's own champagne, honey and absorption, coreGrownMaterial.js), held fragments
 * in it, dark flecks and bright glints at several depths, and a clear highlight. It is not a small Core: one soft
 * mass, not layers, and it changes as it goes.
 *
 *   - gathering  when the simulation sends it, it gathers at the donor's root from a loose, uneven mass into
 *                one body (`gather` s)
 *   - travelling it lies half in the ground's tissue, which rises into a translucent cradle around it, warmed by
 *                what it holds; it is squeezed along the way the tissue takes it, longer and narrower, then fuller,
 *                and the tissue's ripples run back along it
 *   - arriving   at the simulation's arrival, at the receiver's foot, it settles into the ground and spreads, its
 *                warmth seeping into the tissue there, over `absorb` s (about as long as a dormant receiver takes to
 *                take up a gift of this size)
 *
 * Its size is its matter: volume as the parcel's amount (`size`, radius at `ref`). Nothing here is read by the
 * simulation, and nothing is drawn that it did not send.
 */
export const AMBER = {
  /** Radius (m) of a parcel of `ref` matter; others by the cube root of their matter, at least `least`. */
  size: 0.12,
  ref: 0.026,
  least: 0.055,
  gather: 1.8,
  absorb: 3.2,
  /** Absorption per metre (linear rgb) through its body: the Core's mass amber, made denser for a small body. */
  absorption: [0.75, 1.5, 3.4],
  density: 2.4,
  /** A luminous middle honey, between the Core's champagne and honey; and the sky its gloss reflects. */
  mid: '#F2BE62',
  sky: '#BBAFDB',
  champagne: '#EFB75A',
  honey: '#D8741C',
  skin: '#CFC7F4',
  pearl: '#E3D6F7',
  /** The squeeze: how much longer it grows, and how often (Hz). */
  squeeze: [0.32, 0.55],
}

const MAX = 24
const seen = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace)

const NOISE = /* glsl */ `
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

/** The amber body. */
const BODY_VERTEX = /* glsl */ `
  ${NOISE}
  attribute vec3 iPos;
  attribute vec3 iDir;
  attribute vec4 iShape; // radius, squeeze (0..1 phase-weighted), lumpiness, sink (0..1)
  attribute vec4 iSeed;  // seed, time, fade, spread
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying vec3 vCenter;
  varying float vR;
  varying vec4 vSeed;
  void main() {
    vec3 t = normalize(vec3(iDir.x, 0.0, iDir.z) + vec3(1e-5, 0.0, 0.0));
    vec3 up = vec3(0.0, 1.0, 0.0);
    // (Right-handed, so its faces keep their winding: with cross(up, t) the frame was mirrored, and only its far
    // side was drawn, as a hollow crescent.)
    vec3 s = normalize(cross(t, up));
    vec3 q = normalize(position);
    float seed = iSeed.x;
    float time = iSeed.y;
    // Irregular, and slowly changing: two scales of lumps.
    float lump = (vnoise(q * 1.7 + seed + time * 0.25) - 0.5) * 0.55 + (vnoise(q * 3.6 - seed - time * 0.4) - 0.5) * 0.28;
    vec3 L = q * (1.0 + iShape.z * lump);
    // Fuller toward its front.
    L.x *= 1.0 + 0.12 * L.x;
    // Squeezed along its way (volume kept), lying low in the tissue; settling, it flattens and spreads.
    float along = 1.0 + iShape.y;
    float across = inversesqrt(along);
    float sink = iShape.w;
    vec3 k = vec3(along * mix(1.0, iSeed.w, sink), mix(0.86, 0.18, sink), across * mix(1.0, iSeed.w, sink));
    vec3 Ls = L * k;
    vec3 w = iPos + (t * Ls.x + up * Ls.y + s * Ls.z) * iShape.x;
    vLocal = L;
    // (Its normal: the lumpy sphere's, near enough, through the same squeeze.)
    vec3 n = normalize(q / k);
    vNormalW = normalize(t * n.x + up * n.y + s * n.z);
    vWorld = w;
    vCenter = iPos;
    vR = iShape.x;
    vSeed = iSeed;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`

const BODY_FRAGMENT = /* glsl */ `
  ${NOISE}
  uniform vec3 uChampagne;
  uniform vec3 uHoney;
  uniform vec3 uMid;
  uniform vec3 uSky;
  uniform vec3 uSkin;
  uniform vec3 uAbsorb;
  uniform vec3 uLightDir;
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying vec3 vCenter;
  varying float vR;
  varying vec4 vSeed;
  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vWorld);
    float facing = clamp(dot(N, V), 0.0, 1.0);
    // How much of it the eye looks through here: none at its rim, all of it at its middle.
    float thick = 2.0 * vR * facing;
    vec3 T = exp(-uAbsorb * thick);
    float depth = facing;
    // Its honey: champagne where thin, a luminous middle honey, deep honey only at its heart.
    // (Seen from above, a low body is looked through at a slant: its depth there is more than its facing says.)
    float through = 1.0 - (T.g + T.b) * 0.5;
    through = max(through, 0.85 * sqrt(depth));
    vec3 body = mix(uChampagne, uMid, smoothstep(0.0, 0.35, through));
    body = mix(body, uHoney, smoothstep(0.45, 0.92, through) * 0.85);
    body *= 0.86 + 0.24 * depth;
    // Flow lines, as resin set in layers: soft bands of deeper and lighter honey through it.
    float band = 0.5 + 0.5 * sin((vLocal.y + 0.4 * vnoise(vLocal * 2.2 + vSeed.x * 3.0)) * 10.0);
    body = mix(body, uHoney * 0.9, 0.22 * band * depth);
    body = mix(body, uChampagne * 1.05, 0.16 * (1.0 - band) * (1.0 - depth));
    // What it holds: flecks and glints at three depths, drifting slowly within.
    float time = vSeed.y;
    float dark = 0.0;
    float glint = 0.0;
    for (int i = 1; i <= 3; i++) {
      float d = float(i) / 3.0;
      vec3 p = vLocal * (1.0 - 0.6 * d) + vec3(0.0, time * 0.05, 0.0) + vSeed.x;
      float w = (1.0 - 0.35 * d) * depth;
      dark += w * smoothstep(0.8, 0.84, vnoise(p * 9.0)) * smoothstep(0.5, 0.65, vnoise(p * 2.0 + 7.1));
      glint += w * smoothstep(0.91, 0.94, vnoise(p * 14.0 + 3.7));
    }
    // A fine crackle, as amber has.
    float crack = 1.0 - smoothstep(0.0, 0.018, abs(vnoise(vLocal * 3.4 + vSeed.x * 1.3) - 0.5));
    body = mix(body, uHoney * 0.5, clamp(0.55 * dark + 0.18 * crack * depth, 0.0, 0.6));
    body += vec3(1.0, 0.95, 0.84) * 0.6 * glint;
    // The light it holds: a soft glow toward its middle.
    body += uChampagne * 0.2 * exp(-dot(vLocal, vLocal) * 1.6) * depth;
    // Its skin: lavender at the rim, where the eye looks along it; glossy, giving back the pale sky above it.
    float rim = pow(1.0 - facing, 1.8);
    vec3 col = mix(body, uSkin, 0.72 * rim);
    vec3 R = reflect(-V, N);
    col += uSky * 0.3 * smoothstep(0.0, 0.8, R.y) * (0.06 + 0.94 * rim);
    // A clear highlight, and a soft sheen.
    vec3 H = normalize(uLightDir + V);
    float spec = pow(max(dot(N, H), 0.0), 90.0) * 0.85 + pow(max(dot(N, H), 0.0), 12.0) * 0.05;
    col += vec3(1.0, 0.97, 0.92) * spec;
    float fade = vSeed.z;
    float a = clamp(0.3 + 0.5 * depth + 0.22 * rim + spec, 0.0, 1.0) * fade;
    gl_FragColor = vec4(col * a, a);
  }
`

/** The tissue it lies in: a low, translucent cradle risen from the ground around it. */
const CRADLE_VERTEX = /* glsl */ `
  attribute vec3 iPos;
  attribute vec3 iDir;
  attribute vec4 iShape; // length, width, height, ripple phase
  attribute vec4 iLook;  // warmth, fade, seep (0..1), squeeze
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying vec4 vShape;
  varying vec4 vLook;
  void main() {
    vec3 t = normalize(vec3(iDir.x, 0.0, iDir.z) + vec3(1e-5, 0.0, 0.0));
    vec3 up = vec3(0.0, 1.0, 0.0);
    // (Right-handed, so its faces keep their winding: with cross(up, t) the frame was mirrored, and only its far
    // side was drawn, as a hollow crescent.)
    vec3 s = normalize(cross(t, up));
    vec3 q = normalize(position);
    // Narrower behind it, where the tissue has closed on what it passed on.
    float behind = smoothstep(0.1, -0.9, q.x);
    float squeeze = 1.0 - 0.28 * behind * (0.6 + 0.4 * iLook.w);
    vec3 L = vec3(q.x * iShape.x, q.y * iShape.z, q.z * iShape.y * squeeze);
    vec3 w = iPos + t * L.x + up * L.y + s * L.z;
    vLocal = q;
    vNormalW = normalize(t * q.x / iShape.x + up * q.y / iShape.z + s * q.z / iShape.y);
    vWorld = w;
    vShape = iShape;
    vLook = iLook;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`

const CRADLE_FRAGMENT = /* glsl */ `
  uniform vec3 uPearl;
  uniform vec3 uChampagne;
  uniform vec3 uHoney;
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying vec4 vShape;
  varying vec4 vLook;
  void main() {
    if (vLocal.y < -0.02) discard;
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vWorld);
    float facing = clamp(abs(dot(N, V)), 0.0, 1.0);
    float rim = pow(1.0 - facing, 2.0);
    // Ripples running back along it: the tissue gathering and letting go.
    float ripple = 0.5 + 0.5 * sin(vLocal.x * 9.0 + vShape.w);
    // Lit from within by the amber it holds, most at its crown.
    float crown = exp(-(vLocal.x * vLocal.x + vLocal.z * vLocal.z) * 2.2);
    float warm = vLook.x * crown;
    float seep = vLook.z;
    vec3 col = mix(uPearl, uChampagne, clamp(0.55 * warm + 0.6 * seep, 0.0, 1.0));
    col = mix(col, uHoney, 0.35 * seep * crown);
    float a = (0.05 + 0.5 * rim) * (0.7 + 0.45 * ripple) + 0.12 * warm + 0.4 * seep * crown;
    // Softly into the ground at its edge.
    a *= smoothstep(-0.02, 0.18, vLocal.y) * 0.6 + 0.4;
    a *= vLook.y;
    gl_FragColor = vec4(col * a, a);
  }
`

function instanced(base, attrs) {
  const geo = new THREE.InstancedBufferGeometry()
  geo.index = base.index
  geo.setAttribute('position', base.attributes.position)
  for (const [k, n] of attrs) {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n)
    a.setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute(k, a)
  }
  geo.instanceCount = 0
  return geo
}

function premultiplied(vertexShader, fragmentShader, uniforms) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  })
}

export default function SupportAmber({ support, rules = AMBER }) {
  const A = rules
  const parts = useMemo(() => {
    const ball = new THREE.IcosahedronGeometry(1, 4)
    const dome = new THREE.IcosahedronGeometry(1, 3)
    const body = new THREE.Mesh(
      instanced(ball, [['iPos', 3], ['iDir', 3], ['iShape', 4], ['iSeed', 4]]),
      premultiplied(BODY_VERTEX, BODY_FRAGMENT, {
        uChampagne: { value: seen(A.champagne) },
        uHoney: { value: seen(A.honey) },
        uMid: { value: seen(A.mid) },
        uSky: { value: seen(A.sky) },
        uSkin: { value: seen(A.skin) },
        uAbsorb: { value: new THREE.Vector3(...A.absorption).multiplyScalar(A.density) },
        uLightDir: { value: new THREE.Vector3(-0.45, 0.8, -0.4).normalize() },
      }),
    )
    const cradle = new THREE.Mesh(
      instanced(dome, [['iPos', 3], ['iDir', 3], ['iShape', 4], ['iLook', 4]]),
      premultiplied(CRADLE_VERTEX, CRADLE_FRAGMENT, {
        uPearl: { value: seen(A.pearl) },
        uChampagne: { value: seen(A.champagne) },
        uHoney: { value: seen(A.honey) },
      }),
    )
    cradle.material.side = THREE.DoubleSide
    for (const m of [body, cradle]) m.frustumCulled = false
    cradle.renderOrder = 2
    body.renderOrder = 3
    return { body, cradle, ball, dome, headings: new Map() }
  }, [A])
  useEffect(
    () => () => {
      for (const m of [parts.body, parts.cradle]) {
        m.geometry.dispose()
        m.material.dispose()
      }
      parts.ball.dispose()
      parts.dome.dispose()
    },
    [parts],
  )

  useFrame((state) => {
    const S = support
    const f = S.frac ?? 1
    const now = (S.n ?? 0) + f
    const time = state.clock.elapsedTime
    const { body, cradle, headings } = parts
    const bp = body.geometry.attributes
    const cp = cradle.geometry.attributes
    let k = 0
    const radiusOf = (m) => Math.max(A.least, A.size * Math.cbrt(m / A.ref))
    const put = (x, y, z, h, r, stage, gatherK, sinkK, seed, fade) => {
      // Squeezed in pulses along the way, a little out of step with its neighbours.
      const pulse = 0.5 + 0.5 * Math.sin(time * 6.2832 * A.squeeze[1] + seed * 5.0)
      const squeeze = stage === 'travel' ? A.squeeze[0] * pulse : 0.1 * pulse
      const lump = 0.75 - 0.33 * gatherK
      const g = gatherK
      bp.iPos.array.set([x, y + r * (0.62 - 0.8 * sinkK) * g, z], 3 * k)
      bp.iDir.array.set(h, 3 * k)
      bp.iShape.array.set([r * (0.35 + 0.65 * g), squeeze, lump, sinkK], 4 * k)
      bp.iSeed.array.set([seed, time + seed * 3.0, fade, 1.0 + 0.7 * sinkK], 4 * k)
      cp.iPos.array.set([x, y - 0.01, z], 3 * k)
      cp.iDir.array.set(h, 3 * k)
      const grow = g * (1 + 0.55 * sinkK)
      cp.iShape.array.set([r * 1.9 * grow * (1 + 0.15 * squeeze), r * 1.35 * grow, r * (0.42 - 0.28 * sinkK) * g + 0.01, -time * 4.0 + seed], 4 * k)
      cp.iLook.array.set([0.8 * g * (1 - sinkK), fade, sinkK, pulse], 4 * k)
      k++
    }
    // Moving: where the simulation has each parcel, between its last two steps.
    for (const q of S.parcels) {
      if (k >= MAX) break
      if (q.state !== 'moving') continue
      const x = q.was[0] + (q.p[0] - q.was[0]) * f
      const y = q.was[1] + (q.p[1] - q.was[1]) * f
      const z = q.was[2] + (q.p[2] - q.was[2]) * f
      const dx = q.p[0] - q.was[0]
      const dz = q.p[2] - q.was[2]
      const dl = Math.hypot(dx, dz)
      if (dl > 1e-6) headings.set(q.id, [dx / dl, 0, dz / dl])
      const h = headings.get(q.id) ?? [1, 0, 0]
      const age = (now - q.born) * 0.1
      const gatherK = smooth(Math.min(1, Math.max(0, age / A.gather)))
      put(x, S.groundAt(x, z), z, h, radiusOf(q.amount), 'travel', gatherK, 0, (q.id * 0.6180339) % 1, 1)
    }
    // Arrived: settling into the receiver's foot over `absorb` s.
    for (let i = S.arrivals.length - 1; i >= 0 && k < MAX; i--) {
      const a = S.arrivals[i]
      const age = (now - a.n) * 0.1
      if (age > A.absorb) break
      if (age < 0) continue
      const u = age / A.absorb
      const h = headings.get(a.id) ?? [1, 0, 0]
      put(a.at[0], S.groundAt(a.at[0], a.at[1]), a.at[1], h, radiusOf(a.amount), 'absorb', 1, smooth(Math.min(1, u * 1.4)), (a.id * 0.6180339) % 1, 1 - smooth(Math.max(0, (u - 0.35) / 0.65)))
    }
    if (headings.size > 256) for (const id of [...headings.keys()].slice(0, 128)) headings.delete(id)
    body.geometry.instanceCount = k
    cradle.geometry.instanceCount = k
    for (const name of ['iPos', 'iDir', 'iShape', 'iSeed']) bp[name].needsUpdate = true
    for (const name of ['iPos', 'iDir', 'iShape', 'iLook']) cp[name].needsUpdate = true
  })

  return (
    <>
      <primitive object={parts.cradle} />
      <primitive object={parts.body} />
    </>
  )
}

function smooth(x) {
  return x * x * (3 - 2 * x)
}
