import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { BANDS, around, buildBand } from './lib/surfaceBand'
import { navigate } from './lib/route'
import './MorphologyStudy.css'

/**
 * Study A, at /study/surface: one sculptural surface, after Karin Mørch's Big Line and Flow (lib/surfaceBand.js).
 * A single broad band of thick glass composed by hand, judged in clay under one soft key light with its
 * shadows, or as a silhouette. Not a Core, no layers, no material.
 */

const MODES = [
  { key: 'clay', label: 'Clay' },
  { key: 'silhouette', label: 'Silhouette' },
]
const ANGLES = [
  { key: 'threeq', label: '¾', position: [3.1, 1.75, 3.1], target: [0, 0.82, 0], fov: 38 },
  { key: 'front', label: 'Front', position: [0, 1.05, 4.3], target: [0, 0.85, 0], fov: 38 },
  { key: 'side', label: 'Side', position: [4.3, 1.05, 0], target: [0, 0.85, 0], fov: 38 },
  { key: 'back', label: 'Back', position: [-3.0, 1.3, -3.1], target: [0, 0.85, 0], fov: 38 },
  { key: 'top', label: 'Top', position: [0, 5.2, 0.02], target: [0, 0, 0], fov: 38 },
  { key: 'low', label: 'Low', position: [2.7, 0.3, 2.3], target: [0, 0.8, 0], fov: 40 },
]

function Band({ band, mode }) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(band.position, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(band.normal, 3))
    if (band.ao) {
      const c = new Float32Array(band.ao.length * 3)
      for (let i = 0; i < band.ao.length; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = band.ao[i]
      g.setAttribute('color', new THREE.BufferAttribute(c, 3))
    }
    g.setIndex(new THREE.BufferAttribute(band.index, 1))
    g.computeBoundingSphere()
    return g
  }, [band])
  const material = useMemo(
    () =>
      mode === 'silhouette'
        ? new THREE.MeshBasicMaterial({ color: '#2E2A3E' })
        : new THREE.MeshStandardMaterial({ color: '#CEC8D8', roughness: 0.46, metalness: 0, vertexColors: Boolean(band.ao), envMapIntensity: 0.16 }),
    [mode, band],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  return <mesh geometry={geometry} material={material} castShadow receiveShadow />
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

/** For checks in the page (`window.__surface`). */
function Diagnostics({ band, setAngle, setMode, setKey, setTrial }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    // (`setTrial(spec)` shows a composition passed in from the page, for trying one before it is written down.)
    window.__surface = { gl, scene, camera, band, setAngle, setMode, setKey, setTrial, BANDS, around }
    return () => {
      delete window.__surface
    }
  }, [gl, scene, camera, band, setAngle, setMode, setKey, setTrial])
  return null
}

export default function SurfaceStudy() {
  const [key, setKey] = useState(() => {
    const k = new URLSearchParams(window.location.search).get('band')
    return BANDS[k] ? k : 'swell'
  })
  const [mode, setMode] = useState('clay')
  const [angle, setAngle] = useState('threeq')
  const [trial, setTrial] = useState(null)
  const band = useMemo(() => buildBand(trial ?? BANDS[key]), [key, trial])
  const controls = useRef(null)

  useEffect(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('band', key)
    window.history.replaceState(window.history.state, '', url)
  }, [key])

  const clay = mode === 'clay'
  return (
    <div className={`morph is-${mode}`}>
      <Canvas className="morph-canvas" shadows="percentage" onCreated={({ gl }) => (gl.toneMappingExposure = 0.85)} camera={{ position: ANGLES[0].position, fov: 38, near: 0.05, far: 200 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <color attach="background" args={[clay ? '#B7B2C0' : '#FBFAFC']} />
        {clay && <Room />}
        {clay && <fog attach="fog" args={['#B7B2C0', 7, 26]} />}
        <hemisphereLight args={['#FFFFFF', '#8A8499', clay ? 0.16 : 0]} />
        <directionalLight
          position={[-4.2, 5.0, 2.6]}
          intensity={clay ? 1.5 : 0}
          castShadow={clay}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-2.6}
          shadow-camera-right={2.6}
          shadow-camera-top={2.6}
          shadow-camera-bottom={-2.6}
          shadow-camera-near={1}
          shadow-camera-far={16}
          shadow-bias={-0.0003}
          shadow-normalBias={0.015}
          shadow-radius={5}
        />
        <directionalLight position={[3.5, 2.2, -3.0]} intensity={clay ? 0.3 : 0} />
        <mesh rotation-x={-Math.PI / 2} position-y={-0.001} receiveShadow={clay}>
          <planeGeometry args={[400, 400]} />
          <meshStandardMaterial color={clay ? '#B9B4C2' : '#FBFAFC'} roughness={1} metalness={0} envMapIntensity={0.1} />
        </mesh>
        <Band band={band} mode={mode} />
        <OrbitControls ref={controls} makeDefault target={ANGLES[0].target} enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI * 0.495} minDistance={0.6} maxDistance={30} />
        <Rig angle={angle} controls={controls} />
        <Diagnostics band={band} setAngle={setAngle} setMode={setMode} setKey={setKey} setTrial={setTrial} />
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
        <p className="morph-kicker">Study A</p>
        <h1 className="morph-title">One Sculptural Surface</h1>
        <p className="morph-intro">
          A single broad band of thick glass, after Karin Mørch’s Big Line and Flow: composed by hand from a centre line, the way its breadth turns, its breadth either side, its thickness and how its section bends. Its edges are full rounds; it sits flat where it meets the ground. Not a Core: no body, no layers, no material yet. Judged in clay.
        </p>
        <p className="morph-intro">{BANDS[key].note}</p>
        <div className="morph-row">
          <span className="morph-row-label">Surface</span>
          <div className="morph-choices">
            {Object.entries(BANDS).map(([k, b]) => (
              <button key={k} type="button" className={key === k ? 'is-current' : ''} onClick={() => setKey(k)}>
                {b.label}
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
        <p className="morph-intro" style={{ opacity: 0.75 }}>
          {(band.bounds[4] - band.bounds[1]).toFixed(2)} m tall · {band.length.toFixed(2)} m along its line · {band.stats.vertices.toLocaleString()} vertices · built in {band.stats.ms} ms
        </p>
      </aside>
    </div>
  )
}
