import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Study 42 (`filmTrack: 'snow'`, M5M; docs/42-mutual-support.md): a lifecycle's films drawn as marine snow
 * (docs/references, Marine Snow; the M5 Habitat Direction board), not as one lit leaf each.
 *
 * One simulated film is a small loose cluster: a couple of fuller flocs and a few small fragments around them,
 * irregular, translucent, of unlike sizes, scattered through a little volume of their own and moving with it.
 * Nothing more is made than the film's own matter, and where the film goes they go.
 *   - in the air they drift a little apart, each wandering a little, as if suspended
 *   - settling, each comes down, turns to lie in the ground, spreads, and is absorbed: its thinner parts go first,
 *     as the ground takes it in, until nothing is left on top (the residue it became is the ground's own)
 *   - no outline is lit and nothing glows outward: a floc is lighter where it is thicker, fades at a ragged edge,
 *     and is grainy within (round grains: never crosses or stars); the fuller ones hold a faint warm core while the
 *     matter is passing (in flight, and as it is taken in), as the warm accent is kept to matter in transit
 */
export const SNOW = {
  /** Flocs per film: fuller ones, then small fragments. */
  big: 2,
  small: 5,
  /** Radius (m): fuller flocs, and small fragments. */
  size: { big: [0.028, 0.055], small: [0.007, 0.018] },
  /** The little volume a film's flocs are scattered through (m): along its axis, across, and up. */
  cloud: [0.16, 0.09, 0.07],
  /** How far apart they drift in the air (share more per s of flight, at most), and how much they wander (m). */
  drift: [1 / 45, 1.8],
  wander: 0.008,
  /** Settled: turning to lie on the ground (s), spreading (share, over s), and taken in (s, until nothing is left). */
  lie: 1.6,
  spread: [1.8, 6],
  clear: 14,
  /** Share of films whose fuller flocs hold a warm core. */
  warm: 0.55,
  /** Near and far fades (m). */
  near: [0.35, 0.9],
  far: [18, 30],
  pale: '#EFEBF6',
  grey: '#C8C4DA',
  beige: '#EADBC3',
}

// (Its colours as seen: see SupportLayer's `seen`.)
const seen = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace)

export const FLOC_VERTEX = /* glsl */ `
  attribute vec3 aCenter;
  attribute vec4 aShape; // radius, aspect, seed, warmth
  attribute vec3 aAxis;
  attribute vec3 aState; // fade, lying (0 in the air .. 1 flat on the ground), taken in (0 .. 1)
  varying vec2 vUv;
  varying float vSeed;
  varying float vWarm;
  varying float vFade;
  varying float vTaken;
  #include <fog_pars_vertex>
  void main() {
    vec3 c = aCenter;
    vec3 toEye = normalize(cameraPosition - c);
    // In the air: facing the eye, long along its film's own axis as seen, so a film's flocs read as one loose
    // cluster, not as sprites all turned alike.
    vec3 along = aAxis - toEye * dot(aAxis, toEye);
    along = length(along) > 1e-4 ? normalize(along) : normalize(cross(toEye, vec3(0.0, 1.0, 0.0)) + 1e-4);
    vec3 across = normalize(cross(toEye, along));
    vec3 air = along * position.x * aShape.y + across * position.y;
    // On the ground: lying flat along its axis.
    vec3 ax = normalize(vec3(aAxis.x, 0.0, aAxis.z) + vec3(1e-4, 0.0, 0.0));
    vec3 ground = ax * position.x * aShape.y + vec3(-ax.z, 0.0, ax.x) * position.y;
    vec3 world = c + mix(air, ground, aState.y) * aShape.x;
    vec4 mvPosition = viewMatrix * vec4(world, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    vUv = position.xy;
    vSeed = aShape.z;
    vWarm = aShape.w;
    vFade = aState.x;
    vTaken = aState.z;
    #include <fog_vertex>
  }
`

export const FLOC_FRAGMENT = /* glsl */ `
  uniform vec3 uPale;
  uniform vec3 uGrey;
  uniform vec3 uBeige;
  varying vec2 vUv;
  varying float vSeed;
  varying float vWarm;
  varying float vFade;
  varying float vTaken;
  #include <fog_pars_fragment>
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int k = 0; k < 4; k++) {
      v += a * noise(p);
      p = p * 2.03 + 17.1;
      a *= 0.5;
    }
    return v;
  }
  void main() {
    vec2 p = vUv;
    vec2 s = vec2(vSeed * 13.7, vSeed * 7.3);
    // A ragged, lobed edge: where it thins out varies around it.
    float lobes = fbm(p * 1.6 + s);
    float r = length(p) / (0.55 + 0.5 * lobes);
    float body = 1.0 - smoothstep(0.45, 1.0, r);
    // Flocculent inside: denser clumps, thin places and a few holes.
    float clump = fbm(p * 4.2 + s * 1.7);
    float tex = smoothstep(0.32, 0.72, clump);
    // Fine round grains caught in it (round and soft: square ones read as little crosses from afar).
    vec2 g = (p + 1.0) * 9.0 + s;
    vec2 gi = floor(g);
    float gd = length(fract(g) - 0.5 - 0.25 * (vec2(hash(gi + 3.1), hash(gi + 7.7)) - 0.5));
    float gran = step(0.8, hash(gi)) * (1.0 - smoothstep(0.12, 0.3, gd)) * smoothstep(0.2, 0.6, body);
    float dens = body * (0.35 + 0.65 * tex);
    // Taken in by the ground: its thinner parts go first.
    float keep = 1.0 - smoothstep(clump - 0.12, clump + 0.04, vTaken * 1.15);
    float a = clamp(0.88 * dens + 0.25 * gran, 0.0, 0.92) * keep * vFade;
    if (a < 0.003) discard;
    // Lighter where it is thicker; cool grey where thin; a faint warm core in the fuller ones, as matter passing.
    vec3 col = mix(uGrey, uPale, smoothstep(0.15, 0.85, dens));
    float core = smoothstep(0.45, 0.95, dens) * (1.0 - smoothstep(0.0, 0.8, r));
    col = mix(col, uBeige * 1.04, vWarm * core * 0.75);
    // (Fogged before it is premultiplied: fogged after, its faint edge took the fog's colour at full strength.)
    gl_FragColor = vec4(col, 1.0);
    #include <fog_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, a);
  }
`

const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The flocs of a lifecycle's films (LifecycleLayer `filmTrack: 'snow'`), at most `films` films at once. */
export default function SnowFilms({ lifecycle, films = 16 }) {
  const camera = useThree((s) => s.camera)
  const flocs = SNOW.big + SNOW.small
  const count = films * flocs
  const mesh = useMemo(() => {
    const geo = new THREE.InstancedBufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    const attr = (k, n) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(count * n), n)
      a.setUsage(THREE.DynamicDrawUsage)
      geo.setAttribute(k, a)
      return a
    }
    attr('aCenter', 3)
    attr('aShape', 4)
    attr('aAxis', 3)
    attr('aState', 3)
    geo.instanceCount = 0
    const material = new THREE.ShaderMaterial({
      vertexShader: FLOC_VERTEX,
      fragmentShader: FLOC_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uPale: { value: seen(SNOW.pale) },
          uGrey: { value: seen(SNOW.grey) },
          uBeige: { value: seen(SNOW.beige) },
        },
      ]),
    })
    const m = new THREE.Mesh(geo, material)
    m.frustumCulled = false
    m.name = 'lifecycle-snow'
    return m
  }, [count])
  useEffect(
    () => () => {
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
    [mesh],
  )
  const v = useMemo(() => ({ p: new THREE.Vector3(), a: new THREE.Vector3(), side: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) }), [])

  useFrame(() => {
    const g = mesh.geometry
    const C = g.attributes.aCenter
    const S = g.attributes.aShape
    const A = g.attributes.aAxis
    const T = g.attributes.aState
    const t = lifecycle.drawnT
    const k = lifecycle.between
    const shown = lifecycle.films.filter((f) => f.state === 'flight' || (f.state === 'settled' && f.age - f.settledAt < SNOW.clear)).slice(-films)
    let i = 0
    for (const f of shown) {
      const w = f.was
      v.p.set(w ? w[0] + (f.p[0] - w[0]) * k : f.p[0], w ? w[1] + (f.p[1] - w[1]) * k : f.p[1], w ? w[2] + (f.p[2] - w[2]) * k : f.p[2])
      const settled = f.state === 'settled'
      const since = settled ? f.age - f.settledAt : 0
      // Its own axis, mostly level, turning slowly as the film turns in the air; still once down.
      const yaw = f.seed * 2.4 + 0.6 * Math.sin(0.23 * (settled ? f.settledAt : t) + f.seed * 3.1)
      const tilt = (hash(f.seed, 1) - 0.5) * 0.8 * (settled ? 0 : 1)
      v.a.set(Math.cos(yaw) * Math.cos(tilt), Math.sin(tilt), Math.sin(yaw) * Math.cos(tilt))
      v.side.crossVectors(v.a, v.up).normalize()
      const apart = settled ? (1 + SNOW.drift[0] * f.settledAt) * (1 + (SNOW.spread[0] - 1) * smooth(0, SNOW.spread[1], since)) : Math.min(SNOW.drift[1], 1 + SNOW.drift[0] * f.age)
      const dist = v.p.distanceTo(camera.position)
      const fade = smooth(0, 1.2, f.age) * smooth(SNOW.near[0], SNOW.near[1], dist) * (1 - smooth(SNOW.far[0], SNOW.far[1], dist))
      const lying = settled ? smooth(0, SNOW.lie, since) : 0
      const taken = settled ? smooth(SNOW.lie * 0.5, SNOW.clear, since) : 0
      // Warm while the matter is passing: in flight, and as the ground takes it in.
      const warmth = (hash(f.seed, 3) < SNOW.warm ? 1 : 0) * (settled ? Math.max(0, 1 - since / (SNOW.clear * 0.6)) : smooth(0, 0.8, f.age))
      const ground = settled ? lifecycle.groundAt(v.p.x, v.p.z) : 0
      for (let j = 0; j < flocs; j++) {
        const big = j < SNOW.big
        const h1 = hash(f.seed, 10 + j)
        const h2 = hash(f.seed, 30 + j)
        const h3 = hash(f.seed, 50 + j)
        // Scattered through a little volume: the fuller ones nearer its middle, the fragments anywhere in it.
        const reach = big ? 0.45 : 1
        const ox = (h1 - 0.5) * 2 * SNOW.cloud[0] * reach
        const oy = (h2 - 0.5) * 2 * SNOW.cloud[1] * reach
        const oz = (h3 - 0.5) * 2 * SNOW.cloud[2] * reach
        const wob = settled ? 0 : SNOW.wander * (big ? 0.6 : 1)
        const ph = f.seed * 5 + j * 1.7
        const x = v.p.x + (v.a.x * ox + v.side.x * oy) * apart + wob * Math.sin(0.7 * t + ph)
        const z = v.p.z + (v.a.z * ox + v.side.z * oy) * apart + wob * Math.sin(0.6 * t + ph * 1.3)
        const [r0, r1] = big ? SNOW.size.big : SNOW.size.small
        const r = r0 + (r1 - r0) * hash(f.seed, 70 + j) ** 2
        let y = v.p.y + (v.a.y * ox + oz) * apart + wob * Math.sin(0.5 * t + ph * 0.7)
        // Down onto the ground, lying in it, not on top of it.
        if (settled) y = y * (1 - smooth(0, 1.2, since)) + (ground + 0.004) * smooth(0, 1.2, since)
        C.setXYZ(i, x, y, z)
        S.setXYZW(i, r * (settled ? 1 + 0.5 * lying : 1), 1 + 1.1 * hash(f.seed, 90 + j), hash(f.seed, 110 + j) * 10, big ? warmth : 0)
        A.setXYZ(i, v.a.x, v.a.y, v.a.z)
        T.setXYZ(i, fade * (big ? 1 : 0.8 + 0.2 * h3), lying, taken)
        i++
      }
    }
    g.instanceCount = i
    C.needsUpdate = true
    S.needsUpdate = true
    A.needsUpdate = true
    T.needsUpdate = true
  })

  return <primitive object={mesh} renderOrder={6} />
}
