import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Study 45c (`look: 'tissue'`, M5B3; docs/45-demand-supply-recovery.md §8): the matter B moves, held in the
 * ground's own tissue as it is carried. Not an object on a line: where a parcel is, the tissue rises into a
 * translucent swelling that holds it, carries it on, and closes behind it.
 *
 * Drawn as a volume, marched through a box around the swelling (above the ground only). Two densities:
 *   - the tissue: the swelling's skin (fibres running along its way), a little within, and a narrower swelling
 *                 behind it relaxing as it closes; it scatters a pale lilac light, more where the eye looks along
 *                 its skin, and is warmed by what it holds
 *   - the matter: three clots of amber-rich matter, denser and thinner within, holding dark flecks; it absorbs as
 *                 the mature Core's amber does (coreGrownMaterial.js) and gives its own light, champagne where thin
 *                 and honey where dense. The tissue's squeeze draws the clots together, and its release lets them
 *                 apart: one body, changing within
 *
 * It gathers at the donor's root when the simulation sends it (the swelling rising, the clots drawing together),
 * and at the simulation's arrival it opens at the receiver's foot: the swelling flattens and spreads, and the matter
 * comes apart and goes down into the ground. Its size is its matter (radius by the cube root of the amount). Nothing
 * here is read by the simulation, and nothing is drawn that it did not send.
 */
export const TISSUE = {
  /** Radius (m) of a parcel of `ref` matter; others by the cube root of their matter, at least `least`. */
  size: 0.12,
  ref: 0.026,
  least: 0.055,
  gather: 2.2,
  absorb: 3.2,
  /** The Core's mass amber (per metre), made denser for a small body. */
  absorption: [0.75, 1.5, 3.4],
  density: 5.0,
  champagne: '#EFB75A',
  mid: '#F2BE62',
  honey: '#D8741C',
  pearl: '#E6DDF8',
  lilac: '#C8B8E8',
  /** The squeeze: how much longer the swelling grows as it contracts, and how often (Hz). */
  squeeze: [0.28, 0.5],
  steps: 32,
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

// The box the swelling is marched in (local, in units of its radius): its middle, and its extent, wider as it opens.
const BOX = /* glsl */ `
  const vec3 BOX_MID = vec3(-0.45, 0.56, 0.0);
  vec3 boxExtent(float opened) {
    return vec3(2.3 * (1.0 + 0.8 * opened), 0.62, 1.2 * (1.0 + 0.8 * opened));
  }
`

const VERTEX = /* glsl */ `
  ${BOX}
  attribute vec3 iPos;   // the ground under its middle
  attribute vec3 iDir;   // the way it is going
  attribute vec4 iShape; // radius, squeeze (0..1), gathered (0..1), opened (0..1)
  attribute vec4 iLook;  // seed, time, fade
  varying vec3 vLocal;
  varying vec3 vEye;
  varying vec4 vShape;
  varying vec4 vLook;
  void main() {
    vec3 t = normalize(vec3(iDir.x, 0.0, iDir.z) + vec3(1e-5, 0.0, 0.0));
    vec3 up = vec3(0.0, 1.0, 0.0);
    vec3 s = normalize(cross(t, up));
    float r = iShape.x;
    vec3 L = BOX_MID + boxExtent(iShape.w) * position;
    vec3 w = iPos + (t * L.x + up * L.y + s * L.z) * r;
    vLocal = L;
    vec3 e = (cameraPosition - iPos) / r;
    vEye = vec3(dot(e, t), dot(e, up), dot(e, s));
    vShape = iShape;
    vLook = iLook;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  ${NOISE}
  ${BOX}
  uniform vec3 uChampagne;
  uniform vec3 uMid;
  uniform vec3 uHoney;
  uniform vec3 uPearl;
  uniform vec3 uLilac;
  uniform vec3 uAbsorb;
  varying vec3 vLocal;
  varying vec3 vEye;
  varying vec4 vShape;
  varying vec4 vLook;
  void main() {
    float r = vShape.x;
    float pulse = vShape.y;
    float gathered = vShape.z;
    float opened = vShape.w;
    float seed = vLook.x;
    float time = vLook.y;
    float fade = vLook.z;
    // From where the eye's ray enters the box to where it leaves it (above the ground).
    vec3 ro = vLocal;
    vec3 rd = normalize(vLocal - vEye);
    vec3 ext = boxExtent(opened);
    vec3 bmin = BOX_MID - ext;
    bmin.y = max(bmin.y, 0.0);
    vec3 bmax = BOX_MID + ext;
    vec3 rdn = mix(rd, vec3(1e-6), step(abs(rd), vec3(1e-6)));
    vec3 a0 = (bmin - ro) / rdn;
    vec3 a1 = (bmax - ro) / rdn;
    vec3 far3 = max(a0, a1);
    float tf = min(min(far3.x, far3.y), far3.z);
    if (tf <= 0.0) discard;
    const int N = ${TISSUE.steps};
    float ds = tf / float(N);
    // (Each pixel starts a little further in, at random, so the steps do not show as bands.)
    float jitter = h3(vec3(gl_FragCoord.xy, seed * 31.0));
    // The swelling: squeezed, it is longer and lower; gathering, it rises; opening, it flattens and spreads.
    float sq = 1.0 + ${TISSUE.squeeze[0].toFixed(2)} * pulse;
    vec3 rad = vec3(1.35 * sq * (1.0 + 0.75 * opened), (0.78 * inversesqrt(sq) * gathered + 0.06) * (1.0 - 0.82 * opened), 0.85 * inversesqrt(sq) * (1.0 + 0.75 * opened));
    vec3 rad2 = vec3(1.15, 0.36 * gathered * (1.0 - opened) + 0.02, 0.55);
    // The clots: apart as it gathers and as it opens; drawn together as the tissue squeezes.
    float spread = mix(2.1, 1.0, gathered) * (1.0 + 0.32 * (1.0 - pulse)) * (1.0 + 1.4 * opened);
    vec3 T = vec3(1.0);
    vec3 C = vec3(0.0);
    for (int i = 0; i < N; i++) {
      vec3 p = ro + rd * ((float(i) + jitter) * ds);
      if (p.y < 0.0) continue;
      // The tissue: a thin skin, with fibres running unevenly along the way (streaks, not bands), a little within;
      // behind it, a narrower swelling closing. (Regular stripes across it read as a segmented creature.)
      // (Not a smooth capsule: higher and rounder at its front, lower toward the back where the tissue closes, its
      // skin uneven and creased.)
      vec3 rr = rad;
      rr.y *= 1.0 - 0.3 * smoothstep(0.2, -1.3, p.x);
      float rho = length(p / rr);
      rho *= 1.0 + 0.16 * (vnoise(p * 1.9 + seed * 11.0) - 0.5) + 0.07 * (vnoise(vec3(p.x * 2.0, p.y * 6.0, p.z * 6.0) - seed * 5.0) - 0.5);
      float fib = 0.62 + 0.55 * vnoise(vec3(p.x * 1.4, p.y * 8.0, p.z * 8.0) + seed * 7.0);
      float tissue = 1.4 * exp(-pow((rho - 1.0) / 0.06, 2.0)) * fib + 0.06 * (1.0 - smoothstep(0.55, 1.0, rho));
      float rho2 = length((p - vec3(-1.3, 0.0, 0.0)) / rad2);
      tissue += 0.55 * exp(-pow((rho2 - 1.0) / 0.16, 2.0)) * fib * (1.0 - opened);
      tissue *= 1.0 - 0.65 * opened;
      // The matter: three clots, held within it.
      float am = 0.0;
      for (int k = 0; k < 3; k++) {
        float fk = float(k);
        // (Unevenly placed and sized, overlapping: one mass with places where it gathers, not three in a row.)
        float jx = h3(vec3(fk, seed * 13.0, 1.0)) - 0.5;
        float jz = h3(vec3(fk, seed * 17.0, 2.0)) - 0.5;
        vec3 c = vec3(((fk - 1.0) * 0.32 + 0.28 * jx) * spread + 0.08 * sin(time * 1.1 + fk * 2.1 + seed * 6.3),
                      (0.26 + 0.12 * h3(vec3(fk, seed, 3.0))) * (1.0 - opened) - 0.3 * opened + 0.04 * sin(time * 0.9 + fk * 1.7),
                      0.26 * jz * spread);
        float qr = (0.34 + 0.13 * h3(vec3(fk, seed * 5.0, 4.0))) * (1.0 - 0.25 * opened);
        vec3 d = (p - c) / qr;
        am += exp(-dot(d, d));
      }
      // A thin trail of it drawn back into the closing tissue, as it is pushed on.
      vec3 dt = (p - vec3(-0.95 * spread, 0.18 * (1.0 - opened), 0.0)) / vec3(0.75, 0.18, 0.22);
      am += 0.38 * exp(-dot(dt, dt)) * (1.0 - opened);
      // Denser and thinner within it, slowly changing; and what it holds.
      am *= 0.7 + 0.6 * vnoise(p * 1.8 + vec3(time * 0.12, 0.0, seed * 3.0));
      float fleck = smoothstep(0.8, 0.86, vnoise(p * 7.0 + seed * 5.0)) * am;
      // Light: the matter's own, warmer where denser; the tissue's, lit from above and warmed by what it holds.
      // (Golden where it is thin, honey only where it gathers most: its warmth in concentrations, not all over.)
      vec3 glow = mix(uChampagne, uMid, smoothstep(0.15, 0.7, am));
      glow = mix(glow, uHoney, smoothstep(1.1, 2.0, am) * 0.8);
      vec3 emit = glow * (0.5 * am + 0.25 * am * am);
      vec3 skin = mix(uPearl, uLilac, 0.35) * tissue * (0.5 + 0.5 * smoothstep(0.0, 0.9, p.y)) * 2.2;
      skin += uChampagne * tissue * 0.4 * smoothstep(0.0, 1.0, am + 0.25);
      vec3 sigma = uAbsorb * r * am + vec3(1.2) * fleck + vec3(0.7) * tissue;
      C += T * (emit + skin) * ds;
      T *= exp(-sigma * ds);
      if (max(T.r, max(T.g, T.b)) < 0.02) break;
    }
    float a = clamp(1.0 - (T.r + T.g + T.b) / 3.0, 0.0, 1.0) * fade;
    gl_FragColor = vec4(C * fade, a);
  }
`

export default function SupportTissue({ support, rules = TISSUE }) {
  const A = rules
  const parts = useMemo(() => {
    const box = new THREE.BoxGeometry(2, 2, 2)
    const geo = new THREE.InstancedBufferGeometry()
    geo.index = box.index
    geo.setAttribute('position', box.attributes.position)
    for (const [k, n] of [['iPos', 3], ['iDir', 3], ['iShape', 4], ['iLook', 4]]) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n)
      a.setUsage(THREE.DynamicDrawUsage)
      geo.setAttribute(k, a)
    }
    geo.instanceCount = 0
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uChampagne: { value: seen(A.champagne) },
        uMid: { value: seen(A.mid) },
        uHoney: { value: seen(A.honey) },
        uPearl: { value: seen(A.pearl) },
        uLilac: { value: seen(A.lilac) },
        uAbsorb: { value: new THREE.Vector3(...A.absorption).multiplyScalar(A.density) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
    const mesh = new THREE.Mesh(geo, material)
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    return { mesh, box, headings: new Map() }
  }, [A])
  useEffect(
    () => () => {
      parts.mesh.geometry.dispose()
      parts.mesh.material.dispose()
      parts.box.dispose()
    },
    [parts],
  )

  useFrame((state) => {
    const S = support
    const f = S.frac ?? 1
    const now = (S.n ?? 0) + f
    const time = state.clock.elapsedTime
    const { mesh, headings } = parts
    const at = mesh.geometry.attributes
    let k = 0
    const radiusOf = (m) => Math.max(A.least, A.size * Math.cbrt(m / A.ref))
    const put = (x, z, h, r, gathered, opened, seed, fade) => {
      const pulse = 0.5 + 0.5 * Math.sin(time * 6.2832 * A.squeeze[1] + seed * 5.0)
      at.iPos.array.set([x, S.groundAt(x, z) + 0.005, z], 3 * k)
      at.iDir.array.set(h, 3 * k)
      at.iShape.array.set([r, opened > 0 ? 0.3 * pulse : pulse, gathered, opened], 4 * k)
      at.iLook.array.set([seed, time + seed * 3.0, fade, 0], 4 * k)
      k++
    }
    // Moving: where the simulation has each parcel, between its last two steps.
    for (const q of S.parcels) {
      if (k >= MAX) break
      if (q.state !== 'moving') continue
      const x = q.was[0] + (q.p[0] - q.was[0]) * f
      const z = q.was[2] + (q.p[2] - q.was[2]) * f
      const dx = q.p[0] - q.was[0]
      const dz = q.p[2] - q.was[2]
      const dl = Math.hypot(dx, dz)
      if (dl > 1e-6) headings.set(q.id, [dx / dl, 0, dz / dl])
      const age = (now - q.born) * 0.1
      const gathered = smooth(Math.min(1, Math.max(0, age / A.gather)))
      put(x, z, headings.get(q.id) ?? [1, 0, 0], radiusOf(q.amount), gathered, 0, (q.id * 0.6180339) % 1, Math.min(1, 0.25 + gathered))
    }
    // Arrived: opening at the receiver's foot over `absorb` s, its matter going down into the ground.
    for (let i = S.arrivals.length - 1; i >= 0 && k < MAX; i--) {
      const a = S.arrivals[i]
      const age = (now - a.n) * 0.1
      if (age > A.absorb) break
      if (age < 0) continue
      const u = age / A.absorb
      put(a.at[0], a.at[1], headings.get(a.id) ?? [1, 0, 0], radiusOf(a.amount), 1, smooth(Math.min(1, u * 1.3)), (a.id * 0.6180339) % 1, 1 - smooth(Math.max(0, (u - 0.45) / 0.55)))
    }
    if (headings.size > 256) for (const id of [...headings.keys()].slice(0, 128)) headings.delete(id)
    mesh.geometry.instanceCount = k
    for (const name of ['iPos', 'iDir', 'iShape', 'iLook']) at[name].needsUpdate = true
  })

  return <primitive object={parts.mesh} />
}

function smooth(x) {
  return x * x * (3 - 2 * x)
}
