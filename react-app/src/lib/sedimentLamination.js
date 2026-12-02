import * as THREE from 'three'

/**
 * A02, second pass (kept for comparison, `/habitat/a02l`; replaced in `/habitat/a02` by organic mineral accretion,
 * lib/sedimentMaterial.js). The ground's shared matter drawn as fine, wet mineral sediment laid down in soft layers
 * (components/SharedResidue.jsx, the field from lib/residueField.js). After the user's review of the first pass:
 * organic mineral lamination, not a pattern on the ground.
 *
 * The amount (its log) is read as how many layers lie there. Each layer's edge is a line of equal matter, bent by a
 * slow meander of the place, and steps down softly toward the thinner side, so a deposit is a low terrace of
 * laminae, thickest where the most matter lies, and its outline follows the matter. Within a layer the surface is
 * smooth, with finer laminae seen close by; fine grains show only where it thins out (its fringe and the layers'
 * edges), as a fine sediment's would. Where matter is taken up the layers recede inward; where it comes they grow
 * outward. Nothing in it is a cell or a hole.
 *
 * Optics: warm grey where thin, a muted pearl where thick and lain a while; each layer a little warmer (blush) or
 * cooler than its neighbours; a restrained nacre, its tone turning between blush and cool with the view and the
 * layer, and a soft satin sheen; no glow. A fresh arrival is wet for a while and carries the warm accent of a real
 * exchange as it comes. Each scale is drawn only where it is a few pixels across, and is otherwise its mean.
 */
export const LAMINATION = {
  mineral: {
    levels: [-4.5, -1.8],
    // Layers across the range, finer laminae within a layer, a layer's step (units), the layers' meander.
    layers: [5, 5, 0.0038, 0.9],
    // Grain, nacre, blush, cool.
    optic: [0.5, 0.5, 0.35, 0.3],
    wet: 0.55,
  },
}

const VERTEX = /* glsl */ `
  uniform vec4 uUV;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vField;

  #include <common>
  #include <fog_pars_vertex>

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vField = vec2(world.x * uUV.x + uUV.y, world.z * uUV.z + uUV.w);
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const FRAGMENT = /* glsl */ `
  uniform sampler2D uField;
  uniform float uRes;
  uniform float uTop;
  uniform vec2 uLevels;
  uniform vec4 uLayers;
  uniform vec4 uOptic;
  uniform float uWet;
  uniform float uWaterY;
  uniform vec3 uLightDir;
  uniform vec3 uLightColor;
  uniform vec3 uSkyAmbient;
  uniform vec3 uGroundAmbient;
  uniform vec3 uWarmGrey;
  uniform vec3 uPearl;
  uniform vec3 uBlush;
  uniform vec3 uCool;
  uniform vec3 uWarmTint;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vField;

  #include <common>
  #include <fog_pars_fragment>

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  // The field, cubic B-spline from four bilinear reads, so no cell shows in its contours.
  vec4 cubic(float v) {
    vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
    vec4 s = n * n * n;
    float x = s.x;
    float y = s.y - 4.0 * s.x;
    float z = s.z - 4.0 * s.y + 6.0 * s.x;
    return vec4(x, y, z, 6.0 - x - y - z) * (1.0 / 6.0);
  }
  vec4 field(vec2 uv) {
    vec2 st = uv * uRes - 0.5;
    vec2 f = fract(st);
    st -= f;
    vec4 xc = cubic(f.x);
    vec4 yc = cubic(f.y);
    vec4 c = st.xxyy + vec2(-0.5, 1.5).xyxy;
    vec4 s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
    vec4 o = (c + vec4(xc.yw, yc.yw) / s) / uRes;
    vec4 a = texture2D(uField, o.xz);
    vec4 b = texture2D(uField, o.yz);
    vec4 d = texture2D(uField, o.xw);
    vec4 e = texture2D(uField, o.yw);
    float sx = s.x / (s.x + s.y);
    float sy = s.z / (s.z + s.w);
    return mix(mix(e, d, sx), mix(b, a, sx), sy);
  }
  // A height's slope as a tilt of the normal (screen derivatives; Mikkelsen's unparametrized bump).
  vec3 bumped(vec3 p, vec3 n, float h) {
    vec3 dx = dFdx(p);
    vec3 dy = dFdy(p);
    vec3 r1 = cross(dy, n);
    vec3 r2 = cross(n, dx);
    float det = dot(dx, r1);
    vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
    return normalize(abs(det) * n - grad);
  }

  void main() {
    vec2 p = vWorld.xz;
    // Read a little aside, by a slow warp of the place (up to about a cell), so the matter's edge is lobed as the
    // ground takes it, not the field's round falloff.
    vec2 lean = vec2(vnoise(p * 1.7 + 4.1), vnoise(p * 1.7 + 31.7)) * 0.6 + vec2(vnoise(p * 4.3 + 8.3), vnoise(p * 4.3 + 2.2)) * 0.4 - 0.5;
    vec4 F = field(vField + lean * (2.2 / uRes));
    float amount = F.r * F.r * uTop;
    if (amount < 1e-6) discard;
    float arrive = F.g;
    float age = F.b;
    float drawn = F.a;
    // How thick it lies (0 .. 1): the log of the amount. Just drawn from, thinner.
    float phi = clamp((log2(amount) * 0.30103 - uLevels.x) / (uLevels.y - uLevels.x), 0.0, 1.0);
    phi *= 1.0 - 0.2 * drawn;

    // Ground per pixel: a scale is drawn where it is a few pixels across, and is its mean below that.
    float px = max(length(fwidth(p)), 1e-5);
    float kGrain = smoothstep(1.2, 3.0, 0.004 / px);
    float kClod = smoothstep(1.2, 3.0, 0.012 / px);

    // The layers: each edge a line of equal matter, bent by a slow meander of the place.
    float meander = vnoise(p * 2.1 + 3.7) * 0.6 + vnoise(p * 5.3 + 1.1) * 0.3 + vnoise(p * 13.0 + 7.9) * 0.1;
    float L = phi * uLayers.x + (meander - 0.5) * uLayers.w;
    float layer = floor(L);
    float f = L - layer;
    float kLayer = 1.0 - smoothstep(0.12, 0.35, fwidth(L));
    // A layer's outer edge steps down softly toward the thinner side; within it, smooth.
    float rise = smoothstep(0.0, 0.3, f);
    float terrace = mix(L, layer + rise, kLayer);
    // Finer laminae, unevenly spaced and gathered toward each layer's edge (smooth within), seen close by.
    float L2 = (L + 0.35 * vnoise(p * 7.0 + 2.0)) * uLayers.y;
    float f2 = fract(L2);
    float kFine = 1.0 - smoothstep(0.15, 0.4, fwidth(L2));
    float lamina = smoothstep(0.0, 0.3, f2) * (1.0 - smoothstep(0.55, 1.0, f2)) * (1.0 - smoothstep(0.0, 0.5, f));

    // Where it lies: from the first layer in; outside it, a fringe of fine grains thinning out.
    float edge = max(0.04, fwidth(L));
    float covered = smoothstep(0.6 - edge, 0.6 + edge, L);
    float grain = vnoise(p * 300.0) * 0.6 + vnoise(p * 700.0 + 7.7) * 0.4;
    // Soft clods of sediment a centimetre across, read from a walking distance as its granular body.
    float clod = vnoise(p * 85.0 + 4.4);
    float fringe = (1.0 - covered) * smoothstep(0.0, 0.6, L);
    float speck = step(1.0 - 0.55 * fringe, vnoise(p * 420.0 + 3.1));
    float fringeA = mix(0.22 * fringe, 0.4 * speck, kGrain) * fringe;
    // Fine grains throughout, more where it thins: its outer layers and each layer's step.
    float thin = 0.45 + 0.55 * clamp((1.0 - smoothstep(0.25, 0.75, phi)) + 0.6 * (1.0 - rise) * kLayer, 0.0, 1.0);
    // Denser and sparser over the ground, slowly.
    float mottle = vnoise(p * 1.4 + 9.0);

    // Its surface: the terraces, the laminae, a soft swell where it is thick, grains where it is thin.
    float h = uLayers.z * terrace;
    h += 0.0003 * lamina * kFine * kLayer;
    h += 0.0015 * phi * vnoise(p * 4.5 + 5.5);
    h += 0.0005 * (grain - 0.5) * kGrain * thin;
    h += 0.0006 * (clod - 0.5) * kClod;
    vec3 n = bumped(vWorld, normalize(vNormal), h);
    vec3 v = normalize(cameraPosition - vWorld);

    // Its colour: warm grey where thin, pearl where thick and lain; each layer a little warmer or cooler.
    vec3 col = mix(uWarmGrey, uPearl, smoothstep(0.1, 0.85, phi * (0.7 + 0.3 * age)));
    float own = hash12(vec2(layer, 3.7));
    col = mix(col, uBlush, 0.7 * uOptic.z * smoothstep(0.5, 0.85, own) * kLayer);
    col = mix(col, uCool, 0.6 * uOptic.w * smoothstep(0.5, 0.85, 1.0 - own) * kLayer);
    // Where one layer meets the next: a slight groove at the step's foot, a little light along its lip.
    col *= 1.0 - 0.07 * (1.0 - smoothstep(0.0, 0.1, f)) * kLayer;
    col *= 1.0 + 0.05 * smoothstep(0.18, 0.3, f) * (1.0 - smoothstep(0.3, 0.45, f)) * kLayer;
    col *= 1.0 + 0.04 * (lamina - 0.5) * kFine * kLayer;
    col *= 1.0 + 0.5 * (grain - 0.5) * kGrain * uOptic.x * thin;
    col *= 1.0 + 0.16 * (clod - 0.5) * kClod * (0.6 + 0.4 * thin);
    col *= 0.93 + 0.14 * mottle;
    // Wet while fresh: a little darker.
    float wet = arrive * uWet;
    col *= 1.0 - 0.12 * wet;

    // Lit as the ground is, softer where it is thick (light held in its depth).
    float ndl = dot(n, uLightDir);
    float wrap = mix(ndl * 0.5 + 0.5, (ndl + 0.6) / 1.6, 0.4 * phi);
    vec3 ambient = mix(uGroundAmbient, uSkyAmbient, n.y * 0.5 + 0.5);
    vec3 lit = col * (ambient * 0.9 + uLightColor * wrap * 0.75);
    // Nacre: its tone turns a little between blush and cool with the view and the layer; a soft satin sheen.
    float ndv = clamp(dot(n, v), 0.0, 1.0);
    vec3 nacre = mix(vec3(1.02, 0.97, 0.99), vec3(0.96, 0.97, 1.03), 0.5 + 0.5 * cos(5.0 * ndv + L * 1.7));
    lit *= mix(vec3(1.0), nacre, uOptic.y * phi);
    float satin = pow(max(dot(reflect(-uLightDir, n), v), 0.0), 14.0);
    lit += uLightColor * 0.07 * satin * phi * uOptic.y;
    // Wet: a small highlight and a little sky.
    float fres = pow(1.0 - ndv, 3.0);
    float spec = pow(max(dot(reflect(-uLightDir, n), v), 0.0), 60.0);
    lit += uLightColor * (0.35 * spec + 0.1 * fres) * wet;
    // The warm accent of a real exchange, only as matter comes.
    lit = mix(lit, lit * uWarmTint * 1.08, 0.35 * arrive * covered);

    float under = smoothstep(0.0, 0.25, uWaterY - vWorld.y);
    lit *= 1.0 - 0.5 * under;

    // Opacity: thin layers show the ground through them.
    float alpha = covered * mix(0.38, 0.8, smoothstep(0.0, 0.8, phi)) * (0.9 + 0.1 * mottle) + fringeA;
    // Seen nearly edge on it gives way (as the colony's skin in E03).
    alpha *= smoothstep(0.015, 0.08, v.y);
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(lit, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

const color = (hex) => new THREE.Color(hex)

/**
 * The sediment's material. `field`: ResidueField's texture; `world` for its mapping; `light` the Habitat's form
 * light (its `deposit` entry, else `tissue`), as the old residue was lit.
 */
export function createLaminationMaterial({ world, light = null }) {
  const T = LAMINATION.mineral
  // The field's mapping from world x, z (linear: world.toUV).
  const [u0, v0] = world.toUV(0, 0)
  const [u1, v1] = world.toUV(1, 1)
  // Lit as the colony's ground skin is (the old residue's own, fuller light read as a white decal).
  const L = light?.tissue ?? light?.deposit ?? null
  return new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uField: { value: null },
        uRes: { value: 1 },
        uTop: { value: 1 },
        uUV: { value: new THREE.Vector4(u1 - u0, u0, v1 - v0, v0) },
        uLevels: { value: new THREE.Vector2(...T.levels) },
        uLayers: { value: new THREE.Vector4(...T.layers) },
        uOptic: { value: new THREE.Vector4(...T.optic) },
        uWet: { value: T.wet },
        uWaterY: { value: 0 },
        uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
        uLightColor: { value: color(L?.color ?? '#8E88C0') },
        uSkyAmbient: { value: color(L?.sky ?? '#4C4A7E') },
        uGroundAmbient: { value: color(L?.ground ?? '#22243F') },
        uWarmGrey: { value: color('#A59EAF') },
        uPearl: { value: color('#D1C9D5') },
        uBlush: { value: color('#D3BBC6') },
        uCool: { value: color('#ACA9CA') },
        uWarmTint: { value: color('#EFDCC0') },
      },
    ]),
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  })
}
