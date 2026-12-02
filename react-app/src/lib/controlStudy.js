import { CONSTRUCTIONS, buildCore, bulkDistance, bodyDistance, coreForm, stratumDistance, syntheticHistory } from './core'
import { COMPOSITIONS, bakeComposition, buildComposition } from './coreComposition'

/**
 * Study 38 (at /study/control): a control, to find what Study 37 lost against Study 36. One representative
 * Folded Core from Study 36 (seed 7, its history from 35°, all of it arrived: the mature Core of
 * docs/images/36-stages.jpg), a limited refinement of it, and Study 37's Gathered, each in both glasses on the
 * same geometry: Study 36's gem glass (lib/coreMaterial.js) and Study B's optics as carried in Study 37
 * (lib/composedMaterial.js). So each glass is given the same matter in its own form:
 *   - for the gem glass, the history volume (age, domain, warm matter, inside);
 *   - for the optics, the bake (signed distance, parts and where two meet, honey, glass toward the light, age).
 * A Folded Core has both from its own field and history; a composed one has its bake, and the gem glass's
 * volume is made from it (age, a domain for each layer, its honey as warm matter, inside).
 */

export const CONTROL = { seed: 7, bias: (35 * Math.PI) / 180, focus: 0.6, warmth: 0.55, matter: 1 }
const SDF_RANGE = 0.1
const SEAM_RANGE = 0.08
const smoothstep = (e0, e1, x) => {
  const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1)
  return t * t * (3 - 2 * t)
}
const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)))

/** Trilinear sample of a history volume's channel `c` (0..1) at a place. */
function sampleVolume(vol, c, x, y, z) {
  const [nx, ny, nz] = vol.dims
  const fx = ((x - vol.min[0]) / vol.size[0]) * nx - 0.5
  const fy = ((y - vol.min[1]) / vol.size[1]) * ny - 0.5
  const fz = ((z - vol.min[2]) / vol.size[2]) * nz - 0.5
  const i = Math.floor(fx)
  const j = Math.floor(fy)
  const k = Math.floor(fz)
  const tx = fx - i
  const ty = fy - j
  const tz = fz - k
  const at = (a, b, d) => {
    if (a < 0 || b < 0 || d < 0 || a >= nx || b >= ny || d >= nz) return 0
    return vol.data[(a + nx * (b + ny * d)) * 4 + c] / 255
  }
  const l = (a, b, t) => a + (b - a) * t
  return l(l(l(at(i, j, k), at(i + 1, j, k), tx), l(at(i, j + 1, k), at(i + 1, j + 1, k), tx), ty), l(l(at(i, j, k + 1), at(i + 1, j, k + 1), tx), l(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), tx), ty), tz)
}

/** Glass toward the light from each place in or near the glass, through a distance grid. */
function glassTowardLight(d1, dims, voxel, light) {
  const [nx, ny, nz] = dims
  const out = new Float32Array(d1.length)
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        const o = x + nx * (y + ny * z)
        if (d1[o] > 0.02) continue
        let px = x
        let py = y
        let pz = z
        let glass = 0
        for (let k = 0; k < 90; k++) {
          px += light[0]
          py += light[1]
          pz += light[2]
          const ix = Math.round(px)
          const iy = Math.round(py)
          const iz = Math.round(pz)
          if (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) break
          if (d1[ix + nx * (iy + ny * iz)] < 0) glass += voxel
        }
        out[o] = glass
      }
  return out
}

/**
 * A Folded Core's field and history as the optics' bake: its signed distance (the body as Study 36 joins it);
 * which part is nearest (the bulk, or a stratum) and how far the next part is (where two parts have fused);
 * its warm matter as honey, its age, and glass toward the light.
 */
function bakeFolded(form, volume, bounds, light, voxel = 0.022) {
  const box = [bounds[0], Math.max(bounds[1], -0.05), bounds[2]]
  const dims = [0, 1, 2].map((k) => Math.ceil((bounds[k + 3] - box[k]) / voxel) + 1)
  const [nx, ny, nz] = dims
  const N = nx * ny * nz
  const d1 = new Float32Array(N)
  const seam = new Float32Array(N)
  const owner = new Int16Array(N)
  for (let z = 0; z < nz; z++) {
    const wz = box[2] + z * voxel
    for (let y = 0; y < ny; y++) {
      const wy = box[1] + y * voxel
      for (let x = 0; x < nx; x++) {
        const wx = box[0] + x * voxel
        const o = x + nx * (y + ny * z)
        const d = bodyDistance(form, wx, wy, wz)
        d1[o] = Math.min(d, SDF_RANGE)
        if (d > 0.04) {
          seam[o] = SEAM_RANGE
          continue
        }
        // Its parts, unjoined: the nearest and the next.
        let a = bulkDistance(form, wx, wy, wz)
        let who = 0
        let b = Infinity
        form.strata.forEach((s, i) => {
          const ds = stratumDistance(s, wx, wy, wz)
          if (ds < a) {
            b = a
            a = ds
            who = i + 1
          } else if (ds < b) b = ds
        })
        owner[o] = who
        seam[o] = Math.min(b - a, SEAM_RANGE)
      }
    }
  }
  const toLight = glassTowardLight(d1, dims, voxel, light)
  const shape = new Uint8Array(N * 4)
  const matter = new Uint8Array(N * 4)
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        const o = x + nx * (y + ny * z)
        const wx = box[0] + x * voxel
        const wy = box[1] + y * voxel
        const wz = box[2] + z * voxel
        shape[o * 4] = byte(d1[o] / (2 * SDF_RANGE) + 0.5)
        shape[o * 4 + 1] = 128
        shape[o * 4 + 2] = byte(seam[o] / SEAM_RANGE)
        shape[o * 4 + 3] = owner[o] + 1
        if (d1[o] < 0.02) {
          // (The history volume's B is its warm matter, R its age.)
          matter[o * 4] = byte(sampleVolume(volume, 2, wx, wy, wz))
          matter[o * 4 + 3] = byte(sampleVolume(volume, 0, wx, wy, wz))
        }
        matter[o * 4 + 2] = byte(toLight[o] / 1.2)
      }
  return { dims, box, voxel, range: SDF_RANGE, seamRange: SEAM_RANGE, shape, matter }
}

/**
 * A composed Core's bake as the gem glass's history volume: R its age, G a domain for each layer (so the gem
 * glass counts a seam where layers meet), B its honey as warm matter, A inside (a ramp two voxels each way).
 */
function volumeFromBake(bake) {
  const [nx, ny, nz] = bake.dims
  const N = nx * ny * nz
  const data = new Uint8Array(N * 4)
  const v = bake.voxel
  for (let o = 0; o < N; o++) {
    const d = (bake.shape[o * 4] / 255 - 0.5) * 2 * bake.range
    if (d > v * 2.2) continue
    const layer = bake.shape[o * 4 + 3]
    const dom = ((layer * 0.137) % 1) * 2 - 1
    data[o * 4] = bake.matter[o * 4 + 3]
    data[o * 4 + 1] = byte((dom * 0.5 + 0.5) / 4 + 0.1)
    data[o * 4 + 2] = bake.matter[o * 4]
    data[o * 4 + 3] = byte(smoothstep(v * 2, -v * 2, d))
  }
  return { data, dims: [nx, ny, nz], min: [bake.box[0] - v / 2, bake.box[1] - v / 2, bake.box[2] - v / 2], size: [nx * v, ny * v, nz * v] }
}

/** One control geometry with both glasses' inputs. `light` the direction toward the light (normalized). */
export function buildControl(geometry, light) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  if (geometry === 'composed') {
    const comp = COMPOSITIONS.gathered
    const made = buildComposition(comp)
    const bake = bakeComposition(comp, made)
    const volume = volumeFromBake(bake)
    const layers = made.built.map((b) => ({ position: b.position, normal: b.normal, index: b.index }))
    return { geometry, layers, bake, volume, bounds: made.bounds, ms: Math.round((typeof performance !== 'undefined' ? performance.now() : 0) - t0) }
  }
  const construction = ['refined', 'matured', 'maturedFlow', 'counter'].includes(geometry) ? geometry : 'folded'
  const opts = { ...CONTROL, construction }
  const core = buildCore(opts)
  const form = coreForm(syntheticHistory(opts.seed, opts), { matter: opts.matter, construction })
  const bake = bakeFolded(form, core.volume, core.bounds, light)
  const layers = [{ position: core.mesh.position, normal: core.mesh.normal, index: core.mesh.index }]
  return { geometry, layers, bake, volume: core.volume, bounds: core.bounds, single: true, ms: Math.round((typeof performance !== 'undefined' ? performance.now() : 0) - t0) }
}

export const CONTROL_GEOMETRIES = {
  folded: { label: 'Folded (36)', note: 'Study 36’s Folded construction as it was: seed 7, its history from 35°, the mature Core.' },
  refined: { label: 'Folded, refined', note: 'The same history and field, refined: see CONSTRUCTIONS.refined in lib/core.js.' },
  matured: { label: 'Folded, matured', note: 'The same history and field, its body built by its own accumulation, its strata crossing both ways: see CONSTRUCTIONS.matured in lib/core.js.' },
  maturedFlow: { label: 'Matured, flowing', note: 'As matured, its strata mostly one way round and sweeping further: more flowing; from the front, a spiral.' },
  counter: { label: 'Counter-curved', note: 'Folded’s body, its consolidated strata sunk into it, and three younger sweeps, each its own gesture: inclined against each other, from different sides, two turning over at their ends. No ear, but still a wrapped object: see CONSTRUCTIONS.counter in lib/core.js.' },
  composed: { label: 'Composed (37)', note: 'Study 37’s Gathered, for comparison: layers of parametric glass.' },
}

export { CONSTRUCTIONS }
