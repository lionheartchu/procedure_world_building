import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import Atmosphere from './components/Atmosphere'
import { LOOKS } from './lib/habitat'
import { COMPOSITIONS, cyl, lay, massing, way, wrap } from './lib/coreComposition'
import { createBakeTextures, createComposedDepth, createComposedGlass, createComposedNeutral } from './lib/composedMaterial'
import { navigate } from './lib/route'
import './MorphologyStudy.css'

/**
 * Study 37, at /study/composed: mature Cores composed by hand from Study A's surfaces (lily, swell and line as
 * behaviours of growth) in Study B's glass carried onto their meshes (lib/coreComposition.js,
 * lib/composedMaterial.js). In its material under the Habitat's open5 sky, in clay, or as a silhouette.
 */

const LOOK = LOOKS.open5
const SKY = {
  horizon: LOOK.render.sky.horizon,
  mid: LOOK.render.sky.mid,
  zenith: LOOK.render.sky.zenith,
  glow: LOOK.render.sky.glow,
  groundNear: LOOK.ground.colours.uMidLavender,
  groundFar: LOOK.ground.colours.uFlats,
}
const MODES = [
  { key: 'material', label: 'Material' },
  { key: 'clay', label: 'Clay' },
  { key: 'silhouette', label: 'Silhouette' },
]
const ANGLES = [
  { key: 'threeq', label: '¾', position: [4.4, 2.3, 4.4], target: [0, 1.0, 0], fov: 38 },
  { key: 'front', label: 'Front', position: [0, 1.3, 6.1], target: [0, 1.0, 0], fov: 38 },
  { key: 'side', label: 'Side', position: [6.1, 1.3, 0], target: [0, 1.0, 0], fov: 38 },
  { key: 'back', label: 'Back', position: [-4.2, 1.5, -4.4], target: [0, 1.0, 0], fov: 38 },
  { key: 'top', label: 'Top', position: [0, 7.0, 0.02], target: [0, 0, 0], fov: 38 },
  { key: 'close', label: 'Close', position: [1.5, 1.3, 2.2], target: [0.1, 1.0, 0], fov: 40 },
  { key: 'walk', label: 'Walk', position: [5.0, 0.5, 4.6], target: [0, 1.0, 0], fov: 40 },
]

/**
 * Builds kept here by number, and only the number passed about: a build holds tens of megabytes of arrays,
 * and React (in development) copies every component's props as it renders, which ran out of memory.
 */
const BUILT = new Map()
let nextBuild = 1

/** The composition, built off the page's thread: the number of the last finished build (0 before one). */
function useComposed(key, trial) {
  const [id, setId] = useState(0)
  useEffect(() => {
    const worker = new Worker(new URL('./lib/composedWorker.js', import.meta.url), { type: 'module' })
    worker.onmessage = (e) => {
      if (e.data.error) {
        console.error('Study 37: the composition could not be built', e.data.error)
        return
      }
      const next = nextBuild++
      BUILT.set(next, e.data.result)
      setId((old) => {
        BUILT.delete(old)
        return next
      })
    }
    worker.postMessage({ id: 1, key, trial })
    return () => worker.terminate()
  }, [key, trial])
  return id
}

function Composed({ build, mode }) {
  const made = BUILT.get(build)
  const group = useRef(null)
  const textures = useMemo(() => createBakeTextures(made.bake), [made])
  const geometries = useMemo(
    () =>
      made.layers.map((l, i) => {
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.BufferAttribute(l.position, 3))
        g.setAttribute('normal', new THREE.BufferAttribute(l.normal, 3))
        const c = new Float32Array(l.ao.length * 3)
        for (let i = 0; i < l.ao.length; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = l.ao[i]
        g.setAttribute('color', new THREE.BufferAttribute(c, 3))
        // Which layer it is (its index + 1, over 255, as the bake has it).
        g.setAttribute('aLayer', new THREE.BufferAttribute(new Float32Array(l.ao.length).fill((i + 1) / 255), 1))
        g.setIndex(new THREE.BufferAttribute(l.index, 1))
        g.computeBoundingSphere()
        return g
      }),
    [made],
  )
  const material = useMemo(() => (mode === 'material' ? createComposedGlass(textures, SKY) : createComposedNeutral(mode, textures)), [mode, textures])
  const depth = useMemo(() => createComposedDepth(textures), [textures])
  const transmission = useMemo(() => createGroupTransmission(), [])
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => depth.dispose(), [depth])
  useEffect(
    () => () => {
      textures.shape.dispose()
      textures.matter.dispose()
    },
    [textures],
  )
  useEffect(() => () => transmission.dispose(), [transmission])
  useFrame(({ gl, scene, camera }) => {
    if (mode === 'material' && group.current) transmission.render(gl, scene, camera, group.current, material)
  })
  const clay = mode === 'clay'
  return (
    <group ref={group}>
      {geometries.map((g, i) => (
        <mesh key={i} geometry={g} material={material} customDepthMaterial={depth} castShadow={clay} receiveShadow={clay} />
      ))}
    </group>
  )
}

/** The scene behind the composition, rendered without it, for what is seen through it. */
function createGroupTransmission() {
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: true })
  const size = new THREE.Vector2()
  return {
    render(gl, scene, camera, group, material) {
      gl.getDrawingBufferSize(size)
      const w = Math.max(2, Math.floor(size.x / 2))
      const h = Math.max(2, Math.floor(size.y / 2))
      if (target.width !== w || target.height !== h) target.setSize(w, h)
      const was = group.visible
      setVisible(group, false)
      const prev = gl.getRenderTarget()
      gl.setRenderTarget(target)
      gl.render(scene, camera)
      gl.setRenderTarget(prev)
      setVisible(group, was)
      material.uniforms.uScene.value = target.texture
    },
    dispose() {
      target.dispose()
    },
  }
}
function setVisible(object, visible) {
  object.visible = visible
}

/** The ground: open5's flats in its material, a plain floor for clay, darker round the foot. */
function MaterialGround() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        fog: true,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uLow: { value: new THREE.Color(LOOK.ground.colours.uFlats) }, uHigh: { value: new THREE.Color(LOOK.ground.colours.uMidLavender) } }]),
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          #include <common>
          #include <fog_pars_vertex>
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vWorld = world.xyz;
            vec4 mvPosition = viewMatrix * world;
            gl_Position = projectionMatrix * mvPosition;
            #include <fog_vertex>
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uLow;
          uniform vec3 uHigh;
          varying vec3 vWorld;
          #include <common>
          #include <fog_pars_fragment>
          void main() {
            float r = length(vWorld.xz);
            vec3 c = mix(uHigh, uLow, smoothstep(2.0, 30.0, r));
            c *= 1.0 - 0.24 * (1.0 - smoothstep(0.7, 2.0, length(vWorld.xz / vec2(1.0, 0.8))));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
            #include <fog_fragment>
          }
        `,
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.002} material={material}>
      <planeGeometry args={[260, 260]} />
    </mesh>
  )
}

/** Soft reflections and fill for the clay: three's room, prefiltered. */
function Room() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    setEnvironment(scene, env)
    return () => {
      setEnvironment(scene, null)
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return null
}
function setEnvironment(scene, env) {
  scene.environment = env
}

function Rig({ angle, controls }) {
  const camera = useThree((s) => s.camera)
  const anim = useRef(null)
  useEffect(() => {
    const c = controls.current
    if (!c) return
    const to = ANGLES.find((a) => a.key === angle) ?? ANGLES[0]
    anim.current = { t: 0, fromP: camera.position.clone(), fromT: c.target.clone(), fromF: camera.fov, toP: new THREE.Vector3(...to.position), toT: new THREE.Vector3(...to.target), toF: to.fov }
  }, [angle, camera, controls])
  useFrame((_, dt) => stepRig(anim, camera, controls.current, dt))
  return null
}
function stepRig(anim, camera, c, dt) {
  const a = anim.current
  if (!a || !c) return
  a.t = Math.min(1, a.t + dt / 0.9)
  const e = a.t * a.t * (3 - 2 * a.t)
  camera.position.lerpVectors(a.fromP, a.toP, e)
  c.target.lerpVectors(a.fromT, a.toT, e)
  camera.fov = a.fromF + (a.toF - a.fromF) * e
  camera.updateProjectionMatrix()
  c.update()
  if (a.t >= 1) anim.current = null
}

/** For checks in the page (`window.__composed`); `setTrial(composition)` shows one passed in from the page. */
function Diagnostics({ build, setAngle, setMode, setKey, setTrial }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    window.__composed = { gl, scene, camera, made: BUILT.get(build), build, setAngle, setMode, setKey, setTrial, COMPOSITIONS, massing, lay, cyl, way, wrap }
    return () => {
      delete window.__composed
    }
  }, [gl, scene, camera, build, setAngle, setMode, setKey, setTrial])
  return null
}

export default function ComposedStudy() {
  const [key, setKey] = useState(() => {
    const k = new URLSearchParams(window.location.search).get('composition')
    return COMPOSITIONS[k] ? k : Object.keys(COMPOSITIONS)[0]
  })
  const [trial, setTrial] = useState(null)
  const [mode, setMode] = useState('clay')
  const [angle, setAngle] = useState('threeq')
  const build = useComposed(key, trial)
  const made = BUILT.get(build)
  const controls = useRef(null)

  useEffect(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('composition', key)
    window.history.replaceState(window.history.state, '', url)
  }, [key])

  const clay = mode === 'clay'
  const material = mode === 'material'
  return (
    <div className={`morph is-${mode}`}>
      <Canvas className="morph-canvas" shadows="percentage" onCreated={({ gl }) => (gl.toneMappingExposure = 0.9)} camera={{ position: ANGLES[0].position, fov: 38, near: 0.05, far: 400 }} dpr={material ? 1.5 : [1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <color attach="background" args={[material ? LOOK.render.background : clay ? '#B7B2C0' : '#FBFAFC']} />
        {material && <fogExp2 attach="fog" args={[LOOK.render.haze, LOOK.render.fog * 0.8]} />}
        {clay && <fog attach="fog" args={['#B7B2C0', 9, 32]} />}
        {material && <Atmosphere motes={false} sky={LOOK.render.sky} />}
        {material && <MaterialGround />}
        {clay && <Room />}
        <hemisphereLight args={['#FFFFFF', '#8A8499', clay ? 0.16 : 0]} />
        <directionalLight position={[-4.6, 5.6, 3.0]} intensity={clay ? 1.5 : 0} castShadow={clay} shadow-mapSize={[2048, 2048]} shadow-camera-left={-3.2} shadow-camera-right={3.2} shadow-camera-top={3.2} shadow-camera-bottom={-3.2} shadow-camera-near={1} shadow-camera-far={18} shadow-bias={-0.0003} shadow-normalBias={0.015} shadow-radius={5} />
        <directionalLight position={[3.5, 2.2, -3.0]} intensity={clay ? 0.3 : 0} />
        {!material && (
          <mesh rotation-x={-Math.PI / 2} position-y={-0.001} receiveShadow={clay}>
            <planeGeometry args={[400, 400]} />
            <meshStandardMaterial color={clay ? '#B9B4C2' : '#FBFAFC'} roughness={1} metalness={0} envMapIntensity={0.1} />
          </mesh>
        )}
        {made && <Composed build={build} mode={mode} />}
        <OrbitControls ref={controls} makeDefault target={ANGLES[0].target} enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI * 0.495} minDistance={0.8} maxDistance={40} />
        <Rig angle={angle} controls={controls} />
        <Diagnostics build={build} setAngle={setAngle} setMode={setMode} setKey={setKey} setTrial={setTrial} />
      </Canvas>

      <aside className="morph-panel" onPointerDown={(e) => e.stopPropagation()} onWheel={(e) => e.stopPropagation()}>
        <a
          className="morph-back"
          href="/"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
            e.preventDefault()
            navigate('/')
          }}
        >
          ← Explore
        </a>
        <p className="morph-kicker">Study 37</p>
        <h1 className="morph-title">The Core, Composed</h1>
        <p className="morph-intro">
          Mature Cores composed by hand from Study A’s surfaces, as behaviours of growth: lily wraps that consolidate and enclose, swells that rise and turn outward, lines that twist and fold free. The body is the union of its layers; each layer carries its own honey, grains and seams. In Study B’s glass, carried onto the meshes: clear lavender for the most part, honey in the strata that hold it, golden seams where layers have fused.
        </p>
        <p className="morph-intro">{(trial ?? COMPOSITIONS[key])?.note}</p>
        {!made && <p className="morph-intro">Building…</p>}
        <div className="morph-row">
          <span className="morph-row-label">Composition</span>
          <div className="morph-choices">
            {Object.entries(COMPOSITIONS).map(([k, c]) => (
              <button
                key={k}
                type="button"
                className={key === k && !trial ? 'is-current' : ''}
                onClick={() => {
                  setTrial(null)
                  setKey(k)
                }}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="morph-row">
          <span className="morph-row-label">Render</span>
          <div className="morph-choices">
            {MODES.map((m) => (
              <button key={m.key} type="button" className={mode === m.key ? 'is-current' : ''} onClick={() => setMode(m.key)}>
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div className="morph-row">
          <span className="morph-row-label">Angle</span>
          <div className="morph-choices">
            {ANGLES.map((a) => (
              <button key={a.key} type="button" className={angle === a.key ? 'is-current' : ''} onClick={() => setAngle(a.key)}>
                {a.label}
              </button>
            ))}
          </div>
        </div>
        {made && (
          <p className="morph-intro" style={{ opacity: 0.75 }}>
            {made.layers.length} layers · {(made.bounds[4] - made.bounds[1]).toFixed(2)} m tall · {made.stats.vertices.toLocaleString()} vertices · meshed in {made.stats.meshMs} ms, baked in {made.stats.bakeMs} ms
          </p>
        )}
      </aside>
    </div>
  )
}
