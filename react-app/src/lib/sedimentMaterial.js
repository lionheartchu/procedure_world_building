import * as THREE from 'three'

/**
 * A02 (third pass, after the user's second review): organic mineral accretion. The ground's shared matter
 * (lib/residueField.js) drawn at two scales: this thin layer on the ground, and where it is dense, small accretions
 * standing in it (components/ResidueAccretions.jsx).
 *
 * The thin layer is a few sheets laid one on another, each a real, slight thickness: a sheet lies where the matter
 * is enough for it (its log), its edge broken finely as a flake's is (not a line of equal matter), with a lip
 * catching the light just inside the edge and a crease of shadow just outside it. The first sheet is a thin,
 * translucent film, partial, its edge breaking into grains; later sheets are fewer and more opaque, so where the most
 * matter lies the most sheets overlap. Within a sheet: a fine sand grain and fine growth lines, as in nacre, running
 * one way in a region and another in the next. Sheets differ a little in tone (warm grey, pearl, blush, a cooler
 * pearl), and the whole carries a restrained nacre: its tone turns between blush and cool with the view; a satin
 * sheen; no glow. A fresh arrival is wet for a while and carries the warm accent of a real exchange as it comes.
 * Each scale is drawn only where it is a few pixels across, and is otherwise its mean.
 *
 * (The second pass, lamination as soft terraces, is kept in lib/sedimentLamination.js, `/habitat/a02l`.)
 */
export const SEDIMENT = {
  accretion: {
    levels: [-4.5, -1.8],
    // Sheets: where the first lies (phi), the step between sheets, a sheet's thickness (units), its edge's break.
    sheets: [0.18, 0.2, 0.0011, 0.5],
    // Grain, nacre, blush, cool.
    optic: [0.55, 0.5, 0.4, 0.35],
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
  uniform vec4 uSheets;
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
  uniform vec3 uShade;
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
    float drawn = F.a;
    // How much lies here (0 .. 1): the log of the amount. Just drawn from, less.
    float phi = clamp((log2(amount) * 0.30103 - uLevels.x) / (uLevels.y - uLevels.x), 0.0, 1.0);
    phi *= 1.0 - 0.2 * drawn;

    // Ground per pixel: a scale is drawn where it is a few pixels across, and is its mean below that.
    float px = max(length(fwidth(p)), 1e-5);
    float kGrain = smoothstep(1.2, 3.0, 0.004 / px);
    float kChip = smoothstep(1.2, 3.0, 0.012 / px);
    float kLine = smoothstep(1.5, 3.5, 0.007 / px);

    vec2 q = p + 0.05 * (vec2(vnoise(p * 6.1), vnoise(p * 6.1 + 13.3)) - 0.5);
    float grain = vnoise(p * 300.0) * 0.6 + vnoise(p * 700.0 + 7.7) * 0.4;
    // Regions: which way the growth lines run, and how warm or cool.
    float region = vnoise(q * 0.9 + 2.7);
    float angle = 6.2831853 * vnoise(q * 0.7 + 11.1);
    float lines = 0.5 + 0.5 * sin(dot(p, vec2(cos(angle), sin(angle))) * 900.0 + 7.0 * vnoise(q * 9.0));

    // The sheets, from the first (a thin film) up; each where the matter is enough for it, its edge broken finely.
    vec3 col = vec3(0.0);
    float alpha = 0.0;
    float h = 0.0;
    float shadow = 0.0;
    float lipLight = 0.0;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec2 o = vec2(17.3, 5.9) * fi;
      float broad = vnoise(q * 2.3 + o) * 0.5 + vnoise(q * 5.9 + o + 3.1) * 0.3 + vnoise(q * 14.0 + o + 8.2) * 0.2;
      float chip = vnoise(q * 55.0 + o + 1.7) * 0.6 + vnoise(q * 130.0 + o + 4.4) * 0.4;
      // The first sheet's edge breaks most (into grains), the upper ones' less.
      float first = i == 0 ? 1.0 : 0.0;
      float breakup = mix(0.6, 1.0, first);
      float s = phi - (uSheets.x + uSheets.y * fi) + uSheets.w * (broad - 0.5) + 0.12 * breakup * (mix(0.5, chip, kChip) - 0.5) + 0.05 * first * (grain - 0.5) * kGrain;
      float w = max(0.006, 0.75 * fwidth(s));
      float cov = smoothstep(-w, w, s);
      // Its thickness: a lip just inside its edge, a crease of shadow on what lies just outside it.
      float lip = cov * (1.0 - smoothstep(0.0, 0.06, s));
      float crease = (1.0 - cov) * (1.0 - smoothstep(0.0, 0.05, -s));
      // Its tone: the film warm grey, then pearl, blush, a cooler pearl; a little warmer or cooler by region.
      vec3 tone = uWarmGrey;
      if (i == 1) tone = uPearl;
      if (i == 2) tone = mix(uPearl, uBlush, uOptic.z * (0.6 + 0.8 * region));
      if (i == 3) tone = mix(uPearl, uCool, uOptic.w * (1.4 - 0.8 * region));
      tone *= 1.0 + 0.4 * (grain - 0.5) * kGrain * uOptic.x;
      tone *= 1.0 + 0.05 * (lines - 0.5) * kLine * (1.0 - first);
      float a = cov * mix(0.5 + 0.1 * fi, 0.3, first);
      // The shadow its edge casts falls on what lies under it.
      col *= 1.0 - 0.16 * crease;
      shadow = max(shadow, 0.16 * crease * (1.0 - alpha));
      col = col * (1.0 - a) + tone * a;
      alpha = a + alpha * (1.0 - a);
      lipLight = max(lipLight, lip * a);
      h += uSheets.z * cov;
    }
    col /= max(alpha, 1e-4);
    // A soft swell where it is thick, and the grain's own relief.
    h += 0.0012 * phi * vnoise(p * 4.5 + 5.5);
    h += 0.0004 * (grain - 0.5) * kGrain;
    vec3 n = bumped(vWorld, normalize(vNormal), h);
    vec3 v = normalize(cameraPosition - vWorld);

    col *= 1.0 + 0.06 * lipLight;
    // Wet while fresh: a little darker.
    float wet = arrive * uWet;
    col *= 1.0 - 0.12 * wet;

    // Lit as the ground is, softer where it is thick (light held in its depth).
    float ndl = dot(n, uLightDir);
    float wrap = mix(ndl * 0.5 + 0.5, (ndl + 0.6) / 1.6, 0.4 * phi);
    vec3 ambient = mix(uGroundAmbient, uSkyAmbient, n.y * 0.5 + 0.5);
    vec3 lit = col * (ambient * 0.9 + uLightColor * wrap * 0.75);
    // Nacre: its tone turns a little between blush and cool with the view; a soft satin sheen.
    float ndv = clamp(dot(n, v), 0.0, 1.0);
    vec3 nacre = mix(vec3(1.02, 0.97, 0.99), vec3(0.96, 0.97, 1.03), 0.5 + 0.5 * cos(5.0 * ndv + 2.0 * region));
    lit *= mix(vec3(1.0), nacre, uOptic.y * phi);
    vec3 hv = normalize(uLightDir + v);
    lit += uLightColor * 0.07 * pow(max(dot(n, hv), 0.0), 14.0) * phi * uOptic.y;
    // Wet: a small highlight and a little sky.
    float fres = pow(1.0 - ndv, 3.0);
    lit += uLightColor * (0.35 * pow(max(dot(n, hv), 0.0), 60.0) + 0.1 * fres) * wet;
    // The warm accent of a real exchange, only as matter comes.
    lit = mix(lit, lit * uWarmTint * 1.08, 0.35 * arrive * alpha);

    float under = smoothstep(0.0, 0.25, uWaterY - vWorld.y);
    lit *= 1.0 - 0.5 * under;

    // The shadow cast where no sheet lies still darkens the ground there.
    vec3 shade = uShade * (ambient * 0.9 + uLightColor * 0.4);
    float aOut = alpha + shadow * (1.0 - alpha);
    vec3 outCol = (lit * alpha + shade * shadow * (1.0 - alpha)) / max(aOut, 1e-4);
    // Seen nearly edge on it gives way (as the colony's skin in E03).
    aOut *= smoothstep(0.015, 0.08, v.y);
    if (aOut < 0.002) discard;

    gl_FragColor = vec4(outCol, aOut);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

const color = (hex) => new THREE.Color(hex)

/** The scene's light for the ground's matter: the Habitat's form light, its `tissue` entry (else `deposit`). */
export function residueLight(light) {
  const L = light?.tissue ?? light?.deposit ?? null
  return { color: color(L?.color ?? '#8E88C0'), sky: color(L?.sky ?? '#4C4A7E'), ground: color(L?.ground ?? '#22243F') }
}

/** The thin layer's material. `world` for the field's mapping (linear: world.toUV). */
export function createSedimentMaterial({ world, light = null }) {
  const T = SEDIMENT.accretion
  const [u0, v0] = world.toUV(0, 0)
  const [u1, v1] = world.toUV(1, 1)
  const L = residueLight(light)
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
        uSheets: { value: new THREE.Vector4(...T.sheets) },
        uOptic: { value: new THREE.Vector4(...T.optic) },
        uWet: { value: T.wet },
        uWaterY: { value: 0 },
        uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
        uLightColor: { value: L.color },
        uSkyAmbient: { value: L.sky },
        uGroundAmbient: { value: L.ground },
        uWarmGrey: { value: color('#B2ABBB') },
        uPearl: { value: color('#CFC7D3') },
        uBlush: { value: color('#D7C1CB') },
        uCool: { value: color('#C3C0DA') },
        uShade: { value: color('#6E6787') },
        uWarmTint: { value: color('#EFDCC0') },
      },
    ]),
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  })
}
