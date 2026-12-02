import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import Atmosphere from './components/Atmosphere'
import { LOOKS } from './lib/habitat'
import { CORE_LOOK, createCoreMaterial } from './lib/coreMaterial'
import { COMPOSED_LOOK, HIDE_GLSL, createBakeTextures, createComposedGlass, withHiding } from './lib/composedMaterial'
import { CONTROL_GEOMETRIES } from './lib/controlStudy'
import { navigate } from './lib/route'
import './MorphologyStudy.css'

/**
 * Study 38, at /study/control: a control. Study 36's Folded Core (seed 7, from 35°, mature), a limited
 * refinement of it, and Study 37's Gathered, each in Study 36's gem glass and in Study B's optics as Study 37
 * carries them, under one light, one sky and one set of cameras (Study 36's). For finding what was lost: in
 * the geometry, in the glass, or in both.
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
const LOOK_FOR_CORE = {
  skyHorizon: LOOK.render.sky.horizon,
  skyZenith: LOOK.render.sky.zenith,
  sky: LOOK.ground.colours.uSkyAmbient,
  ground: LOOK.ground.colours.uGroundAmbient,
}
const LIGHT = new THREE.Vector3(...CORE_LOOK.lightDir).normalize()
/**
 * The specimen's glass: Study 36's gem glass, its amber clearer and more alive within (less haze, more of its own
 * light, deeper with thickness), needles of gold and dark specks in some of it, golden inner faces where it is
 * warm, fewer white glints, and a softer face (less of the wet gloss).
 */
const SPECIMEN_GEM = { amberHaze: 3.0, warmth: 0.95, absAmber: [0.24, 1.0, 4.8], amberLight: '#FFD08A', sunGain: 2.5, haze: 0.045, sparkle: 1.2, sparkleTight: 360, sheet: 0.012, seamLight: '#FFD98A', amberGlow: 0.5, needles: 1.3, needleLight: '#FFD37A', needleCell: 0.04, needleWidth: 0.0035, needleDensity: 0.11, specks: 0.45, seamGold: 0.7, gloss: 0.55, satin: 1.4 }
const MATERIALS = [
  { key: 'gem', label: 'Gem glass (36)' },
  { key: 'specimen', label: 'Gem glass, refined' },
  { key: 'optical', label: 'Optics (B / 37)' },
  { key: 'calibrated', label: 'Optics, calibrated' },
  { key: 'clay', label: 'Clay' },
]
const ANGLES = [
  { key: 'threeq', label: '¾', position: [4.6, 2.4, 4.6], target: [0, 1.0, 0], fov: 38 },
  { key: 'front', label: 'Front', position: [0, 1.35, 6.4], target: [0, 1.05, 0], fov: 38 },
  { key: 'side', label: 'Side', position: [6.4, 1.35, 0], target: [0, 1.05, 0], fov: 38 },
  { key: 'back', label: 'Back', position: [-4.4, 1.6, -4.6], target: [0, 1.05, 0], fov: 38 },
  { key: 'close', label: 'Close', position: [1.5, 1.25, 1.9], target: [0.1, 1.05, 0], fov: 40 },
  { key: 'walk', label: 'Walk', position: [5.2, 0.5, 4.8], target: [0, 1.0, 0], fov: 40 },
]

/** Builds kept here by number (a build is tens of megabytes; React copies props in development). */
const BUILT = new Map()
let nextBuild = 1

function useControl(geometry) {
  const [id, setId] = useState(0)
  useEffect(() => {
    const worker = new Worker(new URL('./lib/controlWorker.js', import.meta.url), { type: 'module' })
    worker.onmessage = (e) => {
      if (e.data.error) {
        console.error('Study 38: the control could not be built', e.data.error)
        return
      }
      const next = nextBuild++
      BUILT.set(next, e.data.result)
      setId((old) => {
        BUILT.delete(old)
        return next
      })
    }
    worker.postMessage({ id: 1, geometry, light: [LIGHT.x, LIGHT.y, LIGHT.z] })
    return () => worker.terminate()
  }, [geometry])
  return id
}

/** The gem glass, given the composed layers' face test (so faces inside another layer are not drawn). */
function gemWithHiding(material, textures) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uShape = { value: textures.shape }
    shader.uniforms.uBoxMin = { value: textures.boxMin }
    shader.uniforms.uBoxSize = { value: textures.boxSize }
    shader.uniforms.uDims = { value: textures.dims }
    shader.uniforms.uRange = { value: textures.range }
    shader.uniforms.uSeamRange = { value: textures.seamRange }
    shader.uniforms.uHide = { value: 0.006 }
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute float aLayer;\nvarying float vLayer;\nvoid main() {\nvLayer = aLayer;')
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `varying float vLayer;\n${HIDE_GLSL}\nvoid main() {\nif (insideOther(vWorld, vLayer)) discard;`)
  }
  material.customProgramCacheKey = () => 'gem-hide'
  return material
}

function Body({ build, mode }) {
  const made = BUILT.get(build)
  const group = useRef(null)
  const textures = useMemo(() => createBakeTextures(made.bake), [made])
  const geometries = useMemo(
    () =>
      made.layers.map((l, i) => {
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.BufferAttribute(l.position, 3))
        g.setAttribute('normal', new THREE.BufferAttribute(l.normal, 3))
        // Which layer it is, as the bake has it (a single body: none, so nothing of it is hidden).
        g.setAttribute('aLayer', new THREE.BufferAttribute(new Float32Array(l.position.length / 3).fill(made.single ? 0 : (i + 1) / 255), 1))
        g.setIndex(new THREE.BufferAttribute(l.index, 1))
        g.computeBoundingSphere()
        return g
      }),
    [made],
  )
  const material = useMemo(() => {
    if (mode === 'gem' || mode === 'specimen') {
      const m = createCoreMaterial(made.volume, mode === 'specimen' ? { ...LOOK_FOR_CORE, ...SPECIMEN_GEM } : LOOK_FOR_CORE)
      return made.single ? m : gemWithHiding(m, textures)
    }
    if (mode === 'optical' || mode === 'calibrated') {
      // (Calibrated: the same matter, its warmth eased so a body full of it reads lavender with honey in it, as
      // the gem glass shows it, not honey throughout; and its lavender scattering a little, as the gem glass's
      // does, so a thick body is luminous rather than deep violet.)
      const m = createComposedGlass(textures, SKY, mode === 'calibrated' ? { ...COMPOSED_LOOK, honeyGamma: 1.35, honeyScale: 0.9, glow: 4.8, amberSigma: [2.0, 4.6, 10.5], lavSigma: [0.2, 0.34, 0.075], lavGlow: 0.55, lavLight: '#CFC6F5' } : COMPOSED_LOOK)
      m.uniforms.uLightDir.value.copy(LIGHT)
      if (made.single) m.uniforms.uHide.value = 10
      return m
    }
    const clay = new THREE.MeshStandardMaterial({ color: '#CEC8D8', roughness: 0.46, metalness: 0, envMapIntensity: 0.16 })
    return made.single ? clay : withHiding(clay, textures)
  }, [mode, made, textures])
  const transmission = useMemo(() => createGroupTransmission(), [])
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries])
  useEffect(() => () => material.dispose(), [material])
  useEffect(
    () => () => {
      textures.shape.dispose()
      textures.matter.dispose()
    },
    [textures],
  )
  useEffect(() => () => transmission.dispose(), [transmission])
  useFrame(({ gl, scene, camera }) => {
    if (mode !== 'clay' && group.current) transmission.render(gl, scene, camera, group.current, material)
  })
  return (
    <group ref={group}>
      {geometries.map((g, i) => (
        <mesh key={i} geometry={g} material={material} castShadow={mode === 'clay'} receiveShadow={mode === 'clay'} />
      ))}
    </group>
  )
}

/** The scene behind the body, rendered without it (with mips, for the gem glass's satin). */
function createGroupTransmission() {
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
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
      if (material.uniforms.uViewport) material.uniforms.uViewport.value.copy(size)
    },
    dispose() {
      target.dispose()
    },
  }
}
function setVisible(object, visible) {
  object.visible = visible
}

/** Study 36's ground: open5's flats, a little darker round the Core's foot. */
function Ground() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        fog: true,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uLow: { value: new THREE.Color(LOOK.ground.colours.uFlats) }, uHigh: { value: new THREE.Color(LOOK.ground.colours.uMidLavender) }, uFoot: { value: new THREE.Vector2(1.0, 0.8) } }]),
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
          uniform vec2 uFoot;
          varying vec3 vWorld;
          #include <common>
          #include <fog_pars_fragment>
          void main() {
            float r = length(vWorld.xz);
            vec3 c = mix(uHigh, uLow, smoothstep(2.0, 30.0, r));
            float e = length(vWorld.xz / uFoot);
            c *= 1.0 - 0.28 * (1.0 - smoothstep(0.7, 1.9, e));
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

/** Each angle framed on the body: about the middle of its footprint, at its own size (Study 36's angles at 2.6 m). */
function Rig({ angle, controls, frame }) {
  const camera = useThree((s) => s.camera)
  const anim = useRef(null)
  useEffect(() => {
    const c = controls.current
    if (!c) return
    const to = ANGLES.find((a) => a.key === angle) ?? ANGLES[0]
    const [cx, cz, k] = frame
    const toP = new THREE.Vector3(cx + to.position[0] * k, to.position[1] * k, cz + to.position[2] * k)
    const toT = new THREE.Vector3(cx + to.target[0] * k, to.target[1] * k, cz + to.target[2] * k)
    anim.current = { t: 0, fromP: camera.position.clone(), fromT: c.target.clone(), fromF: camera.fov, toP, toT, toF: to.fov }
  }, [angle, camera, controls, frame])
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

/** For checks in the page (`window.__control`). */
function Diagnostics({ build, setAngle, setMaterial, setGeometry }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    window.__control = { gl, scene, camera, build, made: BUILT.get(build), setAngle, setMaterial, setGeometry }
    return () => {
      delete window.__control
    }
  }, [gl, scene, camera, build, setAngle, setMaterial, setGeometry])
  return null
}

export default function ControlStudy() {
  const params = new URLSearchParams(window.location.search)
  const [geometry, setGeometry] = useState(() => (CONTROL_GEOMETRIES[params.get('geometry')] ? params.get('geometry') : 'folded'))
  const [material, setMaterial] = useState(() => (MATERIALS.some((m) => m.key === params.get('material')) ? params.get('material') : 'gem'))
  const [angle, setAngle] = useState('threeq')
  const build = useControl(geometry)
  const made = BUILT.get(build)
  const controls = useRef(null)
  const b = made?.bounds
  const fx = b ? (b[0] + b[3]) / 2 : 0
  const fz = b ? (b[2] + b[5]) / 2 : 0
  const fk = b ? Math.max(1, Math.max(b[3] - b[0], b[4] - Math.max(b[1], 0), b[5] - b[2]) / 2.6) : 1
  const frame = useMemo(() => [fx, fz, fk], [fx, fz, fk])

  useEffect(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('geometry', geometry)
    url.searchParams.set('material', material)
    window.history.replaceState(window.history.state, '', url)
  }, [geometry, material])

  const clay = material === 'clay'
  return (
    <div className={`morph is-${clay ? 'clay' : 'material'}`}>
      <Canvas className="morph-canvas" shadows="percentage" onCreated={({ gl }) => (gl.toneMappingExposure = clay ? 0.9 : 1)} camera={{ position: ANGLES[0].position, fov: 38, near: 0.05, far: 400 }} dpr={clay ? [1, 2] : 1.5} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <color attach="background" args={[clay ? '#B7B2C0' : LOOK.render.background]} />
        {!clay && <fogExp2 attach="fog" args={[LOOK.render.haze, LOOK.render.fog * 0.8]} />}
        {clay && <fog attach="fog" args={['#B7B2C0', 9, 32]} />}
        {!clay && <Atmosphere motes={false} sky={LOOK.render.sky} />}
        {!clay && <Ground />}
        {clay && <Room />}
        <hemisphereLight args={['#FFFFFF', '#8A8499', clay ? 0.16 : 0]} />
        <directionalLight position={[-4.6, 5.6, 3.0]} intensity={clay ? 1.5 : 0} castShadow={clay} shadow-mapSize={[2048, 2048]} shadow-camera-left={-3.2} shadow-camera-right={3.2} shadow-camera-top={3.2} shadow-camera-bottom={-3.2} shadow-camera-near={1} shadow-camera-far={18} shadow-bias={-0.0003} shadow-normalBias={0.015} shadow-radius={5} />
        <directionalLight position={[3.5, 2.2, -3.0]} intensity={clay ? 0.3 : 0} />
        {clay && (
          <mesh rotation-x={-Math.PI / 2} position-y={-0.001} receiveShadow>
            <planeGeometry args={[400, 400]} />
            <meshStandardMaterial color="#B9B4C2" roughness={1} metalness={0} envMapIntensity={0.1} />
          </mesh>
        )}
        {made && <Body build={build} mode={material} />}
        <OrbitControls ref={controls} makeDefault target={ANGLES[0].target} enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI * 0.495} minDistance={0.8} maxDistance={40} />
        <Rig angle={angle} controls={controls} frame={frame} />
        <Diagnostics build={build} setAngle={setAngle} setMaterial={setMaterial} setGeometry={setGeometry} />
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
        <p className="morph-kicker">Study 38</p>
        <h1 className="morph-title">The Control</h1>
        <p className="morph-intro">Study 36’s Folded Core against Study 37, each in both glasses, under one light, one sky and Study 36’s cameras: to find what was lost, in the geometry, in the glass, or in both.</p>
        <p className="morph-intro">{CONTROL_GEOMETRIES[geometry].note}</p>
        {!made && <p className="morph-intro">Building…</p>}
        <div className="morph-row">
          <span className="morph-row-label">Geometry</span>
          <div className="morph-choices">
            {Object.entries(CONTROL_GEOMETRIES).map(([k, g]) => (
              <button key={k} type="button" className={geometry === k ? 'is-current' : ''} onClick={() => setGeometry(k)}>
                {g.label}
              </button>
            ))}
          </div>
        </div>
        <div className="morph-row">
          <span className="morph-row-label">Glass</span>
          <div className="morph-choices">
            {MATERIALS.map((m) => (
              <button key={m.key} type="button" className={material === m.key ? 'is-current' : ''} onClick={() => setMaterial(m.key)}>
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
            {(made.bounds[4] - Math.max(made.bounds[1], 0)).toFixed(2)} m tall · built in {made.ms} ms
          </p>
        )}
      </aside>
    </div>
  )
}
