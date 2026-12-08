import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FIELD_SIZE } from './Terrain'
import { mulberry32 } from '../lib/noise'

const MOTE_COUNT = 420

/**
 * Suspended sediment in the air: sparse, slow, lavender. Depth here comes from
 * fog and layering rather than from more geometry.
 */
function Motes({ spread, lift }) {
  const ref = useRef(null)

  const { positions, drift } = useMemo(() => {
    const positions = new Float32Array(MOTE_COUNT * 3)
    const drift = new Float32Array(MOTE_COUNT * 2)
    const random = mulberry32(9137)
    for (let i = 0; i < MOTE_COUNT; i++) {
      positions[i * 3] = (random() - 0.5) * spread
      positions[i * 3 + 1] = random() * lift - lift * 0.22
      positions[i * 3 + 2] = (random() - 0.5) * spread
      drift[i * 2] = random() * Math.PI * 2
      drift[i * 2 + 1] = 0.3 + random() * 0.7
    }
    return { positions, drift }
  }, [spread, lift])

  const basePositions = useMemo(() => positions.slice(), [positions])

  useFrame((state) => {
    const points = ref.current
    if (!points) return
    const t = state.clock.elapsedTime
    const array = points.geometry.attributes.position.array
    for (let i = 0; i < MOTE_COUNT; i++) {
      const i3 = i * 3
      const phase = drift[i * 2]
      const speed = drift[i * 2 + 1]
      array[i3] = basePositions[i3] + Math.sin(t * 0.045 * speed + phase) * 1.6
      array[i3 + 1] =
        basePositions[i3 + 1] + Math.sin(t * 0.03 * speed + phase * 1.7) * 0.5
      array[i3 + 2] =
        basePositions[i3 + 2] + Math.cos(t * 0.038 * speed + phase) * 1.6
    }
    points.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        color="#B9B2DA"
        transparent
        opacity={0.26}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  )
}

/** Inverted gradient shell: a quiet horizon the terrain can fade into. */
function Sky({ colours = null }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        // `encode`: written in the output colour space, as every other
        // material here is. Without it (as in Explore) the dome shows its
        // colours' linear values, about three times darker than authored.
        // `mid` (the Habitat's D): three stops, horizon → mid → zenith, and
        // a faint `glow` toward `glowDir` along the horizon.
        defines: { ...(colours?.encode ? { ENCODE: '' } : {}), ...(colours?.mid ? { THREE_STOP: '' } : {}) },
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false,
        uniforms: {
          uHorizon: { value: new THREE.Color(colours?.horizon ?? '#3B3F70') },
          uZenith: { value: new THREE.Color(colours?.zenith ?? '#0C0F26') },
          uMid: { value: new THREE.Color(colours?.mid ?? '#000000') },
          uGlow: { value: new THREE.Color(colours?.glow ?? '#000000') },
          uGlowDir: { value: new THREE.Vector3(...(colours?.glowDir ?? [0, 0, -1])).normalize() },
          // How much of the glow is added (1 as authored; D1 less, so the
          // horizon on the light's side does not clip to white).
          uGlowGain: { value: colours?.glowGain ?? 1 },
          // (Study 107) First stars, high on the dome: 0 (none) unless an ecological atmosphere asks.
          uStars: { value: 0 },
        },
        vertexShader: `
          varying vec3 vWorld;
          void main() {
            vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uHorizon;
          uniform vec3 uZenith;
          uniform vec3 uMid;
          uniform vec3 uGlow;
          uniform vec3 uGlowDir;
          uniform float uGlowGain;
          uniform float uStars;
          varying vec3 vWorld;
          void main() {
            // View direction, so the haze band sits on the true horizon
            // rather than on the dome's equator.
            vec3 dir = normalize(vWorld - cameraPosition);
            float y = dir.y;
            #ifdef THREE_STOP
            // A pale band at the horizon, a lighter middle, a deeper top;
            // the glow lies along the horizon toward one side.
            float h = max(y, 0.0);
            vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
            sky = mix(sky, uZenith, smoothstep(0.2, 0.8, h));
            float toward = max(dot(normalize(vec3(dir.x, 0.0, dir.z)), normalize(vec3(uGlowDir.x, 0.0, uGlowDir.z))), 0.0);
            sky += uGlow * uGlowGain * (pow(toward, 6.0) * 0.6 + pow(toward, 2.0) * 0.25) * (1.0 - smoothstep(0.0, 0.35, h));
            if (uStars > 0.001) {
              // (107) Sparse points, higher on the dome, away from the glow: the first stars of a dusk.
              vec3 q = dir * 520.0;
              vec3 cell = floor(q);
              float r = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
              float pt = smoothstep(0.36, 0.0, length(fract(q) - 0.5));
              float twinkle = 0.7 + 0.3 * fract(r * 13.7);
              sky += vec3(0.95, 0.93, 1.0) * smoothstep(0.9965, 1.0, r) * pt * twinkle * uStars * smoothstep(0.03, 0.22, h) * (1.0 - 0.7 * pow(toward, 3.0));
            }
            #else
            float t = smoothstep(-0.02, 0.5, y);
            vec3 sky = mix(uHorizon, uZenith, t);
            // A little extra lift right along the horizon line.
            sky += uHorizon * 0.4 * (1.0 - smoothstep(0.0, 0.12, abs(y)));
            #endif
            gl_FragColor = vec4(sky, 1.0);
            #ifdef ENCODE
            #include <colorspace_fragment>
            #endif
          }
        `,
      }),
    [colours],
  )

  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[70, 32, 24]} />
    </mesh>
  )
}

/**
 * Shared atmosphere. `spread` and `lift` size the drifting motes to whatever
 * the view is looking at — the 26-unit terrain field or the much smaller
 * sediment volume — so they read as suspended material at either scale.
 */
/** `sky`: the dome's { horizon, zenith } (the Habitat's `look=soft` comparison); its own otherwise. */
export default function Atmosphere({ spread = FIELD_SIZE * 1.5, lift = 4.5, motes = true, sky = null }) {
  return (
    <>
      <Sky colours={sky} />
      {motes && <Motes spread={spread} lift={lift} />}
    </>
  )
}
