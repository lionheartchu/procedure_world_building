import * as THREE from 'three'
import { HISTORY_GLSL, attachHistory, registerSkin } from './historyField'

// ahab7 (docs/72-accreted-habitat-free-membranes.md): a copy of lib/accretedMaterialV6.js (doc 71, kept unchanged).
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
  return registerSkin(attachHistory(new THREE.ShaderMaterial({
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
      ${HISTORY_GLSL}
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
        // (docs/86, softened: an organic outline, the thickness at which it covers wandering over the ground at two
        // scales; its coverage and colour easing into the ground over a wider band; a little lighter. Its thin crust
        // stays: a first version that started covering only at 5-12 cm let thin skins vanish.)
        float soft = uHistMode.w;
        float wob = 0.5 + 0.32 * sin(vW.x * 2.1 + 1.7 * sin(vW.z * 1.3)) * sin(vW.z * 1.7 - 0.6) + 0.18 * sin(dot(vW.xz, vec2(5.3, -4.1)));
        float cover = smoothstep(0.0003 + 0.004 * wob * soft, mix(0.016, 0.012 + 0.025 * wob, soft), vT);
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        float k = max(vK, 0.0);
        float ki = floor(k);
        float kf = k - ki;
        vec3 base = stratum(k, vNz.x);
        // Thin crust takes the ground's own tone.
        base = mix(mix(uEdge, mix(uEdge, vec3(0.13, 0.11, 0.38), 0.6), soft), base, smoothstep(0.001, mix(0.02, 0.04, soft), vT));
        // A stratum's lip: where it is rising (its fraction mid-way), a thin pearl line; champagne where most
        // consolidated, here and there.
        float lip = 4.0 * kf * (1.0 - kf);
        // (Only the inner stratum's step: none at its outer edge, which drew an outline. Softened, fainter: its lines
        // read as drawn outlines once the plates' edges had gone, docs/87.)
        lip = smoothstep(0.55, 1.0, lip) * smoothstep(0.9, 1.3, k) * 0.7 * (1.0 - 0.55 * soft);
        float warm = smoothstep(0.62, 0.95, vM) * step(0.55, hash12(floor(vW.xz * 7.0)));
        vec3 lipCol = mix(uPearl, uChamp, warm * 0.8);
        // Restrained nacre on its flats.
        float ir = 0.5 + 0.5 * sin(ndv * 7.0 + vNz.w * 5.0 + vNz.x * 3.0);
        vec3 nacre = mix(vec3(0.86, 0.9, 1.0), vec3(1.0, 0.88, 0.96), ir);
        base = mix(base, base * nacre * 1.08, 0.25 * smoothstep(0.3, 0.8, vM));
        float wrap = dot(n, uLightDir) * 0.5 + 0.5;
        vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
        float wetS = 0.0;
        float oldS = 0.0;
        if (uHistMode.x > 0.0) {
          // (docs/87) A crust's condition, not a colour. Where life circulates, a wetter sheen and a little clearer. Old
          // (its place's absence remembered): frosted, a pale mineral lavender, matte, its glints gone; its thick parts
          // keep a deeper muted violet.
          vec3 hq = historyAt(vW.xz);
          wetS = clamp(hq.x * (1.0 - 0.5 * hq.y) * uHistMode.x * uHistAmp.x, 0.0, 1.0);
          oldS = clamp(hq.y * (1.0 + 0.3 * uHistMode.z) * uHistMode.x * uHistAmp.x, 0.0, 1.0);
          vec3 frosted = historyDesat(base, 0.65) * vec3(1.04, 1.04, 1.08) + vec3(0.03, 0.03, 0.045);
          vec3 deepOld = historyDesat(base, 0.3) * vec3(0.88, 0.86, 0.98);
          base = mix(base, mix(frosted, deepOld, smoothstep(0.05, 0.14, vT)), oldS);
          lip *= 1.0 - 0.6 * oldS;
        }
        if (uHistStage.x > 0.0) {
          // (docs/88, staged) Abandoned, or a renewed place's old crust: a silent ruin's pale mineral, matte, still.
          vec2 heS = historyEnds(historyAt(vW.xz));
          float fs = clamp((heS.x + 0.8 * heS.y) * uHistStage.x, 0.0, 1.0);
          base = mix(base, historyRuin(base, 1.0), fs);
          lip *= 1.0 - 0.7 * fs;
          oldS = max(oldS, fs);
        }
        vec3 col = base * (amb * 0.95 + uLightColor * wrap * 0.78);
        col = mix(col, lipCol * (amb + uLightColor * 0.9), lip * 0.3);
        // Microcrystal glints, sparse, only where most consolidated.
        vec2 cp = floor(vW.xz * 90.0);
        float h = hash12(cp);
        vec3 fn = normalize(n + 0.8 * vec3(hash12(cp + 1.3) - 0.5, 0.15, hash12(cp + 7.1) - 0.5));
        float spark = pow(max(dot(reflect(-v, fn), uLightDir), 0.0), 60.0) * step(0.94, h) * smoothstep(0.6, 0.95, vM) * (1.0 - oldS);
        col += mix(vec3(0.97, 0.95, 1.0), uChamp, step(0.985, h)) * spark * 0.6;
        col += vec3(0.92, 0.9, 1.0) * pow(max(dot(n, normalize(uLightDir + v)), 0.0), 40.0) * 0.14 * (1.0 - 0.5 * oldS);
        // (docs/87: hydrated, a narrow wet highlight.)
        col += vec3(0.9, 0.9, 1.0) * pow(max(dot(n, normalize(uLightDir + v)), 0.0), 90.0) * 0.45 * wetS;
        // (Only moderately thick, it lets the ground through: no broad opaque sheet.)
        float body = cover * mix(mix(0.6, 0.5, soft), mix(0.96, 0.85, soft), smoothstep(mix(0.014, 0.012, soft), mix(0.05, 0.06, soft), vT));
        body *= 1.0 - 0.12 * wetS;
        // (docs/87: old, its thin crust frosted nearly clear, so a faded skin's edge settles further into the ground.)
        body *= mix(1.0, smoothstep(0.01, 0.06, vT), 0.5 * oldS);
        gl_FragColor = vec4(col, clamp(body, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    fog: true,
    alphaToCoverage: true,
  })))
}

export function createGlassMaterial(floor = 0.14, opal = 0, root = [0.85, 0.7]) {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        ...light(),
        uBody: { value: new THREE.Vector4(0, 1, 0, 0) },
        uIce: { value: hex('#B4D6F2') },
        uPearl: { value: hex('#E1E5EE') },
        uLav: { value: hex('#C2B5EA') },
        uRose: { value: hex('#EDBBCD') },
        uChamp: { value: hex('#F2D8AE') },
        uHoney: { value: hex('#E4BF8A') },
        uCrust: { value: hex('#ADA8CB') },
        uEnvLow: { value: hex('#3C3C6C') },
        uHorizon: { value: hex('#CFC7EF') },
        uZenith: { value: hex('#F6F3FF') },
        uDensity: { value: 10.5 },
        uFloor: { value: floor },
        uOpal: { value: opal },
        uRootMix: { value: root[0] },
        uRootA: { value: root[1] },
      },
    ]),
    vertexShader: /* glsl */ `
      attribute float aU;
      attribute float aTh;
      attribute float aRim;
      attribute float aRoot;
      varying vec3 vN;
      varying vec3 vW;
      varying float vU;
      varying float vTh;
      varying float vRim;
      varying float vRoot;
      #include <fog_pars_vertex>
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vU = aU;
        // (Thickness as the body is grown: it scales with it.)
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
      uniform vec3 uIce;
      uniform vec3 uPearl;
      uniform vec3 uLav;
      uniform vec3 uRose;
      uniform vec3 uChamp;
      uniform vec3 uHoney;
      uniform vec3 uCrust;
      uniform vec3 uEnvLow;
      uniform vec3 uHorizon;
      uniform vec3 uZenith;
      uniform float uDensity;
      uniform float uFloor;
      uniform float uOpal;
      uniform float uRootMix;
      uniform float uRootA;
      varying vec3 vN;
      varying vec3 vW;
      varying float vU;
      varying float vTh;
      varying float vRim;
      varying float vRoot;
      #include <fog_pars_fragment>
      vec3 family(float h) {
        vec3 c = mix(uIce, uPearl, smoothstep(0.24, 0.32, h));
        c = mix(c, uLav, smoothstep(0.52, 0.6, h));
        return mix(c, uRose, smoothstep(0.8, 0.87, h));
      }
      void main() {
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        if (dot(n, v) < 0.0) n = -n;
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        float F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
        F = max(F, 0.12 * pow(1.0 - ndv, 2.0));
        float path = vTh / max(0.16, ndv);
        float mature = max(0.6 * smoothstep(1.5, 2.5, uBody.w), clamp(uBody.x * 1.4, 0.0, 1.0));
        // Clear where it is a film, dense where it is thick (its root, its crests' veins).
        float A = clamp((1.0 - exp(-path * uDensity * mix(1.0, 1.25, mature))) * mix(1.12, 0.88, vU), uFloor, 0.86);
        A *= mix(1.0, 0.85, vRim);
        // Its colour family, turning toward the next at its free edge; where thin, a restrained shift between the two
        // with the angle (a film's colour, in the accreted palette).
        float hue = uBody.z;
        vec3 fam = family(hue);
        vec3 nxt = family(fract(hue + 0.27));
        vec3 tint = mix(fam, mix(fam, nxt, 0.55), smoothstep(0.45, 1.0, vU));
        float thin = 1.0 - smoothstep(0.004, 0.02, vTh);
        float shift = 0.5 + 0.5 * cos(6.2832 * (ndv * 1.3 + hue * 2.0));
        tint = mix(tint, mix(fam, nxt, shift), 0.3 * thin);
        float warm = clamp(uBody.x, 0.0, 1.0);
        tint = mix(tint, mix(uPearl, uChamp, 0.35), 0.35 * mature * (1.0 - thin));
        // Its root mineral: the crust's tone toward pearl, champagne where mature (live).
        vec3 rootTint = mix(uCrust, mix(uPearl, uChamp, 0.55 * warm), 0.4 + 0.3 * mature);
        tint = mix(tint, rootTint, vRoot * uRootMix);
        A = max(A, vRoot * uRootA);
        // (uOpal: milky glass, an opal's body: denser below, clearer toward its free edge.)
        // (Milky as it matures: young tissue clear glass, a mature body an opal.)
        float opal = uOpal * (0.2 + 0.8 * mature);
        A = max(A, opal * mix(0.55, 0.28, smoothstep(0.1, 1.0, vU)));
        // A mature body's thick, older parts hold champagne to honey in their depth.
        float thick = smoothstep(0.012, 0.04, vTh);
        tint = mix(tint, mix(uChamp, uHoney, smoothstep(0.6, 1.0, warm)), warm * thick * smoothstep(0.3, 0.75, A) * 0.6);
        float wrap = dot(n, uLightDir) * 0.5 + 0.5;
        vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
        const vec3 LUM = vec3(0.3, 0.59, 0.11);
        vec3 ambN = mix(vec3(dot(amb, LUM)), amb, 0.45);
        vec3 lightN = mix(vec3(dot(uLightColor, LUM)), uLightColor, 0.6);
        vec3 body = mix(tint, tint * tint * 0.92, A * 0.55) * (0.12 + ambN * 0.62 + lightN * wrap * mix(0.24, 0.17, warm));
        vec3 rf = refract(-v, n, 0.67);
        vec3 seen = mix(uEnvLow, uHorizon, smoothstep(-0.35, 0.1, rf.y));
        seen = mix(seen, uZenith, smoothstep(0.2, 0.9, rf.y));
        seen = mix(vec3(dot(seen, LUM)), seen, 0.5);
        body = mix(body, seen * tint * 1.12, 0.28 * (1.0 - A));
        // Light through it from behind; a mature body's root and thick parts holding a little of it.
        float back = pow(max(dot(-v, uLightDir), 0.0), 2.0);
        body += tint * lightN * back * mix(0.5, 0.35, thin);
        body += mix(uChamp, uHoney, warm) * warm * 0.2 * (0.4 + 0.6 * (1.0 - A)) * max(vRoot, thick);
        // (Light scattered within milky glass: a soft glow of its own colour.)
        body += tint * 0.16 * opal * (0.55 + 0.45 * wrap);
        // A soft sky in its curves; a broad, soft highlight.
        vec3 r = reflect(-v, n);
        vec3 env = mix(uEnvLow, uHorizon, smoothstep(-0.25, 0.02, r.y));
        env = mix(env, uEnvLow * 1.7, 0.3 * exp(-pow((r.y - 0.12) / 0.09, 2.0)));
        env = mix(env, uZenith, smoothstep(0.25, 0.9, r.y));
        env += vec3(1.0, 0.98, 1.0) * 0.2 * exp(-pow((r.y - 0.32) / 0.11, 2.0));
        env = mix(vec3(dot(env, LUM)), env, 0.6);
        env = mix(env, uEnvLow, 0.35 * smoothstep(0.14, 0.0, ndv));
        float sp = max(dot(r, uLightDir), 0.0);
        vec3 spec = vec3(1.0, 0.98, 0.96) * (pow(sp, 56.0) * 0.34 + pow(sp, 14.0) * 0.07);
        body *= 1.0 + 0.12 * vRim;
        float alpha = clamp(A * (1.0 - F) + F, 0.0, 1.0);
        vec3 col = body * A * (1.0 - F) + env * F + spec * (0.6 + 0.4 * A);
        col += tint * 0.04 * (1.0 - A) * (1.0 - F);
        // Its very foot takes the crust's tone and density: it rises out of it.
        float mb = 1.0 - smoothstep(0.0, 0.08, vU);
        vec3 crust = uCrust * (amb * 0.9 + uLightColor * wrap * 0.6);
        col = mix(col, crust * 0.92, mb * 0.65);
        alpha = mix(alpha, 0.95, mb * 0.65);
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
  })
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
