import * as THREE from 'three'
import { WORLD_ZONE, setWorldZone } from './worldZone'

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
  // ---- docs/90: colour distributed by material, depth and condition, not a dominant hue ----
  // Fading Opal: deep slate-blue and violet foundations beneath dusty lilac and rose; pale weathered mineral deposits
  // in nacre layers (rose, lilac, mineral green, pearl); cool translucent membrane interiors with faded warm edges;
  // formations clear, aged and clouded; a rose horizon over cool water, a cool grey haze.
  FO: {
    label: 'Fading Opal',
    background: '#B4A8C0', haze: '#A2A6B6', fog: 0.022, exposure: 0.92,
    lights: { ambient: ['#8A86AC', 1.1], key: ['#F2DCCC', 1.5], fill: ['#3A4066', 0.5] },
    sky: { set: { uHorizon: '#DDB6C0', uMid: '#7E7CA6', uZenith: '#343A60', uGlow: '#F2D2C8' }, glowGain: 0.6 },
    water: { set: { uShallow: '#3E4A70', uDeepWater: '#1E2440', uHorizon: '#D8B8C0', uZenith: '#343A60', uGlint: '#F6E0D8' }, ramp: ['#1E2440', '#3E4A70', '#D8B8C0'] },
    terrain: {
      set: { uDeepBasin: '#262B48', uSubmerged: '#343A5E', uWetMargin: '#464A6C', uFlats: '#646384', uMidLavender: '#8C88AA', uCrest: '#D8CCD4', uSkyAmbient: '#8A86AC', uGroundAmbient: '#2E3250', uLightColor: '#F2DCCC', uSedimentTint: '#DCD2CC', uShadowHue: '#2C3258', uHaze: '#A2A6B6', uMint: '#D6C8C2' },
      ramp: ['#262B48', '#646384', '#8C88AA', '#D8CCD4'],
    },
    form: { set: { uDeep: '#46486E', uMid: '#9A94B8', uPale: '#D6D0DE', uBright: '#EEE8EC', uRim: '#E8CCC4', uMint: '#D6C2CC', uLightColor: '#F2E2D8', uSkyAmbient: '#7E7AA2', uGroundAmbient: '#2A2C48' }, ramp: ['#46486E', '#9A94B8', '#D6D0DE', '#EEE8EC'] },
    tissue: { set: { uMid: '#7E7A9E', uBright: '#DCD2DC', uSediment: '#DCD2CC', uLightColor: '#C2B4C4', uSkyAmbient: '#66648A', uGroundAmbient: '#2A2C48' }, ramp: ['#343A5E', '#7E7A9E', '#B8AEC4', '#DCD2DC'] },
    glass: { set: { uIce: '#C4CCDC', uPeri: '#9A98C0', uOpal: '#C8B8CC', uPearl: '#E8E2DE', uRose: '#D8B4BE', uChamp: '#E6D4C4', uCrust: '#6E6A88', uDeep: '#3E4468', uHorizon: '#E2BFC4', uZenith: '#3A4066', uLightColor: '#F2DCCC', uSky: '#8A86AC', uGround: '#2E3250' }, ramp: ['#3E4468', '#9A98C0', '#E8E2DE'] },
    skin: { set: { uPearl: '#E2DAD4', uLav: '#A49CB8', uGrey: '#9890A8', uMist: '#A8AEB6', uLilac: '#C2B6CC', uEdge: '#5E5A7E', uChamp: '#E4D6C8', uLightColor: '#F2DCCC', uSky: '#8A86AC', uGround: '#2E3250' }, ramp: ['#3A4066', '#9890A8', '#E2DAD4'] },
    crystal: { set: { uDeep: '#8E86AE', uPale: '#E6DEE2', uChamp: '#E6D6C6' }, ramp: ['#3A4066', '#8E86AE', '#E6DEE2'] },
    residue: { deep: [0.92, 0.9, 0.96], silver: [0.34, 0.32, 0.36] },
    vein: { set: { uPearl: '#E6DCDA', uLav: '#9C96BC', uBlue: '#3E4A70', uSmoky: '#6A6688', uCore: '#D8C4C8', uSky: '#D8B8C0' }, ramp: ['#2E3456', '#6A6688', '#E6DCDA'] },
    zone: {
      on: [0.8, 0.18, 0.8, 0.5],
      filmLight: 0.75,
      interior: 0.75,
      ground: ['#2A3050', '#58608E', '#9A86A8', '#CBBCC8', '#3C4470', '#C8C2D0'],
      water: ['#44506E', '#1C2240', '#6A6E8C'],
      film: ['#DCC0BC', '#A4B2CC', '#4E4C7A', '#B8A6C4', '#E8C8B0'],
      glass: ['#C0A6BA', '#9C98C4', '#9CB4A6', '#D0CCCC'],
      deposit: [[0.38, 0.3, 0.36], [0.3, 0.32, 0.4], [0.28, 0.36, 0.32]],
      optics: [0.7, 0.7, 0.7, 0.6],
    },
  },
  // Astral Abyss: a dark world, deep ocean and night sky at once: indigo and near-black water, deep teal concentrations
  // in the ground's shadows and blue-violet on its steep faces; mostly transparent bodies, sparse icy cyan at their thin
  // edges, lilac and violet in their folds, a little rose; formations dark opal (teal, blue-violet, violet in depth).
  AA: {
    label: 'Astral Abyss',
    background: '#0E1428', haze: '#1A2440', fog: 0.032, exposure: 1.0,
    lights: { ambient: ['#1E2A48', 1.1], key: ['#A8C4D8', 1.5], fill: ['#241E48', 0.5] },
    sky: { set: { uHorizon: '#2A3A58', uMid: '#141C38', uZenith: '#070A1A', uGlow: '#5E8CA8' }, glowGain: 0.5 },
    water: { set: { uShallow: '#0E2234', uDeepWater: '#040A16', uHorizon: '#2A3A58', uZenith: '#070A1A', uGlint: '#9EC8E0' }, ramp: ['#040A16', '#0E2234', '#2A3A58'] },
    terrain: {
      set: { uDeepBasin: '#080C1C', uSubmerged: '#0E1630', uWetMargin: '#142440', uFlats: '#1C2C48', uMidLavender: '#283A5A', uCrest: '#5A7494', uSkyAmbient: '#1E2A48', uGroundAmbient: '#0A0E20', uLightColor: '#A8C4D8', uSedimentTint: '#46647E', uShadowHue: '#121A3A', uHaze: '#1A2440', uMint: '#7CC4D8' },
      ramp: ['#080C1C', '#1C2C48', '#283A5A', '#5A7494'],
    },
    form: { set: { uDeep: '#141C3C', uMid: '#34426E', uPale: '#5A6E9A', uBright: '#8EA4C8', uRim: '#9CD4E6', uMint: '#C4A6D2', uLightColor: '#A4BCD4', uSkyAmbient: '#1E2A48', uGroundAmbient: '#0A0E22' }, ramp: ['#141C3C', '#34426E', '#5A6E9A', '#8EA4C8'] },
    tissue: { set: { uMid: '#1E2C4C', uBright: '#4E6488', uSediment: '#3C5E74', uLightColor: '#5A7494', uSkyAmbient: '#141E38', uGroundAmbient: '#080C1C' }, ramp: ['#0C1228', '#1E2C4C', '#34486C', '#4E6488'] },
    glass: { set: { uIce: '#7ABACC', uPeri: '#5A64A8', uOpal: '#7C70B8', uPearl: '#9CA8C8', uRose: '#B48AB0', uChamp: '#B8A8C0', uCrust: '#1A2440', uDeep: '#10183C', uHorizon: '#2A3A58', uZenith: '#070A1A', uLightColor: '#A8C4D8', uSky: '#1E2A48', uGround: '#0A0E20' }, ramp: ['#10183C', '#5A64A8', '#9CA8C8'] },
    skin: { set: { uPearl: '#5E7494', uLav: '#2E3460', uGrey: '#262C50', uMist: '#2E4A62', uLilac: '#44406E', uEdge: '#101634', uChamp: '#6E6488', uLightColor: '#A8C4D8', uSky: '#1E2A48', uGround: '#0A0E20' }, ramp: ['#101634', '#262C50', '#5E7494'] },
    crystal: { set: { uDeep: '#2E4E8E', uPale: '#8EB8D8', uChamp: '#9C88B8' }, ramp: ['#101634', '#2E4E8E', '#8EB8D8'] },
    residue: { deep: [0.86, 0.9, 0.98], silver: [0.1, 0.18, 0.24] },
    vein: { set: { uPearl: '#6C88A8', uLav: '#3A3A78', uBlue: '#0E2234', uSmoky: '#1E2A48', uCore: '#7CC4D8', uSky: '#2A3A58' }, ramp: ['#0A1024', '#1E2A48', '#6C88A8'] },
    motes: '#9CC4DC',
    zone: {
      on: [1.0, 0.12, 0.6, 0.6],
      filmLight: 0.75,
      interior: 0.4,
      groundRim: 1.6,
      ground: ['#0E2436', '#182244', '#1C4858', '#4E7090', '#3A3270', '#3A6478'],
      water: ['#0E2A3A', '#050A18', '#1E3E54'],
      film: ['#8ED4E6', '#24305A', '#3E7E92', '#7A5AA0', '#C898BC'],
      glass: ['#1E5A6A', '#3A3A88', '#6A4E98', '#2A3458'],
      deposit: [[0.08, 0.2, 0.24], [0.14, 0.12, 0.26], [0.2, 0.16, 0.24]],
      optics: [0.85, 0.8, 0.8, 0.8],
    },
  },
  // Chromatic Estuary: Glacial Reverie's deep teal water and lavender land as the starting relationship, more hues
  // belonging to different materials and conditions: turquoise mineral shallows and channels, lavender and rose-lilac
  // land meeting along flowing boundaries, pale mineral cyan in its sediment, fluorite zoning (teal, violet, rose-lilac,
  // clear) through its formations, clear cool membranes with selective warm reflections, pearl crests.
  CE: {
    label: 'Chromatic Estuary',
    background: '#CCD6DE', haze: '#B4C4CC', fog: 0.018, exposure: 0.95,
    lights: { ambient: ['#8AA4C0', 1.1], key: ['#FFF2EA', 1.5], fill: ['#3E5A78', 0.5] },
    sky: { set: { uHorizon: '#E2DCDC', uMid: '#9AB0C8', uZenith: '#4A6488', uGlow: '#F0D8D4' }, glowGain: 0.5 },
    water: { set: { uShallow: '#3E8A98', uDeepWater: '#1A3A52', uHorizon: '#D8DCE0', uZenith: '#4A6488', uGlint: '#FFEDE6' }, ramp: ['#1A3A52', '#3E8A98', '#D8DCE0'] },
    terrain: {
      set: { uDeepBasin: '#1E3048', uSubmerged: '#2A4A62', uWetMargin: '#3E6E80', uFlats: '#8A84B8', uMidLavender: '#A29DC7', uCrest: '#E0D4DA', uSkyAmbient: '#8AA4C0', uGroundAmbient: '#283C56', uLightColor: '#FFF2EA', uSedimentTint: '#C8C4DC', uShadowHue: '#2C3E66', uHaze: '#B4C4CC', uMint: '#9CD4D0' },
      ramp: ['#1E3048', '#8A84B8', '#A29DC7', '#E0D4DA'],
    },
    form: { set: { uDeep: '#3C5478', uMid: '#8EA8C8', uPale: '#CFDCE8', uBright: '#F2F4F6', uRim: '#EEC8C4', uMint: '#9CD4D0', uLightColor: '#F6F0EC', uSkyAmbient: '#7E98B8', uGroundAmbient: '#26384E' }, ramp: ['#3C5478', '#8EA8C8', '#CFDCE8', '#F2F4F6'] },
    tissue: { set: { uMid: '#7E8CB8', uBright: '#D8E2EC', uSediment: '#A8D0D0', uLightColor: '#B4C4DC', uSkyAmbient: '#5E7896', uGroundAmbient: '#22344C' }, ramp: ['#2A4060', '#7E8CB8', '#B0BCD8', '#D8E2EC'] },
    glass: { set: { uIce: '#9CD4DA', uPeri: '#8C8CD0', uOpal: '#B8A8D8', uPearl: '#E6E2E6', uRose: '#DEB2C2', uChamp: '#EED8C8', uCrust: '#4A5A80', uDeep: '#2E4C78', uHorizon: '#E2DCDC', uZenith: '#4A6488', uLightColor: '#FFF2EA', uSky: '#8AA4C0', uGround: '#283C56' }, ramp: ['#2E4C78', '#8C8CD0', '#E6E2E6'] },
    skin: { set: { uPearl: '#E2E6EA', uLav: '#9C98C4', uGrey: '#8E9CB4', uMist: '#8EBCC0', uLilac: '#B8A8CC', uEdge: '#4A6A84', uChamp: '#E8D8CC', uLightColor: '#FFF2EA', uSky: '#8AA4C0', uGround: '#283C56' }, ramp: ['#3E5A78', '#8E9CB4', '#E2E6EA'] },
    crystal: { set: { uDeep: '#6C78C0', uPale: '#D8EEF0', uChamp: '#EED8CC' }, ramp: ['#3E5A78', '#6C78C0', '#D8EEF0'] },
    residue: { deep: [0.9, 0.96, 0.98], silver: [0.36, 0.38, 0.42] },
    vein: { set: { uPearl: '#E2EEF0', uLav: '#9C9CCC', uBlue: '#3E8A98', uSmoky: '#5A7890', uCore: '#AEE0E0', uSky: '#D8DCE0' }, ramp: ['#2A4A62', '#5A7890', '#E2EEF0'] },
    zone: {
      on: [0.85, 0.22, 0.55, 0.35],
      filmLight: 0.75,
      interior: 0.75,
      ground: ['#3C7C90', '#8480C8', '#BC8EC2', '#E0D6E6', '#5262A8', '#A8C8D4'],
      water: ['#4E98A4', '#1C3C56', '#9CCCCC'],
      film: ['#F2C6BA', '#A8C4D8', '#7468BA', '#62A6B2', '#F6D2C2'],
      glass: ['#4E9CAA', '#7462C4', '#C8A0C4', '#E2DEE4'],
      deposit: [[0.28, 0.42, 0.44], [0.42, 0.34, 0.42], [0.38, 0.36, 0.46]],
      optics: [0.8, 0.85, 0.8, 0.8],
    },
  },
  // ---- docs/91: C06 Residual Afterglow, the endpoint of a staged global decline (not a simulated condition) ----
  // The same world at the end of a long evening: a twilight sky, from a warm peach horizon through rose and mauve to a
  // dusky blue-violet zenith; a low warm light on exposed ground over cool violet basins and shadow; a dusty warm-violet
  // haze; pale weathered deposits and fine settled dust; membranes still translucent lavender-white, their held light
  // lower, warm light in their folds; formations thinner and dusted. Its structures, formations and living residents
  // less vital (`zone.decline`), none of them ended by it.
  AG: {
    label: 'Residual Afterglow',
    background: '#9C8AA6', haze: '#7E7AA2', fog: 0.022, exposure: 0.94,
    // (A lower light, at the same bearing: twilight's long, grazing light on the relief.)
    lightDir: [-0.6, 0.2, -0.55],
    lights: { ambient: ['#4C58A4', 1.1], key: ['#FFD6BC', 1.5], fill: ['#262C62', 0.5] },
    sky: { set: { uHorizon: '#E2AE9E', uMid: '#7A6C9C', uZenith: '#363868', uGlow: '#F6C09C' }, glowGain: 0.7 },
    water: { set: { uShallow: '#343C72', uDeepWater: '#12163A', uHorizon: '#DCAAA0', uZenith: '#30325E', uGlint: '#FFDCC4' }, ramp: ['#12163A', '#343C72', '#DCAAA0'] },
    terrain: {
      set: { uDeepBasin: '#12163A', uSubmerged: '#1C2452', uWetMargin: '#2C3466', uFlats: '#5860A0', uMidLavender: '#7E80B8', uCrest: '#D6C2CE', uSkyAmbient: '#4C58A4', uGroundAmbient: '#1A1E50', uLightColor: '#FFD2B6', uSedimentTint: '#C8BEDA', uShadowHue: '#262E66', uHaze: '#7E7AA2', uMint: '#E4CABE' },
      ramp: ['#12163A', '#5860A0', '#7E80B8', '#D6C2CE'],
    },
    form: { set: { uDeep: '#3E3E74', uMid: '#8E8CC0', uPale: '#CCC8E4', uBright: '#E8E4F2', uRim: '#E4CCD0', uMint: '#DCC8D4', uLightColor: '#F6DCCC', uSkyAmbient: '#6A6EAC', uGroundAmbient: '#2A2A52' }, ramp: ['#3E3E74', '#8E8CC0', '#CCC8E4', '#E8E4F2'] },
    tissue: { set: { uMid: '#70709E', uBright: '#D2D0E4', uSediment: '#CCC4D6', uLightColor: '#C4B4C0', uSkyAmbient: '#5C5E96', uGroundAmbient: '#26284C' }, ramp: ['#2C2E5C', '#70709E', '#ACAACA', '#D2D0E4'] },
    glass: { set: { uIce: '#C0C0E0', uPeri: '#9692C8', uOpal: '#C2B2D0', uPearl: '#E6E0E4', uRose: '#D6B2C0', uChamp: '#E8D0C0', uCrust: '#666288', uDeep: '#383A6A', uHorizon: '#E2AE9E', uZenith: '#363868', uLightColor: '#F6D0B4', uSky: '#5C64AA', uGround: '#1E2250' }, ramp: ['#383A6A', '#9692C8', '#E6E0E4'] },
    skin: { set: { uPearl: '#DAD4DE', uLav: '#9698BE', uGrey: '#9290AE', uMist: '#A4A6BE', uLilac: '#B8B2D2', uEdge: '#545686', uChamp: '#E0CEC4', uLightColor: '#F6D0B4', uSky: '#5C64AA', uGround: '#1E2250' }, ramp: ['#343868', '#9290AE', '#DAD4DE'] },
    crystal: { set: { uDeep: '#8482B4', uPale: '#E2DCE8', uChamp: '#E8D0C2' }, ramp: ['#343868', '#8482B4', '#E2DCE8'] },
    residue: { deep: [0.9, 0.88, 0.95], silver: [0.34, 0.33, 0.4] },
    vein: { set: { uPearl: '#DAD6EA', uLav: '#9690C0', uBlue: '#343C72', uSmoky: '#5E5C8E', uCore: '#BEB4DA', uSky: '#A89CC0' }, ramp: ['#262A56', '#5E5C8E', '#DAD6EA'] },
    motes: '#E6C6BA',
    zone: {
      on: [0.7, 0.16, 0.65, 0.55],
      filmLight: 0.8,
      interior: 0.65,
      groundRim: 0.5,
      twilight: 1,
      ground: ['#1E2A58', '#5860A0', '#7272AC', '#DCC2C8', '#222C64', '#C8BEDA'],
      water: ['#3E4680', '#12163A', '#625E90'],
      film: ['#CEC4E2', '#9C9CCC', '#4E4C88', '#B0A6D0', '#F4C8A8'],
      glass: ['#C4A8C0', '#9694CA', '#B0A4C8', '#D0C8D2'],
      deposit: [[0.34, 0.3, 0.36], [0.3, 0.3, 0.4], [0.36, 0.32, 0.32]],
      optics: [0.75, 0.7, 0.7, 0.6],
      // x the colonies' structures, y the living residents, z the formations, w the ground's settled dust
      decline: [1, 1, 1, 1],
    },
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
function lookGround(look, t = 1) {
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
      else c.copy(orig).lerp(T.set[name] ? L(T.set[name]) : rampAt(T.ramp, lum(orig)), t)
    }
  }
  const W = look?.water?.set
  for (const [key, uname] of [['skyHorizon', 'uHorizon'], ['skyZenith', 'uZenith'], ['waterShallow', 'uShallow'], ['waterDeep', 'uDeepWater']]) {
    const c = GROUND[key]
    if (!c?.isColor) continue
    const orig = keep(key, c)
    if (W?.[uname]) c.copy(orig).lerp(L(W[uname]), t)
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

/**
 * Applies one look to every material the scene holds now (`ref`: the Habitat as drawn); `t` how far from the Habitat as
 * drawn toward it (docs/91's staged decline: 0 the Habitat, 1 the look's endpoint).
 */
export function applyWorldLook(scene, gl, name, t = 1) {
  const look = WORLD_LOOKS[name] ?? null
  t = look ? Math.min(1, Math.max(0, t)) : 0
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
          if (set) v.copy(orig).lerp(new THREE.Vector3(...set), t)
          else v.copy(orig)
          continue
        }
        if (!v.isColor || /^u(Sig|Cue|Core)/.test(uname)) continue
        const orig = remember(m, uname, v)
        if (!look) v.copy(orig)
        else if (P?.set?.[uname]) v.copy(orig).lerp(L(P.set[uname]), t)
        else if (P?.ramp) v.copy(orig).lerp(rampAt(P.ramp, lum(orig)), t)
        else v.copy(orig)
      }
      // (docs/91) A look's own light direction (its bearing kept, lower for a twilight).
      if (m.uniforms.uLightDir?.value?.isVector3) {
        const orig = remember(m, 'uLightDir', m.uniforms.uLightDir.value)
        m.uniforms.uLightDir.value.copy(orig)
        if (look?.lightDir) m.uniforms.uLightDir.value.lerp(new THREE.Vector3(...look.lightDir).normalize(), t).normalize()
      }
      if (kind === 'sky' && m.uniforms.uGlowGain) {
        const orig = remember(m, 'uGlowGain', { clone: () => m.uniforms.uGlowGain.value })
        m.uniforms.uGlowGain.value = look ? orig + ((P.glowGain ?? orig) - orig) * t : orig
      }
    }
  })
  lookGround(look, t)
  // (docs/90) How its colour is distributed (none for docs/89's looks), and its suspended motes.
  setWorldZone(look?.zone ?? null, t)
  scene.traverse((o) => {
    if (!o.isPoints || !o.material?.color?.isColor) return
    const m = o.material
    const orig = remember(m, 'color', m.color)
    m.color.copy(orig)
    if (look?.motes) m.color.lerp(L(look.motes), t)
  })
  // The scene's lights, its background, fog and exposure.
  if (SCENE_ORIGINAL.lights.length === 0) for (const l of lights) SCENE_ORIGINAL.lights.push({ l, color: l.color.clone(), intensity: l.intensity })
  const dirs = lights.filter((l) => l.isDirectionalLight).sort((a, b) => b.intensity - a.intensity)
  for (const rec of SCENE_ORIGINAL.lights) {
    rec.l.color.copy(rec.color)
    rec.l.intensity = rec.intensity
  }
  if (look) {
    const amb = lights.find((l) => l.isAmbientLight)
    if (amb) amb.color.lerp(L(look.lights.ambient[0]), t)
    if (dirs[0]) dirs[0].color.lerp(L(look.lights.key[0]), t)
    if (dirs[1]) dirs[1].color.lerp(L(look.lights.fill[0]), t)
  }
  if (scene.background?.isColor && SCENE_ORIGINAL.background) scene.background.copy(SCENE_ORIGINAL.background).lerp(look ? L(look.background) : SCENE_ORIGINAL.background, t)
  if (scene.fog && SCENE_ORIGINAL.fog) {
    scene.fog.color.copy(SCENE_ORIGINAL.fog.color).lerp(look ? L(look.haze) : SCENE_ORIGINAL.fog.color, t)
    scene.fog.density = SCENE_ORIGINAL.fog.density + ((look?.fog ?? SCENE_ORIGINAL.fog.density) - SCENE_ORIGINAL.fog.density) * t
  }
  if (gl && SCENE_ORIGINAL.exposure != null) gl.toneMappingExposure = SCENE_ORIGINAL.exposure + ((look?.exposure ?? SCENE_ORIGINAL.exposure) - SCENE_ORIGINAL.exposure) * t
  return look ? look.label : 'ref'
}

/**
 * Study 106 (docs/106, research): the ecological atmosphere. Four conditions of the world as a whole, each only an
 * atmosphere (sky, haze and fog, exposure, the light's height and colour, the sky and ground light every material is lit
 * by, the water and what it reflects); never a body's own colours, and nothing of Study 91's per-body decline
 * (`zone.decline`): local bodies keep expressing their own condition. Blended by weight (`applyEcoAtmosphere`), each
 * from the Habitat as drawn toward its own values, so they can coexist and pass gradually. The light colours are
 * relative: each material's own light is tinted by the condition's light over the Habitat's terrain light, so the
 * materials' own differences are kept.
 * (107D) Four identities: the Habitat as drawn (Neutral, Glacial Violet) and three conditions; Flourishing is no longer a
 * palette but the optical richness of living material (uWZe.x, see ECO_ATMOSPHERES.FL), so it coexists with each.
 *   EM emergence    young and crystalline: a periwinkle sky over an opalescent pearl horizon, silver-lavender distance,
 *                   the ground's tones by height (silver-lavender raised, cool periwinkle, deep blue-violet hollows)
 *   AG decline      Study 91's Residual Afterglow, its atmosphere only: dusk turning to the first stars
 *   QU quiet        dormant and spacious: violet-black and dark amethyst, a restrained silver-lilac horizon, layered
 *                   lilac distance (Explore's night: haze lighter than the ground), the films' own light kept
 *   FL flourishing  no palette: living films' iridescence, a travelling pearl sheen, fuller highlights (water, glass)
 */
const ECO_REF = { light: '#E2DEF4', sky: '#6E69AC', ground: '#3B3769' }
/** (107) What an ecological atmosphere adds beyond colours: the basin mist's amount (1: as drawn); shared live. */
export const ECO_OPTICS = { haze: 1 }
// (107) Each condition distinct in its optics, not only its colours: how clear or deep the air is (fog, the basin
// mist), how high and how warm the light, how the sky's horizon glows, and, at dusk and in latency, the first stars.
export const ECO_ATMOSPHERES = {
  // (107B) Emergence: silver-blue, muted cyan, pearl and lavender, a deeper upper sky over a pearl horizon, the ground's
  // depth kept (exposure as drawn, not raised).
  EM: {
    label: 'Emergence', background: '#C8D4E8', haze: '#B4C6DE', fog: 0.009, exposure: 0.98, lightDir: [-0.6, 0.6, -0.55], mist: 0.5, stars: 0,
    sky: { uHorizon: '#E8EEF2', uMid: '#A4BCD8', uZenith: '#4C66A2', uGlow: '#F2EEF4', glowGain: 0.4 },
    water: { uShallow: '#4E7A9E', uDeepWater: '#2C4A7C', uHorizon: '#D4E2EC', uZenith: '#4C66A2', uGlint: '#F4F8FA' },
    light: { light: '#EEF2F6', sky: '#8C9ECC', ground: '#3A4A78' },
  },
  // (107B) Flourishing: a fuller version of the Habitat as drawn, not a more saturated one: its own violet family with
  // more optical depth, pearl and warmer lavender in the light and the horizon, the lit surfaces apart from the darker
  // ground. Abundance, not neon.
  FL: {
    label: 'Flourishing', background: '#CEC4E6', haze: '#B6AADA', fog: 0.02, exposure: 0.96, lightDir: [-0.6, 0.46, -0.55], mist: 1.25, stars: 0,
    sky: { uHorizon: '#E4D8EC', uMid: '#A296D2', uZenith: '#48429A', uGlow: '#F6E6EC', glowGain: 0.58 },
    water: { uShallow: '#463E8C', uDeepWater: '#2E2A72', uHorizon: '#C8BCE0', uZenith: '#48429A', uGlint: '#FAF0F4' },
    light: { light: '#F2E8F4', sky: '#7A72B8', ground: '#363266' },
  },
  AG: {
    // (Study 91's Residual Afterglow, deepened toward its dusk-to-first-stars: a warm residual horizon, a low light, the
    // light going, a cool violet world, the first stars.)
    label: 'Afterglow', background: '#76627E', haze: '#7E6684', fog: 0.03, exposure: 0.76, lightDir: [-0.6, 0.12, -0.55], mist: 1.5, stars: 0.9,
    sky: { uHorizon: '#E8A07C', uMid: '#4C3E72', uZenith: '#14163E', uGlow: '#F4A878', glowGain: 0.85 },
    water: { uShallow: '#2C2E62', uDeepWater: '#0E1236', uHorizon: '#E8A88A', uZenith: '#1C1E4C', uGlint: '#FFCCA8' },
    light: { light: '#FFC09A', sky: '#384088', ground: '#121644' },
  },
  // (107B) Quiet: indigo, slate blue, muted violet and silver-lilac; a slate haze lighter than the near ground, so near
  // and far dark tones part; spacious, restrained, latent.
  QU: {
    label: 'Quiet', background: '#5A6290', haze: '#626C98', fog: 0.012, exposure: 0.84, lightDir: [-0.6, 0.3, -0.55], mist: 0.55, stars: 0.4,
    sky: { uHorizon: '#A6A8CA', uMid: '#4E5A88', uZenith: '#1A1C46', uGlow: '#CCC8E2', glowGain: 0.32 },
    water: { uShallow: '#2E3866', uDeepWater: '#161C46', uHorizon: '#A2A6C8', uZenith: '#1A1C46', uGlint: '#DADCEE' },
    light: { light: '#BCC2DE', sky: '#5A5E98', ground: '#1E2450' },
  },
}
// (107C) Palette candidates for review, each a whole optical condition (sky, the air's colour and depth, water, the light
// and its shadow, mist), staged by name (`__ecoAtmosphere.stage('FL2')`); the selected ones become EM, FL and QU above.
const C = (label, o) => ({ label, background: o.bg, haze: o.haze, fog: o.fog, exposure: o.exp, lightDir: [-0.6, o.ly, -0.55], mist: o.mist, stars: o.stars ?? 0, sky: { uHorizon: o.sky[0], uMid: o.sky[1], uZenith: o.sky[2], uGlow: o.sky[3], glowGain: o.glow }, water: { uShallow: o.water[0], uDeepWater: o.water[1], uHorizon: o.water[2], uZenith: o.water[4] ?? o.sky[2], uGlint: o.water[3] }, light: { light: o.light[0], sky: o.light[1], ground: o.light[2] }, reflect: o.water[4] ?? null, ...(o.terrain ? { terrain: Object.fromEntries(TERRAIN_TONES.map((k, i) => [k, o.terrain[i]])) } : null), crisp: o.crisp ?? 0, rim: o.rim ?? 0 })
// (107D) The ground's own tones by height, deepest to highest (the terrain copies them from the ground descriptor). A
// condition's water may name the sky it reflects (its fifth colour): the sky as seen, not the deepest zenith, which left
// Quiet's lakes as its blackest areas.
const TERRAIN_TONES = ['uDeepBasin', 'uSubmerged', 'uWetMargin', 'uFlats', 'uMidLavender', 'uCrest']
export const ECO_CANDIDATES = {
  // Emergence: Opalescent Dawn. Cyan-silver, not a paler violet: a glacial-blue sky to a pearl horizon, a pink-pearl
  // dawn glow, cyan in the distance and the water, deep glacial-blue shadow.
  EM1: C('Emergence 1: Opalescent Dawn', { bg: '#B4D2DA', haze: '#9BC9D0', fog: 0.012, exp: 0.98, ly: 0.5, mist: 0.7, sky: ['#C4DFE1', '#658EA9', '#304D77', '#F2E5E9'], glow: 0.6, water: ['#658EA9', '#304D77', '#C4DFE1', '#F2E5E9'], light: ['#F2E5E9', '#658EA9', '#304D77'] }),
  EM2: C('Emergence 2: Glacial Cyan (bolder)', { bg: '#9CCAD2', haze: '#7DBBC6', fog: 0.016, exp: 0.96, ly: 0.55, mist: 1.1, sky: ['#A8DADF', '#4F8CA8', '#24476F', '#E8F2F2'], glow: 0.5, water: ['#4F8CA8', '#1E3E66', '#B8E2E4', '#EEF8F8'], light: ['#E4F2F2', '#5A94B0', '#22406A'] }),
  EM3: C('Emergence 3: Pearl Opal (bolder)', { bg: '#D6DCE4', haze: '#C4DFE1', fog: 0.014, exp: 1.0, ly: 0.4, mist: 1.0, sky: ['#F0E2E8', '#8FB6C8', '#3A5A86', '#FFE8EE'], glow: 0.8, water: ['#6E9AB2', '#304D77', '#EAD8E2', '#FFF0F4'], light: ['#F6E4EA', '#7AA6C0', '#2E4A74'] }),
  // Flourishing: Amethyst Bloom. Its own amethyst-and-orchid world, luminous and warm: an orchid sky to a rose-pearl
  // horizon, warm pearl light on the translucent forms against deep plum ground and cooler violet shadow.
  FL1: C('Flourishing 1: Amethyst Bloom', { bg: '#C2B0D8', haze: '#A38BC4', fog: 0.019, exp: 1.0, ly: 0.46, mist: 1.3, sky: ['#D3ACCF', '#A38BC4', '#705887', '#F4DFE7'], glow: 0.7, water: ['#705887', '#41305E', '#D3ACCF', '#F4DFE7'], light: ['#F4DFE7', '#8E7AB8', '#41305E'] }),
  FL2: C('Flourishing 2: Orchid Iridescence (bolder)', { bg: '#CDB2DC', haze: '#B696D0', fog: 0.023, exp: 1.04, ly: 0.44, mist: 1.55, sky: ['#E6B8D6', '#B08ACC', '#5E4386', '#FFE4EC'], glow: 0.95, water: ['#7E5E9E', '#3A2858', '#E6B8D6', '#FFEAF2'], light: ['#FFE6EE', '#9A7CC8', '#382650'] }),
  FL3: C('Flourishing 3: Plum Abundance (deeper)', { bg: '#A890C0', haze: '#8A70AC', fog: 0.02, exp: 0.96, ly: 0.42, mist: 1.35, sky: ['#D3ACCF', '#7E64A0', '#41305E', '#F8DCE4'], glow: 0.8, water: ['#5E4880', '#2C2046', '#D3ACCF', '#F8E4EC'], light: ['#F6DCE4', '#7A62A4', '#2E2244'] }),
  // Quiet: Nocturnal Indigo. Darkness that holds colour: midnight indigo above, deep slate in the middle sky, a
  // silver-violet horizon, blue-grey distance, moonlit lavender light; a few stars.
  QU1: C('Quiet 1: Nocturnal Indigo', { bg: '#3E4A6E', haze: '#53697F', fog: 0.013, exp: 0.82, ly: 0.32, mist: 0.7, stars: 0.5, sky: ['#8990B5', '#303D65', '#171F3D', '#C4C5DC'], glow: 0.4, water: ['#303D65', '#171F3D', '#8990B5', '#C4C5DC'], light: ['#C4C5DC', '#53697F', '#171F3D'] }),
  QU2: C('Quiet 2: Moonlit Layers (bolder)', { bg: '#465676', haze: '#5A6690', fog: 0.016, exp: 0.8, ly: 0.36, mist: 1.0, stars: 0.75, sky: ['#9CA4C8', '#2C3C62', '#121A36', '#D6D6EA'], glow: 0.6, water: ['#3A4E74', '#121A36', '#A6ACD0', '#E2E4F2'], light: ['#D0D2E8', '#5E7488', '#141C38'] }),
  QU3: C('Quiet 3: Slate Latency', { bg: '#404E6C', haze: '#53697F', fog: 0.011, exp: 0.8, ly: 0.28, mist: 0.55, stars: 0.4, sky: ['#8A92B0', '#3E5070', '#1C2644', '#B8BCD6'], glow: 0.35, water: ['#3E5070', '#182240', '#8A92B0', '#CED0E4'], light: ['#BEC4DA', '#4E6478', '#1A2240'] }),
}
// (107C) The selected palettes become the conditions the observer's weights draw (Afterglow unchanged); Study 107B's
// are kept as candidates EM0, FL0 and QU0 for comparison.
Object.assign(ECO_CANDIDATES, { EM0: ECO_ATMOSPHERES.EM, FL0: ECO_ATMOSPHERES.FL, QU0: ECO_ATMOSPHERES.QU })
Object.assign(ECO_ATMOSPHERES, {
  EM: { ...ECO_CANDIDATES.EM1, label: 'Emergence' },
  FL: { ...ECO_CANDIDATES.FL1, label: 'Flourishing' },
  QU: { ...ECO_CANDIDATES.QU2, label: 'Quiet' },
})
// (107D, docs/107D) The final identities. Emergence and Quiet rebuilt from the design references (AI-generated images,
// used only as references for colour relationships, never in the world; see docs/107D). Afterglow kept as Study 107's.
// Flourishing no longer a palette: its weight is the living films' optical richness (uWZe.x), drawn by every material
// that reads it, so it coexists with whichever identity is drawn and never cancels it.
Object.assign(ECO_CANDIDATES, {
  // Emergence: young and crystalline. A luminous periwinkle sky (not cyan) over an opalescent pearl horizon, a warm
  // ivory glow on the light's side; a clearer air with silver-lavender distance; the ground changing with the sky,
  // silver-lavender raised surfaces, cool periwinkle between, deep blue-violet hollows; a pearl-ivory light; crisper,
  // cooler highlights on the films (crisp).
  EM4: C('Emergence: young and crystalline', { bg: '#C6CAE8', haze: '#BEC2E6', fog: 0.014, exp: 1.0, ly: 0.5, mist: 0.75, sky: ['#E4DCE0', '#9AAADA', '#3052A8', '#F0E0D8'], glow: 0.55, water: ['#6676B6', '#34428A', '#DEDEEA', '#F8F2EE', '#8696CE'], light: ['#F6EEE8', '#7E86C4', '#3A4488'], terrain: ['#2E387C', '#424F96', '#525EA0', '#7680BA', '#9EA6D6', '#D6D8F0'], crisp: 1 }),
  // Quiet: dormant and spacious. Violet-black and dark amethyst, not navy; a restrained silver-lilac horizon; a lilac haze
  // lighter than the near ground, so the mountains stand in layers and near and far darks part (Explore's night); the
  // crests holding a little moonlight, the hollows deep but not black; the films' own light kept at their rims (rim).
  QU4: C('Quiet: dormant and spacious', { bg: '#2A2452', haze: '#9086BA', fog: 0.018, exp: 0.86, ly: 0.3, mist: 0.9, stars: 0.6, sky: ['#8C80B0', '#2C2758', '#04021A', '#B4A8D4'], glow: 0.4, water: ['#40387A', '#2E2860', '#8A80B2', '#D6CEF0', '#3A3466'], light: ['#CCBEE4', '#584A8C', '#3A3266'], terrain: ['#2C2656', '#302A5C', '#342D60', '#3A3462', '#4C4578', '#8E86BC'], rim: 1 }),
})
// (107D) Afterglow's distant mountains: whether a thinner air (less fog, the basin mist a little fuller to keep the dusk's
// density near the ground) separates their layers better. Candidates only; Afterglow itself is Study 107's.
Object.assign(ECO_CANDIDATES, {
  AG0: ECO_ATMOSPHERES.AG,
  AG1: { ...ECO_ATMOSPHERES.AG, label: 'Afterglow, thinner air (fog 0.024)', fog: 0.024, mist: 1.6 },
  AG2: { ...ECO_ATMOSPHERES.AG, label: 'Afterglow, thinner air (fog 0.021)', fog: 0.021, mist: 1.7 },
})
Object.assign(ECO_ATMOSPHERES, {
  // (AG2 adopted: the nearer ridges stand darker before the paler far ones; its palette, warmth and dusk unchanged.)
  AG: { ...ECO_CANDIDATES.AG2, label: 'Afterglow' },
  EM: { ...ECO_CANDIDATES.EM4, label: 'Emergence' },
  QU: { ...ECO_CANDIDATES.QU4, label: 'Quiet' },
})
// (107E, docs/107E) Flourishing's expression: no palette (`rich`, its weight drawn as uWZe.x), and how strongly it shows
// in colour (the films' pearl iridescence), movement (regions of iridescence travelling through living films, every
// `interval` s, `breadth` m wide) and environment (pearlescent patches in the water and wet ground); `champagne` the warm
// part of its pearl. Three strengths for review, staged by key; FL is the selected one. (Study 107C's palette stays a
// candidate, FL1.)
Object.assign(ECO_CANDIDATES, {
  FLr: { label: 'Flourishing, restrained', rich: 1, expr: { colour: 0.65, movement: 0.6, environment: 0.45, champagne: 0.35, interval: 10, breadth: 0.45 } },
  FLe: { label: 'Flourishing, expressive', rich: 1, expr: { colour: 1.0, movement: 1.0, environment: 0.8, champagne: 0.5, interval: 10, breadth: 0.55 } },
  FLb: { label: 'Flourishing, bold', rich: 1, expr: { colour: 1.5, movement: 1.6, environment: 1.3, champagne: 0.65, interval: 9, breadth: 0.7 } },
})
// (Bold selected: at the record's real strength, 0.55 with Emergence 0.77, it reads as expressive; colour, not added light.)
ECO_ATMOSPHERES.FL = { ...ECO_CANDIDATES.FLb, label: 'Flourishing' }
const ECO_PRESET = (k) => ECO_ATMOSPHERES[k] ?? ECO_CANDIDATES[k]

/**
 * (107C) How the atmosphere answers the observer's weights: a perceptual response, not a change to the weights. A
 * mixture keeps its leading condition's identity (its shares sharpened, w² over their sum, so two palettes do not
 * cancel toward grey), and a partial strength reads sooner (overall 1 − (1 − Σw)^1.6). Continuous in the weights; zero
 * stays zero, full stays full.
 */
export function ecoResponse(w) {
  const keys = Object.keys(w)
  const T = Math.min(1, keys.reduce((s, k) => s + Math.max(0, w[k]), 0))
  if (T < 1e-6) return w
  const sq = keys.reduce((s, k) => s + Math.max(0, w[k]) ** 2, 0)
  const S = 1 - (1 - T) ** 1.6
  return Object.fromEntries(keys.map((k) => [k, (S * Math.max(0, w[k]) ** 2) / sq]))
}

/** Which condition each of the observer's world weights is drawn with (107: a post-flourishing afterglow and a sustained
 * decline both draw toward the Afterglow; the observer keeps them apart). (107D: FL is optics, not a palette.) */
export const ECO_OF = { emergence: 'EM', flourishing: 'FL', afterglow: 'AG', decline: 'AG', quiet: 'QU' }

/**
 * (107D) What the observer's world weights draw: the three identities through the perceptual response (among
 * themselves only, so Flourishing never dilutes them), and Flourishing as the films' optical richness, read sooner by
 * the same curve (1 − (1 − w)^1.6). Continuous; the observer's weights and thresholds are unchanged.
 */
export function ecoDrawn(w = {}) {
  const pal = ecoResponse({ EM: w.emergence ?? 0, AG: (w.afterglow ?? 0) + (w.decline ?? 0), QU: w.quiet ?? 0 })
  const f = Math.min(1, Math.max(0, w.flourishing ?? 0))
  return { ...pal, FL: 1 - (1 - f) ** 1.6 }
}

const ECO_LIGHT = { uLightColor: 'light', uSkyAmbient: 'sky', uGroundAmbient: 'ground', uSky: 'sky', uGround: 'ground' }
// (107J) Flourishing's parts, each switchable for review: window.__flourishReview = { membrane, atmo, wind } (membrane and
// atmo on unless false; wind, the air's colour, off unless true).
const REVIEW = () => (typeof window !== 'undefined' && window.__flourishReview) || {}
// (A colour's chroma drawn out by s, its luminance kept.)
const satur = (c, s) => {
  const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
  c.r = Math.max(0, l + (c.r - l) * (1 + s))
  c.g = Math.max(0, l + (c.g - l) * (1 + s))
  c.b = Math.max(0, l + (c.b - l) * (1 + s))
}
/**
 * The ecological atmosphere: `weights` { EM, FL, AG, QU } (each 0–1, their sum at most 1; the rest is the Habitat as
 * drawn). Every value goes from the Habitat's own toward each condition's by its weight: v = v0 + Σ w (target − v0).
 */
export function applyEcoAtmosphere(scene, gl, weights = {}) {
  const W = Object.entries(weights).filter(([k, w]) => ECO_PRESET(k)?.sky && w > 1e-4).map(([k, w]) => [ECO_PRESET(k), Math.min(1, w)])
  // (107D) The films' (and the water's and formations') optics: Flourishing's richness, Emergence's crisp highlights,
  // Quiet's kept rims.
  const rich = Object.entries(weights).reduce((s, [k, w]) => s + (ECO_PRESET(k)?.rich ?? 0) * Math.max(0, w), 0)
  // (107J) Flourishing's atmospheric enrichment, an optical modifier over whichever identity is drawn (not a palette).
  const enrichK = REVIEW().atmo === false ? 0 : Math.min(1, rich) ** 0.75
  WORLD_ZONE.uWZe.value.set(Math.min(1, rich), W.reduce((s, [A, w]) => s + (A.crisp ?? 0) * w, 0), W.reduce((s, [A, w]) => s + (A.rim ?? 0) * w, 0), 0)
  // (107E) Flourishing's expression: of whichever of its presets is drawn (their average by weight, if several).
  const ex = Object.entries(weights).filter(([k, w]) => ECO_PRESET(k)?.expr && w > 1e-4)
  const ew = ex.reduce((s, [, w]) => s + w, 0)
  if (ew > 0) {
    const avg = (f) => ex.reduce((s, [k, w]) => s + ECO_PRESET(k).expr[f] * w, 0) / ew
    WORLD_ZONE.uWZp.value.set(avg('colour'), avg('movement'), avg('environment'), avg('champagne'))
    // (107J: z, the membranes' colour correction: 0 107G exactly, 1 each body one phase (the stripes' cause), 2 that and
    // a broader thickness-led colour field; for review window.__flourishReview.membrane = false | 'phase' | true.)
    const mv = REVIEW().membrane
    WORLD_ZONE.uWZn.value.set(avg('interval'), avg('breadth'), mv === false ? 0 : mv === 'phase' ? 1 : 2, 0)
  }
  if (!SCENE_ORIGINAL.saved && scene) {
    SCENE_ORIGINAL.saved = true
    SCENE_ORIGINAL.background = scene.background?.isColor ? scene.background.clone() : null
    SCENE_ORIGINAL.fog = scene.fog ? { color: scene.fog.color.clone(), density: scene.fog.density } : null
    SCENE_ORIGINAL.exposure = gl?.toneMappingExposure
    SCENE_ORIGINAL.lights = []
  }
  // (Per channel, both ways: THREE.Color.sub clamps at zero, so a blend through it could only brighten. Study 106's
  // darker conditions (the Afterglow, the Quiet) were silently lost to that; found in Study 107.)
  const blendColor = (v, orig, pick) => {
    let r = orig.r
    let g = orig.g
    let b = orig.b
    for (const [A, w] of W) {
      const t = pick(A, orig)
      if (!t) continue
      r += (t.r - orig.r) * w
      g += (t.g - orig.g) * w
      b += (t.b - orig.b) * w
    }
    v.r = Math.max(0, r)
    v.g = Math.max(0, g)
    v.b = Math.max(0, b)
  }
  const ref = Object.fromEntries(Object.entries(ECO_REF).map(([k, h]) => [k, L(h)]))
  const seen = new Set()
  scene.traverse((o) => {
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
    for (const m of ms) {
      if (seen.has(m) || !m.uniforms) continue
      seen.add(m)
      const kind = kindOf(m)
      for (const [uname, uni] of Object.entries(m.uniforms)) {
        const v = uni?.value
        if (!v?.isColor) continue
        if (kind === 'sky' && ['uHorizon', 'uMid', 'uZenith', 'uGlow'].includes(uname)) {
          blendColor(v, remember(m, uname, v), (A) => L(A.sky[uname]))
        } else if ((kind === 'water' || kind === 'stream') && ['uShallow', 'uDeepWater', 'uHorizon', 'uZenith', 'uGlint'].includes(uname)) {
          blendColor(v, remember(m, uname, v), (A) => (A.water[uname] ? L(A.water[uname]) : null))
        } else if (ECO_LIGHT[uname] && kind && kind !== 'sky') {
          // (Relative: this material's own light, tinted as the condition's light differs from the Habitat's.)
          const key = ECO_LIGHT[uname]
          blendColor(v, remember(m, uname, v), (A, o) => {
            const r = ref[key]
            const a = L(A.light[key])
            return new THREE.Color(Math.min(1.2, o.r * (a.r / Math.max(r.r, 0.02))), Math.min(1.2, o.g * (a.g / Math.max(r.g, 0.02))), Math.min(1.2, o.b * (a.b / Math.max(r.b, 0.02))))
          })
        }
      }
      if (m.uniforms.uLightDir?.value?.isVector3) {
        const orig = remember(m, 'uLightDir', m.uniforms.uLightDir.value)
        const v = m.uniforms.uLightDir.value.copy(orig)
        for (const [A, w] of W) v.add(new THREE.Vector3(...A.lightDir).normalize().sub(orig).multiplyScalar(w))
        v.normalize()
      }
      if (kind === 'sky' && m.uniforms.uGlowGain) {
        const orig = remember(m, 'uGlowGain', { clone: () => m.uniforms.uGlowGain.value })
        m.uniforms.uGlowGain.value = orig + W.reduce((s, [A, w]) => s + (A.sky.glowGain - orig) * w, 0)
      }
      if (kind === 'sky' && m.uniforms.uStars) m.uniforms.uStars.value = W.reduce((s, [A, w]) => s + (A.stars ?? 0) * w, 0)
      // (107J) Under Flourishing the sky's gradient a little richer in chroma (its middle toward periwinkle, its zenith
      // deeper in its own hue), a pearl-lavender horizon and a warm opalescent undertone in its glow only.
      if (kind === 'sky' && enrichK > 0) {
        const u = m.uniforms
        satur(u.uMid.value, 0.35 * enrichK)
        u.uMid.value.lerp(L('#9AA2DA'), 0.1 * enrichK)
        satur(u.uZenith.value, 0.25 * enrichK)
        u.uHorizon.value.lerp(L('#E6DCF0'), 0.15 * enrichK)
        u.uGlow.value.lerp(L('#F8E2D2'), 0.3 * enrichK)
        if (u.uGlowGain) u.uGlowGain.value += 0.12 * enrichK
      }
    }
  })
  ECO_OPTICS.haze = 1 + W.reduce((s, [A, w]) => s + ((A.mist ?? 1) - 1) * w, 0)
  // The ground descriptor's own light and haze (the terrain copies these into its uniforms every frame, so they are set
  // here, not on its material), relative as above; its haze toward the condition's.
  if (GROUND?.colours) {
    for (const [name, c] of Object.entries(GROUND.colours)) {
      if (!c?.isColor) continue
      const key = ECO_LIGHT[name]
      const tone = TERRAIN_TONES.includes(name)
      if (!key && !tone && name !== 'uHaze') continue
      if (!GROUND_ORIGINAL.has(c)) GROUND_ORIGINAL.set(c, c.clone())
      const orig = GROUND_ORIGINAL.get(c)
      if (name === 'uHaze') blendColor(c, orig, (A) => L(A.haze))
      // (107D) The ground's own tones by height, for a condition that names them (Emergence, Quiet).
      else if (tone) blendColor(c, orig, (A) => (A.terrain?.[name] ? L(A.terrain[name]) : null))
      else
        blendColor(c, orig, (A, o) => {
          const r = ref[key]
          const a = L(A.light[key])
          return new THREE.Color(Math.min(1.2, o.r * (a.r / Math.max(r.r, 0.02))), Math.min(1.2, o.g * (a.g / Math.max(r.g, 0.02))), Math.min(1.2, o.b * (a.b / Math.max(r.b, 0.02))))
        })
    }
  }
  // The ground descriptor's sky and water (the terrain and water copy them each frame).
  if (GROUND) {
    // (107D: the sky the ground's water and wet ground reflect may be the sky as seen, `reflect`, rather than its zenith.)
    for (const [key, pick] of [['skyHorizon', (A) => A.sky.uHorizon], ['skyZenith', (A) => A.reflect ?? A.sky.uZenith], ['waterShallow', (A) => A.water.uShallow], ['waterDeep', (A) => A.water.uDeepWater]]) {
      const c = GROUND[key]
      if (!c?.isColor) continue
      if (!GROUND_ORIGINAL.has(c)) GROUND_ORIGINAL.set(c, c.clone())
      blendColor(c, GROUND_ORIGINAL.get(c), (A) => L(pick(A)))
    }
  }
  if (scene.background?.isColor && SCENE_ORIGINAL.background) blendColor(scene.background, SCENE_ORIGINAL.background, (A) => L(A.background))
  if (scene.fog && SCENE_ORIGINAL.fog) {
    blendColor(scene.fog.color, SCENE_ORIGINAL.fog.color, (A) => L(A.haze))
    scene.fog.density = SCENE_ORIGINAL.fog.density + W.reduce((s, [A, w]) => s + (A.fog - SCENE_ORIGINAL.fog.density) * w, 0)
    // (107J) Under Flourishing the distance a little clearer and pearl-lavender, so the mountains separate.
    if (enrichK > 0) {
      scene.fog.density *= 1 - 0.15 * enrichK
      scene.fog.color.lerp(L('#BAB6E4'), 0.15 * enrichK)
    }
  }
  if (gl && SCENE_ORIGINAL.exposure != null) gl.toneMappingExposure = SCENE_ORIGINAL.exposure + W.reduce((s, [A, w]) => s + (A.exposure - SCENE_ORIGINAL.exposure) * w, 0)
  const opt = WORLD_ZONE.uWZe.value.x > 1e-4 ? `Flourishing optics ${WORLD_ZONE.uWZe.value.x.toFixed(2)}` : ''
  return [...W.map(([A, w]) => `${A.label} ${w.toFixed(2)}`), opt].filter(Boolean).join(', ') || 'the Habitat as drawn'
}
