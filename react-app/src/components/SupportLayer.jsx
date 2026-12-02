import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import SupportAmber from './SupportAmber'
import SupportTissue from './SupportTissue'
import SupportVein from './SupportVein'
import SupportInfusion from './SupportInfusion'
import SupportAmberFlow from './SupportAmberFlow'
import SupportSubstrateFlow, { FILAMENT, NACRE, OPTIC_AMBER, OPTIC_GLASS, OPTIC_MINERAL, OPTIC_MINERAL_R, OPTIC_MINERAL_R2, OPTIC_MINERAL_R2_EMERGE, OPTIC_MINERAL_R2_TISSUE, OPTIC_MINERAL_R2_VEIN, OPTIC_OPAL, OPTIC_OPALESCENT, SUBSTRATE8 } from './SupportSubstrateFlow'
import LivingTissue from './LivingTissue'
import TidalTissue from './TidalTissue'
import VeinStudy from './VeinStudy'
import VeinNetwork from './VeinNetwork'

/**
 * Study 42 (docs/42-mutual-support.md): the tissue in the ground between the colonies (lib/support.js), drawn as
 * it is. Its strands and roots lie on the ground as faint pearl threads, a little fuller where they have carried
 * more (their `use`, which thins again over minutes). Only where matter is moving through it now is anything warm:
 * each parcel a soft swelling of the thread, champagne, moving with it, and gone when it comes out at a resident's
 * foot. Nothing in it moves or glows unless matter does: the tissue implies no conduction it is not doing.
 */
export const SUPPORT_LOOK = {
  /** Half widths (m): a strand's and a root's, idle; how much wider a much-used one is. */
  width: { strand: 0.022, root: 0.014, used: 1.2 },
  /** How much of it shows, idle and much used; and what is near enough to be drawn (m: fully, gone). */
  alpha: { idle: 0.16, used: 0.34 },
  near: [14, 22],
  /**
   * A parcel: how far along the thread it swells (m), how much wider it makes it, its matter for a full swelling
   * (one trickle of what a resident spends, SUPPORT.trickle: the commonest parcel), and how far it warms toward
   * champagne: a bead of matter in a pearl thread, never a warm line along it.
   */
  parcel: { reach: 0.14, swell: 2.6, full: 0.005, warm: 0.65 },
  /** Lift over the ground (m), so the ground does not cut it. */
  lift: 0.018,
  pearl: '#E6E0F6',
  champagne: '#F4E3C3',
  /**
   * Study 45 (`look: 'bundle'`, M5B): each parcel drawn as what it is, a small bundle of matter moving through the
   * tissue: a soft, translucent body along its route, a restrained warm core, as large as its matter (`half`: half
   * its length, m, the least and by the root of its matter; `wide`: its width as a share). Around it the tissue
   * shows a little (`wake`, within `wakeReach` m) and narrows just behind it (`contract`, `behind` m back, `span`
   * long), and relaxes once it has passed: nothing shows where nothing moves. Arrived (the simulation's arrival,
   * at the receiver's foot), it draws into the ground there over `sink` s, where its matter now lies as residue.
   */
  bundle: { half: [0.07, 0.6], wide: 0.45, lift: 0.035, wake: 0.22, wakeReach: 0.8, contract: 0.45, behind: 0.22, span: 0.08, swell: 0.35, sink: 1.6 },
}

const MAX_PARTS = 96

// (These shaders write their colour as it is: a hex here is the colour seen, as in AirWisps' own. Read as sRGB, as
// THREE.Color reads a hex, a pale champagne came out a saturated apricot and the pearl sank into the ground.)
const seen = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace)
const MAX_PARCELS = 24

const VERTEX = /* glsl */ `
  attribute float aSide;
  attribute float aPart;
  attribute vec2 aAcross;
  uniform float uUse[${MAX_PARTS}];
  uniform float uWidth[${MAX_PARTS}];
  uniform vec4 uParcel[${MAX_PARCELS}];
  uniform vec3 uLook; // parcel reach, swell, full matter
  uniform float uLift;
  varying float vSide;
  varying float vUse;
  varying float vSwell;
  varying float vDist;
  #ifdef BUNDLE
  // (Study 45) Which way each parcel moves, and how much the tissue shows near one.
  uniform vec3 uParcelDir[${MAX_PARCELS}];
  varying float vWake;
  #endif
  void main() {
    int k = int(aPart + 0.5);
    float use = uUse[k];
    vec3 p = position;
    float swell = 0.0;
    #ifdef BUNDLE
    float narrow = 0.0;
    float wake = 0.0;
    #endif
    for (int i = 0; i < ${MAX_PARCELS}; i++) {
      vec4 q = uParcel[i];
      if (q.w <= 0.0) continue;
      vec3 d = p - q.xyz;
      float m = min(1.0, q.w / uLook.z);
      swell += m * exp(-dot(d, d) / (uLook.x * uLook.x));
      #ifdef BUNDLE
      // Just behind it the tissue narrows, as if passing it on; around it, it shows a little.
      float along = dot(d, uParcelDir[i]);
      float off = dot(d, d) - along * along;
      narrow += m * exp(-pow((along + ${SUPPORT_LOOK.bundle.behind.toFixed(3)}) / ${SUPPORT_LOOK.bundle.span.toFixed(3)}, 2.0) - off / 0.01);
      wake += exp(-dot(d, d) / ${(SUPPORT_LOOK.bundle.wakeReach ** 2).toFixed(3)});
      #endif
    }
    swell = min(swell, 1.5);
    #ifdef BUNDLE
    // (The bundle carries the parcel's look; the thread only gives way a little around it.)
    swell *= ${SUPPORT_LOOK.bundle.swell.toFixed(2)};
    vWake = min(wake, 1.0);
    #endif
    float w = uWidth[k] * (1.0 + ${SUPPORT_LOOK.width.used.toFixed(2)} * use) * (1.0 + uLook.y * swell);
    #ifdef BUNDLE
    w *= 1.0 - ${SUPPORT_LOOK.bundle.contract.toFixed(2)} * min(narrow, 1.0);
    #endif
    #ifdef TISSUE
    // (45c) Near the matter, the tissue shows as a soft vein, wider than a thread.
    w *= 1.0 + 1.6 * vWake;
    #endif
    p.xz += aAcross * aSide * w;
    p.y += uLift + 0.01 * swell;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vSide = aSide;
    vUse = use;
    vSwell = swell;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uPearl;
  uniform vec3 uChampagne;
  uniform vec2 uAlpha;
  uniform vec2 uNear;
  varying float vSide;
  varying float vUse;
  varying float vSwell;
  varying float vDist;
  #ifdef BUNDLE
  varying float vWake;
  #endif
  void main() {
    // Soft across its width: fullest along its middle.
    float across = 1.0 - smoothstep(0.35, 1.0, abs(vSide));
    float far = 1.0 - smoothstep(uNear.x, uNear.y, vDist);
    float warm = ${SUPPORT_LOOK.parcel.warm.toFixed(2)} * smoothstep(0.05, 0.6, vSwell);
    vec3 col = mix(uPearl, uChampagne, warm);
    float a = (mix(uAlpha.x, uAlpha.y, vUse) + 0.5 * min(vSwell, 1.0)) * across * far;
    #ifdef BUNDLE
    a += ${SUPPORT_LOOK.bundle.wake.toFixed(2)} * vWake * across * far;
    #endif
    #ifdef TISSUE
    // (45c) Nothing where nothing moves: only the tissue around the matter, pale lilac, fading out from it.
    col = vec3(0.86, 0.82, 0.96);
    a = 0.3 * vWake * vWake * across * far;
    #endif
    gl_FragColor = vec4(col * a, a);
  }
`

/**
 * Study 45 (`look: 'bundle'`): a parcel as a small bundle of matter. A soft body drawn along its route (its quad
 * lies along the way it moves and turns about that line toward the eye), translucent, with a warm core that shifts
 * a little along it as it goes, as if pushed through. It is hidden by what stands in front of it.
 */
const BUNDLE_VERTEX = /* glsl */ `
  attribute vec3 iPos;
  attribute vec3 iDir;
  attribute vec3 iLook; // half length, half width, phase
  varying vec2 vQ;
  varying float vPhase;
  void main() {
    vec3 t = normalize(iDir + vec3(1e-5, 0.0, 0.0));
    vec3 view = normalize(cameraPosition - iPos);
    vec3 n = cross(t, view);
    n = length(n) > 1e-4 ? normalize(n) : vec3(0.0, 1.0, 0.0);
    vec3 p = iPos + t * position.x * iLook.x + n * position.y * iLook.y;
    vQ = position.xy;
    vPhase = iLook.z;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`
const BUNDLE_FRAGMENT = /* glsl */ `
  uniform vec3 uPearl;
  uniform vec3 uChampagne;
  varying vec2 vQ;
  varying float vPhase;
  void main() {
    // A small pod of tissue, a little fuller toward its front: a translucent body with a defined skin, not a glow.
    float taper = 1.0 - 0.16 * vQ.x;
    float r = length(vec2(vQ.x, vQ.y * taper));
    if (r > 1.0) discard;
    float inside = 1.0 - smoothstep(0.86, 1.0, r);
    float skin = smoothstep(0.55, 0.86, r) * inside;
    // A few soft lobes along it, shifting as it is pushed through.
    float lobes = 0.75 + 0.25 * cos(3.1416 * 1.6 * vQ.x - vPhase) * (1.0 - r * r);
    // Its warm core: small, and held back.
    float cx = 0.15 * sin(vPhase);
    float core = exp(-pow((vQ.x - cx) / 0.3, 2.0) - pow(vQ.y / 0.27, 2.0));
    vec3 col = mix(uPearl, uChampagne, 0.6 * core);
    // Lit a little from above, as a thing lying on the ground is.
    col *= 0.92 + 0.12 * vQ.y;
    float a = inside * (0.3 * lobes + 0.3 * skin) + 0.24 * core * inside;
    gl_FragColor = vec4(col * a, a);
  }
`

function bundles() {
  const quad = new THREE.PlaneGeometry(2, 2)
  const geo = new THREE.InstancedBufferGeometry()
  geo.index = quad.index
  geo.setAttribute('position', quad.attributes.position)
  const at = (k) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARCELS * 3), 3)
    a.setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute(k, a)
  }
  at('iPos')
  at('iDir')
  at('iLook')
  geo.instanceCount = 0
  const material = new THREE.ShaderMaterial({
    vertexShader: BUNDLE_VERTEX,
    fragmentShader: BUNDLE_FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uPearl: { value: seen('#EDE8F8') }, uChampagne: { value: seen(SUPPORT_LOOK.champagne) } },
  })
  const mesh = new THREE.Mesh(geo, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return mesh
}

/** The ribbons for every strand and root the tissue has: one mesh, rebuilt when a root is added. */
function ribbons(support) {
  const parts = [...support.strands.map((g) => ({ g, kind: 'strand' })), ...[...support.roots.values()].filter((g) => g.len > 1e-3).map((g) => ({ g, kind: 'root' }))].slice(0, MAX_PARTS)
  const pos = []
  const side = []
  const part = []
  const across = []
  const index = []
  let v = 0
  parts.forEach(({ g }, k) => {
    const P = g.pts
    const n = P.length / 3
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1)
      const b = Math.min(n - 1, i + 1)
      let tx = P[3 * b] - P[3 * a]
      let tz = P[3 * b + 2] - P[3 * a + 2]
      const tl = Math.hypot(tx, tz) || 1
      tx /= tl
      tz /= tl
      for (const s of [-1, 1]) {
        pos.push(P[3 * i], P[3 * i + 1], P[3 * i + 2])
        side.push(s)
        part.push(k)
        across.push(-tz, tx)
      }
      if (i < n - 1) index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2)
      v += 2
    }
  })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1))
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1))
  geo.setAttribute('aAcross', new THREE.Float32BufferAttribute(across, 2))
  geo.setIndex(index)
  return { geo, parts }
}

/** B03b: the living-tissue looks and their morphologies (LivingTissue). */
const TISSUE_LOOKS = { tissueFolded: 'folded', tissueLaminated: 'laminated', tissueOutgrowth: 'outgrowth' }
// (B03b-3: the substrate vein, a local study on one join.)
const VEIN_LOOKS = { veinAgate: 'agate', veinBraid: 'braid', veinMineral: 'mineral', veinNone: 'none', veinCarry: 'carry', veinCarryNone: 'none' }
// (B03b-5: the matter carried in the vein, its lit core continuous; the others' matter as it was.)
const VEIN_MATTER = { veinCarry: OPTIC_MINERAL_R2_VEIN, veinCarryNone: OPTIC_MINERAL_R2_VEIN }

export default function SupportLayer({ support, look = null }) {
  const { camera } = useThree()
  const mesh = useRef(null)
  const built = useRef({ count: -1, parts: [] })
  // Study 45 (`look: 'bundle'`): the parcels drawn as bundles, and the tissue giving way around them. (45b,
  // `'amber'`: the tissue as with 'bundle', the parcels drawn as matter by SupportAmber.)
  // (45c, `'tissue'`: no route drawn at all, only the tissue near where matter is, as a soft vein; the matter held in
  // it drawn by SupportTissue.)
  const bundled = look === 'bundle' || look === 'amber' || look === 'tissue'
  const sprites = look === 'bundle'
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        defines: bundled ? { BUNDLE: '', ...(look === 'tissue' ? { TISSUE: '' } : {}) } : {},
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        premultipliedAlpha: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        uniforms: {
          uUse: { value: new Float32Array(MAX_PARTS) },
          uWidth: { value: new Float32Array(MAX_PARTS) },
          uParcel: { value: Array.from({ length: MAX_PARCELS }, () => new THREE.Vector4()) },
          uLook: { value: new THREE.Vector3(SUPPORT_LOOK.parcel.reach, SUPPORT_LOOK.parcel.swell, SUPPORT_LOOK.parcel.full) },
          uLift: { value: SUPPORT_LOOK.lift },
          uPearl: { value: seen(SUPPORT_LOOK.pearl) },
          uChampagne: { value: seen(SUPPORT_LOOK.champagne) },
          uAlpha: { value: new THREE.Vector2(SUPPORT_LOOK.alpha.idle, SUPPORT_LOOK.alpha.used) },
          uNear: { value: new THREE.Vector2(...SUPPORT_LOOK.near) },
          ...(bundled ? { uParcelDir: { value: Array.from({ length: MAX_PARCELS }, () => new THREE.Vector3(1, 0, 0)) } } : {}),
        },
      }),
    [bundled, look],
  )
  useEffect(() => () => material.dispose(), [material])
  const bundle = useMemo(() => (sprites ? bundles() : null), [sprites])
  // Each parcel's last heading, by its id, kept here (drawing only: the parcels are the simulation's).
  const headings = useMemo(() => new Map(), [])
  useEffect(
    () => () => {
      if (!bundle) return
      bundle.geometry.dispose()
      bundle.material.dispose()
    },
    [bundle],
  )
  const tmp = useMemo(() => [], [])

  useFrame(() => {
    const m = mesh.current
    if (!m) return
    support.build()
    const count = support.strands.length + support.roots.size
    if (count !== built.current.count) {
      const { geo, parts } = ribbons(support)
      m.geometry.dispose()
      m.geometry = geo
      built.current = { count, parts }
    }
    const u = material.uniforms
    const { parts } = built.current
    parts.forEach(({ g, kind }, k) => {
      u.uUse.value[k] = 1 - Math.exp(-g.use / support.S.use)
      u.uWidth.value[k] = SUPPORT_LOOK.width[kind]
    })
    // The parcels nearest the eye, drawn between the tissue's last two steps.
    const f = support.frac ?? 1
    tmp.length = 0
    for (const q of support.parcels) {
      if (q.state !== 'moving') continue
      const x = q.was[0] + (q.p[0] - q.was[0]) * f
      const y = q.was[1] + (q.p[1] - q.was[1]) * f
      const z = q.was[2] + (q.p[2] - q.was[2]) * f
      tmp.push([x, y, z, q.amount, (x - camera.position.x) ** 2 + (z - camera.position.z) ** 2, q])
    }
    tmp.sort((a, b) => a[4] - b[4])
    for (let i = 0; i < MAX_PARCELS; i++) {
      const q = tmp[i]
      if (q) u.uParcel.value[i].set(q[0], q[1], q[2], q[3])
      else u.uParcel.value[i].set(0, 0, 0, 0)
    }
    if (!bundle) {
      // (45b, 'amber': only the tissue's response here; its direction, for each parcel drawn.)
      if (bundled) {
        for (let i = 0; i < Math.min(tmp.length, MAX_PARCELS); i++) {
          const q = tmp[i][5]
          const dx = q.p[0] - q.was[0]
          const dz = q.p[2] - q.was[2]
          const dl = Math.hypot(dx, dz)
          if (dl > 1e-6) headings.set(q.id, [dx / dl, 0, dz / dl])
          const h = headings.get(q.id) ?? [1, 0, 0]
          u.uParcelDir.value[i].set(h[0], 0, h[2])
        }
      }
      return
    }
    // (Study 45) Each bundle where its parcel is, along the way it moves (since its last step; kept when it pauses).
    const B = SUPPORT_LOOK.bundle
    const g = bundle.geometry
    const P = g.attributes.iPos.array
    const D = g.attributes.iDir.array
    const K = g.attributes.iLook.array
    const n = Math.min(tmp.length, MAX_PARCELS)
    for (let i = 0; i < n; i++) {
      const [x, y, z, amount, , q] = tmp[i]
      const dx = q.p[0] - q.was[0]
      const dz = q.p[2] - q.was[2]
      const dl = Math.hypot(dx, dz)
      if (dl > 1e-6) headings.set(q.id, [dx / dl, (q.p[1] - q.was[1]) / dl, dz / dl])
      const h = headings.get(q.id) ?? [1, 0, 0]
      const half = B.half[0] + B.half[1] * Math.sqrt(amount)
      P.set([x, y + B.lift, z], 3 * i)
      D.set(h, 3 * i)
      K.set([half, half * B.wide, q.id * 1.7 + performance.now() * 0.004], 3 * i)
      u.uParcelDir.value[i].set(h[0], 0, h[2])
    }
    // Arrived in the last moments: drawn into the ground at the receiver's foot, smaller and lower as it goes.
    let drawn = n
    const now = (support.n ?? 0) + f
    for (let k = support.arrivals.length - 1; k >= 0 && drawn < MAX_PARCELS; k--) {
      const a = support.arrivals[k]
      const age = (now - a.n) * 0.1
      if (age > B.sink) break
      if (age < 0) continue
      const left = 1 - age / B.sink
      const h = headings.get(a.id) ?? [1, 0, 0]
      const half = (B.half[0] + B.half[1] * Math.sqrt(a.amount)) * left ** 0.6
      const gy = support.groundAt(a.at[0], a.at[1])
      P.set([a.at[0], gy + support.S.lift + B.lift * left, a.at[1]], 3 * drawn)
      D.set(h, 3 * drawn)
      K.set([half, half * B.wide, a.id * 1.7 + performance.now() * 0.004], 3 * drawn)
      drawn++
    }
    if (headings.size > 256) for (const id of [...headings.keys()].slice(0, 128)) headings.delete(id)
    g.instanceCount = drawn
    g.attributes.iPos.needsUpdate = true
    g.attributes.iDir.needsUpdate = true
    g.attributes.iLook.needsUpdate = true
  })

  return (
    <>
      {/* (45d 'vein', 45e 'infused', 45f 'flow', 45g 'substrate': no thread at all; the tissue where matter passes is drawn by their own components.) */}
      <mesh ref={mesh} material={material} frustumCulled={false} renderOrder={1} visible={!['vein', 'infused', 'flow', 'substrate', 'substrate8', 'nacre', 'filament', 'opticAmber', 'opticGlass', 'opticOpal', 'opticMineral', 'opticMineralR', 'opticMineralR2', 'opticMineralR2Emerge', 'opticOpalescent', 'tissueFolded', 'tissueLaminated', 'tissueOutgrowth', 'tissueTidal'].includes(look) && !VEIN_LOOKS[look] && look !== 'veinNet' && look !== 'veinNetFinal'} />
      {bundle && <primitive object={bundle} />}
      {look === 'amber' && <SupportAmber support={support} />}
      {look === 'tissue' && <SupportTissue support={support} />}
      {look === 'vein' && <SupportVein support={support} />}
      {look === 'infused' && <SupportInfusion support={support} />}
      {look === 'flow' && <SupportAmberFlow support={support} />}
      {look === 'substrate' && <SupportSubstrateFlow support={support} />}
      {look === 'substrate8' && <SupportSubstrateFlow support={support} rules={SUBSTRATE8} />}
      {look === 'nacre' && <SupportSubstrateFlow support={support} rules={NACRE} />}
      {look === 'filament' && <SupportSubstrateFlow support={support} rules={FILAMENT} />}
      {look === 'opticAmber' && <SupportSubstrateFlow support={support} rules={OPTIC_AMBER} />}
      {look === 'opticGlass' && <SupportSubstrateFlow support={support} rules={OPTIC_GLASS} />}
      {look === 'opticOpal' && <SupportSubstrateFlow support={support} rules={OPTIC_OPAL} />}
      {look === 'opticMineral' && <SupportSubstrateFlow support={support} rules={OPTIC_MINERAL} />}
      {look === 'opticMineralR' && <SupportSubstrateFlow support={support} rules={OPTIC_MINERAL_R} />}
      {look === 'opticMineralR2' && <SupportSubstrateFlow support={support} rules={OPTIC_MINERAL_R2} />}
      {look === 'opticMineralR2Emerge' && <SupportSubstrateFlow support={support} rules={OPTIC_MINERAL_R2_EMERGE} />}
      {/* (B03b: the living tissue, world-anchored, and b01i's matter through it without its sleeve.) */}
      {TISSUE_LOOKS[look] && <SupportSubstrateFlow support={support} rules={OPTIC_MINERAL_R2_TISSUE} />}
      {TISSUE_LOOKS[look] && <LivingTissue support={support} morph={TISSUE_LOOKS[look]} />}
      {/* (B03b-2: the tidal lamination, one continuous tissue; b01i's matter through it as above.) */}
      {look === 'tissueTidal' && <SupportSubstrateFlow support={support} rules={OPTIC_MINERAL_R2_TISSUE} />}
      {look === 'tissueTidal' && <TidalTissue support={support} />}
      {/* (B03b-3: the substrate vein on one join, b01i's matter through it as above.) */}
      {VEIN_LOOKS[look] && <SupportSubstrateFlow support={support} rules={VEIN_MATTER[look] ?? OPTIC_MINERAL_R2_TISSUE} />}
      {VEIN_LOOKS[look] && VEIN_LOOKS[look] !== 'none' && <VeinStudy support={support} variant={VEIN_LOOKS[look]} />}
      {/* (B03b-6: the vein across the network, its matter carried within it.) */}
      {look === 'veinNet' && <SupportSubstrateFlow support={support} rules={OPTIC_MINERAL_R2_VEIN} />}
      {look === 'veinNet' && <VeinNetwork support={support} />}
      {/* (B03b-7: the final candidate, grounded and continuous.) */}
      {look === 'veinNetFinal' && <SupportSubstrateFlow support={support} rules={OPTIC_MINERAL_R2_VEIN} />}
      {look === 'veinNetFinal' && <VeinNetwork support={support} refine />}
      {look === 'opticOpalescent' && <SupportSubstrateFlow support={support} rules={OPTIC_OPALESCENT} />}
    </>
  )
}
