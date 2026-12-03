import * as THREE from 'three'
import { HISTORY_GLSL, attachHistory } from './historyField'

// ahab8 (docs/73-accreted-habitat-final-material.md): a copy of lib/accretedMaterialV7.js (doc 72, kept unchanged); ahab7's
// geometry, a new glass only. Layered glacial ice, opalescent glass and nacre: colour changing within a surface (slow
// fields of its family and the next, in object space, so they stay on the body as it grows); clearer where thin, dense
// only at its root, its crests and a few mineral patches; light through it coloured by its depth; a soft luster whose
// colour shifts with the angle; pale, soft edges (no dark band at grazing angles) and soft highlights. `look`:
// [glacial depth, opal fields, nacre luster, milk].
//
// (Doc 72:) ahab7 (docs/72-accreted-habitat-free-membranes.md): a copy of lib/accretedMaterialV6.js (doc 71, kept unchanged).
// The glass for membranes that are film above a mineral root: very clear where thin, a restrained shift between its
// colour family and the next with the angle there (a film's colour in the accreted palette), turning toward that
// next family at its free edge; its root (`aRoot`) the crust's tone toward pearl, champagne where mature; champagne to
// honey held in a mature body's thick parts.
//
// (Doc 71:) ahab6 (docs/71-accreted-habitat-membrane-bodies.md): a copy of lib/accretedMaterialV5.js (doc 70, kept unchanged),
// for bodies with the residents' membrane surface built as thick shells: a little denser (accreted matter, not film),
// and its root mineral further up (the crust's tone and density over its lowest fifth).
//
// (Doc 70:) ahab5 (docs/70-accreted-habitat-final-polish.md): a copy of lib/accretedMaterialV4.js (doc 69, kept unchanged). The
// glass in colour families of its own (ice blue, glacial pearl, lavender, subtle rose), a mature body pearl-milky with
// champagne held in its thicker, older part (live), lit by a less blue-purple light, its highlights broad and soft; the
// crust lower in chroma, letting the ground through where it is only moderately thick, its edge softer.
//
// (Doc 69:) ahab refined (docs/69-accreted-habitat-ahab-refined.md): a copy of lib/accretedMaterial.js (doc 66, kept unchanged).
// The crust lower in chroma and nearer the ground's own tone, its edge resolved by coverage (no outline, no hard cut),
// its microglints rarer; the glass softer in colour and less plastic (less diffuse light, more light through it, a
// softer highlight, quieter reflections), denser toward its base, its lowest part taking the crust's tone, so it
// rises out of it.

/**
 * Accreted Habitat materials (docs/66-accreted-habitat-candidate.md), lit by the Habitat's light direction and
 * ambients, fogged and tone-mapped as the scene is.
 *   - mineral (residual skin): strata of grey-lavender, mist blue, pale lilac and pearl, each stratum's lip a thin
 *     line of pearl (champagne where most consolidated), a restrained nacre on its flats, microcrystal glints only
 *     where it is most consolidated;
 *   - glass (rising and collective bodies): an optical depth (thickness over the view's cosine) setting how dense
 *     and how coloured it is, so the thin middle of a body is clear and its beaded edges dense; ice blue, periwinkle
 *     and pink-lilac when young, champagne to honey at a mature body's root (`uBody.x`, live: it cools again as the
 *     record recedes); curved reflections of a soft sky, a sharp highlight, light through it when backlit. Drawn
 *     premultiplied (its reflections add) and written to depth, sorted body by body;
 *   - crystal: amethyst prisms, faceted, opaque.
 */
const hex = (h) => new THREE.Color(h)
const light = () => ({
  uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
  uLightColor: { value: hex('#B8B2E0') },
  uSky: { value: hex('#6E6BA8') },
  uGround: { value: hex('#33355A') },
})

const NOISE = /* glsl */ `
  float hash12(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`

// (Premultiplied output: fog takes its colour in proportion to the alpha.)
const FOG_PREMULT = /* glsl */ `
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      float fogF = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * gl_FragColor.a, fogF);
  #endif
`

export function createMineralMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        ...light(),
        uPearl: { value: hex('#DEDBE8') },
        uLav: { value: hex('#A7A2C6') },
        uGrey: { value: hex('#9A96B6') },
        uMist: { value: hex('#A4ADCB') },
        uLilac: { value: hex('#BDB7D6') },
        uEdge: { value: hex('#7A76A2') },
        uChamp: { value: hex('#EBD8B6') },
      },
    ]),
    vertexShader: /* glsl */ `
      attribute float aT;
      attribute float aM;
      attribute float aK;
      attribute vec4 aN;
      varying vec3 vN;
      varying vec3 vW;
      varying float vT;
      varying float vM;
      varying float vK;
      varying vec4 vNz;
      #include <fog_pars_vertex>
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vT = aT;
        vM = aM;
        vK = aK;
        vNz = aN;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLightDir;
      uniform vec3 uLightColor;
      uniform vec3 uSky;
      uniform vec3 uGround;
      uniform vec3 uPearl;
      uniform vec3 uLav;
      uniform vec3 uEdge;
      uniform vec3 uGrey;
      uniform vec3 uMist;
      uniform vec3 uLilac;
      uniform vec3 uChamp;
      varying vec3 vN;
      varying vec3 vW;
      varying float vT;
      varying float vM;
      varying float vK;
      varying vec4 vNz;
      #include <fog_pars_fragment>
      ${NOISE}
      vec3 stratum(float k, float n) {
        // (One mineral family, varying slowly over the ground, a little paler in its upper strata: its relief reads
        // by its lips and its light, not by bands of colour.)
        vec3 c = mix(uGrey, uLav, 0.5 + 0.5 * n);
        c = mix(c, uMist, 0.25 * smoothstep(0.2, 0.9, n));
        return mix(c, uLilac, clamp(k / 6.0, 0.0, 0.6));
      }
      void main() {
        // (Its edge by coverage: thin crust fades into the ground, no outline, no hard cut.)
        if (vT < 0.0003) discard;
        float cover = smoothstep(0.0003, 0.016, vT);
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        float k = max(vK, 0.0);
        float ki = floor(k);
        float kf = k - ki;
        vec3 base = stratum(k, vNz.x);
        // Thin crust takes the ground's own tone.
        base = mix(uEdge, base, smoothstep(0.001, 0.02, vT));
        // A stratum's lip: where it is rising (its fraction mid-way), a thin pearl line; champagne where most
        // consolidated, here and there.
        float lip = 4.0 * kf * (1.0 - kf);
        // (Only the inner stratum's step: none at its outer edge, which drew an outline.)
        lip = smoothstep(0.55, 1.0, lip) * smoothstep(0.9, 1.3, k) * 0.7;
        float warm = smoothstep(0.62, 0.95, vM) * step(0.55, hash12(floor(vW.xz * 7.0)));
        vec3 lipCol = mix(uPearl, uChamp, warm * 0.8);
        // Restrained nacre on its flats.
        float ir = 0.5 + 0.5 * sin(ndv * 7.0 + vNz.w * 5.0 + vNz.x * 3.0);
        vec3 nacre = mix(vec3(0.86, 0.9, 1.0), vec3(1.0, 0.88, 0.96), ir);
        base = mix(base, base * nacre * 1.08, 0.25 * smoothstep(0.3, 0.8, vM));
        float wrap = dot(n, uLightDir) * 0.5 + 0.5;
        vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
        vec3 col = base * (amb * 0.95 + uLightColor * wrap * 0.78);
        col = mix(col, lipCol * (amb + uLightColor * 0.9), lip * 0.3);
        // Microcrystal glints, sparse, only where most consolidated.
        vec2 cp = floor(vW.xz * 90.0);
        float h = hash12(cp);
        vec3 fn = normalize(n + 0.8 * vec3(hash12(cp + 1.3) - 0.5, 0.15, hash12(cp + 7.1) - 0.5));
        float spark = pow(max(dot(reflect(-v, fn), uLightDir), 0.0), 60.0) * step(0.94, h) * smoothstep(0.6, 0.95, vM);
        col += mix(vec3(0.97, 0.95, 1.0), uChamp, step(0.985, h)) * spark * 0.6;
        col += vec3(0.92, 0.9, 1.0) * pow(max(dot(n, normalize(uLightDir + v)), 0.0), 40.0) * 0.14;
        // (Only moderately thick, it lets the ground through: no broad opaque sheet.)
        gl_FragColor = vec4(col, cover * mix(0.6, 0.96, smoothstep(0.014, 0.05, vT)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    fog: true,
    alphaToCoverage: true,
  })
}

export function createGlassMaterial(floor = 0.11, look = [0.8, 0.8, 0.6, 0.12], root = [0.6, 0.45], harmony = 0) {
  return attachHistory(new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        ...light(),
        uBody: { value: new THREE.Vector4(0, 1, 0, 0) },
        // (The review's palette: lavender, periwinkle, ice blue, pearl, opal, rose, champagne.)
        // (Its hues, with a little more chroma than the swatches: seen through, over the pale world, they whitened.)
        uDeep: { value: hex('#8A7BB0') },
        uPeri: { value: hex('#9EA8D8') },
        uIce: { value: hex('#A9CBE6') },
        uPearl: { value: hex('#D9DBEA') },
        uOpal: { value: hex('#CBAED6') },
        uRose: { value: hex('#E0B4C6') },
        uChamp: { value: hex('#D9C79A') },
        uCrust: { value: hex('#ADA8CB') },
        uHorizon: { value: hex('#CFC7EF') },
        uZenith: { value: hex('#F6F3FF') },
        uDensity: { value: 9.5 },
        uFloor: { value: floor },
        uLook: { value: new THREE.Vector4(...look) },
        uRootMix: { value: root[0] },
        uRootA: { value: root[1] },
        // (harmony, doc 74: one substance's colour, continuous across neighbours, instead of a family per body.)
        uHarmony: { value: harmony },
      },
    ]),
    vertexShader: /* glsl */ `
      attribute float aU;
      attribute float aTh;
      attribute float aRim;
      attribute float aRoot;
      varying vec3 vN;
      varying vec3 vW;
      varying vec3 vL;
      varying float vU;
      varying float vTh;
      varying float vRim;
      varying float vRoot;
      varying float vHt;
      #include <fog_pars_vertex>
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vL = position;
        vHt = w.y - modelMatrix[3][1];
        vN = normalize(mat3(modelMatrix) * normal);
        vU = aU;
        vTh = aTh * length(modelMatrix[0].xyz);
        vRim = aRim;
        vRoot = aRoot;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLightDir;
      uniform vec3 uLightColor;
      uniform vec3 uSky;
      uniform vec3 uGround;
      uniform vec4 uBody;
      uniform vec3 uDeep;
      uniform vec3 uPeri;
      uniform vec3 uIce;
      uniform vec3 uPearl;
      uniform vec3 uOpal;
      uniform vec3 uRose;
      uniform vec3 uChamp;
      uniform vec3 uCrust;
      uniform vec3 uHorizon;
      uniform vec3 uZenith;
      uniform float uDensity;
      uniform float uFloor;
      uniform vec4 uLook;
      uniform float uRootMix;
      uniform float uRootA;
      uniform float uHarmony;
      ${HISTORY_GLSL}
      varying float vHt;
      varying vec3 vN;
      varying vec3 vW;
      varying vec3 vL;
      varying float vU;
      varying float vTh;
      varying float vRim;
      varying float vRoot;
      #include <fog_pars_fragment>
      const vec3 LUM = vec3(0.3, 0.59, 0.11);
      // A body's colour family: ice blue, pearl, periwinkle, opal or rose.
      vec3 family(float h) {
        vec3 c = mix(uIce, uPearl, smoothstep(0.17, 0.23, h));
        c = mix(c, uPeri, smoothstep(0.37, 0.43, h));
        c = mix(c, uOpal, smoothstep(0.57, 0.63, h));
        return mix(c, uRose, smoothstep(0.77, 0.83, h));
      }
      // (harmony, doc 74) One mineral-glass substance's colours, continuous: ice, a light lavender-opal (periwinkle
      // only a touch: it is the ground's own colour, and bodies tinted with it sank into it), a pearly opal, rose.
      // Champagne stays with maturity (the root, the turned faces, the mineral), live with the record, not a place.
      vec3 ramp(float t) {
        t = clamp(t, 0.0, 1.0);
        vec3 c = mix(uIce, uPeri, 0.35 * smoothstep(0.08, 0.3, t));
        c = mix(c, uOpal, smoothstep(0.22, 0.55, t));
        c = mix(c, uPearl, 0.2 * smoothstep(0.5, 0.68, t));
        return mix(c, uRose, smoothstep(0.62, 0.95, t));
      }
      // A slow field over a body (object space: it stays on the body as it grows), 0..1; no grain at any distance.
      float slow(vec3 p, float ph) {
        float s = 0.5 * sin(dot(p, vec3(1.7, 2.3, 0.9)) + ph);
        s += 0.3 * sin(dot(p, vec3(-2.9, 1.1, 2.6)) * 1.3 + ph * 1.7);
        s += 0.2 * sin(dot(p, vec3(0.7, -3.1, 1.9)) * 1.9 + ph * 2.3);
        return 0.5 + 0.5 * s;
      }
      void main() {
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        if (dot(n, v) < 0.0) n = -n;
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        // A soft, pale Fresnel: its edges a little brighter, never a dark outline.
        float F = 0.03 + 0.32 * pow(1.0 - ndv, 4.0);
        float path = vTh / max(0.18, ndv);
        float mature = max(0.6 * smoothstep(1.5, 2.5, uBody.w), clamp(uBody.x * 1.4, 0.0, 1.0));
        float warm = clamp(uBody.x, 0.0, 1.0);
        float hue = uBody.z;
        // Density: clear where thin; dense at its root, along its crests (thickness) and in a few mineral patches.
        float patchF = slow(vL * 1.1 + 4.3, hue * 7.0);
        float mineral = smoothstep(0.7, 0.92, patchF) * (0.25 + 0.5 * mature);
        float A = clamp((1.0 - exp(-path * uDensity)) * mix(1.1, 0.9, vU), uFloor, 0.78);
        vec3 hq = vec3(0.0);
        if (uHistMode.y + uHistMode.z > 0.0) hq = historyAt(vW.xz);
        vec3 hg = clamp(hq * uHistMode.y, 0.0, 1.0);
        // (docs/86: a persistent place's glass clearer; an abandoned one's denser, settled.)
        A = clamp(A * (1.0 - 0.25 * hg.x + 0.5 * hg.z), 0.0, 0.85);
        A = max(A, vRoot * uRootA);
        A = max(A, mineral * 0.5);
        A = max(A, uLook.w * mature * mix(0.38, 0.12, vU));
        // Colour within the surface: its family drifting toward the next across slow fields (opal).
        vec3 c0 = family(hue);
        // (Across families, cool to warm, as an opal's colour moves; neighbours were too alike to show.)
        vec3 c1 = family(fract(hue + 0.42));
        vec3 c2 = family(fract(hue + 0.63));
        float f1 = slow(vL * 1.5 + 1.7, hue * 9.0);
        float f2 = slow(vL * 0.8 - 2.9, hue * 4.0 + 1.3);
        vec3 tint = mix(c0, c1, smoothstep(0.35, 0.68, f1) * uLook.y);
        tint = mix(tint, c2, smoothstep(0.62, 0.92, f2) * 0.7 * uLook.y);
        if (uHarmony > 0.5) {
          // One substance instead of a family per body: graded by height above the body's own root, as it stands
          // now. Mineral settles low and the glass clears as it rises, from pearly rose at the foot through
          // lavender-opal to ice toward a tall crest; neighbours at one height share their colour (also while they
          // grow or recede). Centred on opal, away from the ground's periwinkle, so the bodies stay legible over it.
          // The place's composition drifts slowly across the island (its phase puts colony 1's formation in the
          // cool, glacial part, the rising site east of it in the pearly rose, the formations at colonies 12 and 9 in
          // the opal); the body's own fields and hue only soften it.
          float hw = 0.47 + 0.15 * sin(dot(vW.xz, vec2(0.37, 0.23)) + 1.13) + 0.06 * sin(dot(vW.xz, vec2(-0.21, 0.41)) * 1.4 + 2.1);
          float hy = clamp(vHt / 1.6, 0.0, 1.0);
          float t = hw + 0.6 * (0.36 - hy) + 0.12 * (f1 - 0.5) + 0.08 * (f2 - 0.5) + 0.04 * (hue - 0.5);
          tint = ramp(t);
        }
        // ... and with the angle: facing, cool and clear; turned away, warmer (opalescence).
        float vd = smoothstep(0.12, 0.92, ndv);
        vec3 turned = mix(uRose, uChamp, 0.25 + 0.45 * mature);
        vec3 facing = mix(uIce, uPeri, 0.35);
        tint = mix(tint, mix(turned, facing, vd), 0.26 * uLook.y);
        // (docs/86) Each place's glass: persistent clear glacial and periwinkle, its opal moving; recolonized its old
        // bodies rose opal and orchid beside young ice (by each body's own maturity and height); abandoned a denser deep
        // violet and amethyst with a fossil opal's light, its luster quieter.
        if (uHistMode.y > 0.0) {
          float hyH = clamp(vHt / 1.6, 0.0, 1.0);
          tint = mix(tint, mix(uIce, uPeri, 0.35 + 0.3 * f1), hg.x * 0.65);
          vec3 oldC = mix(uRose, vec3(0.62, 0.42, 0.72), 0.5 + 0.5 * f2);
          vec3 youngC = mix(uIce, vec3(0.8, 0.9, 1.0), 0.4);
          tint = mix(tint, mix(youngC, oldC, clamp(mature + 0.6 * (1.0 - hyH), 0.0, 1.0)), hg.y * 0.8);
          tint = mix(tint, mix(vec3(0.24, 0.16, 0.56), mix(vec3(0.42, 0.26, 0.66), vec3(0.66, 0.58, 0.82), f1), 0.45 + 0.4 * f2), hg.z * 0.85);
        }
        // Glacial depth: where thick, a deeper, cooler colour within it.
        float thick = smoothstep(0.006, 0.045, path);
        vec3 deep = mix(uDeep, uPeri, 0.45);
        tint = mix(tint, mix(tint, deep, 0.55), thick * 0.5 * uLook.x);
        // Its root: the crust's tone toward pearl, champagne where mature (live); its mineral patches pearl.
        vec3 rootTint = mix(uCrust, mix(uPearl, uChamp, 0.5 * warm), 0.45 + 0.3 * mature);
        tint = mix(tint, rootTint, vRoot * uRootMix);
        tint = mix(tint, mix(uPearl, uChamp, 0.3 * warm), mineral * 0.5);
        // A mature body's thick, older parts hold a little champagne.
        tint = mix(tint, uChamp, warm * thick * 0.3);
        float wrap = dot(n, uLightDir) * 0.5 + 0.5;
        vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
        vec3 ambN = mix(vec3(dot(amb, LUM)), amb, 0.45);
        vec3 lightN = mix(vec3(dot(uLightColor, LUM)), uLightColor, 0.6);
        vec3 body = tint * (0.13 + ambN * 0.6 + lightN * wrap * 0.22);
        if (uHistMode.z > 0.0) body *= mix(vec3(1.0), historyLight(hq), uHistMode.z);
        // Light through it, coloured by its depth: pale where thin, its deep colour where thick.
        float back = pow(max(dot(-v, uLightDir), 0.0), 2.0);
        vec3 trans = mix(tint, mix(tint, deep, 0.6), thick * uLook.x);
        body += trans * lightN * back * 0.42;
        // Nacre: a soft luster whose colour shifts with the angle, broad, low in saturation.
        vec3 hv = normalize(uLightDir + v);
        float nh = clamp(dot(n, hv), 0.0, 1.0);
        float lust = pow(nh, 6.0) * (0.55 + 0.45 * slow(vL * 2.2 + 7.7, hue * 5.0)) * (1.0 - 0.5 * hg.z);
        vec3 nacre = mix(uPearl, mix(uRose, uIce, 0.5 + 0.5 * sin(6.2832 * (ndv * 0.8 + hue))), 0.4);
        // A pale, soft sky in its curves; a broad, low highlight.
        vec3 r = reflect(-v, n);
        vec3 env = mix(uHorizon, uZenith, smoothstep(-0.1, 0.8, r.y));
        env = mix(vec3(dot(env, LUM)), env, 0.5);
        float sp = max(dot(r, uLightDir), 0.0);
        vec3 spec = vec3(1.0, 0.99, 0.97) * (pow(sp, 40.0) * 0.16 + pow(sp, 10.0) * 0.045);
        body *= 1.0 + 0.05 * vRim;
        if (uHistMode.y > 0.0) {
          // (docs/86) Its edges hold its place's colour: icy, rose, or violet.
          env *= mix(vec3(1.0), vec3(0.88, 1.0, 1.14), hg.x) * mix(vec3(1.0), vec3(1.14, 0.9, 1.04), hg.y) * mix(vec3(1.0), vec3(0.84, 0.68, 1.14), hg.z);
        }
        float alpha = clamp(A * (1.0 - F) + F * 0.4, 0.0, 1.0);
        vec3 col = body * A * (1.0 - F) + env * F * 0.35 + spec * (0.5 + 0.5 * A) + nacre * lust * 0.2 * uLook.z;
        // Light scattered in it: its colour faintly even where it is clear.
        col += tint * 0.06 * (1.0 - A) * (1.0 - F);
        if (uHistMode.y > 0.0) {
          // (docs/86) And the light in it: a persistent place's glass a living, clear opal; an abandoned one's light
          // through it amethyst, held deep in it, with a fossil opal's play toward its edges.
          col += tint * 0.08 * (1.0 - A) * (1.0 - F) * (hg.x + hg.y);
          col += vec3(0.16, 0.06, 0.34) * (0.35 * A + back * 0.5) * hg.z;
          col += historyOpal(ndv + hue, vW.xz) * pow(1.0 - ndv, 2.0) * 0.12 * hg.z;
        }
        // Its very foot takes the crust's tone and density: it rises out of it.
        float mb = 1.0 - smoothstep(0.0, 0.08, vU);
        vec3 crust = uCrust * (amb * 0.9 + uLightColor * wrap * 0.6);
        crust *= mix(vec3(1.0), vec3(0.9, 1.0, 1.1), hg.x) * mix(vec3(1.0), vec3(1.1, 0.88, 1.02), hg.y) * mix(vec3(1.0), vec3(0.8, 0.62, 1.1), hg.z);
        col = mix(col, crust * 0.92, mb * 0.6);
        alpha = mix(alpha, 0.95, mb * 0.6);
        if (uHistMode.z > 0.0) col += historyAir(hq, length(cameraPosition - vW)) * uHistMode.z * alpha;
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        ${FOG_PREMULT}
      }
    `,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: true,
    side: THREE.FrontSide,
    fog: true,
  }))
}

export function createCrystalMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        ...light(),
        uDeep: { value: hex('#8F7CD2') },
        uPale: { value: hex('#DCD2F7') },
        uChamp: { value: hex('#EBD8B6') },
      },
    ]),
    vertexShader: /* glsl */ `
      varying vec3 vW;
      varying float vY;
      varying float vSeed;
      #include <fog_pars_vertex>
      void main() {
        vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        vSeed = fract(instanceMatrix[3].x * 7.13 + instanceMatrix[3].z * 3.71);
        #else
        vSeed = 0.0;
        #endif
        vY = position.y;
        vec4 w = modelMatrix * p;
        vW = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLightDir;
      uniform vec3 uLightColor;
      uniform vec3 uSky;
      uniform vec3 uGround;
      uniform vec3 uDeep;
      uniform vec3 uPale;
      uniform vec3 uChamp;
      varying vec3 vW;
      varying float vY;
      varying float vSeed;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
        vec3 v = normalize(cameraPosition - vW);
        if (dot(n, v) < 0.0) n = -n;
        vec3 base = mix(uDeep, uPale, smoothstep(0.1, 1.0, vY));
        base = mix(base, uChamp, 0.25 * step(0.88, vSeed));
        float wrap = dot(n, uLightDir) * 0.5 + 0.5;
        vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
        vec3 col = base * (amb * 1.0 + uLightColor * wrap * 0.7);
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        col += vec3(0.95, 0.93, 1.0) * pow(1.0 - ndv, 3.0) * 0.25;
        vec3 r = reflect(-v, n);
        col += vec3(1.0, 0.98, 1.0) * pow(max(dot(r, uLightDir), 0.0), 90.0) * 1.4;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    fog: true,
  })
}
