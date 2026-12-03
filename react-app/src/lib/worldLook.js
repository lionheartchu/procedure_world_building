import * as THREE from 'three'

/**
 * Study 89 (docs/89, C06-A): four art directions for the whole world, an experimental look (`?world=A|B|C|D`; `ref`
 * the Habitat as drawn). Each sets the world's own colour sources, element by element, with designed relationships:
 * the sky, fog and exposure; the terrain's ramp, its light and shadow; the water; the membranes' and tissue's ramps and
 * light; the formations' glass; the ground skins; the deposits; the scene's lights. The shaders, their lighting and
 * optics are unchanged: this is not a filter over the frame. A colour an element holds that a direction does not name is
 * mapped by its own lightness onto that element's ramp. Signal, cue and core colours are left as they are.
 */

const L = (hex) => new THREE.Color(hex)
const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b

export const WORLD_LOOKS = {
  // A clear, hydrated world: glacial blue and muted cyan in its depths and water, periwinkle and lavender in its middle
  // tones, a pale warm light against cool shadow, delicate pink only where light reflects (glints, rims, the sky's glow).
  A: {
    label: 'Glacial Reverie',
    background: '#D0E0EA', haze: '#B6CCDE', fog: 0.017, exposure: 0.95,
    lights: { ambient: ['#7DA0C4', 1.1], key: ['#F4ECEE', 1.5], fill: ['#3A5A82', 0.5] },
    sky: { set: { uHorizon: '#E0ECF0', uMid: '#A8C2E0', uZenith: '#4C6AA4', uGlow: '#F8D6E0' }, glowGain: 0.7 },
    water: { set: { uShallow: '#3A8496', uDeepWater: '#164A5E', uHorizon: '#C6D8EA', uZenith: '#4C6AA4', uGlint: '#FFE4EA' }, ramp: ['#164A5E', '#3A8496', '#C6D8EA'] },
    terrain: {
      set: { uDeepBasin: '#1C3550', uSubmerged: '#23506A', uWetMargin: '#2C6E86', uFlats: '#5578AE', uMidLavender: '#8A92CE', uCrest: '#DCDDF2', uSkyAmbient: '#86A6D0', uGroundAmbient: '#22405E', uLightColor: '#FFF0EE', uSedimentTint: '#C8D6EE', uShadowHue: '#2C4A80', uHaze: '#B6CCDE', uMint: '#A6E4DA' },
      ramp: ['#1C3550', '#5578AE', '#8A92CE', '#DCDDF2'],
    },
    form: {
      set: { uDeep: '#3C5C8A', uMid: '#88A8D4', uPale: '#D0DEF2', uBright: '#F0F6FA', uRim: '#F6D2DC', uMint: '#A6E4DA', uLightColor: '#EEF2F8', uSkyAmbient: '#7096C0', uGroundAmbient: '#22395A' },
      ramp: ['#3C5C8A', '#88A8D4', '#D0DEF2', '#F0F6FA'],
    },
    tissue: {
      set: { uMid: '#6D8FB6', uBright: '#DCE9F3', uSediment: '#D0E2EE', uLightColor: '#9DB6D2', uSkyAmbient: '#4C6A8C', uGroundAmbient: '#1F3450' },
      ramp: ['#2E4A6E', '#6D8FB6', '#B6CEE4', '#DCE9F3'],
    },
    glass: {
      set: { uIce: '#BEE6EE', uPeri: '#94A6DC', uOpal: '#C4C6EE', uPearl: '#E9EFF5', uRose: '#F0C8D6', uChamp: '#F4E2DA', uCrust: '#7D96B8', uDeep: '#3D6A9A', uHorizon: '#E0ECF0', uZenith: '#4C6AA4', uLightColor: '#FFF0EE', uSky: '#86A6D0', uGround: '#22405E' },
      ramp: ['#3D6A9A', '#93A9DA', '#E9EFF5'],
    },
    skin: {
      set: { uPearl: '#E4ECF2', uLav: '#A8B9D6', uGrey: '#98A9C2', uMist: '#A4C2D4', uLilac: '#BEC8E4', uEdge: '#6C86A8', uChamp: '#EADFD8', uLightColor: '#F4ECEE', uSky: '#7DA0C4', uGround: '#253E58' },
      ramp: ['#3A5A82', '#98A9C2', '#E4ECF2'],
    },
    crystal: { set: { uDeep: '#7FA8D2', uPale: '#DCEEF6', uChamp: '#EEE2DC' }, ramp: ['#3A5A82', '#7FA8D2', '#DCEEF6'] },
    residue: { deep: [0.88, 0.95, 1.0], silver: [0.34, 0.36, 0.44] },
    vein: { set: { uPearl: '#E6F0F4', uLav: '#9CB8D8', uBlue: '#4E86A6', uSmoky: '#6C88A8', uCore: '#BEE2EC', uSky: '#C6D8EA' }, ramp: ['#2C5A78', '#6C88A8', '#E6F0F4'] },
  },
  // A softer, emotional world: dusty lavender and mauve ground over slate-blue shadow, pearl and rose catching a
  // champagne light; the sky warm at its horizon and cool above, so the rose is in the light and the depth, not on every
  // surface.
  B: {
    label: 'Opalescent Dusk',
    background: '#E0CFD6', haze: '#CAB6C8', fog: 0.02, exposure: 0.94,
    lights: { ambient: ['#9A8CB0', 1.1], key: ['#F6E4D2', 1.5], fill: ['#48507E', 0.5] },
    sky: { set: { uHorizon: '#F0DAD0', uMid: '#C0ABC8', uZenith: '#5A6698', uGlow: '#F8E4CA' }, glowGain: 0.6 },
    water: { set: { uShallow: '#5C6C96', uDeepWater: '#2C3460', uHorizon: '#DCC8C8', uZenith: '#5A6698', uGlint: '#FFEEDC' }, ramp: ['#2C3460', '#5C6C96', '#DCC8C8'] },
    terrain: {
      set: { uDeepBasin: '#2C3460', uSubmerged: '#3E4878', uWetMargin: '#585C88', uFlats: '#806E98', uMidLavender: '#A890B0', uCrest: '#ECD8DA', uSkyAmbient: '#9C90B8', uGroundAmbient: '#343860', uLightColor: '#FAE6D0', uSedimentTint: '#DCCAD2', uShadowHue: '#34426E', uHaze: '#CAB6C8', uMint: '#E8CFC0' },
      ramp: ['#2C3460', '#806E98', '#A890B0', '#ECD8DA'],
    },
    form: {
      set: { uDeep: '#5A5884', uMid: '#B4A2C0', uPale: '#E6D8E0', uBright: '#FAF1EC', uRim: '#F4D8C0', uMint: '#E6C2CC', uLightColor: '#F6E6DA', uSkyAmbient: '#8C84AC', uGroundAmbient: '#323256' },
      ramp: ['#5A5884', '#B4A2C0', '#E6D8E0', '#FAF1EC'],
    },
    tissue: {
      set: { uMid: '#9A8AAC', uBright: '#EEDEE2', uSediment: '#E2D0D4', uLightColor: '#C4B2C6', uSkyAmbient: '#6C668E', uGroundAmbient: '#2C2C4C' },
      ramp: ['#3E3E64', '#9A8AAC', '#CDB8C8', '#EEDEE2'],
    },
    glass: {
      set: { uIce: '#D6DFF0', uPeri: '#A6A4D0', uOpal: '#D4C4DC', uPearl: '#F2E8EA', uRose: '#E6BCC8', uChamp: '#F2DEC4', uCrust: '#988AA6', uDeep: '#586296', uHorizon: '#F0DAD0', uZenith: '#5A6698', uLightColor: '#F6E4D2', uSky: '#9A8CB0', uGround: '#39385A' },
      ramp: ['#586296', '#A6A4D0', '#F2E8EA'],
    },
    skin: {
      set: { uPearl: '#F0E6E6', uLav: '#B8A8C4', uGrey: '#A69AB2', uMist: '#B2AECA', uLilac: '#D0C0D4', uEdge: '#7C7096', uChamp: '#F0DECA', uLightColor: '#F6E4D2', uSky: '#9A8CB0', uGround: '#39385A' },
      ramp: ['#48507E', '#A69AB2', '#F0E6E6'],
    },
    crystal: { set: { uDeep: '#A68EBC', uPale: '#F2E6EC', uChamp: '#F2E0C8' }, ramp: ['#48507E', '#A68EBC', '#F2E6EC'] },
    residue: { deep: [0.94, 0.89, 0.95], silver: [0.42, 0.36, 0.33] },
    vein: { set: { uPearl: '#F2E6E8', uLav: '#A49CC4', uBlue: '#5C6C96', uSmoky: '#7A7494', uCore: '#E8D2D8', uSky: '#DCC8C8' }, ramp: ['#3E4878', '#7A7494', '#F2E6E8'] },
  },
  // A quiet, unfamiliar world: muted celadon and pale mineral green over grey-teal depths, a pearl light, misty
  // lavender in its shadows and at its membranes' rims, so the green is always held between grey-blue and lavender.
  C: {
    label: 'Celadon Silence',
    background: '#D2DAD6', haze: '#C2CCCA', fog: 0.022, exposure: 0.94,
    lights: { ambient: ['#9AAEAC', 1.1], key: ['#F2F0E6', 1.5], fill: ['#5A5C88', 0.5] },
    sky: { set: { uHorizon: '#E0E8DE', uMid: '#AEBEBA', uZenith: '#6A6E8E', uGlow: '#F0EAE4' }, glowGain: 0.45 },
    water: { set: { uShallow: '#5A8480', uDeepWater: '#2C4856', uHorizon: '#CCD6D0', uZenith: '#6A6E8E', uGlint: '#F4F2EA' }, ramp: ['#2C4856', '#5A8480', '#CCD6D0'] },
    terrain: {
      set: { uDeepBasin: '#2A3E52', uSubmerged: '#3C5868', uWetMargin: '#5A7A74', uFlats: '#7E9A8E', uMidLavender: '#A8BCAE', uCrest: '#E4E8DE', uSkyAmbient: '#9AAEAC', uGroundAmbient: '#3A4458', uLightColor: '#F2F0E6', uSedimentTint: '#D4DCD2', uShadowHue: '#5A5C88', uHaze: '#C2CCCA', uMint: '#B6DAC4' },
      ramp: ['#2A3E52', '#7E9A8E', '#A8BCAE', '#E4E8DE'],
    },
    form: {
      set: { uDeep: '#4E6478', uMid: '#A6BCB4', uPale: '#DCE6DE', uBright: '#F2F5F0', uRim: '#D0C8E4', uMint: '#B6DAC4', uLightColor: '#F0F2EA', uSkyAmbient: '#82989A', uGroundAmbient: '#343E54' },
      ramp: ['#4C6474', '#A4BAB2', '#DAE4DC', '#F2F5F0'],
    },
    tissue: {
      set: { uMid: '#8A9E94', uBright: '#E0E6DE', uSediment: '#D2DAD0', uLightColor: '#AEBCB2', uSkyAmbient: '#5C706E', uGroundAmbient: '#243436' },
      ramp: ['#34484E', '#8A9E94', '#BAC8BE', '#E0E6DE'],
    },
    glass: {
      set: { uIce: '#CDE2DA', uPeri: '#A4B2CC', uOpal: '#C6C4DA', uPearl: '#ECEEE8', uRose: '#DACAD4', uChamp: '#E8E4D2', uCrust: '#8A9A94', uDeep: '#486676', uHorizon: '#DCE5DC', uZenith: '#5A6A84', uLightColor: '#EEEDE4', uSky: '#8CA0A2', uGround: '#31444C' },
      ramp: ['#486676', '#A4B2CC', '#ECEEE8'],
    },
    skin: {
      set: { uPearl: '#E6EAE4', uLav: '#AAB2BE', uGrey: '#9EAAA6', uMist: '#A6BAB4', uLilac: '#C2C4D4', uEdge: '#6C7E7E', uChamp: '#E4E0CE', uLightColor: '#EEEDE4', uSky: '#8CA0A2', uGround: '#31444C' },
      ramp: ['#4A5478', '#9EAAA6', '#E6EAE4'],
    },
    crystal: { set: { uDeep: '#86A29E', uPale: '#E2ECE8', uChamp: '#E6E0D0' }, ramp: ['#4A5478', '#86A29E', '#E2ECE8'] },
    residue: { deep: [0.91, 0.95, 0.93], silver: [0.34, 0.37, 0.35] },
    vein: { set: { uPearl: '#E8EEE8', uLav: '#ACB4CC', uBlue: '#5A8480', uSmoky: '#76908A', uCore: '#CFE4DA', uSky: '#CCD6D0' }, ramp: ['#3C5868', '#76908A', '#E8EEE8'] },
  },
  // A darker world: deep indigo ground and air, icy moonlight on the translucent bodies' rims and crests, violet in
  // their depth, a little rose held inside them; luminosity restrained, depth carried by darkness and fog.
  D: {
    label: 'Nocturnal Bloom',
    background: '#18163A', haze: '#262456', fog: 0.03, exposure: 1.0,
    lights: { ambient: ['#2A2A5E', 1.1], key: ['#C4C8E4', 1.5], fill: ['#18163E', 0.5] },
    sky: { set: { uHorizon: '#3E3A70', uMid: '#221E50', uZenith: '#0A0A24', uGlow: '#9CB0E0' }, glowGain: 0.55 },
    water: { set: { uShallow: '#1C2050', uDeepWater: '#0A0A28', uHorizon: '#36346C', uZenith: '#0A0A24', uGlint: '#CCDCFF' }, ramp: ['#0A0A28', '#1C2050', '#36346C'] },
    terrain: {
      set: { uDeepBasin: '#0C0A20', uSubmerged: '#17143A', uWetMargin: '#201C4C', uFlats: '#2E2654', uMidLavender: '#403670', uCrest: '#7A78AE', uSkyAmbient: '#2E2C60', uGroundAmbient: '#0E0C22', uLightColor: '#C4C8E4', uSedimentTint: '#6E6898', uShadowHue: '#16123E', uHaze: '#262456', uMint: '#C49AB8' },
      ramp: ['#0C0A20', '#2E2654', '#403670', '#7A78AE'],
    },
    form: {
      set: { uDeep: '#201E56', uMid: '#5652A0', uPale: '#8E96CC', uBright: '#C6D0F0', uRim: '#A8CCF2', uMint: '#CC9CBE', uLightColor: '#C0C8E8', uSkyAmbient: '#2A2C64', uGroundAmbient: '#0C0E2A' },
      ramp: ['#201E56', '#5652A0', '#8E96CC', '#C6D0F0'],
    },
    tissue: {
      set: { uMid: '#3A4080', uBright: '#8A96D0', uSediment: '#7480B6', uLightColor: '#7C8EC6', uSkyAmbient: '#242C5E', uGroundAmbient: '#0A0C24' },
      ramp: ['#12163E', '#3A4080', '#5E66A8', '#8A96D0'],
    },
    glass: {
      set: { uIce: '#A6C6F0', uPeri: '#686EBE', uOpal: '#8C7EC6', uPearl: '#C0C8E8', uRose: '#C692B6', uChamp: '#D6C6DA', uCrust: '#2C3066', uDeep: '#1C225E', uHorizon: '#464A84', uZenith: '#0B0D2A', uLightColor: '#B6CCF0', uSky: '#2C3870', uGround: '#0C0E26' },
      ramp: ['#1C225E', '#686EBE', '#C0C8E8'],
    },
    skin: {
      set: { uPearl: '#98A2CE', uLav: '#484E8E', uGrey: '#3C4276', uMist: '#58689E', uLilac: '#686CAE', uEdge: '#1C2050', uChamp: '#A696BE', uLightColor: '#B6CCF0', uSky: '#2C3870', uGround: '#0C0E26' },
      ramp: ['#1C2050', '#3C4276', '#98A2CE'],
    },
    crystal: { set: { uDeep: '#485AA6', uPale: '#B4C8F0', uChamp: '#C6B2D2' }, ramp: ['#1C2050', '#485AA6', '#B4C8F0'] },
    residue: { deep: [0.9, 0.86, 0.98], silver: [0.2, 0.18, 0.3] },
    vein: { set: { uPearl: '#A8B0D8', uLav: '#4E4C90', uBlue: '#1C2050', uSmoky: '#2E2C5E', uCore: '#8EA8DC', uSky: '#36346C' }, ramp: ['#14123A', '#2E2C5E', '#A8B0D8'] },
  },
}

function kindOf(m) {
  const u = m.uniforms
  if (!u) return null
  if (u.uDeepBasin) return 'terrain'
  if (u.uShallow && u.uDeepWater) return 'water'
  if (u.uShallow && u.uVeilLift) return 'stream'
  if (u.uSmoky && u.uCore && u.uLav) return 'vein'
  if (u.uHarmony) return 'glass'
  if (u.uLilac && u.uEdge) return 'skin'
  if (u.uPass && u.uDeepM) return 'residue'
  if (u.uGraze) return 'tissue'
  if (u.uPores || u.uFibre) return 'form'
  if (u.uGlow && u.uMid && u.uHorizon) return 'sky'
  if (u.uPale && u.uDeep && u.uChamp) return 'crystal'
  return null
}

// A ramp sampled at a lightness: its stops ordered by their own lightness, interpolated (linear light).
function rampAt(stops, l) {
  const cs = stops.map(L).sort((a, b) => lum(a) - lum(b))
  if (l <= lum(cs[0])) return cs[0].clone()
  for (let i = 1; i < cs.length; i++) {
    const a = lum(cs[i - 1]), b = lum(cs[i])
    if (l <= b) return cs[i - 1].clone().lerp(cs[i], (l - a) / Math.max(b - a, 1e-6))
  }
  return cs[cs.length - 1].clone()
}

// The Habitat's ground descriptor: the terrain and the water copy its colours every frame (components/Terrain.jsx), so
// a look is laid on it, not on their uniforms.
let GROUND = null
const GROUND_ORIGINAL = new Map()
/** The Habitat's ground descriptor (its colours are THREE.Color objects the terrain and water copy each frame). */
export function registerWorldGround(ground) {
  GROUND = ground
}
function lookGround(look) {
  if (!GROUND) return
  const keep = (key, c) => {
    if (!GROUND_ORIGINAL.has(c)) GROUND_ORIGINAL.set(c, c.clone())
    return GROUND_ORIGINAL.get(c)
  }
  const T = look?.terrain
  if (GROUND.colours) {
    for (const [name, c] of Object.entries(GROUND.colours)) {
      if (!c?.isColor) continue
      const orig = keep(name, c)
      if (!look) c.copy(orig)
      else if (T.set[name]) c.set(T.set[name])
      else c.copy(rampAt(T.ramp, lum(orig)))
    }
  }
  const W = look?.water?.set
  for (const [key, uname] of [['skyHorizon', 'uHorizon'], ['skyZenith', 'uZenith'], ['waterShallow', 'uShallow'], ['waterDeep', 'uDeepWater']]) {
    const c = GROUND[key]
    if (!c?.isColor) continue
    const orig = keep(key, c)
    if (W?.[uname]) c.set(W[uname])
    else c.copy(orig)
  }
}

// What the world held before a look, to give back with `ref`.
const ORIGINAL = new Map()
const SCENE_ORIGINAL = { saved: false }
function remember(m, name, value) {
  let o = ORIGINAL.get(m)
  if (!o) ORIGINAL.set(m, (o = {}))
  if (!(name in o)) o[name] = value.clone()
  return o[name]
}

/** Applies one look to every material the scene holds now (`ref`: the Habitat as drawn). */
export function applyWorldLook(scene, gl, name) {
  const look = WORLD_LOOKS[name] ?? null
  const lights = []
  if (!SCENE_ORIGINAL.saved && scene) {
    SCENE_ORIGINAL.saved = true
    SCENE_ORIGINAL.background = scene.background?.isColor ? scene.background.clone() : null
    SCENE_ORIGINAL.fog = scene.fog ? { color: scene.fog.color.clone(), density: scene.fog.density } : null
    SCENE_ORIGINAL.exposure = gl?.toneMappingExposure
    SCENE_ORIGINAL.lights = []
  }
  const seen = new Set()
  scene.traverse((o) => {
    if (o.isLight && (o.isAmbientLight || o.isDirectionalLight)) lights.push(o)
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
    for (const m of ms) {
      if (seen.has(m)) continue
      seen.add(m)
      const kind = kindOf(m)
      if (!kind) continue
      // (The streams' water takes the water's palette.)
      const P = look?.[kind === 'stream' ? 'water' : kind]
      for (const [uname, uni] of Object.entries(m.uniforms)) {
        const v = uni?.value
        if (!v) continue
        if (kind === 'residue' && (uname === 'uDeepM' || uname === 'uSilverS') && v.isVector3) {
          const orig = remember(m, uname, v)
          const set = look ? (uname === 'uDeepM' ? P.deep : P.silver) : null
          if (set) v.set(...set)
          else v.copy(orig)
          continue
        }
        if (!v.isColor || /^u(Sig|Cue|Core)/.test(uname)) continue
        const orig = remember(m, uname, v)
        if (!look) v.copy(orig)
        else if (P?.set?.[uname]) v.set(P.set[uname])
        else if (P?.ramp) v.copy(rampAt(P.ramp, lum(orig)))
      }
      if (kind === 'sky' && m.uniforms.uGlowGain) {
        const orig = remember(m, 'uGlowGain', { clone: () => m.uniforms.uGlowGain.value })
        m.uniforms.uGlowGain.value = look ? (P.glowGain ?? orig) : orig
      }
    }
  })
  lookGround(look)
  // The scene's lights, its background, fog and exposure.
  if (SCENE_ORIGINAL.lights.length === 0) for (const l of lights) SCENE_ORIGINAL.lights.push({ l, color: l.color.clone(), intensity: l.intensity })
  const dirs = lights.filter((l) => l.isDirectionalLight).sort((a, b) => b.intensity - a.intensity)
  for (const rec of SCENE_ORIGINAL.lights) {
    rec.l.color.copy(rec.color)
    rec.l.intensity = rec.intensity
  }
  if (look) {
    const amb = lights.find((l) => l.isAmbientLight)
    if (amb) amb.color.set(look.lights.ambient[0])
    if (dirs[0]) dirs[0].color.set(look.lights.key[0])
    if (dirs[1]) dirs[1].color.set(look.lights.fill[0])
  }
  if (scene.background?.isColor) scene.background.copy(look ? L(look.background) : SCENE_ORIGINAL.background ?? scene.background)
  if (scene.fog) {
    scene.fog.color.copy(look ? L(look.haze) : SCENE_ORIGINAL.fog.color)
    scene.fog.density = look ? look.fog : SCENE_ORIGINAL.fog.density
  }
  if (gl && SCENE_ORIGINAL.exposure != null) gl.toneMappingExposure = look ? look.exposure : SCENE_ORIGINAL.exposure
  return look ? look.label : 'ref'
}
