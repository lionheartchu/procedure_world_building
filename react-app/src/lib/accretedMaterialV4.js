import * as THREE from 'three'

// ahab refined (docs/69-accreted-habitat-ahab-refined.md): a copy of lib/accretedMaterial.js (doc 66, kept unchanged).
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
        uPearl: { value: hex('#DEDAEA') },
        uLav: { value: hex('#A49CCC') },
        uGrey: { value: hex('#958FBC') },
        uMist: { value: hex('#9FACD6') },
        uLilac: { value: hex('#BBB1DC') },
        uEdge: { value: hex('#6C66A4') },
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
        float cover = smoothstep(0.0003, 0.009, vT);
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        float k = max(vK, 0.0);
        float ki = floor(k);
        float kf = k - ki;
        vec3 base = stratum(k, vNz.x);
        // Thin crust takes the ground's own tone.
        base = mix(uEdge, base, smoothstep(0.0005, 0.012, vT));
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
        gl_FragColor = vec4(col, cover);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    fog: true,
    alphaToCoverage: true,
  })
}

export function createGlassMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        ...light(),
        uBody: { value: new THREE.Vector4(0, 1, 0, 0) },
        uIce: { value: hex('#C3D7F3') },
        uPeri: { value: hex('#B0B6EA') },
        uLav: { value: hex('#BDB0E5') },
        uPink: { value: hex('#E5C9E8') },
        uChamp: { value: hex('#F2E4C8') },
        uHoney: { value: hex('#E8CB9E') },
        uCrust: { value: hex('#B0A7D6') },
        uEnvLow: { value: hex('#3C3C6C') },
        uHorizon: { value: hex('#CFC7EF') },
        uZenith: { value: hex('#F6F3FF') },
        uDensity: { value: 9 },
      },
    ]),
    vertexShader: /* glsl */ `
      attribute float aU;
      attribute float aTh;
      attribute float aRim;
      varying vec3 vN;
      varying vec3 vW;
      varying float vU;
      varying float vTh;
      varying float vRim;
      #include <fog_pars_vertex>
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vU = aU;
        // (Thickness as the body is grown: it scales with it.)
        vTh = aTh * length(modelMatrix[0].xyz);
        vRim = aRim;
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
      uniform vec3 uPeri;
      uniform vec3 uLav;
      uniform vec3 uPink;
      uniform vec3 uChamp;
      uniform vec3 uHoney;
      uniform vec3 uCrust;
      uniform vec3 uEnvLow;
      uniform vec3 uHorizon;
      uniform vec3 uZenith;
      uniform float uDensity;
      varying vec3 vN;
      varying vec3 vW;
      varying float vU;
      varying float vTh;
      varying float vRim;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        if (dot(n, v) < 0.0) n = -n;
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        float F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
        F = max(F, 0.2 * pow(1.0 - ndv, 2.0));
        // Optical depth through it.
        float path = vTh / max(0.16, ndv);
        // (Denser toward its base, clearer toward its crest.)
        float A = clamp((1.0 - exp(-path * uDensity)) * mix(1.12, 0.86, vU), 0.22, 0.74);
        // Its colour: cool when young (its hue its own), champagne to honey toward a mature body's root.
        float hue = uBody.z;
        vec3 cool = mix(uIce, uPeri, smoothstep(0.15, 0.85, hue));
        cool = mix(cool, uPink, smoothstep(0.55, 1.0, hue) * smoothstep(0.25, 1.0, vU) * 0.8);
        cool = mix(cool, uLav, 0.25 * A);
        float warm = clamp(uBody.x * mix(1.0, 0.35, smoothstep(0.1, 0.95, vU)), 0.0, 1.0);
        vec3 tint = mix(cool, mix(uChamp, uHoney, smoothstep(0.45, 1.0, warm)), smoothstep(0.05, 0.7, warm) * 0.85);
        float wrap = dot(n, uLightDir) * 0.5 + 0.5;
        vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
        // (Less light on its surface, more through it: glass, not a coloured plastic.)
        vec3 body = mix(tint, tint * tint * 0.95, A * 0.6) * (amb * 0.66 + uLightColor * wrap * mix(0.3, 0.18, warm));
        vec3 rf = refract(-v, n, 0.67);
        vec3 seen = mix(uEnvLow, uHorizon, smoothstep(-0.35, 0.1, rf.y));
        seen = mix(seen, uZenith, smoothstep(0.2, 0.9, rf.y));
        body = mix(body, seen * tint * 1.15, 0.35 * (1.0 - A));
        // Light through it, behind it from the visitor; a mature body's root holding a little of it.
        float back = pow(max(dot(-v, uLightDir), 0.0), 2.0);
        body += tint * uLightColor * back * 0.62;
        body += mix(uChamp, uHoney, warm) * warm * 0.22 * (0.4 + 0.6 * (1.0 - A));
        // Curved reflections: a soft sky with a brighter band, darker below the horizon; the light's highlight.
        vec3 r = reflect(-v, n);
        // (A sky with structure, so the curvature reads in it: the ground dark below, a deeper band just above the
        // horizon, a bright band higher up, the zenith pale.)
        vec3 env = mix(uEnvLow, uHorizon, smoothstep(-0.25, 0.02, r.y));
        env = mix(env, uEnvLow * 1.7, 0.45 * exp(-pow((r.y - 0.12) / 0.07, 2.0)));
        env = mix(env, uZenith, smoothstep(0.25, 0.9, r.y));
        env += vec3(1.0, 0.98, 1.0) * 0.55 * exp(-pow((r.y - 0.34) / 0.045, 2.0));
        env = mix(env, uEnvLow, 0.35 * smoothstep(0.14, 0.0, ndv));
        float sp = max(dot(r, uLightDir), 0.0);
        vec3 spec = vec3(1.0, 0.97, 0.94) * (pow(sp, 140.0) * 1.1 + pow(sp, 30.0) * 0.14);
        // Edges a little brighter (light gathered in the bead).
        body *= 1.0 + 0.25 * vRim;
        float alpha = clamp(A * (1.0 - F) + F, 0.0, 1.0);
        vec3 col = body * A * (1.0 - F) + env * F + spec * (0.6 + 0.4 * A);
        // Its lowest part takes the crust's tone and density: it rises out of it.
        float mb = 1.0 - smoothstep(0.0, 0.11, vU);
        vec3 crust = uCrust * (amb * 0.9 + uLightColor * wrap * 0.6);
        col = mix(col, crust * 0.92, mb * 0.75);
        alpha = mix(alpha, 0.95, mb * 0.75);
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
