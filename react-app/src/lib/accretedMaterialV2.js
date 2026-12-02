import * as THREE from 'three'

/**
 * Accreted Habitat, second candidate's materials (docs/67-accreted-habitat-refined.md).
 *
 *   - Glass (`createGlassKit`): three's physical transmission, so a sheet bends and tints what is actually behind it;
 *     reflections of a soft lavender sky (a small procedural environment, pre-filtered); per vertex, its thickness
 *     (thin middle clear, thick lip and base dense and milkier: the colour comes from depth, not from paint), a pale
 *     palette (pearl, ice blue, lavender, pale pink, as vertex colours), a faint thin-film pearl; champagne held in a
 *     mature body's lower part, live (`uWarm`, per body: it cools as the record recedes).
 *   - Mineral (`createMineralMaterial2`): a low-chroma crust: grain (small-scale relief and speckle), fine strata only
 *     where its surface slopes (its flanks), a nacre on its flats, microcrystal glints where most consolidated, and
 *     a granular edge (no outline).
 *   - Crystal (`createCrystalMaterial2`): pale amethyst to pearl, faceted.
 */
const hex = (h) => new THREE.Color(h)

/** A soft lavender sky for reflections: pale zenith, a brighter band and a key light's soft panel, the ground below. */
function skyTexture() {
  const W = 512
  const H = 256
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, '#D9D1F2')
  grad.addColorStop(0.3, '#CFC6EE')
  grad.addColorStop(0.47, '#C3B8E8')
  grad.addColorStop(0.5, '#B9AEDE')
  grad.addColorStop(0.53, '#6F6AA2')
  grad.addColorStop(1, '#2E2C55')
  g.fillStyle = grad
  g.fillRect(0, 0, W, H)
  // (The key light: from (-0.6, 0.42, -0.55); its azimuth on the equirectangular map, elevation ~25°.)
  const az = Math.atan2(-0.55, -0.6)
  const u = ((az / (2 * Math.PI) + 0.5 + 1) % 1) * W
  const v = (0.5 - 25 / 180) * H
  for (const [du, dv, r, a] of [[0, 0, 70, 0.75], [0, 0, 26, 0.9], [W * 0.5, H * 0.08, 110, 0.25]]) {
    const rg = g.createRadialGradient(u + du, v + dv, 0, u + du, v + dv, r)
    rg.addColorStop(0, `rgba(255,252,248,${a})`)
    rg.addColorStop(1, 'rgba(255,252,248,0)')
    g.fillStyle = rg
    g.fillRect(0, 0, W, H)
  }
  // A soft bright ring a little above the horizon: curved reflections along the sheets' curvature.
  const band = g.createLinearGradient(0, H * 0.36, 0, H * 0.44)
  band.addColorStop(0, 'rgba(255,255,255,0)')
  band.addColorStop(0.5, 'rgba(255,255,255,0.35)')
  band.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = band
  g.fillRect(0, H * 0.36, W, H * 0.08)
  const tex = new THREE.CanvasTexture(c)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createGlassKit(gl) {
  const pmrem = new THREE.PMREMGenerator(gl)
  const sky = skyTexture()
  const env = pmrem.fromEquirectangular(sky).texture
  sky.dispose()
  pmrem.dispose()
  const champ = hex('#F3E2C2')
  const amber = hex('#E9C99A')
  const make = (b) => {
    const m = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      metalness: 0,
      roughness: 0.06 + 0.06 * (b.hue ?? 0.5),
      transmission: 0.93,
      thickness: THREE.MathUtils.clamp((b.tm ?? 0.01) * 5, 0.025, 0.14),
      ior: 1.46,
      attenuationColor: hex(b.hue < 0.33 ? '#D9E4F7' : b.hue < 0.66 ? '#DCD3F1' : '#EEDDEC'),
      attenuationDistance: 0.24,
      iridescence: 0.18,
      iridescenceIOR: 1.3,
      iridescenceThicknessRange: [220, 460],
      sheen: 0.08,
      sheenColor: hex('#F4EEFA'),
      sheenRoughness: 0.45,
      envMap: env,
      envMapIntensity: 0.85,
      side: THREE.FrontSide,
    })
    const uWarm = { value: 0 }
    m.userData.uWarm = uWarm
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uWarm = uWarm
      shader.uniforms.uChamp = { value: champ }
      shader.uniforms.uAmber = { value: amber }
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aTh;\nattribute float aWarm;\nvarying float vTh;\nvarying float vWarmV;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTh = aTh;\nvWarmV = aWarm;')
      let frag = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uWarm;\nuniform vec3 uChamp;\nuniform vec3 uAmber;\nvarying float vTh;\nvarying float vWarmV;')
        // (Warmth held in a mature body's lower part: its colour.)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uChamp, clamp(vWarmV * uWarm, 0.0, 1.0) * 0.7);')
        // (Its lip, thick, carries light along it: a soft pearl line drawing the form; warmer in a mature body.)
        .replace('#include <opaque_fragment>', 'float lipL = smoothstep(0.62, 1.0, vTh);\noutgoingLight += mix(vec3(0.86, 0.85, 0.95), uChamp, clamp(vWarmV * uWarm, 0.0, 1.0)) * lipL * 0.12;\n#include <opaque_fragment>')
      // Thickness: the thin middle clear, the lip and base denser and milkier; warm absorption where mature.
      const tf = THREE.ShaderChunk.transmission_fragment
        .replace('material.thickness = thickness;', 'material.thickness = thickness * mix(0.35, 1.8, vTh);\n\tmaterial.transmission *= mix(1.0, 0.74, smoothstep(0.55, 1.0, vTh));')
        .replace('material.attenuationColor = attenuationColor;', 'material.attenuationColor = mix(attenuationColor, uAmber, clamp(vWarmV * uWarm, 0.0, 1.0) * 0.8);')
      frag = frag.replace('#include <transmission_fragment>', tf)
      shader.fragmentShader = frag
    }
    m.customProgramCacheKey = () => 'ahab2-glass'
    return m
  }
  return { env, make, dispose: () => env.dispose() }
}

const NOISE = /* glsl */ `
  float hash12(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
  }
`

export function createMineralMaterial2() {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
        uLightColor: { value: hex('#B8B2E0') },
        uSky: { value: hex('#6E6BA8') },
        uGround: { value: hex('#33355A') },
        uGrey: { value: hex('#A39DC4') },
        uMist: { value: hex('#A3AFD5') },
        uRose: { value: hex('#C2B2CC') },
        uPearl: { value: hex('#DDD9EA') },
        uEdge: { value: hex('#6E68A6') },
        uChamp: { value: hex('#E6D8BE') },
      },
    ]),
    vertexShader: /* glsl */ `
      attribute float aT;
      attribute float aM;
      attribute vec4 aN;
      varying vec3 vN;
      varying vec3 vW;
      varying float vT;
      varying float vM;
      varying vec4 vNz;
      #include <fog_pars_vertex>
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vT = aT;
        vM = aM;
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
      uniform vec3 uGrey;
      uniform vec3 uMist;
      uniform vec3 uRose;
      uniform vec3 uPearl;
      uniform vec3 uEdge;
      uniform vec3 uChamp;
      varying vec3 vN;
      varying vec3 vW;
      varying float vT;
      varying float vM;
      varying vec4 vNz;
      #include <fog_pars_fragment>
      ${NOISE}
      void main() {
        // A granular edge: grains drop out as the crust thins (no outline).
        if (vT < 0.0003) discard;
        float cover = smoothstep(0.0003, 0.008, vT);
        vec3 v = normalize(cameraPosition - vW);
        // Grain: small-scale relief (about 1–3 cm), stronger as it consolidates.
        vec2 q = vW.xz * 38.0;
        float e = 0.02;
        float g0 = vnoise(q) + 0.5 * vnoise(q * 2.7);
        float gx = vnoise(q + vec2(e * 38.0, 0.0)) + 0.5 * vnoise((q + vec2(e * 38.0, 0.0)) * 2.7);
        float gz = vnoise(q + vec2(0.0, e * 38.0)) + 0.5 * vnoise((q + vec2(0.0, e * 38.0)) * 2.7);
        float amp = 0.18 + 0.25 * smoothstep(0.3, 0.8, vM);
        vec3 n = normalize(normalize(vN) + amp * vec3(g0 - gx, 0.0, g0 - gz) * 4.0);
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        // Colour: one low-chroma mineral family, nuanced slowly over the ground; paler as it thickens.
        float h1 = 0.5 + 0.5 * vNz.x;
        float h2 = 0.5 + 0.5 * vNz.z;
        vec3 base = mix(uGrey, uMist, smoothstep(0.25, 0.85, h1));
        base = mix(base, uRose, 0.45 * smoothstep(0.55, 0.95, h2));
        base = mix(base, uPearl, smoothstep(0.006, 0.05, vT) * 0.3);
        base *= 0.96 + 0.07 * (g0 / 1.5);
        // (Thin crust takes the ground's own tone: it lies on it.)
        base = mix(uEdge, base, smoothstep(0.0005, 0.012, vT));
        // Fine strata: only on its flanks (where it slopes), fading out where too fine to see.
        float sl = 1.0 - clamp(normalize(vN).y, 0.0, 1.0);
        float sp = vT * 220.0 + vNz.y * 2.0;
        float fw = fwidth(sp);
        float strata = (1.0 - smoothstep(0.0, 0.18 + fw, abs(fract(sp) - 0.5))) * smoothstep(0.03, 0.18, sl) * (1.0 - smoothstep(0.35, 0.8, fw));
        // Restrained nacre on its flats.
        float ir = 0.5 + 0.5 * sin(ndv * 7.0 + vNz.w * 5.0 + vNz.x * 3.0);
        base = mix(base, base * mix(vec3(0.9, 0.93, 1.03), vec3(1.04, 0.95, 1.0), ir), 0.35 * smoothstep(0.3, 0.85, vM));
        float wrap = dot(n, uLightDir) * 0.5 + 0.5;
        vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
        vec3 col = base * (amb * 0.92 + uLightColor * wrap * 0.7);
        col = mix(col, uPearl * (amb + uLightColor * 0.8), strata * 0.22);
        col *= 1.0 - 0.18 * strata * (1.0 - wrap);
        // Microcrystal glints where most consolidated.
        vec2 cp = floor(vW.xz * 95.0);
        float hs = hash12(cp);
        vec3 fn = normalize(n + 0.9 * vec3(hash12(cp + 1.3) - 0.5, 0.1, hash12(cp + 7.1) - 0.5));
        float spark = pow(max(dot(reflect(-v, fn), uLightDir), 0.0), 70.0) * step(0.82, hs) * smoothstep(0.5, 0.9, vM);
        col += mix(vec3(0.97, 0.96, 1.0), uChamp, step(0.97, hs)) * spark * 0.85;
        col += vec3(0.93, 0.91, 1.0) * pow(max(dot(n, normalize(uLightDir + v)), 0.0), 50.0) * 0.1;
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

export function createCrystalMaterial2() {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
        uLightColor: { value: hex('#B8B2E0') },
        uSky: { value: hex('#6E6BA8') },
        uGround: { value: hex('#33355A') },
        uDeep: { value: hex('#ADA2DA') },
        uPale: { value: hex('#EDE9F7') },
        uChamp: { value: hex('#EBDDC4') },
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
        vec3 base = mix(uDeep, uPale, smoothstep(0.0, 0.95, vY));
        base = mix(base, uChamp, 0.3 * step(0.9, vSeed));
        float wrap = dot(n, uLightDir) * 0.5 + 0.5;
        vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
        vec3 col = base * (amb * 1.0 + uLightColor * wrap * 0.65);
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        col += vec3(0.95, 0.94, 1.0) * pow(1.0 - ndv, 3.0) * 0.22;
        vec3 r = reflect(-v, n);
        col += vec3(1.0, 0.99, 1.0) * pow(max(dot(r, uLightDir), 0.0), 120.0) * 1.3;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    fog: true,
  })
}
