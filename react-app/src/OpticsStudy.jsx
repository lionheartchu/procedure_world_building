import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import Atmosphere from './components/Atmosphere'
import { LOOKS } from './lib/habitat'
import { OPTICS_LOOKS, OPTICS_SHAPES, createOpticsMaterial, createOpticsTransmission } from './lib/opticsMaterial'
import { navigate } from './lib/route'
import './MorphologyStudy.css'

/**
 * Study B, at /study/optics: the optical material on simple test pieces (lib/opticsMaterial.js), under the
 * Habitat's open5 sky. Clear lavender glass, honey amber, embedded detail, depth; not any form of the Core.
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
const ANGLES = [
  { key: 'threeq', label: '¾', position: [2.6, 1.45, 2.7], target: [0, 0.72, 0], fov: 36 },
  { key: 'front', label: 'Front', position: [0, 0.95, 3.5], target: [0, 0.72, 0], fov: 36 },
  { key: 'side', label: 'Side', position: [3.5, 0.95, 0], target: [0, 0.72, 0], fov: 36 },
  { key: 'back', label: 'Back', position: [-2.4, 1.2, -2.6], target: [0, 0.72, 0], fov: 36 },
  { key: 'close', label: 'Close', position: [0.75, 0.95, 1.35], target: [0.0, 0.78, 0], fov: 36 },
  { key: 'low', label: 'Low', position: [2.2, 0.3, 2.0], target: [0, 0.7, 0], fov: 38 },
]

function Piece({ shapeKey, lookKey }) {
  const mesh = useRef(null)
  const shape = OPTICS_SHAPES[shapeKey]
  const geometry = useMemo(() => {
    const [x0, y0, z0, x1, y1, z1] = shape.box
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    return g
  }, [shape])
  const material = useMemo(() => createOpticsMaterial(shapeKey, lookKey, SKY), [shapeKey, lookKey])
  const transmission = useMemo(() => createOpticsTransmission(), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => transmission.dispose(), [transmission])
  useFrame(({ gl, scene, camera }) => {
    if (mesh.current) transmission.render(gl, scene, camera, mesh.current)
  })
  return <mesh ref={mesh} geometry={geometry} material={material} />
}

/** The ground: open5's flats, a little darker round the piece's foot. */
function Ground() {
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
            c *= 1.0 - 0.22 * (1.0 - smoothstep(0.5, 1.4, length(vWorld.xz / vec2(1.0, 0.7))));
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

/** For checks in the page (`window.__optics`). */
function Diagnostics({ setAngle, setShape, setLook }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    window.__optics = { gl, scene, camera, setAngle, setShape, setLook }
    return () => {
      delete window.__optics
    }
  }, [gl, scene, camera, setAngle, setShape, setLook])
  return null
}

export default function OpticsStudy() {
  const params = new URLSearchParams(window.location.search)
  const [shapeKey, setShape] = useState(() => (OPTICS_SHAPES[params.get('piece')] ? params.get('piece') : 'pebble'))
  const [lookKey, setLook] = useState(() => (OPTICS_LOOKS[params.get('look')] ? params.get('look') : 'seaform'))
  const [angle, setAngle] = useState('threeq')
  const controls = useRef(null)

  useEffect(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('piece', shapeKey)
    url.searchParams.set('look', lookKey)
    window.history.replaceState(window.history.state, '', url)
  }, [shapeKey, lookKey])

  return (
    <div className="morph is-material">
      <Canvas className="morph-canvas" camera={{ position: ANGLES[0].position, fov: 36, near: 0.05, far: 400 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <color attach="background" args={[LOOK.render.background]} />
        <fogExp2 attach="fog" args={[LOOK.render.haze, LOOK.render.fog * 0.8]} />
        <Atmosphere motes={false} sky={LOOK.render.sky} />
        <Ground />
        <Piece shapeKey={shapeKey} lookKey={lookKey} />
        <OrbitControls ref={controls} makeDefault target={ANGLES[0].target} enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI * 0.495} minDistance={0.5} maxDistance={30} />
        <Rig angle={angle} controls={controls} />
        <Diagnostics setAngle={setAngle} setShape={setShape} setLook={setLook} />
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
        <p className="morph-kicker">Study B</p>
        <h1 className="morph-title">The Optical Material</h1>
        <p className="morph-intro">
          Clear lavender glass and honey amber on simple test pieces, apart from any form. Everything inside is drawn in the shader, not stored in a coarse volume: the eye’s ray refracts in, crosses the glass cell by cell, and leaves refracted, or reflects back in. Artistic, not physical.
        </p>
        <p className="morph-intro">{OPTICS_LOOKS[lookKey].note}</p>
        <div className="morph-row">
          <span className="morph-row-label">Material</span>
          <div className="morph-choices">
            {Object.entries(OPTICS_LOOKS).map(([k, l]) => (
              <button key={k} type="button" className={lookKey === k ? 'is-current' : ''} onClick={() => setLook(k)}>
                {l.label}
              </button>
            ))}
          </div>
        </div>
        <div className="morph-row">
          <span className="morph-row-label">Piece</span>
          <div className="morph-choices">
            {Object.entries(OPTICS_SHAPES).map(([k, s]) => (
              <button key={k} type="button" className={shapeKey === k ? 'is-current' : ''} onClick={() => setShape(k)}>
                {s.label}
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
      </aside>
    </div>
  )
}
