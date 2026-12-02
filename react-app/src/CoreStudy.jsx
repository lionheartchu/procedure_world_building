import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import Atmosphere from './components/Atmosphere'
import { CONSTRUCTIONS } from './lib/core'
import CoreGlass from './components/CoreGlass'
import CoreGrown from './components/CoreGrown'
import CoreAccreted from './components/CoreAccreted'
import { GROWN_CONSTRUCTIONS } from './lib/coreGrown'
import { ACCRETED_CONSTRUCTIONS } from './lib/coreAccreted'
import { SWIRLED_CONSTRUCTIONS } from './lib/coreSwirled'
import { UNIFIED_CONSTRUCTIONS } from './lib/coreUnified'
import { LAYERED_CONSTRUCTIONS } from './lib/coreLayered'
import { COATED_CONSTRUCTIONS } from './lib/coreCoated'
import { SPECIMEN_LOOK } from './lib/coreAccretedMaterial'
import { createCoreNeutral } from './lib/coreMaterial'
import { LOOKS } from './lib/habitat'
import { navigate } from './lib/route'
import './MorphologyStudy.css'

/**
 * Study 36 (docs/36-core-mature.md), at /study/core: the mature Core, a procedural study. One Core, built from
 * a SYNTHETIC history (lib/core.js: a seeded list of arrivals, not the Habitat's simulation) in one of two
 * constructions, drawn in its own cast-glass material (lib/coreMaterial.js) under the Habitat's open5 sky, or
 * as clay or a silhouette. Its inputs are few and readable: how much matter has arrived (a prefix of the same
 * history), the direction most of it came from, how closely it kept to it, and how often it came warm.
 *
 * Presentation only: no lifecycle, no ledger, no exchange.
 */

const LOOK = LOOKS.open5

const MODES = [
  { key: 'material', label: 'Material' },
  { key: 'clay', label: 'Clay' },
  { key: 'silhouette', label: 'Silhouette' },
]
const ANGLES = [
  { key: 'threeq', label: '¾', position: [4.6, 2.4, 4.6], target: [0, 1.0, 0], fov: 38 },
  { key: 'front', label: 'Front', position: [0, 1.35, 6.4], target: [0, 1.05, 0], fov: 38 },
  { key: 'side', label: 'Side', position: [6.4, 1.35, 0], target: [0, 1.05, 0], fov: 38 },
  { key: 'back', label: 'Back', position: [-4.4, 1.6, -4.6], target: [0, 1.05, 0], fov: 38 },
  { key: 'top', label: 'Top', position: [0, 7.5, 0.02], target: [0, 0, 0], fov: 38 },
  { key: 'close', label: 'Close', position: [1.5, 1.25, 1.9], target: [0.1, 1.05, 0], fov: 40 },
  // As the Habitat's visitor sees it: eye 0.5 m over the ground, from about 7 m.
  { key: 'walk', label: 'Walk', position: [5.2, 0.5, 4.8], target: [0, 1.0, 0], fov: 40 },
]
const SEEDS = [1, 7, 23, 41]

const readNumber = (key, fallback) => {
  const v = Number(new URLSearchParams(window.location.search).get(key))
  return Number.isFinite(v) && new URLSearchParams(window.location.search).has(key) ? v : fallback
}

/** The Core, built off the page's thread for the inputs given; the last finished build. */
function useCore(options) {
  const key = JSON.stringify(options)
  const [built, setBuilt] = useState({ key: null, core: null })
  useEffect(() => {
    const worker = new Worker(new URL('./lib/coreWorker.js', import.meta.url), { type: 'module' })
    worker.onmessage = (e) => {
      if (e.data.error) {
        console.error('Study 36: the Core could not be built', e.data.error)
        return
      }
      setBuilt({ key, core: e.data.core })
    }
    worker.postMessage({ id: 1, options: JSON.parse(key) })
    return () => worker.terminate()
  }, [key])
  return { core: built.core, current: built.key === key }
}

function CoreBody({ core, mode }) {
  if (core.kind === 'specimen') return <CoreAccreted core={core} mode={mode} look={LOOK_FOR_SPECIMEN} />
  if (core.kind === 'accreted' || core.kind === 'swirled' || core.kind === 'unified' || core.kind === 'layered' || core.kind === 'coated') return <CoreAccreted core={core} mode={mode} look={LOOK_FOR_CORE} />
  if (core.kind === 'grown') return <CoreGrown core={core} mode={mode} look={LOOK_FOR_CORE} />
  return <CoreFirst core={core} mode={mode} />
}

/** Study 36's first construction (lib/core.js), kept for comparison. */
function CoreFirst({ core, mode }) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(core.mesh.position, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(core.mesh.normal, 3))
    g.setIndex(new THREE.BufferAttribute(core.mesh.index, 1))
    g.computeBoundingSphere()
    return g
  }, [core])
  // Material: its glass (lib/coreMaterial.js, components/CoreGlass.jsx); or clay or a silhouette.
  const neutral = useMemo(() => (mode === 'material' ? null : createCoreNeutral(mode)), [mode])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => neutral?.dispose(), [neutral])
  if (neutral) return <mesh geometry={geometry} material={neutral} />
  return <CoreGlass geometry={geometry} volume={core.volume} look={LOOK_FOR_CORE} />
}

/** The Core's light and sky, from the Habitat's open5 look. */
const LOOK_FOR_CORE = {
  skyHorizon: LOOK.render.sky.horizon,
  skyZenith: LOOK.render.sky.zenith,
  sky: LOOK.ground.colours.uSkyAmbient,
  ground: LOOK.ground.colours.uGroundAmbient,
}

const LOOK_FOR_SPECIMEN = { ...LOOK_FOR_CORE, ...SPECIMEN_LOOK }

function setGround(material, mode, foot) {
  material.uniforms.uNeutral.value = mode === 'material' ? 0 : 1
  material.uniforms.uFoot.value.set(Math.max(0.6, foot * 0.42), Math.max(0.5, foot * 0.34))
}

/** The ground: open5's flats, a little darker under and round the Core's foot. */
function Ground({ mode, foot }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(260, 260, 1, 1)
    g.rotateX(-Math.PI / 2)
    g.translate(0, -0.002, 0)
    return g
  }, [])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        fog: true,
        uniforms: THREE.UniformsUtils.merge([
          THREE.UniformsLib.fog,
          {
            uLow: { value: new THREE.Color(LOOK.ground.colours.uFlats) },
            uHigh: { value: new THREE.Color(LOOK.ground.colours.uMidLavender) },
            uFoot: { value: new THREE.Vector2(1.2, 0.9) },
            uNeutral: { value: 0 },
          },
        ]),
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
          uniform float uNeutral;
          varying vec3 vWorld;
          #include <common>
          #include <fog_pars_fragment>
          void main() {
            float r = length(vWorld.xz);
            vec3 c = mix(uHigh, uLow, smoothstep(2.0, 30.0, r));
            // Grounded: darker close round its foot.
            float e = length(vWorld.xz / uFoot);
            c *= 1.0 - 0.28 * (1.0 - smoothstep(0.7, 1.9, e));
            c = mix(c, vec3(0.95), uNeutral);
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
            #include <fog_fragment>
          }
        `,
      }),
    [],
  )
  useEffect(() => setGround(material, mode, foot), [material, mode, foot])
  useEffect(
    () => () => {
      material.dispose()
      geometry.dispose()
    },
    [material, geometry],
  )
  return <mesh geometry={geometry} material={material} />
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

/** For checks in the page (`window.__core`). */
function Diagnostics({ core, setAngle, setMode }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    window.__core = { gl, scene, camera, core, setAngle, setMode }
    return () => {
      delete window.__core
    }
  }, [gl, scene, camera, core, setAngle, setMode])
  return null
}

const Slider = ({ label, value, min, max, step, onChange, format }) => (
  <div className="morph-row">
    <span className="morph-row-label">{label}</span>
    <div className="morph-choices" style={{ alignItems: 'center', gap: '0.6rem' }}>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ flex: 1 }} aria-label={label} />
      <span style={{ minWidth: '3.2em', textAlign: 'right' }}>{format(value)}</span>
    </div>
  </div>
)

export default function CoreStudy() {
  const [construction, setConstruction] = useState(() => new URLSearchParams(window.location.search).get('construction') ?? 'wrapped')
  const [seed, setSeed] = useState(() => readNumber('seed', 7))
  const [matter, setMatter] = useState(() => readNumber('matter', 1))
  const [biasDeg, setBiasDeg] = useState(() => readNumber('bias', 35))
  const [focus, setFocus] = useState(() => readNumber('focus', 0.6))
  const [warmth, setWarmth] = useState(() => readNumber('warmth', 0.55))
  const [mode, setMode] = useState('material')
  const [angle, setAngle] = useState('threeq')
  // (Sliders settle before the Core is built again.)
  const [settled, setSettled] = useState({ matter, biasDeg, focus, warmth })
  useEffect(() => {
    const id = setTimeout(() => setSettled({ matter, biasDeg, focus, warmth }), 220)
    return () => clearTimeout(id)
  }, [matter, biasDeg, focus, warmth])
  const options = useMemo(
    () => ({ variant: construction, kind: construction === 'specimen' || construction === 'wrapped' ? 'specimen' : COATED_CONSTRUCTIONS[construction] ? 'coated' : LAYERED_CONSTRUCTIONS[construction] ? 'layered' : UNIFIED_CONSTRUCTIONS[construction] ? 'unified' : SWIRLED_CONSTRUCTIONS[construction] ? 'swirled' : ACCRETED_CONSTRUCTIONS[construction] ? 'accreted' : GROWN_CONSTRUCTIONS[construction] ? 'grown' : 'first', seed, construction, matter: settled.matter, bias: (settled.biasDeg * Math.PI) / 180, focus: settled.focus, warmth: settled.warmth }),
    [seed, construction, settled],
  )
  const { core, current } = useCore(options)
  const controls = useRef(null)

  useEffect(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('seed', String(seed))
    url.searchParams.set('construction', construction)
    url.searchParams.set('matter', String(settled.matter))
    url.searchParams.set('bias', String(settled.biasDeg))
    url.searchParams.set('focus', String(settled.focus))
    url.searchParams.set('warmth', String(settled.warmth))
    window.history.replaceState(window.history.state, '', url)
  }, [seed, construction, settled])

  const background = mode === 'material' ? LOOK.render.background : mode === 'clay' ? '#F3F2F6' : '#FBFAFC'
  const f = core?.form

  return (
    <div className={`morph is-${mode}`}>
      <Canvas className="morph-canvas" camera={{ position: ANGLES[0].position, fov: 38, near: 0.05, far: 400 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <color attach="background" args={[background]} />
        <fogExp2 attach="fog" args={[LOOK.render.haze, mode === 'material' ? LOOK.render.fog * 0.8 : 0]} />
        {mode === 'material' && <Atmosphere motes={false} sky={LOOK.render.sky} />}
        <Ground mode={mode} foot={f?.foot ?? 2.4} />
        {core && <CoreBody core={core} mode={mode} />}
        <OrbitControls ref={controls} makeDefault target={ANGLES[0].target} enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI * 0.495} minDistance={0.8} maxDistance={40} />
        <Rig angle={angle} controls={controls} />
        <Diagnostics core={core} setAngle={setAngle} setMode={setMode} />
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
        <p className="morph-kicker">Study 36</p>
        <h1 className="morph-title">The Core, Mature</h1>
        <p className="morph-intro">
          {construction === 'wrapped'
            ? 'One mature Core composed by hand, after C01: a full, asymmetric body (a broad base, a rounded shoulder, its mass rising to the right, a lobe swelling out low on the right) clad in many bands of glass wound round it on one diagonal, each laid a little further out than the one before, close over it; a few lifting free at their ends. Amber gathered in broad places within the body; a golden vein along each band.'
            : construction === 'specimen'
            ? 'One mature Core composed by hand, as a sculptural prototype: broad, volumetric layers, each a full rounded body on its own course (a foot along the ground, layers rising, one reaching out and curling back to the ground, one wrapping the front, one turning outward, one spreading behind), fused into one abundant, grounded body. Clear lavender glass; honey amber gathered in some layers, a fine golden vein along each.'
            : COATED_CONSTRUCTIONS[construction]
            ? 'One Core whose strata are its body. Its first matter is a low heap; every later epoch spreads a coat over the body as it then is, on the side its matter came from, and runs on past it as a thick curved sheet rising up and round. Later coats take the older sheets into the body, so each accumulation reshapes it; the newest still stand free along their edges. Amber is matter concentrated within the strata.'
            : LAYERED_CONSTRUCTIONS[construction]
            ? 'One Core whose strata are its body. Its first matter is a low heap; every later epoch lays a coat over the body as it then is, on the side its matter came from, growing it outward and carrying it up, so each accumulation may reshape it. Older coats meet the body softly, their edges become gentle folds; the newest lift along an edge. Amber is matter concentrated within the coats.'
            : UNIFIED_CONSTRUCTIONS[construction]
            ? 'One Core, one body first: a grounded, leaning mass of lavender glass, its oldest matter consolidated. Every later epoch thickens it where its matter arrived, a layer grown over the body as it then was; older layers fuse in until only a soft step shows, the newest lift along one edge. Amber is matter concentrated within it: in growth rings at depth, and along the warmer layers.'
            : SWIRLED_CONSTRUCTIONS[construction]
            ? 'One Core accreted from a history: every epoch lays a broad, thick shell of glass rising from the ground up the body, turning as it rises, over those before. Older shells lie close and fuse into the grounded body; newer ones stand off, each doing something of its own. Lavender glass throughout, its matter concentrated here and there into amber.'
            : ACCRETED_CONSTRUCTIONS[construction]
            ? 'One Core accreted from a history: every epoch lays a thick, curved stratum of glass over the ones before. Older strata wrap far and fuse into the grounded body; newer ones are held along part of their length and stand off, their edges lifting; the newest, largest rises into the crest. Lavender glass throughout, its matter concentrated here and there into amber.'
            : GROWN_CONSTRUCTIONS[construction]
            ? 'One Core grown from a history: its oldest matter consolidated into a grounded mass filled with honey light; its later matter laid, epoch by epoch, as continuous bands of lavender glass winding round it and rising to a crest, each side of its arrivals laying its own. Older stretches lie on the mass; younger stand off it.'
            : 'The first construction, kept for comparison: a bulk with strata laid on its surface, wrapping round it.'}
        </p>
        <p className="morph-intro">
          <strong>Synthetic history.</strong> A seeded list of arrivals for this study, not the Habitat’s simulation.
        </p>
        {!current && <p className="morph-intro">Building…</p>}

        <div className="morph-row">
          <span className="morph-row-label">Construction</span>
          <div className="morph-choices">
            <button type="button" className={construction === 'wrapped' ? 'is-current' : ''} onClick={() => setConstruction('wrapped')}>
              Specimen · wrapped
            </button>
            <button type="button" className={construction === 'specimen' ? 'is-current' : ''} onClick={() => setConstruction('specimen')}>
              Specimen · layers
            </button>
          </div>
        </div>
        <div className="morph-row">
          <span className="morph-row-label">Coated (36F)</span>
          <div className="morph-choices">
            {Object.entries(COATED_CONSTRUCTIONS).map(([key, c]) => (
              <button key={key} type="button" className={construction === key ? 'is-current' : ''} onClick={() => setConstruction(key)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="morph-row">
          <span className="morph-row-label">Layered (36E)</span>
          <div className="morph-choices">
            {Object.entries(LAYERED_CONSTRUCTIONS).map(([key, c]) => (
              <button key={key} type="button" className={construction === key ? 'is-current' : ''} onClick={() => setConstruction(key)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="morph-row">
          <span className="morph-row-label">Unified (36D)</span>
          <div className="morph-choices">
            {Object.entries(UNIFIED_CONSTRUCTIONS).map(([key, c]) => (
              <button key={key} type="button" className={construction === key ? 'is-current' : ''} onClick={() => setConstruction(key)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="morph-row">
          <span className="morph-row-label">Swirled (36C)</span>
          <div className="morph-choices">
            {Object.entries(SWIRLED_CONSTRUCTIONS).map(([key, c]) => (
              <button key={key} type="button" className={construction === key ? 'is-current' : ''} onClick={() => setConstruction(key)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="morph-row">
          <span className="morph-row-label">Ribbons (36C)</span>
          <div className="morph-choices">
            {Object.entries(ACCRETED_CONSTRUCTIONS).map(([key, c]) => (
              <button key={key} type="button" className={construction === key ? 'is-current' : ''} onClick={() => setConstruction(key)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="morph-row">
          <span className="morph-row-label">Grown (36B)</span>
          <div className="morph-choices">
            {Object.entries(GROWN_CONSTRUCTIONS).map(([key, c]) => (
              <button key={key} type="button" className={construction === key ? 'is-current' : ''} onClick={() => setConstruction(key)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="morph-row">
          <span className="morph-row-label">First (36)</span>
          <div className="morph-choices">
            {Object.entries(CONSTRUCTIONS).map(([key, c]) => (
              <button key={key} type="button" className={construction === key ? 'is-current' : ''} onClick={() => setConstruction(key)}>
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
        <Slider label="Matter (synthetic)" value={matter} min={0.3} max={1} step={0.05} onChange={setMatter} format={(v) => v.toFixed(2)} />
        <Slider label="From (synthetic)" value={biasDeg} min={0} max={359} step={1} onChange={setBiasDeg} format={(v) => `${Math.round(v)}°`} />
        <Slider label="Kept to it" value={focus} min={0} max={1} step={0.05} onChange={setFocus} format={(v) => v.toFixed(2)} />
        <Slider label="Warm arrivals" value={warmth} min={0} max={1} step={0.05} onChange={setWarmth} format={(v) => v.toFixed(2)} />
        <div className="morph-row">
          <span className="morph-row-label">Seed</span>
          <div className="morph-choices">
            {SEEDS.map((s) => (
              <button key={s} type="button" className={seed === s ? 'is-current' : ''} onClick={() => setSeed(s)}>
                {s}
              </button>
            ))}
            <button type="button" onClick={() => setSeed(1 + Math.floor(Math.random() * 9999))}>
              New
            </button>
          </div>
        </div>
        {f && (
          <p className="morph-intro" style={{ opacity: 0.75 }}>
            Seed {seed} · {f.epochs} epochs ({f.consolidated} consolidated, {f.strata} {core.kind === 'grown' ? 'ribbons and laps' : 'strata'}) · {f.height.toFixed(2)} m tall · {core.stats.vertices.toLocaleString()} vertices · built in {core.stats.meshMs + core.stats.volumeMs} ms
          </p>
        )}
      </aside>
    </div>
  )
}
