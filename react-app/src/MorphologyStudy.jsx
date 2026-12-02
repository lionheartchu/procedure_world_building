import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import Atmosphere from './components/Atmosphere'
import { createFormMaterial } from './lib/formMaterial'
import { LOOKS, SPACES } from './lib/habitat'
import { GENOMES, GRAMMAR, GROUND } from './lib/morphology'
import { GENOMES as GENOMES_A, GRAMMAR as GRAMMAR_A } from './lib/morphologyRefined'
import { GENOMES as GENOMES_B, GRAMMAR as GRAMMAR_B } from './lib/morphologyExpressive'
import { GENOMES as GENOMES_C, GRAMMAR as GRAMMAR_C } from './lib/morphologyFocused'
import { GENOMES as GENOMES_D, GRAMMAR as GRAMMAR_D } from './lib/morphologyReference'
import { GENOMES as GENOMES_E, GRAMMAR as GRAMMAR_E } from './lib/morphologyAiry'
import { GENOMES as GENOMES_F, GRAMMAR as GRAMMAR_F } from './lib/morphologyCellular'
import { unpack } from './lib/grownGeometry'
import { GENOMES as GENOMES_G, GENOMES_H, GENOMES_I, GENOMES_J, GRAMMAR as GRAMMAR_G } from './lib/morphologyMembrane'
import { GENOMES as GENOMES_K, GRAMMAR as GRAMMAR_K } from './lib/morphologyGrown'
import { navigate } from './lib/route'
import './MorphologyStudy.css'

/**
 * Study 28 (docs/28-morphology-range.md): four colonies grown side by side
 * by one generator (lib/morphology.js), each from its own genome, on the
 * same ground, under the same light, at the same scale. Drawn in the
 * Habitat's materials and look (M3S's), or as clay or as silhouettes, so the
 * differences can be judged without colour. The seed is shared: a new one
 * grows all four again.
 *
 * Presentation only: no lifecycle, no ledger, nothing from the Habitat runs.
 *
 * Study 28A (docs/28a-morphology-refinement.md), at /study/28a: the same
 * page growing the refined grammar (lib/morphologyRefined.js), with Study
 * 28 a toggle away on the same seed and camera, and each colony seen from
 * four sides. /study/28 itself is as it was.
 *
 * Study 28B (docs/28b-expressive-morphology.md), at /study/28b: the four
 * grown by a grammar of membranes, each by the construction its body needs
 * (lib/morphologyExpressive.js), with 28 and 28A a toggle away.
 *
 * Study 28C (docs/28c-focused-morphology.md), at /study/28c: two
 * constructions each for 01 and 02 (lib/morphologyFocused.js), in the
 * board's four places, with 28B a toggle away.
 *
 * Study 28D (docs/28d-reference-morphology.md), at /study/28d: 01 and 02
 * brought back to the reference board (lib/morphologyReference.js), 03
 * and 04 as 28B's; the Ref angle frames one colony as the board's panels
 * do.
 *
 * Study 28E (docs/28e-gathered-and-airy.md), at /study/28e: the range
 * simplified to 01, 02 and 04 (lib/morphologyAiry.js); 03 set aside.
 *
 * Study 28F (docs/28f-cellular-accretion.md), at /study/28f: 04 rethought
 * as cellular accretion, two candidates beside 28B's 04
 * (lib/morphologyCellular.js).
 *
 * Study 28G (docs/28g-porous-accretive-membrane.md), at /study/28g: 04C, a
 * porous accretive membrane (lib/morphologyMembrane.js), beside 28B's 04,
 * 04A and 04B.
 *
 * Study 28H (docs/28h-membrane-hierarchy.md), at /study/28h: 04C′, 04C refined
 * toward a spatial hierarchy, beside 28G's 04C and 28B's 04.
 *
 * Study 28I (docs/28i-membrane-signal.md), at /study/28i: 04C′ lightly polished,
 * its membrane calm at rest and signalling in an exchange (Signal: Calm,
 * Exchange), beside 28H's 04C′.
 *
 * Study 28J (docs/28j-tissue-transmission.md), at /study/28j: the exchange
 * carried along the tissue, in at a young body, through the core and out
 * again, in a thin film's own colours, beside 28I's.
 *
 * Study 28K (docs/28k-grown-membrane.md), at /study/28k: 02 rebuilt as a
 * grown membrane, two directions (B: growth alone; D: growth with tension
 * and support) beside 28E's 02.
 */

const LOOK = LOOKS[SPACES.m3s.lookKey]

/**
 * The two layouts: the board (the reference's 2 × 2, seen from above at an
 * angle) and the row (side by side, seen level through a long lens, so the
 * silhouettes compare without perspective favouring one).
 */
const LAYOUTS = [
  { key: 'board', label: 'Board' },
  { key: 'row', label: 'Row' },
]
const placeOf = (g, layout) => (layout === 'row' ? [g.row, 0] : g.board)

/** Camera for the comparison in each layout, and for each colony up close. */
const ALL = {
  board: { position: [0.4, 7.8, 17.8], target: [0.4, 0.6, -0.3], fov: 44 },
  row: { position: [-0.7, 3.35, 37.5], target: [-0.7, 2.75, 0], fov: 26 },
}
/** Up close, from four sides: the default (a high three-quarter), front, side and above. */
const ANGLES = [
  { key: 'near', label: 'Near' },
  { key: 'front', label: 'Front' },
  { key: 'side', label: 'Side' },
  { key: 'threeq', label: '¾' },
  { key: 'top', label: 'Top' },
  { key: 'ref', label: 'Ref' },
]
// (`genomes`: the version shown, whose colonies may stand in places of
// their own (28E), and frame themselves wider or closer (`frame`).)
const viewOf = (key, layout, angle = 'near', genomes = GENOMES) => {
  if (key === 'all') return ALL[layout]
  const g = genomes.find((x) => x.key === key) ?? GENOMES.find((x) => x.key === key)
  const [x, z] = placeOf(g, layout)
  const far = g.frame ?? (key === 'draped' ? 1.25 : key === 'open' ? 1.1 : 1)
  const target = [x, 0.95, z]
  if (angle === 'front') return { position: [x, 1.3 * far, z + 9.5 * far], target, fov: 40 }
  if (angle === 'side') return { position: [x + 9.5 * far, 1.3 * far, z], target, fov: 40 }
  if (angle === 'threeq') return { position: [x + 6.4 * far, 4.2 * far, z + 6.4 * far], target, fov: 40 }
  // (Just off vertical, so the orbit keeps its bearing.)
  if (angle === 'top') return { position: [x, 10.5 * far, z + 0.02], target: [x, 0, z], fov: 40 }
  // Low and a little to one side, as the reference board's panels are drawn.
  if (angle === 'ref') {
    const r = g.refFrame ?? (key === 'folded' ? 0.82 : key === 'open' ? 1.15 : 1.1)
    return { position: [x + 2.6 * r, 1.45 * r, z + 8.8 * r], target: [x, key === 'folded' ? 1.35 : 0.85, z], fov: 36 }
  }
  return { position: [x + 2.4 * far, 3.2 * far, z + 8.4 * far], target: [x, 0.95, z + 0.1], fov: 44 }
}

/** The three ways of drawing them. */
const MODES = [
  { key: 'material', label: 'Material' },
  { key: 'clay', label: 'Clay' },
  { key: 'silhouette', label: 'Silhouette' },
]

const NEUTRAL_VERTEX = /* glsl */ `
  #ifdef HOLES
  attribute float aHole;
  varying float vHole;
  #endif
  varying vec3 vNormalW;
  void main() {
    #ifdef HOLES
    vHole = aHole;
    #endif
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`
const NEUTRAL_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uShade;
  #ifdef HOLES
  varying float vHole;
  #endif
  varying vec3 vNormalW;
  void main() {
    #ifdef HOLES
    if (vHole < 0.0) discard;
    #endif
    vec3 n = normalize(vNormalW);
    if (!gl_FrontFacing) n = -n;
    float key = max(dot(n, normalize(vec3(-0.5, 0.8, 0.45))), 0.0);
    float sky = 0.5 + 0.5 * n.y;
    gl_FragColor = vec4(uColor * mix(1.0, 0.4 + 0.5 * key + 0.2 * sky, uShade), 1.0);
    #include <colorspace_fragment>
  }
`

/** 28I: the young body furthest from the core, where an inward signal starts. */
const farTip = (S) => S.tips.reduce((a, b) => (Math.hypot(b[0] - S.core[0], b[2] - S.core[2]) > Math.hypot(a[0] - S.core[0], a[2] - S.core[2]) ? b : a), S.core)

/** Clay (lit, one neutral colour) or silhouette (flat), cutting the same openings. */
function neutralMaterial(mode, holes) {
  return new THREE.ShaderMaterial({
    defines: holes ? { HOLES: '' } : {},
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(mode === 'clay' ? '#ECE8F2' : '#2E2A3E') },
      uShade: { value: mode === 'clay' ? 1 : 0 },
    },
    vertexShader: NEUTRAL_VERTEX,
    fragmentShader: NEUTRAL_FRAGMENT,
  })
}

/**
 * The Habitat's materials for one colony: its membranes (a breath warmer or
 * cooler by genome), its tendrils' sheaths and their structure. (`holes`:
 * Study 28's openings, cut by the material; 28A's are cut in the geometry.)
 */
function colonyMaterials(genome, holes) {
  const base = { ...LOOK.form, nearFade: [0.8, 4.0] }
  // (A genome may quiet its own film: 28F's shells show two faces.)
  const film = createFormMaterial({ kind: 'film', ...base, tint: genome.tint, gain: 1.5, edgeGlow: 0.3, specular: 0.12, ...genome.film, holes })
  const sheath = createFormMaterial({ kind: 'film', ...base, gain: 0.8, edgeGlow: 0.08, holes, tendril: true })
  const tension = createFormMaterial({ kind: 'tension', ...base, gain: 0.6, body: 0.78, tendril: true })
  for (const m of [film, sheath, tension]) {
    m.uniforms.uWaterY.value = -5
    m.uniforms.uOpenness.value = 0.2
  }
  return { film, sheath, tension }
}

function Colony({ genome, grown, mode, neutral, place, holes = true, hidden = false, core = 1, signal = null, children }) {
  const materials = useMemo(() => colonyMaterials(genome, holes), [genome, holes])
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials])
  const group = useRef(null)
  const [px, pz] = place
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    // 28I: an exchange, as the page sends it: a front from the young end inward, or from the core outward.
    const S = grown.grown?.signal
    const ev = signal && S && group.current ? signal.current : null
    const since = ev ? (performance.now() - ev.at) / 1000 : 0
    const from = ev ? (ev.kind === 'inward' ? farTip(S) : S.core) : null
    for (const m of Object.values(materials)) {
      m.uniforms.uTime.value = t
      // 28F: the core's material on or off (where a genome's film has one).
      if (m.uniforms.uCore) m.uniforms.uCore.value = core
      if (from && m.uniforms.uSignalA) {
        const p = group.current.position
        m.uniforms.uSignalA.value.set(p.x + from[0], from[1], p.z + from[2], t - since)
        m.uniforms.uSignalB.value.x = since < 12 ? 1 : 0
      }
      // 28J: in at the furthest young body, through the core and out again; or taken up at the core and sent out.
      if (ev && m.uniforms.uTxA && S.ports?.length) {
        const entry = S.ports.reduce((a, b) => (b.dist > a.dist ? b : a))
        const inward = ev.kind === 'inward'
        m.uniforms.uTxA.value.set(t - since, inward ? entry.bit : -1, inward ? entry.dist : 0, -1)
        m.uniforms.uTxB.value.x = since < 14 ? 1 : 0
        m.uniforms.uTxC.value.w = S.reach
      }
    }
    // Eased to its place in the layout (at once, the first time).
    const g = group.current
    if (!g) return
    const k = g.userData.placed ? 1 - Math.exp(-dt / 0.35) : 1
    g.position.x += (px - g.position.x) * k
    g.position.z += (pz - g.position.z) * k
    g.userData.placed = true
  })
  const look = mode === 'material'
  const cut = holes ? neutral?.holes : neutral?.plain
  const parts = [
    { geo: grown.frills, mat: look ? materials.film : cut, order: 2 },
    { geo: grown.membrane, mat: look ? materials.film : cut, order: 2 },
    { geo: grown.sheath, mat: look ? materials.sheath : cut, order: 3 },
    { geo: grown.structure, mat: look ? materials.tension : neutral.plain, order: 0 },
  ]
  return (
    <group ref={group} visible={!hidden}>
      {parts.map((p, k) => p.geo && <mesh key={k} geometry={p.geo} material={p.mat} renderOrder={p.order} frustumCulled={false} />)}
      {children}
    </group>
  )
}

/** The shared ground, following the same slow swell the colonies were grown on. */
function Ground({ mode, layout, genomes = GENOMES }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(220, 160, 1, 1)
    g.rotateX(-Math.PI / 2)
    g.translate(0, GROUND(0, 0) - 0.005, 0)
    return g
  }, [])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        fog: true,
        uniforms: THREE.UniformsUtils.merge([
          THREE.UniformsLib.fog,
          {
            uLow: { value: new THREE.Color('#9E97CB') },
            uHigh: { value: new THREE.Color('#B9B2DD') },
            uHalo: { value: new THREE.Color('#DCD5F1') },
            uNeutral: { value: 0 },
            uSites: { value: GENOMES.map((g) => new THREE.Vector4(...g.board, g.key === 'draped' ? 4.4 : g.key === 'open' ? 3.6 : 2.8, 1)) },
          },
        ]),
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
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
          uniform vec3 uHalo;
          uniform float uNeutral;
          uniform vec4 uSites[4];
          varying vec3 vWorld;
          #include <common>
          #include <fog_pars_fragment>
          void main() {
            vec2 p = vWorld.xz;
            float n = 0.5 + 0.25 * sin(p.x * 0.37 + sin(p.y * 0.29) * 1.7) + 0.15 * sin(p.x * 1.3 - p.y * 0.9) + 0.1 * sin(p.y * 2.1 + p.x * 0.4);
            vec3 col = mix(uLow, uHigh, clamp(n, 0.0, 1.0));
            float halo = 0.0;
            for (int k = 0; k < 4; k++) {
              vec2 d = (p - uSites[k].xy) / vec2(uSites[k].z, uSites[k].z * 0.7);
              halo = max(halo, exp(-dot(d, d) * 1.6));
            }
            col = mix(col, uHalo, 0.55 * halo);
            col = mix(col, vec3(0.86, 0.85, 0.89), uNeutral);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
            #include <fog_fragment>
          }
        `,
      }),
    [],
  )
  useEffect(() => {
    material.uniforms.uNeutral.value = mode === 'clay' ? 1 : 0
    // A halo under each colony shown; any place left over, far away.
    material.uniforms.uSites.value.forEach((site, k) => {
      const g = genomes[k]
      const [x, z] = g ? placeOf(g, layout) : [999, 999]
      site.x = x
      site.y = z
    })
  }, [material, mode, layout, genomes])
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )
  if (mode === 'silhouette') return null
  // (After the sky, which draws first without depth.)
  return <mesh geometry={geometry} material={material} />
}

/** Eases the camera to a view when it changes; the visitor orbits freely otherwise. */
function Rig({ view, layout, angle, controls, genomes }) {
  const camera = useThree((s) => s.camera)
  const anim = useRef(null)
  useEffect(() => {
    const c = controls.current
    if (!c) return
    const to = viewOf(view, layout, angle, genomes)
    anim.current = {
      t: 0,
      fromP: camera.position.clone(),
      fromT: c.target.clone(),
      fromF: camera.fov,
      toP: new THREE.Vector3(...to.position),
      toT: new THREE.Vector3(...to.target),
      toF: to.fov,
    }
  }, [view, layout, angle, camera, controls, genomes])
  useFrame((_, dt) => {
    const a = anim.current
    const c = controls.current
    if (!a || !c) return
    a.t = Math.min(1, a.t + dt / 1.1)
    const e = a.t * a.t * (3 - 2 * a.t)
    camera.position.lerpVectors(a.fromP, a.toP, e)
    c.target.lerpVectors(a.fromT, a.toT, e)
    camera.fov = a.fromF + (a.toF - a.fromF) * e
    camera.updateProjectionMatrix()
    c.update()
    if (a.t >= 1) anim.current = null
  })
  return null
}

/** For scripted checks and captures. */
function Diagnostics({ setSeed, setMode, setView, setLayout, setAngle, setVersion, setCore, pulse, setSignalMode }) {
  const { gl, scene, camera, controls } = useThree()
  useEffect(() => {
    window.__morph = { gl, scene, camera, controls, setSeed, setMode, setView, setLayout, setAngle, setVersion, setCore, pulse, setSignalMode }
    return () => {
      delete window.__morph
    }
  }, [gl, scene, camera, controls, setSeed, setMode, setView, setLayout, setAngle, setVersion, setCore, pulse, setSignalMode])
  return null
}

const readSeed = () => {
  const v = parseInt(new URLSearchParams(window.location.search).get('seed') ?? '', 10)
  return Number.isFinite(v) && v > 0 ? v : 28
}

/** Each version's genomes and grammar, for the toggle on each page. (Each is grown by lib/growWorker.js, whose own table names its grower.) */
const VERSIONS = {
  28: { label: '28', genomes: GENOMES, grammar: GRAMMAR, holes: true },
  '28a': { label: '28A', genomes: GENOMES_A, grammar: GRAMMAR_A, holes: false },
  '28b': { label: '28B', genomes: GENOMES_B, grammar: GRAMMAR_B, holes: false },
  '28c': { label: '28C', genomes: GENOMES_C, grammar: GRAMMAR_C, holes: false },
  '28d': { label: '28D', genomes: GENOMES_D, grammar: GRAMMAR_D, holes: false },
  '28e': { label: '28E', genomes: GENOMES_E, grammar: GRAMMAR_E, holes: false },
  '28f': { label: '28F', genomes: GENOMES_F, grammar: GRAMMAR_F, holes: false },
  '28g': { label: '28G', genomes: GENOMES_G, grammar: GRAMMAR_G, holes: false },
  '28h': { label: '28H', genomes: GENOMES_H, grammar: GRAMMAR_G, holes: false },
  '28i': { label: '28I', genomes: GENOMES_I, grammar: GRAMMAR_G, holes: false },
  '28j': { label: '28J', genomes: GENOMES_J, grammar: GRAMMAR_G, holes: false },
  '28k': { label: '28K', genomes: GENOMES_K, grammar: GRAMMAR_K, holes: false },
}
/** Each page's heading, and which versions its toggle offers. */
const PAGES = {
  28: { kicker: 'Study 28', title: 'Morphology Range', intro: 'Four colonies from one generator: the same ground, light and scale. Only the genome differs.', versions: [] },
  '28a': { kicker: 'Study 28A', title: 'Morphology Refinement', intro: 'Study 28’s colonies, refined through their growth rules. Switch to 28 for the same seed from the same camera.', versions: ['28', '28a'] },
  '28b': { kicker: 'Study 28B', title: 'Expressive Morphology', intro: 'One grammar of membranes, each colony built by the construction its body needs. Switch to 28 or 28A for the same seed from the same camera.', versions: ['28', '28a', '28b'] },
  '28c': { kicker: 'Study 28C', title: 'Focused Morphology', intro: 'Two constructions each for 01 and 02, none grown about a centre. 1A and 1B stand where 01 and 04 stood; 2A and 2B where 02 and 03 did.', versions: ['28b', '28c'] },
  '28e': { kicker: 'Study 28E', title: 'Gathered and Airy', intro: 'The range simplified to three: 01 gathered layers, 02 one thin sweep with branches, 04 as before. 03 is set aside.', versions: ['28c', '28d', '28e'] },
  '28f': { kicker: 'Study 28F', title: 'Cellular Accretion', intro: '04 rethought as chambers accreting over time: 04A one fused body, 04B a colony of chambers pressed and held by membrane. 28B’s 04 beside them.', versions: ['28e', '28f'] },
  '28g': { kicker: 'Study 28G', title: 'Porous Accretive Membrane', intro: '04C: one continuous porous membrane grown from below and outward, its bodies joined by broad stretched webs. 28B’s 04, 04A and 04B beside it.', versions: ['28f', '28g'] },
  '28h': { kicker: 'Study 28H', title: 'Membrane Hierarchy', intro: '04C′: 04C refined toward a hierarchy, a dense old core, one or two broad membranes spanning high from it, and lower young growth. 28G’s 04C and 28B’s 04 beside it.', versions: ['28g', '28h'] },
  '28k': { kicker: 'Study 28K', title: '02, Grown', intro: '02 rebuilt as a membrane grown from a source along the current. B: growth alone. D: growth with tendons, rooting nodes, lift and swelling. E: convolute, its oldest tissue rolled into a body that holds itself up, unrolling as it grows, with a younger shoot still rolled. F: E with differential inflation. G: an inflated sleeve, two lobes between twisting seams, opened through where stretched thinnest. G2: G’s sheets as plies, parting into a filled body, a margin wrapping. G3: one sheet wrapped loosely round what it holds. G4: G2 refined, its growth following where matter gathers, a cup and a margin arching over it. G5: G4’s final refinement, fuller, denser where it carries, fine flutes where taut. 28E’s 02 beside them.', versions: ['28k'] },
  '28j': { kicker: 'Study 28J', title: 'Tissue Transmission', intro: 'An exchange carried along 04C′’s tissue: in at a young body, along its webs and spans, gathered in the core, and sent out again, in a thin film’s own colours. 28I’s signal beside it.', versions: ['28i', '28j'] },
  '28i': { kicker: 'Study 28I', title: 'Membrane Signal', intro: '04C′ lightly polished, its membrane quiet at rest and signalling in an exchange: a soft front through it from where matter arrives or leaves. 28H’s 04C′ beside it, as it was.', versions: ['28h', '28i'] },
  '28d': { kicker: 'Study 28D', title: 'Reference-Directed Morphology', intro: '01 and 02 brought back to the reference board: colonies of several membrane bodies. 03 and 04 are 28B’s. Ref frames one colony as the board’s panels do.', versions: ['28b', '28c', '28d'] },
}

export default function MorphologyStudy({ variant = null }) {
  const page = PAGES[variant ?? 28]
  const refinement = Boolean(variant)
  const [version, setVersion] = useState(variant ?? '28')
  const V = VERSIONS[version]
  const [seed, setSeedValue] = useState(readSeed)
  const [draft, setDraft] = useState(String(seed))
  const [mode, setMode] = useState('material')
  const [view, setView] = useState('all')
  const [angle, setAngle] = useState('near')
  const [layout, setLayout] = useState('board')
  const [table, setTable] = useState(false)
  // 28F: the core's material, on or off, to compare.
  const [core, setCore] = useState(1)
  const hasCore = V.genomes.some((g) => g.film?.core)
  // 28I: the membrane's signal. Calm, or an exchange every few seconds, from the young end inward (matter
  // arriving) and from the core outward (matter taken up) in turn. (28J's the same, through its tissue.) (A preview's stand-in for the Habitat's
  // own exchanges, which drive it there.)
  const hasSignal = V.genomes.some((g) => g.film?.signal || g.film?.transmit)
  const signal = useRef({ kind: 'outward', at: -1e9 })
  const [signalMode, setSignalMode] = useState('calm')
  const pulse = useCallback((kind) => {
    signal.current = { kind, at: performance.now() }
  }, [])
  useEffect(() => {
    if (signalMode !== 'exchange') return undefined
    let k = 0
    pulse('inward')
    const id = setInterval(() => pulse(++k % 2 ? 'outward' : 'inward'), 9000)
    return () => clearInterval(id)
  }, [signalMode, pulse])
  const controls = useRef(null)
  const setSeed = useMemo(
    () => (v) => {
      setSeedValue(v)
      setDraft(String(v))
    },
    [],
  )

  // Grown again for each seed, all from the same one, off the page's thread (lib/growWorker.js): the later
  // studies' colonies take seconds each, and grown here they froze the page. Each is shown as it arrives; a
  // new seed or version stops the old work.
  // (Results carry the request they answer, so a new seed or version shows nothing stale while it grows.)
  const request = `${version}:${seed}`
  const [result, setResult] = useState({ request: null, grown: [] })
  useEffect(() => {
    const worker = new Worker(new URL('./lib/growWorker.js', import.meta.url), { type: 'module' })
    const got = V.genomes.map(() => null)
    worker.onmessage = (e) => {
      const { k, parts, grown: stats, error } = e.data
      if (error) {
        console.error(`Study ${version}: ${V.genomes[k].number} could not grow`, error)
        got[k] = { error }
      } else {
        got[k] = { ...Object.fromEntries(Object.entries(parts).map(([name, p]) => [name, unpack(p)])), grown: stats }
      }
      setResult({ request, grown: [...got] })
    }
    worker.postMessage({ id: 1, version, seed })
    return () => {
      worker.terminate()
      got.forEach((c) => c && [c.frills, c.membrane, c.structure, c.sheath].forEach((g) => g?.dispose()))
    }
  }, [V, version, seed, request])
  const grown = result.request === request ? result.grown : []
  const growing = V.genomes.length - grown.filter(Boolean).length
  const neutral = useMemo(() => (mode === 'material' ? null : { holes: neutralMaterial(mode, true), plain: neutralMaterial(mode, false) }), [mode])
  useEffect(
    () => () => {
      neutral?.holes.dispose()
      neutral?.plain.dispose()
    },
    [neutral],
  )

  useEffect(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('seed', String(seed))
    window.history.replaceState(window.history.state, '', url)
  }, [seed])

  const applyDraft = () => {
    const v = parseInt(draft, 10)
    if (Number.isFinite(v) && v > 0) setSeed(v)
    else setDraft(String(seed))
  }

  const background = mode === 'material' ? LOOK.render.background : mode === 'clay' ? '#F3F2F6' : '#FBFAFC'

  return (
    <div className={`morph is-${mode}`}>
      <Canvas
        className="morph-canvas"
        camera={{ position: ALL.board.position, fov: ALL.board.fov, near: 0.1, far: 400 }}
        dpr={[1, 2]}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <color attach="background" args={[background]} />
        <fogExp2 attach="fog" args={[LOOK.render.haze, mode === 'material' ? 0.0125 : 0]} />
        {mode === 'material' && <Atmosphere motes={false} sky={LOOK.render.sky} />}
        <Ground mode={mode} layout={layout} genomes={V.genomes} />
        {V.genomes.map((g, k) => grown[k] && !grown[k].error && (
          <Colony
            key={`${g.key}-${seed}-${version}`}
            genome={g}
            grown={grown[k]}
            mode={mode}
            neutral={neutral}
            holes={V.holes}
            place={placeOf(g, layout)}
            core={core}
            signal={hasSignal ? signal : null}
            // Seen from a side, a colony stands alone, so its neighbours do not block the view.
            hidden={view !== 'all' && view !== g.key && angle !== 'near'}
          >
            <Html position={[0, 0, layout === 'row' ? 2.4 : g.key === 'draped' ? 2.9 : 2.7]} center className={`morph-label-anchor${view !== 'all' && view !== g.key ? ' is-hidden' : ''}`}>
              <button type="button" className={`morph-label${view === g.key ? ' is-current' : ''}`} onClick={() => setView(view === g.key ? 'all' : g.key)}>
                <span className="morph-label-number">{g.number}</span>
                {g.title}
              </button>
            </Html>
          </Colony>
        ))}
        <OrbitControls ref={controls} makeDefault target={ALL.board.target} enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI * 0.49} minDistance={2} maxDistance={90} />
        <Rig view={view} layout={layout} angle={angle} controls={controls} genomes={V.genomes} />
        <Diagnostics setSeed={setSeed} setMode={setMode} setView={setView} setLayout={setLayout} setAngle={setAngle} setVersion={setVersion} setCore={setCore} pulse={pulse} setSignalMode={setSignalMode} />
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
        <p className="morph-kicker">{page.kicker}</p>
        <h1 className="morph-title">{page.title}</h1>
        <p className="morph-intro">{page.intro}</p>
        {growing > 0 && <p className="morph-intro">Growing… {V.genomes.length - growing} of {V.genomes.length}</p>}

        {refinement && (
          <div className="morph-row">
            <span className="morph-row-label">Version</span>
            <div className="morph-choices">
              {page.versions.map((key) => (
                <button key={key} type="button" className={version === key ? 'is-current' : ''} onClick={() => setVersion(key)}>
                  {VERSIONS[key].label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="morph-row">
          <span className="morph-row-label">View</span>
          <div className="morph-choices">
            {[{ key: 'all', number: 'All' }, ...V.genomes].map((g) => (
              <button key={g.key} type="button" className={view === g.key ? 'is-current' : ''} onClick={() => setView(g.key)}>
                {g.number}
              </button>
            ))}
          </div>
        </div>

        {refinement && view !== 'all' && (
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
        )}

        <div className="morph-row">
          <span className="morph-row-label">Layout</span>
          <div className="morph-choices">
            {LAYOUTS.map((l) => (
              <button key={l.key} type="button" className={layout === l.key ? 'is-current' : ''} onClick={() => setLayout(l.key)}>
                {l.label}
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

        {hasSignal && mode === 'material' && (
          <div className="morph-row">
            <span className="morph-row-label">Signal</span>
            <div className="morph-choices">
              {[
                { v: 'calm', label: 'Calm' },
                { v: 'exchange', label: 'Exchange' },
              ].map((c) => (
                <button key={c.v} type="button" className={signalMode === c.v ? 'is-current' : ''} onClick={() => setSignalMode(c.v)}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {hasCore && mode === 'material' && (
          <div className="morph-row">
            <span className="morph-row-label">Core</span>
            <div className="morph-choices">
              {[
                { v: 0, label: 'Current' },
                { v: 1, label: 'Living core' },
              ].map((c) => (
                <button key={c.v} type="button" className={core === c.v ? 'is-current' : ''} onClick={() => setCore(c.v)}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="morph-row">
          <span className="morph-row-label">Seed</span>
          <div className="morph-seed">
            <input
              type="number"
              min="1"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={applyDraft}
              onKeyDown={(e) => e.key === 'Enter' && applyDraft()}
              aria-label="Seed"
            />
            <button type="button" onClick={() => setSeed(1 + Math.floor(Math.random() * 9999))}>
              New seed
            </button>
          </div>
        </div>

        <button type="button" className="morph-table-toggle" aria-expanded={table} onClick={() => setTable((v) => !v)}>
          Genome {table ? '−' : '+'}
        </button>
        {table && (
          <table className="morph-table">
            <thead>
              <tr>
                <th />
                {GENOMES.map((g) => (
                  <th key={g.key} className={view === g.key ? 'is-current' : ''}>
                    {g.number}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {V.grammar.map((row) => (
                <tr key={row.label}>
                  <th>{row.label}</th>
                  {V.genomes.map((g) => (
                    <td key={g.key} className={view === g.key ? 'is-current' : ''}>
                      {row.value(g)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="morph-grown">
                <th>Grown (this seed)</th>
                {grown.map((c, k) => (
                  <td key={k} className={view === GENOMES[k]?.key ? 'is-current' : ''}>
                    {c?.grown ? `${c.grown.frills}f · ${c.grown.tendrils}t${c.grown.stems ? ` · ${c.grown.stems}s` : ''}${c.grown.cavities ? ` · ${c.grown.cavities}c` : ''}` : '…'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        )}
      </aside>
    </div>
  )
}
