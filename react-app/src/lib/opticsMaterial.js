import * as THREE from 'three'

/**
 * Study B (at /study/optics): the optical material, on simple test pieces, apart from any form.
 *
 * Not the Core's volume texture (lib/coreAccretedMaterial.js): there, everything inside was stored in a coarse
 * 3D texture and lit as a soft emissive fog, which is what made it cloudy and waxy. Here the inside is drawn
 * in the shader itself, so nothing in it is blurrier than a pixel:
 *   - the pieces are exact (signed distance functions), so their faces reflect cleanly;
 *   - the eye's ray refracts into the glass, crosses its inside cell by cell (a 3D crackle, as in Michael
 *     Behrens's Seaforms: each crossing exact, each cell its own glass), and leaves refracted, or reflects
 *     back in where it cannot leave;
 *   - each cell is clear lavender glass, or honey amber lit from within (brighter where the light reaches it
 *     through less glass, deeper where it does not, each cell a little different, a gradient across it, as in
 *     a faceted stone), or the clear skin over everything;
 *   - cell walls show where they are seen edgewise, as thin films do: dark in the lavender, golden in the
 *     amber; and there are seams of fine grains, strata and seed bubbles, at their own depths;
 *   - behind it, the scene itself, refracted.
 * Artistic, not physical: light within the amber is emitted, not scattered.
 */

/** The test pieces: exact shapes standing on the ground, and a box round each to draw them in. */
export const OPTICS_SHAPES = {
  pebble: { label: 'Teardrop', id: 0, box: [-0.85, -0.01, -0.3, 0.85, 1.6, 0.3], cells: 1, depth: 1 },
  slab: { label: 'Slab', id: 1, box: [-0.8, -0.01, -0.3, 0.8, 1.3, 0.22], cells: 1.35, depth: 0.4 },
}

/**
 * The material's directions. `cells`: cells per metre (x, y, z); `wall`: how a wall shows in the lavender and
 * in the amber (dark, glint); `amber`: where the honey lies (0 a band through the piece, 1 its core, 2 strata);
 * sigma: absorption per metre (r, g, b); glow: light within the amber.
 */
export const OPTICS_LOOKS = {
  seaform: {
    label: 'Seaform',
    note: 'After Behrens: crackle cells through the whole piece under a clear skin, dark where a wall is seen edgewise; a band of honey cells winding up through it, each lit from within and faceted, golden at its walls; a seam of champagne grains along the band; a few seed bubbles.',
    cells: [10.5, 9.5, 8],
    jitter: 0.9,
    skin: 0.045,
    clearSigma: [0.1, 0.16, 0.05],
    lavSigma: [0.75, 1.3, 0.26],
    lavVary: 0.6,
    amberSigma: [3.2, 6.5, 14.0],
    honey: '#FF961C',
    champagne: '#FFD266',
    deepAmber: '#A63A06',
    glow: 4.2,
    litFalloff: 3.2,
    amber: 0,
    bandRadius: 0.15,
    wallLav: [2.4, 0.35],
    wallAmber: [0.25, 1.8],
    wallTintLav: '#E6E0FF',
    wallTintAmber: '#FFC64A',
    seam: 1.0,
    seamRadius: 0.045,
    seamColor: '#FFEBB8',
    bubbles: 0.1,
    strata: 0.0,
  },
  c01: {
    label: 'C01',
    note: 'After C01: clear lavender glass; honey within it as continuous light, thick and deep in places, thinning to champagne where the light reaches, never a single core; a fine crackle running through the honey as golden lines; grains settled in strata at depth; few bubbles.',
    cells: [13, 12, 12],
    jitter: 0.95,
    skin: 0.06,
    clearSigma: [0.08, 0.12, 0.04],
    lavSigma: [0.65, 1.1, 0.22],
    lavVary: 0.3,
    amberSigma: [2.4, 5.2, 11.5],
    honey: '#FF9C22',
    champagne: '#FFD772',
    deepAmber: '#A23806',
    glow: 4.4,
    litFalloff: 2.4,
    amber: 4,
    veins: 0.56,
    wallLav: [0.15, 0.1],
    wallAmber: [0.15, 2.6],
    wallTintLav: '#EDE8FF',
    wallTintAmber: '#FFC94A',
    seam: 0.0,
    seamRadius: 0.05,
    seamColor: '#FFF0C8',
    bubbles: 0.03,
    strata: 0.6,
  },
  strata: {
    label: 'Strata',
    note: 'No crackle: clear lavender throughout, and honey laid in strata at different depths, each of its own thickness, bending and pinching out, grains settled along its foot; the eye passes through several of them, each lit from within.',
    cells: [9, 9, 9],
    jitter: 0.9,
    skin: 0.06,
    clearSigma: [0.08, 0.12, 0.04],
    lavSigma: [0.62, 1.05, 0.21],
    lavVary: 0.2,
    amberSigma: [2.8, 6.0, 13.0],
    honey: '#FF9C22',
    champagne: '#FFD772',
    deepAmber: '#A63A06',
    glow: 4.4,
    litFalloff: 2.6,
    amber: 2,
    wallLav: [0.0, 0.0],
    wallAmber: [0.0, 0.0],
    wallTintLav: '#EDE8FF',
    wallTintAmber: '#FFCC55',
    seam: 0.0,
    seamRadius: 0.035,
    seamColor: '#FFF0C8',
    bubbles: 0.06,
    strata: 1.0,
  },
}

const color = (hex) => new THREE.Color(hex)

/** The scene behind the piece, rendered without it each frame, for what is seen through it. */
export function createOpticsTransmission() {
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  const size = new THREE.Vector2()
  return {
    target,
    render(gl, scene, camera, mesh) {
      gl.getDrawingBufferSize(size)
      const w = Math.max(2, Math.floor(size.x / 2))
      const h = Math.max(2, Math.floor(size.y / 2))
      if (target.width !== w || target.height !== h) target.setSize(w, h)
      const was = mesh.visible
      mesh.visible = false
      const prev = gl.getRenderTarget()
      gl.setRenderTarget(target)
      gl.render(scene, camera)
      gl.setRenderTarget(prev)
      mesh.visible = was
      mesh.material.uniforms.uScene.value = target.texture
    },
    dispose() {
      target.dispose()
    },
  }
}

/** The material for one piece in one direction. `sky` is the Habitat's look (horizon, mid, zenith, glow, ground). */
export function createOpticsMaterial(shapeKey, lookKey, sky) {
  const shape = OPTICS_SHAPES[shapeKey]
  const L = OPTICS_LOOKS[lookKey]
  const v3 = (a) => new THREE.Vector3(...a)
  // The band (and seam) through each piece, a polyline in its own space.
  const band =
    shape.id === 0
      ? [
          [-0.42, 0.16, 0.02],
          [-0.18, 0.36, -0.03],
          [0.22, 0.48, 0.03],
          [0.3, 0.72, -0.02],
          [0.02, 0.9, 0.03],
          [-0.12, 1.1, -0.02],
          [0.0, 1.32, 0.0],
        ]
      : [
          [-0.55, 0.15, 0.0],
          [-0.3, 0.38, 0.03],
          [-0.05, 0.52, 0.04],
          [0.18, 0.68, 0.04],
          [0.36, 0.86, 0.03],
          [0.48, 1.02, 0.0],
          [0.56, 1.14, -0.03],
        ]
  return new THREE.ShaderMaterial({
    uniforms: {
      uShape: { value: shape.id },
      uScene: { value: null },
      uSoften: { value: 0 },
      uIor: { value: 1.35 },
      uIorOut: { value: 1.05 },
      uLightDir: { value: new THREE.Vector3(-0.55, 0.62, 0.55).normalize() },
      uHorizon: { value: color(sky.horizon) },
      uMid: { value: color(sky.mid) },
      uZenith: { value: color(sky.zenith) },
      uGlowSky: { value: color(sky.glow) },
      uGroundNear: { value: color(sky.groundNear) },
      uGroundFar: { value: color(sky.groundFar) },
      uCellScale: { value: v3(L.cells.map((c) => c * shape.cells)) },
      uJitter: { value: L.jitter },
      uSkin: { value: L.skin * shape.depth },
      uDepth: { value: shape.depth },
      uClearSigma: { value: v3(L.clearSigma) },
      uLavSigma: { value: v3(L.lavSigma.map((v) => v / Math.sqrt(shape.depth))) },
      uLavVary: { value: L.lavVary },
      uAmberSigma: { value: v3(L.amberSigma.map((v) => v / shape.depth)) },
      uHoney: { value: color(L.honey) },
      uChampagne: { value: color(L.champagne) },
      uDeepAmber: { value: color(L.deepAmber) },
      uGlow: { value: L.glow / shape.depth },
      uLitFalloff: { value: L.litFalloff / shape.depth },
      uAmberMode: { value: L.amber },
      uBandRadius: { value: (L.bandRadius ?? 0.17) * (shape.id === 1 ? 0.8 : 1) },
      uCoreDepth: { value: (L.coreDepth ?? 0.12) * (shape.id === 1 ? 0.3 : 1) },
      uVeins: { value: L.veins ?? 0.55 },
      uWallLav: { value: new THREE.Vector2(...L.wallLav) },
      uWallAmber: { value: new THREE.Vector2(...L.wallAmber) },
      uWallTintLav: { value: color(L.wallTintLav) },
      uWallTintAmber: { value: color(L.wallTintAmber) },
      uSeam: { value: L.seam },
      uSeamRadius: { value: L.seamRadius },
      uSeamColor: { value: color(L.seamColor) },
      uBubbles: { value: L.bubbles },
      uStrata: { value: L.strata },
      uBand: { value: band.map((p) => v3(p)) },
      uBox: { value: [v3(shape.box.slice(0, 3)), v3(shape.box.slice(3))] },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: OPTICS_FRAGMENT,
  })
}

const OPTICS_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform mat4 projectionMatrix;
  uniform int uShape;
  uniform sampler2D uScene;
  uniform float uSoften;
  uniform float uIor;
  uniform float uIorOut;
  uniform vec3 uLightDir;
  uniform vec3 uHorizon, uMid, uZenith, uGlowSky, uGroundNear, uGroundFar;
  uniform vec3 uCellScale;
  uniform float uJitter, uSkin, uLavVary, uGlow, uLitFalloff, uBandRadius, uCoreDepth, uVeins, uDepth;
  uniform vec3 uClearSigma, uLavSigma, uAmberSigma, uHoney, uChampagne, uDeepAmber;
  uniform int uAmberMode;
  uniform vec2 uWallLav, uWallAmber;
  uniform vec3 uWallTintLav, uWallTintAmber;
  uniform float uSeam, uSeamRadius, uBubbles, uStrata;
  uniform vec3 uSeamColor;
  uniform vec3 uBand[7];
  uniform vec3 uBox[2];
  varying vec3 vWorld;

  // --- the pieces ---------------------------------------------------------------------------------------
  float sdEllipsoid(vec3 p, vec3 r) {
    float k0 = length(p / r);
    float k1 = length(p / (r * r));
    return k0 * (k0 - 1.0) / max(k1, 1e-6);
  }
  float smax(float a, float b, float k) {
    float h = clamp(0.5 - 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) + k * h * (1.0 - h);
  }
  // A Seaform: a thick slab, its outline a teardrop standing on its round end and leaning a little, its two
  // faces flat and polished, a little convex, its edges rounded.
  float sdPebble(vec3 p) {
    vec3 q = p - vec3(0.0, 0.7, 0.0);
    float c = cos(0.14), s = sin(0.14);
    q.xy = mat2(c, s, -s, c) * q.xy;
    float top = smoothstep(-0.6, 0.78, q.y);
    vec2 r = vec2(0.62 * mix(1.0, 0.3, top), 0.74);
    float k0 = length(q.xy / r);
    float k1 = length(q.xy / (r * r));
    float d2 = k0 * (k0 - 1.0) / max(k1, 1e-6) * 0.85;
    float thick = 0.17 * (1.0 - 0.35 * top) + 0.018 * (1.0 - clamp(k0, 0.0, 1.0));
    float rad = 0.04;
    vec2 w = vec2(d2 + rad, abs(q.z) - thick + rad);
    float d = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - rad;
    return smax(d, -p.y, 0.02);
  }
  // A curved slab: a section of a thick band, standing.
  float sdSlab(vec3 p) {
    vec3 q = p - vec3(0.0, 0.0, -1.0);
    float rr = length(q.xz);
    float a = atan(q.x, q.z);
    vec3 dd = vec3(abs(rr - 1.05) - 0.06, abs(q.y - 0.62) - 0.58, (abs(a) - 0.6) * rr);
    float rad = 0.05;
    dd += rad;
    return length(max(dd, 0.0)) + min(max(dd.x, max(dd.y, dd.z)), 0.0) - rad;
  }
  float map(vec3 p) { return uShape == 0 ? sdPebble(p) : sdSlab(p); }
  vec3 normalAt(vec3 p) {
    const vec2 k = vec2(1.0, -1.0);
    const float e = 0.0007;
    return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e));
  }

  // --- the world round it -----------------------------------------------------------------------------
  vec3 env(vec3 d) {
    float h = d.y;
    vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
    sky = mix(sky, uZenith, smoothstep(0.28, 0.9, h));
    float sun = max(dot(d, uLightDir), 0.0);
    sky += uGlowSky * (pow(sun, 10.0) * 0.35 + pow(sun, 90.0) * 0.8);
    // A soft, broad light high on the left and a long low one behind: what a polished face shows as gloss.
    vec3 box = normalize(vec3(-0.45, 0.72, 0.5));
    vec3 bu = normalize(cross(box, vec3(0.0, 1.0, 0.0)));
    vec3 bv = cross(bu, box);
    vec2 bq = vec2(dot(d, bu), dot(d, bv)) / max(dot(d, box), 1e-3);
    float soft = exp(-dot(bq / vec2(0.2, 0.3), bq / vec2(0.2, 0.3)) * 1.6) * step(0.0, dot(d, box));
    sky += vec3(1.0, 0.98, 1.0) * soft * 1.3;
    float strip = (1.0 - smoothstep(0.02, 0.07, abs(h - 0.12))) * smoothstep(0.2, 0.7, -d.z * 0.7 + 0.3);
    sky += vec3(0.95, 0.92, 1.0) * strip * 0.9;
    vec3 ground = mix(uGroundFar, uGroundNear, smoothstep(-0.05, -0.6, h));
    return mix(ground, sky, smoothstep(-0.015, 0.015, h));
  }
  vec3 behind(vec3 p, vec3 dir) {
    vec3 q = p + dir * 1.4;
    vec4 clip = projectionMatrix * viewMatrix * vec4(q, 1.0);
    if (clip.w <= 0.0) return env(dir);
    vec2 uv = clip.xy / clip.w * 0.5 + 0.5;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return env(dir);
    return textureLod(uScene, uv, uSoften).rgb;
  }

  // --- hashes and noise --------------------------------------------------------------------------------
  vec3 hash33(vec3 p3) {
    p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yxx) * p3.zyx);
  }
  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash13(i), n100 = hash13(i + vec3(1, 0, 0)), n010 = hash13(i + vec3(0, 1, 0)), n110 = hash13(i + vec3(1, 1, 0));
    float n001 = hash13(i + vec3(0, 0, 1)), n101 = hash13(i + vec3(1, 0, 1)), n011 = hash13(i + vec3(0, 1, 1)), n111 = hash13(i + vec3(1, 1, 1));
    return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y), mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
  }
  // Fine grains: one jittered speck per small cell.
  float grain(vec3 p) {
    vec3 i = floor(p);
    vec3 h = hash33(i + 17.0);
    if (h.x > 0.42) return 0.0;
    vec3 c = i + 0.2 + 0.6 * h;
    float r = 0.12 + 0.2 * h.y;
    return 1.0 - smoothstep(r * 0.4, r, length(p - c));
  }

  // --- cells ------------------------------------------------------------------------------------------
  vec3 seedV(vec3 id) { return id + 0.5 + (hash33(id) - 0.5) * uJitter; }
  vec3 nearestId(vec3 v) {
    vec3 b = floor(v);
    vec3 best = b;
    float bd = 1e9;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
      vec3 id = b + vec3(float(i), float(j), float(k));
      vec3 dd = seedV(id) - v;
      float d = dot(dd, dd);
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }
  // How far along the ray (in Voronoi space) it leaves the cell, into which, through which wall.
  float leaveCell(vec3 v, vec3 dv, vec3 id, out vec3 nextId, out vec3 wall) {
    vec3 s0 = seedV(id);
    float tMin = 1e9;
    nextId = id;
    wall = vec3(0.0, 1.0, 0.0);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
      if (i == 0 && j == 0 && k == 0) continue;
      vec3 nid = id + vec3(float(i), float(j), float(k));
      vec3 s1 = seedV(nid);
      vec3 n = s1 - s0;
      float den = dot(n, dv);
      if (den <= 1e-7) continue;
      float t = (dot(n, 0.5 * (s0 + s1)) - dot(n, v)) / den;
      if (t < tMin) { tMin = t; nextId = nid; wall = n; }
    }
    return max(tMin, 0.0);
  }

  float bandDist(vec3 p) {
    float d = 1e9;
    for (int i = 0; i < 6; i++) {
      vec3 a = uBand[i];
      vec3 ba = uBand[i + 1] - a;
      vec3 pa = p - a;
      float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      d = min(d, length(pa - ba * h));
    }
    return d;
  }
  // How much amber a place holds (its cell's seed decides a cell).
  float amberAt(vec3 p, float depth) {
    float n = vnoise(p * 4.2) - 0.5;
    if (uAmberMode == 0) return 1.0 - smoothstep(uBandRadius - 0.03, uBandRadius + 0.03, bandDist(p) + n * 0.12);
    if (uAmberMode == 1) return smoothstep(uCoreDepth - 0.03, uCoreDepth + 0.03, depth + n * 0.12);
    if (uAmberMode == 3) {
      // Pockets and veins at depth: where a slow field runs high, more often deeper in.
      float f = vnoise(p * 3.1 + 4.0) * 0.6 + vnoise(p * 7.3 + 9.0) * 0.4;
      return smoothstep(uVeins, uVeins + 0.04, f + smoothstep(0.04 * uDepth, 0.2 * uDepth, depth) * 0.16) * smoothstep(0.02 * uDepth, 0.06 * uDepth, depth);
    }
    return 0.0;
  }
  // Continuous honey (C01): a slow field, gathering more at depth, its edges soft.
  float honeyField(vec3 p) {
    float depth = -map(p);
    float f = vnoise(p * 2.6 + 3.0) * 0.55 + vnoise(p * 6.1 + 8.0) * 0.3 + vnoise(p * 13.0) * 0.15;
    return smoothstep(uVeins - 0.1, uVeins + 0.12, f + smoothstep(0.05 * uDepth, 0.22 * uDepth, depth) * 0.18) * smoothstep(0.03 * uDepth, 0.09 * uDepth, depth);
  }
  // How much glass lies between a place and the light.
  float glassToLight(vec3 p) {
    float t = 0.0;
    for (int i = 0; i < 10; i++) {
      float d = -map(p + uLightDir * t);
      if (d < 0.003) break;
      t += max(d, 0.012);
    }
    return t;
  }

  struct Cell { vec3 sigma; vec3 glow; float amber; vec3 seed; vec3 facet; float bubble; vec3 bubbleAt; float bubbleR; float nearSeam; };
  Cell cellOf(vec3 id) {
    Cell c;
    vec3 s = seedV(id) / uCellScale;
    c.seed = s;
    float depth = -map(s);
    float clear = 1.0 - smoothstep(uSkin * 0.5, uSkin * 1.4, depth);
    float h1 = hash13(id + 7.1);
    float h2 = hash13(id + 3.3);
    c.amber = amberAt(s, depth) * (1.0 - clear);
    vec3 lav = uLavSigma * (1.0 + uLavVary * (h1 - 0.5) * 2.0);
    c.sigma = mix(mix(lav, uClearSigma, clear), uAmberSigma * (0.75 + 0.5 * h1), c.amber);
    float lit = exp(-glassToLight(s) * uLitFalloff);
    vec3 tone = mix(uDeepAmber, mix(uHoney, uChampagne, h2 * h2), clamp(lit * 1.3, 0.0, 1.0));
    c.glow = c.amber * tone * uGlow * (0.35 + 1.1 * lit) * (0.65 + 0.7 * h2);
    c.facet = normalize(hash33(id + 1.7) - 0.5);
    c.bubble = step(hash13(id + 9.9), uBubbles);
    c.bubbleAt = s + (hash33(id + 5.5) - 0.5) * 0.6 / uCellScale;
    float hb = hash13(id + 2.2);
    c.bubbleR = mix(0.002, 0.011, hb * hb);
    c.nearSeam = uSeam > 0.0 ? step(bandDist(s), 0.32) : 0.0;
    return c;
  }

  void main() {
    vec3 ro = cameraPosition;
    vec3 rd = normalize(vWorld - ro);
    // Into the box, then onto the piece.
    vec3 inv = 1.0 / rd;
    vec3 t0 = (uBox[0] - ro) * inv;
    vec3 t1 = (uBox[1] - ro) * inv;
    vec3 tmin = min(t0, t1);
    vec3 tmax = max(t0, t1);
    float tn = max(max(tmin.x, tmin.y), max(tmin.z, 0.0));
    float tf = min(min(tmax.x, tmax.y), tmax.z);
    float t = tn;
    bool hit = false;
    for (int i = 0; i < 128; i++) {
      float d = map(ro + rd * t);
      if (d < 0.0004 * t) { hit = true; break; }
      t += d;
      if (t > tf) break;
    }
    if (!hit) discard;
    vec3 p = ro + rd * t;
    vec3 n = normalAt(p);
    vec4 clipHit = projectionMatrix * viewMatrix * vec4(p, 1.0);
    gl_FragDepth = clamp(clipHit.z / clipHit.w * 0.5 + 0.5, 0.0, 1.0);

    // Its face: a clean reflection.
    float cosi = clamp(dot(-rd, n), 0.0, 1.0);
    float F = 0.04 + 0.96 * pow(1.0 - cosi, 5.0);
    vec3 R = reflect(rd, n);
    vec3 reflected = env(R);
    float sun = max(dot(R, uLightDir), 0.0);
    reflected += vec3(1.0, 0.97, 0.93) * (pow(sun, 900.0) * 14.0 + pow(sun, 70.0) * 0.35);

    // Into the glass.
    vec3 d = refract(rd, n, 1.0 / uIor);
    vec3 T = vec3(1.0);
    vec3 Lsum = vec3(0.0);
    vec3 outside = vec3(0.0);
    bool left = false;
    vec3 x = p - n * 0.0015;
    for (int bounce = 0; bounce < 3; bounce++) {
      vec3 v = x * uCellScale;
      vec3 dv = d * uCellScale;
      vec3 id = nearestId(v);
      Cell c = cellOf(id);
      bool exited = false;
      for (int ci = 0; ci < 40; ci++) {
        vec3 nextId, wall;
        float tc = leaveCell(v, dv, id, nextId, wall);
        // Does it leave the glass first? Stepped (never less than a few millimetres, so a ray running along a
        // face still gets on), then found exactly between the last step inside and the first outside.
        float te = 1e9;
        float s = 0.0;
        float sIn = 0.0;
        for (int k = 0; k < 40; k++) {
          float dd = -map(x + d * s);
          if (dd < 0.0) {
            float a = sIn;
            float b = s;
            for (int j = 0; j < 7; j++) {
              float m = 0.5 * (a + b);
              if (-map(x + d * m) < 0.0) b = m; else a = m;
            }
            te = b;
            break;
          }
          if (s >= tc) break;
          sIn = s;
          s = min(s + max(dd * 0.9, 0.003), tc);
        }
        float seg = min(tc, te);
        // Through this cell: its glass, light within it, its grains and strata.
        int ns = seg > 0.09 ? 3 : (seg > 0.035 ? 2 : 1);
        float h = seg / float(ns);
        for (int k = 0; k < 3; k++) {
          if (k >= ns) break;
          vec3 q = x + d * (h * (float(k) + 0.5));
          vec3 sig = c.sigma;
          float facet = 0.55 + 0.45 * dot(normalize(q - c.seed + 1e-5), c.facet);
          vec3 em = c.glow * facet;
          if (uAmberMode == 4) {
            float a = honeyField(q);
            if (a > 0.01) {
              float lit = exp(-glassToLight(q) * uLitFalloff);
              vec3 tone = mix(uDeepAmber, mix(uHoney, uChampagne, smoothstep(0.4, 1.0, lit)), clamp(lit * 1.4, 0.0, 1.0));
              sig += a * uAmberSigma;
              em += a * tone * uGlow * (0.3 + 1.2 * lit) * (0.85 + 0.3 * facet);
            }
          }
          if (uStrata > 0.0) {
            // Strata: layers of honey, each its own thickness, bending, pinching out; grains along each foot.
            float w = q.y * 4.2 + (vnoise(q * 1.6) - 0.5) * 2.2 + q.x * 0.7;
            float k = floor(w);
            float f = fract(w);
            float thick = mix(0.12, 0.5, hash13(vec3(k, 1.0, 7.0))) * smoothstep(0.2, 0.55, vnoise(q * 2.0 + k * 3.7));
            float layer = smoothstep(0.0, 0.03, f) * (1.0 - smoothstep(thick - 0.03, thick, f));
            float foot = (1.0 - smoothstep(0.0, 0.05, f)) * step(0.02, thick);
            float deep = smoothstep(uSkin, uSkin + 0.05 * uDepth, -map(q));
            float g = grain(q * 150.0);
            float a = (uAmberMode == 2 ? layer : layer * c.amber * 0.6) * deep;
            if (uAmberMode == 2 && a > 0.001) {
              float lit = exp(-glassToLight(q) * uLitFalloff);
              vec3 tone = mix(uDeepAmber, mix(uHoney, uChampagne, hash13(vec3(k, 3.0, 1.0))), clamp(lit * 1.3, 0.0, 1.0));
              em += a * tone * uGlow * (0.35 + 1.1 * lit);
              sig += a * uAmberSigma * (0.6 + 0.8 * hash13(vec3(k, 5.0, 2.0)));
            }
            em += (a + foot * deep) * g * uChampagne * uStrata * 2.5;
          }
          if (c.nearSeam > 0.0) {
            float sd = bandDist(q);
            float tube = 1.0 - smoothstep(uSeamRadius * 0.5, uSeamRadius, sd + (vnoise(q * 18.0) - 0.5) * 0.03);
            if (tube > 0.0) {
              float g = grain(q * 120.0) + 0.6 * grain(q * 260.0 + 3.0);
              em += tube * g * uSeamColor * uSeam * 9.0;
              sig += tube * g * vec3(0.6, 0.9, 1.8) * 6.0;
            }
          }
          Lsum += T * em * h;
          T *= exp(-sig * h);
        }
        // A seed bubble in it?
        if (c.bubble > 0.5) {
          float tb = clamp(dot(c.bubbleAt - x, d), 0.0, seg);
          float db = length(x + d * tb - c.bubbleAt);
          if (db < c.bubbleR) {
            float rim = smoothstep(c.bubbleR * 0.5, c.bubbleR, db);
            Lsum += T * mix(vec3(0.9, 0.88, 1.0), uChampagne, c.amber) * (0.25 + 1.4 * rim);
            T *= 0.85;
          }
        }
        if (te <= tc) {
          x = x + d * te;
          exited = true;
          break;
        }
        // Across a wall: a thin film, seen edgewise it shows.
        x = x + d * (tc + 0.0004);
        v = x * uCellScale;
        Cell nc = cellOf(nextId);
        vec3 wn = normalize(wall * uCellScale);
        float cw = abs(dot(d, wn));
        float film = min(1.0 / max(cw, 0.05), 14.0);
        float wa = uAmberMode == 4 ? honeyField(x) : max(c.amber, nc.amber);
        vec2 wl = mix(uWallLav, uWallAmber, wa);
        vec3 tint = mix(uWallTintLav, uWallTintAmber, wa);
        Lsum += T * tint * wl.y * film * 0.012 * (0.25 + 0.75 * pow(1.0 - cw, 2.0));
        T *= exp(-wl.x * film * 0.018 * (vec3(0.9, 1.0, 0.75) + wa * vec3(0.0, 0.6, 1.6)));
        id = nextId;
        c = nc;
      }
      if (!exited) break;
      // Out of the glass, refracted; or back in.
      vec3 ne = normalAt(x);
      // (Leaving, it bends less than it should: an artistic choice, so the glass does not trap the view in
      // bands of internal reflection; at most once it is turned back in.)
      vec3 dOut = refract(d, -ne, uIorOut);
      if (dot(dOut, dOut) < 1e-6) {
        if (bounce >= 1) {
          outside = behind(x + ne * 0.002, reflect(d, -ne)) * 0.85;
          left = true;
          break;
        }
        d = reflect(d, -ne);
        x -= ne * 0.0015;
        continue;
      }
      outside = behind(x + ne * 0.002, dOut);
      left = true;
      break;
    }
    if (!left) outside = env(d) * 0.6;
    vec3 col = F * reflected + (1.0 - F) * (T * outside + Lsum);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
