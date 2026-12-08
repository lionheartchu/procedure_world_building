import { useEffect, useMemo, useRef } from 'react'
import { collectiveOn } from '../lib/collectiveBody'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { buildBlooms, buildScatterGeometry, buildStreamDebug, FormWriter } from '../lib/traceForms'
import { formProxy } from '../lib/presence'
import { createFormMaterial, setAccumulation } from '../lib/formMaterial'
import { buildBranchingGeometry, growBranching } from '../lib/branching'
import BranchNetwork from './BranchNetwork'
import LifecycleLayer from './LifecycleLayer'
import SharedResidue from './SharedResidue'
import { Tendrils, TENDRIL_SOFT } from '../lib/tendrils'

/** Seconds a full Grow takes. Everything moves; nothing moves fast. */
const GROW_SECONDS = 42

/** How often a running Grow reports back to the panel, in seconds. */
const GROW_REPORT = 0.25

/**
 * One mesh per layer per material, and the visual hierarchy between the
 * three languages lives here, in four kinds of material rather than one:
 * membrane the softest and most luminous, in a cooler blue-white; structure
 * darker, fibrous and taut, with one crisp highlight; residue matte, grainy
 * and settled. Under all of them the colony's tissue, which belongs to the
 * colony rather than to a language and is shown in every view. Light on the
 * ground is not a mesh: the ground, the tissue and the forms all read the
 * light held in what the colonies gathered (lib/accumulation.js).
 */
const MESHES = [
  { layer: 'tissue', part: 'skin', kind: 'tissue', renderOrder: -2, tint: '#BDB6DF' },
  { layer: 'bridgework', part: 'solid', kind: 'tension', gain: 0.6, body: 0.78 },
  { layer: 'bridgework', part: 'film', kind: 'film', renderOrder: 2, gain: 0.8, edgeGlow: 0.08 },
  { layer: 'bloom', part: 'solid', kind: 'solid', gain: 0.9 },
  { layer: 'bloom', part: 'film', kind: 'film', renderOrder: 2, tint: '#CDD3F5', gain: 1.5, edgeGlow: 0.3, specular: 0.12 },
  { layer: 'shard', part: 'glass', kind: 'sediment', tint: '#C4BEE2', gain: 0.6, body: 1.3 },
  { layer: 'shard', part: 'solid', kind: 'sediment', tint: '#C4BEE2', gain: 0.6, body: 1.3 },
  { layer: 'bead', part: 'solid', kind: 'solid' },
  // Internal debug only (?debug=streams): the water veins' splines.
  { layer: 'spline', part: 'spline', kind: 'halo', renderOrder: 4, tint: '#E4E0FA' },
]

/** Shown in every colony view: it belongs to the colony, not one language. */
const SHARED = new Set(['tissue'])

/** Trace Beads are an accent: fixed glow, never soloed. */
const BEAD_GLOW = 0.5

/** The streams' splines, drawn only when asked for in the URL. */
const DEBUG_STREAMS = typeof window !== 'undefined' && /debug=streams/.test(window.location.search)

/** The bloom layer's two materials: the lifecycle's resident (and the Habitat's encounter) is drawn in them. */
export const RESIDENT_MESHES = MESHES.filter((m) => m.layer === 'bloom')

/** Nothing withheld (a stable default, so the geometry is not rebuilt each render). */
const NONE = []

/** The placement without some membranes (the lifecycle's residents, drawn on their own). */
function withoutResidents(scatter, residents) {
  const bloom = scatter.layers.bloom
  return { ...scatter, layers: { ...scatter.layers, bloom: { ...bloom, instances: bloom.instances.filter((i) => !residents.includes(i)) } } }
}

/** What a mesh shows in each view. */
function shows(layer, view) {
  if (layer === 'spline') return DEBUG_STREAMS
  return view === 'all' || view === layer || SHARED.has(layer)
}

/**
 * The Habitat passes three more things (Explore and the studies pass none):
 * several lifecycles (`lifecycles`, each its own patch), membranes it draws
 * itself (`withhold`, the encounter), and material options for first person
 * (`formOptions`, e.g. the near-camera fade). `frame: false` keeps a
 * lifecycle from moving the camera to its patch; `carriers` shows the
 * matter its films carry; `residue` adds residue no colony holds (drawn
 * with the colonies' own, lib/scatter.js strayResidue).
 */
export default function ScatterLayers({
  world,
  scatter,
  accumulation,
  streams,
  params,
  growing,
  onGrowth,
  onGrowthEnd,
  lifecycle = null,
  lifecycles = null,
  withhold = NONE,
  formOptions = null,
  frame = true,
  carriers = false,
  residue = NONE,
  // Many lifecycles (the Habitat's D): their deposits culled off screen.
  cullLives = false,
  // The Habitat's D1: the lifecycles' passage drawn to be read from eye
  // height (LifecycleLayer `legible`).
  legible = false,
  // The Habitat's M3: the residue and old contours drawn by their age.
  ageLook = false,
  // The Habitat's M3R: the lifecycle residents drawn for close range (LifecycleLayer `closeRange`).
  closeRange = false,
  // The Habitat's M3E: the resident encounter (lib/encounter.js), and films drawn as their residents' sheet.
  encounter = null,
  kinFilms = false,
  // The Habitat's M3N: residents noticing the visitor (lib/notice.js).
  notice = null,
  // The Habitat's M3L: residents drawn as living membranes (LifecycleLayer LIVING).
  living = false,
  // The Habitat's M3C: the colony's free strands drawn and moving as tendrils (lib/tendrils.js).
  // M3S (`'sheath'`): softer tendrils, sheathed in membrane where they leave the colony.
  tendrils = false,
  // The Habitat's M3S: the lifecycles' films' passage drawn to be followed (LifecycleLayer PASSAGE).
  passage = false,
  // The Habitat's M4C: residents' stain as a receiver's response to the cue (LifecycleLayer `cueLegible`).
  cueLegible = false,
  // Study 32 (M4M): the material cycle drawn as revised (LifecycleLayer `cycle`).
  cycle = false,
  // Study 39 (M5R2S): the cue's arrival registered by the residents it reaches (lib/signal.js Acknowledging).
  acknowledging = null,
  // Study 39b (M5R2S): films holding their own warm light while they carry matter (LifecycleLayer `filmTrack`).
  filmTrack = false,
  // Study 40 (M5L): residents drawn by their lifecycle states (LifecycleLayer `states`).
  states = false,
  // Study 44: a release drawn as a bow (LifecycleLayer `bow`).
  bow = false,
  // Study 45: a resident's uptake shown against what it can take in now (LifecycleLayer `receive`).
  receive = false,
  // E01 part 2: residents perceiving and responding on their own bodies (LifecycleLayer `sense`).
  sense = false,
  // E01's close: no crest bead on the blooms (traceForms `bead`), and the tendrils calm (lib/tendrils.js TENDRIL_CALM).
  crestBead = true,
  tendrilCalm = false,
  // B01/B02: matter in residents' bodies as nacre (LifecycleLayer `matterLook`).
  matterLook = null,
  // B02: the circulation's matter and its consequences in residents' bodies (LifecycleLayer `circulation`).
  circulation = false,
  weatherLook = null,
  // docs/85: the approved farewell for every resident that ends (ahab12).
  farewell = null,
  // (A01 review) Translucent layers lying on the ground drawn first: the colony's ground skin here, the residue in
  // LifecycleLayer. Sorted by their middles, they were sometimes drawn after a resident standing on them, over it,
  // and a small resident seen close and face on all but vanished under the ground's texture.
  groundFirst = false,
  // E03 (`readability`, the Habitat's e03): what is seen at a visitor's place made legible, the geometry unchanged.
  //   - sort    the colonies' own membranes drawn one by one: as one mesh for the whole world they sorted at the
  //             world's middle, so the residents among them were drawn over membranes standing in front of them
  //   - clear   [from, to] units: a membrane opens round a Bridgework strand passing through it
  //   - near    [from, to] units: a Bridgework strand very near the eye dissolves rather than walls off the view
  //   - graze   [from, to]: the ground's skin gives way seen nearly edge on (the rise of the sight line off the
  //             ground), where its far fringe and veins drew a dark rod across the view
  readability = null,
  // A02 (`sediment`, 'mineral' | 'bound'): the ground's matter, every colony's, drawn once as a sediment skin
  // (SharedResidue) instead of each colony's own Deposit.
  sediment = null,
  crust = null,
  // B02c: a dense deposit (B's gift at its receiver's foot) drawn at its own extent, deeper and less silvered.
  residueDense = false,
  // B03b: the colony skin's veins still and quieter (their travelling light implied conduction where none is).
  veinPulse = true,
}) {
  const sheath = tendrils === 'sheath'
  const materials = useMemo(
    () =>
      MESHES.map((m) => {
        const material = createFormMaterial({
          ...m,
          ...formOptions,
          ...(tendrils && m.layer === 'bridgework' && (m.part === 'solid' || (sheath && m.part === 'film')) ? { tendril: tendrilCalm ? 'calm' : true } : null),
          ...(readability?.clear && m.layer === 'bloom' && m.part === 'film' ? { clearance: readability.clear } : null),
          ...(readability?.near && m.layer === 'bridgework' && m.part === 'solid' ? { nearDither: readability.near } : null),
          // (docs/93, `?collective=`: the colony's own architecture takes its collective body's condition.)
          ...(collectiveOn() && (m.layer === 'bloom' || m.layer === 'bridgework' || m.layer === 'bead') ? { collective: true } : null),
        })
        if (readability?.graze && m.layer === 'tissue') material.uniforms.uGraze?.value.set(...readability.graze)
        // (A02: the skin's decorative crust, its grains and bright specks: off where the residue alone reads as
        // sediment, unless `crust` says otherwise ('original', 'refined').)
        if (m.layer === 'tissue' && material.uniforms.uCrust) material.uniforms.uCrust.value = crust === 'refined' ? 2 : crust === 'original' ? 1 : sediment ? 0 : 1
        if (m.layer === 'tissue' && material.uniforms.uVeinPulse && !veinPulse) material.uniforms.uVeinPulse.value.set(0, 0.3)
        return material
      }),
    [formOptions, tendrils, sheath, readability, sediment, crust, tendrilCalm, veinPulse],
  )
  const residentMeshes = useMemo(() => (formOptions ? RESIDENT_MESHES.map((m) => ({ ...m, ...formOptions })) : RESIDENT_MESHES), [formOptions])

  // Study 10 (?lifecycle=1 only): the lifecycle's residents leave the
  // colony's merged geometry and are drawn by LifecycleLayer instead.
  const lives = useMemo(() => (lifecycles ?? (lifecycle ? [lifecycle] : NONE)).filter((l) => l?.active), [lifecycles, lifecycle])
  const placed = useMemo(() => {
    const apart = [...withhold, ...lives.flatMap((l) => l.first)]
    const kept = apart.length ? withoutResidents(scatter, apart) : scatter
    if (!residue.length) return kept
    const shard = kept.layers.shard
    return { ...kept, layers: { ...kept.layers, shard: { ...shard, instances: [...shard.instances, ...residue] } } }
  }, [scatter, lives, withhold, residue])
  const geometry = useMemo(() => buildScatterGeometry(placed, world, { tendrils, bead: crestBead }), [placed, world, tendrils, crestBead])
  // E03 (`readability.sort`): the colonies' membranes, one geometry each (the same membranes, built again apart: each
  // from its own seed), each point knowing how far the nearest Bridgework passes (`aClear`, for `readability.clear`).
  const membranes = useMemo(() => {
    if (!readability?.sort) return null
    const solid = geometry.bridgework?.solid
    const strands = solid ? formProxy([solid.attributes.position.array], { size: world.size }) : null
    const hit = {}
    const films = []
    for (const inst of placed.layers.bloom.instances) {
      const film = buildBlooms([inst], world, new FormWriter()).film
      if (!film?.attributes.position?.count) continue
      const P = film.attributes.position
      const clear = new Float32Array(P.count)
      for (let i = 0; i < P.count; i++) clear[i] = strands?.nearest(P.getX(i), P.getY(i), P.getZ(i), 0.3, hit)?.d ?? 0.3
      film.setAttribute('aClear', new THREE.BufferAttribute(clear, 1))
      film.computeBoundingSphere()
      films.push(film)
    }
    return films
  }, [readability, geometry, placed, world])
  useEffect(() => () => membranes?.forEach((g) => g.dispose()), [membranes])
  // M3C: the tendrils as built, and what they do as a stranger comes near.
  const tendrilDriver = useMemo(() => (tendrils ? new Tendrils(geometry.bridgework?.solid?.userData.tendrils, { ...(sheath ? TENDRIL_SOFT : null), calm: tendrilCalm }) : null), [tendrils, sheath, geometry, tendrilCalm])
  const structureIndex = MESHES.findIndex((m) => m.layer === 'bridgework' && m.part === 'solid')
  const sheathIndex = MESHES.findIndex((m) => m.layer === 'bridgework' && m.part === 'film')
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    if (!tendrilDriver) return undefined
    // For scripted checks, like the Habitat's own diagnostics (`window.__habitat`).
    window.__tendrils = tendrilDriver
    return () => {
      if (window.__tendrils === tendrilDriver) delete window.__tendrils
    }
  }, [tendrilDriver])
  // The branching network grows from what the colony placed (and from the
  // membrane surfaces the geometry just built). Structure, so Bridgework's
  // Amount sets how much grows; Accumulation how far it runs down the
  // record; History ages the colony, which adds orders of branching.
  const { seed, bridgeAmount, shardAccumulation } = params
  // (`geometry` is a dependency for its membrane surfaces: the climbing veins
  // grow on them.)
  const networks = useMemo(
    () => buildBranchingGeometry(growBranching(scatter, world, { seed, amount: bridgeAmount, accumulation: shardAccumulation }), world),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scatter, world, geometry, seed, bridgeAmount, shardAccumulation],
  )
  const debugGeometry = useMemo(
    () => (DEBUG_STREAMS ? buildStreamDebug(streams?.lines, world) : { spline: null }),
    [streams, world],
  )
  useEffect(() => () => debugGeometry.spline?.dispose(), [debugGeometry])

  // Geometry is rebuilt on every placement change; the old buffers go with it.
  useEffect(
    () => () => {
      for (const layer of Object.values(geometry)) {
        for (const geo of Object.values(layer)) geo?.dispose()
      }
    },
    [geometry],
  )
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials])

  // The growth clock. Handled entirely inside the frame loop, with refs,
  // because a frame can land between a render and its effects: a Grow must
  // restart from zero on its very first frame, and end exactly once even if
  // the parent has not re-rendered yet.
  const growth = useRef(params.growth)
  const waterLine = useRef(world.waterY)
  const reported = useRef(0)
  const wasGrowing = useRef(false)
  const ended = useRef(false)

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime

    if (growing && !wasGrowing.current) {
      growth.current = 0
      reported.current = 0
      ended.current = false
    }
    wasGrowing.current = growing

    if (growing) {
      if (!ended.current) {
        growth.current = Math.min(1, growth.current + Math.min(delta, 0.1) / GROW_SECONDS)
        reported.current += delta
        if (growth.current >= 1) {
          ended.current = true
          onGrowth(1)
          onGrowthEnd()
        } else if (reported.current >= GROW_REPORT) {
          reported.current = 0
          onGrowth(growth.current)
        }
      }
    } else {
      growth.current = params.growth
    }

    // The same ~50 s tide as the terrain's water, so the waterline on the
    // forms rises and falls with the surface.
    const waterY = world.waterY + Math.sin(t * 0.125) * world.elevation * 0.012
    waterLine.current = waterY

    // The light held in the gathered matter comes up as the colony grows
    // (the ground reads the same value).
    if (accumulation) {
      const g = Math.min(1, Math.max(0, (growth.current - 0.15) / 0.7))
      accumulation.rise.value = g * g * (3 - 2 * g)
    }

    MESHES.forEach((m, k) => {
      const u = materials[k].uniforms
      if (u.uGrowth) u.uGrowth.value = growth.current
      if (u.uTime) u.uTime.value = t
      if (u.uWaterY) u.uWaterY.value = waterY
      if (u.uGlow) u.uGlow.value = m.layer === 'bead' ? BEAD_GLOW : 0.6
      if (u.uOpenness) u.uOpenness.value = m.layer === 'bloom' ? params.bloomOpenness * 1.6 : m.layer === 'bridgework' ? 0.8 : 0
      setAccumulation(u, accumulation)
    })
    if (tendrilDriver) {
      tendrilDriver.update(camera.position.toArray(), Math.min(delta, 0.1))
      tendrilDriver.write(materials[structureIndex].uniforms)
      if (sheath) tendrilDriver.write(materials[sheathIndex].uniforms)
    }
  })

  return (
    <group>
      <BranchNetwork networks={networks} growth={growth} waterY={waterLine} visible={params.view === 'all' || params.view === 'bridgework'} />
      {sediment && lives.length > 0 && <SharedResidue lifecycles={lives} world={world} waterLine={waterLine} light={formOptions?.light ?? null} treatment={sediment} visible={shows('bloom', params.view)} dense={residueDense} />}
      {lives.map((life, k) => (
        <LifecycleLayer
          key={k}
          lifecycle={life}
          frame={frame}
          carriers={carriers}
          world={world}
          meshes={residentMeshes}
          growth={growth}
          waterLine={waterLine}
          openness={params.bloomOpenness}
          accumulation={accumulation}
          visible={shows('bloom', params.view)}
          cull={cullLives}
          legible={legible}
          light={formOptions?.light ?? null}
          age={ageLook}
          closeRange={closeRange}
          encounter={encounter}
          kinFilms={kinFilms}
          notice={notice}
          living={living}
          passage={passage}
          cueLegible={cueLegible}
          cycle={cycle}
          acknowledging={acknowledging}
          filmTrack={filmTrack}
          states={states}
          bow={bow}
          receive={receive}
          sense={sense}
          crestBead={crestBead}
          matterLook={matterLook}
          circulation={circulation}
          weatherLook={weatherLook}
          farewell={farewell}
          deposit={!sediment}
          flocCap={!!sediment}
          groundFirst={groundFirst}
        />
      ))}
      {MESHES.map((m, k) => {
        const geo = (m.layer === 'spline' ? debugGeometry : geometry[m.layer])?.[m.part]
        if (!geo) return null
        // (E03: the colonies' membranes drawn one by one instead of as one.)
        if (membranes && m.layer === 'bloom' && m.part === 'film')
          return membranes.map((g, c) => <mesh key={`bloom-film-${c}`} geometry={g} material={materials[k]} visible={shows(m.layer, params.view)} frustumCulled={false} />)
        return (
          <mesh
            key={`${m.layer}-${m.part}`}
            geometry={geo}
            material={materials[k]}
            // One selector: the whole colony, or one language solo.
            visible={shows(m.layer, params.view)}
            frustumCulled={false}
            renderOrder={groundFirst && m.layer === 'tissue' ? -2 : 0}
          />
        )
      })}
    </group>
  )
}
