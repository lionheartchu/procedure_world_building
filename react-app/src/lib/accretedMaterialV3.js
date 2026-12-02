import * as THREE from 'three'

/**
 * Accreted Habitat, third candidate's materials (docs/68-accreted-habitat-surface-structure.md): one accumulated
 * material from the ground up. Lit by the Habitat's light direction and ambients, fogged and tone-mapped as the scene.
 *
 *   - Sheet (`createSheetMaterial3`): thin glass, drawn premultiplied as the residents' membranes are (no refraction,
 *     no milky lip, no hot spot). Its colour from a richer lavender, ice blue and pink (each sheet its own), broad
 *     agate-like bands and fine growth lines parallel to its crest (the directional detail of a Seaform's threads),
 *     its two faces tinted differently (two layers of the same glass), a thin defined edge at its crest (as layered
 *     ice), light through it when backlit, a broad soft sheen; champagne held low in a mature sheet, live; its lowest
 *     centimetres the crust it rises from. Per body (`uBody`: warmth, growth, hue), set as each is drawn.
 *   - Crust (`createMineralMaterial3`): flowstone. Its strata coloured by depth (deeper lavender below, pearl-lavender
 *     above, a slow drift toward ice and rose over the ground), faint agate bands in its thickness, its rims catching
 *     a little light, thin crust taking the ground's tone; its edge resolved by coverage. No grain.
 */
const hex = (h) => new THREE.Color(h)
const light = () => ({
  uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
  uLightColor: { value: hex('#B8B2E0') },
  uSky: { value: hex('#6E6BA8') },
  uGround: { value: hex('#33355A') },
})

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

export function createSheetMaterial3() {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        ...light(),
        uBody: { value: new THREE.Vector4(0, 1, 0.5, 0) },
        uIce: { value: hex('#9CC3F6') },
        uLav: { value: hex('#BBA6EF') },
        uPink: { value: hex('#EAB9E4') },
        uPearl: { value: hex('#EFEAF9') },
        uDeep: { value: hex('#9A86DA') },
        uChamp: { value: hex('#EFD6A8') },
        uMineral: { value: hex('#AE9FDC') },
        uMineralHi: { value: hex('#D5C4EC') },
      },
    ]),
    vertexShader: /* glsl */ `
      attribute float aU;
      attribute float aV;
      attribute float aS;
      attribute float aB;
      attribute float aWarm;
      attribute float aX;
      varying vec3 vN;
      varying vec3 vW;
      varying float vU;
      varying float vV;
      varying float vS;
      varying float vB;
      varying float vWarm;
      varying float vX;
      #include <fog_pars_vertex>
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vU = aU;
        vV = aV;
        // (Metres down from the crest, as the body is grown: it scales with it.)
        vS = aS * length(modelMatrix[0].xyz);
        vB = aB;
        vWarm = aWarm;
        vX = aX * length(modelMatrix[0].xyz);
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
      uniform vec3 uLav;
      uniform vec3 uPink;
      uniform vec3 uPearl;
      uniform vec3 uDeep;
      uniform vec3 uChamp;
      uniform vec3 uMineral;
      uniform vec3 uMineralHi;
      varying vec3 vN;
      varying vec3 vW;
      varying float vU;
      varying float vV;
      varying float vS;
      varying float vB;
      varying float vWarm;
      varying float vX;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(vN);
        bool front = gl_FrontFacing;
        if (!front) n = -n;
        vec3 v = normalize(cameraPosition - vW);
        float ndv = clamp(abs(dot(n, v)), 0.0, 1.0);
        float F = pow(1.0 - ndv, 3.0);
        float hue = uBody.z;
        vec3 c0 = mix(uIce, uLav, smoothstep(0.3, 0.6, hue));
        c0 = mix(c0, uPearl, smoothstep(0.62, 0.78, hue) * 0.6);
        c0 = mix(c0, uPink, smoothstep(0.8, 0.98, hue) * 0.8);
        // Two layers of the same glass: its other face a little pinker.
        vec3 tint = front ? c0 : mix(c0, uPink, 0.3);
        // Broad agate-like bands, parallel to its crest.
        float bp = vS / 0.07 + 0.35 * sin(vV * 11.0 + hue * 7.0);
        float band = 0.5 + 0.5 * sin(bp * 6.2832);
        tint = mix(tint, mix(uPearl, uDeep, 0.25), 0.2 * band);
        // Champagne held low in a mature sheet.
        float warm = clamp(uBody.x * vWarm, 0.0, 1.0);
        tint = mix(tint, uChamp, warm * 0.7);
        // Fine growth lines, parallel to its crest; fading where they would be finer than the screen can hold.
        float dir = hue < 0.5 ? 1.0 : -1.0;
        float tl = (vS * 0.62 + dir * vX * 0.78) / 0.009 + 0.25 * sin(vV * 23.0 + hue * 3.0);
        float fw = fwidth(tl);
        float ft = fract(tl);
        float dl = min(ft, 1.0 - ft);
        float line = (1.0 - smoothstep(0.05, 0.05 + 1.2 * fw, dl)) * (1.0 - smoothstep(0.16, 0.4, fw)) * 0.7;
        float wrap = dot(n, uLightDir) * 0.5 + 0.5;
        vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
        vec3 lit = tint * (amb * 0.95 + uLightColor * wrap * 0.6);
        float back = pow(max(dot(-v, uLightDir), 0.0), 2.0);
        lit += tint * uLightColor * back * 0.5;
        vec3 hh = normalize(uLightDir + v);
        lit += vec3(0.95, 0.94, 1.0) * pow(max(dot(n, hh), 0.0), 20.0) * 0.1;
        // Its edge: thin and defined.
        float edge = smoothstep(0.972, 0.994, vU);
        float a = 0.22 + 0.3 * F + 0.1 * line + 0.5 * edge;
        vec3 col = lit * (1.0 + 0.18 * line) + vec3(0.93, 0.91, 1.0) * (0.22 * F + 0.4 * edge);
        // Its lowest part: the crust it rises from, its strata running on up into it and thinning into glass.
        float sb = 0.5 + 0.5 * sin(vW.y * 260.0 + vV * 4.0);
        vec3 mineral = mix(uMineral, uMineralHi, 0.25 + 0.35 * sb) * (amb * 0.95 + uLightColor * wrap * 0.7);
        float mb = smoothstep(0.0, 1.0, vB);
        col = mix(col, mineral, mb);
        a = clamp(mix(a, 0.96, mb * mb), 0.0, 1.0);
        gl_FragColor = vec4(col * a, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        ${FOG_PREMULT}
      }
    `,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  })
}

export function createMineralMaterial3() {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        ...light(),
        uLow: { value: hex('#8E82C8') },
        uMid: { value: hex('#AE9FDC') },
        uHigh: { value: hex('#D5C4EC') },
        uIce: { value: hex('#A9BDEB') },
        uRose: { value: hex('#D7B8E0') },
        uEdge: { value: hex('#6E66AA') },
        uChamp: { value: hex('#E7D3B0') },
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
      uniform vec3 uLow;
      uniform vec3 uMid;
      uniform vec3 uHigh;
      uniform vec3 uIce;
      uniform vec3 uRose;
      uniform vec3 uEdge;
      uniform vec3 uChamp;
      varying vec3 vN;
      varying vec3 vW;
      varying float vT;
      varying float vM;
      varying float vK;
      varying vec4 vNz;
      #include <fog_pars_fragment>
      void main() {
        if (vT < 0.0003) discard;
        float cover = smoothstep(0.0003, 0.008, vT);
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        // Its strata by depth: deeper lavender below, pearl-lavender above; drifting toward ice and rose over the ground.
        vec3 c = mix(uLow, uMid, smoothstep(0.2, 1.4, vK));
        c = mix(c, uHigh, smoothstep(1.4, 3.2, vK) * 0.85);
        c = mix(c, uIce, 0.22 * smoothstep(0.3, 0.9, 0.5 + 0.5 * vNz.y));
        c = mix(c, uRose, 0.2 * smoothstep(0.5, 0.95, 0.5 + 0.5 * vNz.z));
        // Faint agate bands in its thickness.
        float bands = 0.5 + 0.5 * sin(vT * 260.0 + vNz.x * 3.0);
        c *= 1.0 + 0.04 * bands * smoothstep(0.008, 0.02, vT);
        // Thin crust takes the ground's tone.
        c = mix(uEdge, c, smoothstep(0.0005, 0.01, vT));
        float wrap = dot(n, uLightDir) * 0.5 + 0.5;
        vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
        vec3 col = c * (amb * 0.92 + uLightColor * wrap * 0.72);
        // Its rims (where it steps) catch a little light; champagne in them where most consolidated.
        float steep = 1.0 - clamp(n.y, 0.0, 1.0);
        vec3 rimC = mix(uHigh, uChamp, smoothstep(0.75, 1.0, vM) * 0.5);
        col += rimC * (amb + uLightColor * 0.6) * smoothstep(0.05, 0.25, steep) * 0.16;
        // A restrained nacre on its flats.
        float ir = 0.5 + 0.5 * sin(ndv * 6.0 + vNz.w * 4.0 + vNz.x * 2.0);
        col *= mix(vec3(1.0), mix(vec3(0.94, 0.96, 1.03), vec3(1.03, 0.96, 1.0), ir), 0.5 * smoothstep(0.3, 0.85, vM));
        col += vec3(0.94, 0.92, 1.0) * pow(max(dot(n, normalize(uLightDir + v)), 0.0), 30.0) * 0.08;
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
