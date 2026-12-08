import * as THREE from 'three'
import { HISTORY_GLSL, attachHistory } from './historyField'
import { residueLight } from './sedimentMaterial'

/**
 * A02 (after the walk through a02h): the ground's shared matter as soft patches again, recovering the old Deposit's
 * presence at walking distance (a paler, milky layer where matter lies), refined: drawn from the shared field
 * (every colony's matter, wherever it lies), its outline broken by two scales of the place rather than the field's
 * round falloff, denser and sparser within, a fine grain close by, a faint lighter fold where it thins (the old
 * Deposit's), no glow. A fresh arrival is wet for a while and carries the warm accent of a real exchange as it
 * comes.
 *
 * `gold` (a02g, the user's test of design study 01's gold-traced deposits): fine, broken lines of pale champagne
 * gold drawn along a patch's outline and a couple of its inner layers, as if drawn, only where real matter lies;
 * brighter while matter is arriving, fainter where it has lain (the trace persists).
 */
export const PATCH = {
  // log10 amount at which a patch begins, and at which it is full.
  levels: [-4.6, -2.4],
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
  uniform float uWaterY;
  uniform vec3 uLightDir;
  uniform vec3 uLightColor;
  uniform vec3 uSkyAmbient;
  uniform vec3 uGroundAmbient;
  uniform vec3 uThin;
  uniform vec3 uFull;
  uniform vec3 uWarmTint;
  uniform float uGold;
  uniform vec3 uGoldTint;
  // A02 final study: 0 the patch as it was, 1 violet infusion, 2 silver accumulation; and their colours.
  uniform float uMaterial;
  uniform vec3 uMatDeep;
  uniform vec3 uMatMid;
  uniform vec3 uMatLight;
  uniform vec3 uSheen;
  // A02's final refinement (uMaterial 3), drawn in two passes over the ground as drawn: its depth (uPass 0, what the
  // ground is multiplied by where matter is full) and its satin (uPass 1, a screen's lift where it is full).
  uniform float uPass;
  // (docs/82) A resident's last settling: where (x, z), how wide (m) and how much of one slow pearl lift of the satin;
  // (docs/85) up to four at once, as residents end near each other.
  uniform vec4 uPulse[4];
  ${HISTORY_GLSL}
  uniform vec3 uPulseTint;
  uniform vec3 uDeepM;
  uniform vec3 uSilverS;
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
  // The terrain's own value noise (components/Terrain.jsx, NOISE_GLSL), so that the residue varies as the ground does.
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  vec4 cubic(float v) {
    vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
    vec4 s = n * n * n;
    float x = s.x;
    float y = s.y - 4.0 * s.x;
    float z = s.z - 4.0 * s.y + 6.0 * s.x;
    return vec4(x, y, z, 6.0 - x - y - z) * (1.0 / 6.0);
  }
  #ifdef DENSE
  // (B02c: the field's local peak, from filtered samples at fixed offsets round the point, about a cell and a quarter
  // away: continuous as the point moves. The cubic filter's own four taps jump a cell at each cell's edge, and a peak
  // taken from them drew the cells' grid as straight lines in the ground.)
  float peakAround(vec2 uv) {
    float d = 1.25 / uRes;
    float e = 0.7071 * d;
    float m = texture2D(uField, uv + vec2(d, 0.0)).r;
    m = max(m, texture2D(uField, uv - vec2(d, 0.0)).r);
    m = max(m, texture2D(uField, uv + vec2(0.0, d)).r);
    m = max(m, texture2D(uField, uv - vec2(0.0, d)).r);
    m = max(m, texture2D(uField, uv + vec2(e, e)).r);
    m = max(m, texture2D(uField, uv + vec2(e, -e)).r);
    m = max(m, texture2D(uField, uv + vec2(-e, e)).r);
    m = max(m, texture2D(uField, uv - vec2(e, e)).r);
    return max(m, texture2D(uField, uv).r);
  }
  #endif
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

  void main() {
    vec2 p = vWorld.xz;
    vec2 lean = vec2(vnoise(p * 1.7 + 4.1), vnoise(p * 1.7 + 31.7)) * 0.6 + vec2(vnoise(p * 4.3 + 8.3), vnoise(p * 4.3 + 2.2)) * 0.4 - 0.5;
    vec2 fuv = vField + lean * (1.8 / uRes);
    vec4 F = field(fuv);
    float amount = F.r * F.r * uTop;
    if (amount < 1e-6) discard;
    float arrive = F.g;
    float drawn = F.a;
    float lv = clamp((log2(amount) * 0.30103 - uLevels.x) / (uLevels.y - uLevels.x), 0.0, 1.0) * (1.0 - 0.2 * drawn);

    // Its outline: broken by two scales of the place, so a patch is lobed and torn, not a disc.
    float broad = vnoise(p * 1.3 + 2.1) * 0.55 + vnoise(p * 3.4 + 6.6) * 0.3 + vnoise(p * 9.0 + 1.4) * 0.15;
    float edge = smoothstep(0.12, 0.5, lv + 0.42 * (broad - 0.5));
    float keepD = 1.0;
    #ifdef DENSE
    // B02c: only where there is matter. The log levels, set for A's thin traces, also showed a dense deposit's
    // reconstruction tails as matter (B's gift lies in a 2x2 block of cells: a rounded square some 0.9 m across for
    // 0.375 m of matter, read as a pale polygon). Here a point counts only as far as it holds a share of the local
    // peak, its margin torn by the ground's own noise, so a deposit keeps its own extent and an organic outline.
    float rel = F.r / max(peakAround(fuv), 1e-3);
    float tear = vnoise(p * 3.1 + 1.7) * 0.5 + vnoise(p * 7.3 + 4.4) * 0.3 + vnoise(p * 16.0 + 9.1) * 0.2;
    keepD = smoothstep(0.08 + 0.3 * tear, 0.5 + 0.3 * tear, rel);
    edge *= keepD;
    #endif

    if (uMaterial > 2.5) {
      // A02's final refinement: no pattern and no layer of its own. Where matter lies the ground itself changes, in
      // place, in two passes over what is already drawn (createPatchMaterial), so the ground's texture, relief and
      // light hold within it, as the terrain makes its own changes: its depth multiplies the ground toward a richer
      // violet (in its own colour, a little less green), and its satin lifts it toward silver-lavender (a screen:
      // bounded, and muting the ground's saturated blue-violet as it lightens it). Depth and satin share the place
      // irregularly; the satin is fuller toward the sun and at low angles, and while matter is fresh. It varies with
      // the terrain's own noise at the terrain's own scales: the deposit's grain (~15 cm) and the broader carry
      // (~40 cm, ~60 cm).
      float deposit = valueNoise(p * 6.5 + 11.0);
      float carry = valueNoise(p * 2.6 + 3.0);
      float dens = clamp(smoothstep(0.08, 0.9, lv) * (0.78 + 0.44 * carry) * (0.85 + 0.3 * deposit), 0.0, 1.0);
      float amount = edge * (0.4 + 0.6 * dens);
      #ifdef DENSE
      // (B02c: fullest where its matter is, thinning toward its torn margin: soaked into the ground, no rim.)
      amount *= 0.35 + 0.65 * keepD * keepD;
      #endif
      // Depth and satin share the place irregularly (the terrain's ~60 cm noise, with its grain).
      float share = smoothstep(0.2, 0.8, 0.7 * valueNoise(p * 1.6 + 5.0) + 0.3 * deposit);
      vec3 gn = normalize(vNormal);
      vec3 gv = normalize(cameraPosition - vWorld);
      float gfres = pow(1.0 - clamp(dot(gn, gv), 0.0, 1.0), 2.0);
      float satin = 0.5 * gfres + 0.5 * pow(max(dot(gn, normalize(uLightDir + gv)), 0.0), 6.0);
      float depth = amount * (0.55 + 0.45 * (1.0 - share));
      #ifdef DENSE
      // (B02c: dense matter reads deeper, less silvered: its satin held, and no flash as it arrives, which lit a
      // dense deposit as a pale plate.)
      float denseK = smoothstep(0.7, 1.0, lv);
      depth *= 1.0 + 0.12 * denseK;
      #endif
      // Fresh matter (G: arrival) is a little more satin for a while (more, and arrival flashed a pale island).
      // It lies on the ground's relief: fuller on the slopes facing the light, as the ground's own light is.
      float facing = dot(gn, uLightDir) * 0.5 + 0.5;
      #ifdef DENSE
      float finish = amount * (0.5 + 0.5 * share) * (0.65 + 0.35 * satin) * (0.7 + 0.3 * facing) * (1.0 - 0.5 * denseK);
      #else
      float finish = amount * (0.5 + 0.5 * share) * (0.65 + 0.35 * satin) * (0.7 + 0.3 * facing) + 0.2 * edge * arrive * smoothstep(0.1, 0.6, dens);
      #endif
      float fade = 1.0 - 0.5 * smoothstep(0.0, 0.25, uWaterY - vWorld.y);
      #ifdef USE_FOG
        #ifdef FOG_EXP2
          fade *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        #else
          fade *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
        #endif
      #endif
      fade *= smoothstep(0.015, 0.08, gv.y);
      if (uPass < 0.5) {
        // Multiplied: dst * src.
        vec3 deepH = uDeepM;
        float depthK = 1.0;
        if (uHistMode.x > 0.0) {
          // (docs/87) The deposit's condition, not a colour. Where life circulates it is a little clearer (hydrated).
          // Old matter (its place's absence remembered, a little less where matter has freshly arrived, whose cells
          // drew hard islands as a mask; more so against young life,
          // with the generational contrast) mutes the ground under it: less violet (its blue held back), so with the
          // satin's pale pearl it fades toward a pale mineral lavender; where it is thick it keeps a deeper, muted violet.
          vec3 hq = historyAt(vWorld.xz);
          float wet = clamp(hq.x * (1.0 - 0.5 * hq.y) * uHistMode.x * uHistAmp.x, 0.0, 1.0);
          float old = clamp(hq.y * (1.0 - 0.35 * arrive) * (1.0 + 0.3 * uHistMode.z) * uHistMode.x * uHistAmp.x, 0.0, 1.0);
          float thick = smoothstep(0.55, 0.95, lv);
          deepH = mix(deepH, mix(vec3(0.97, 0.96, 0.92), historyDesat(deepH, 0.3) * vec3(0.95, 0.94, 0.99), thick), old);
          depthK = 1.0 - 0.2 * wet + 0.25 * old;
        }
        if (uHistStage.x > 0.0) {
          // (docs/88, staged) Abandoned, or a renewed place's old matter: weathered pearl. Thin, it barely deepens the
          // ground; thick, a muted deeper violet.
          vec2 heD = historyEnds(historyAt(vWorld.xz));
          float fd = clamp((heD.x + 0.8 * heD.y) * (1.0 - 0.35 * arrive) * uHistStage.x, 0.0, 1.0);
          deepH = mix(deepH, mix(vec3(0.99, 0.985, 0.975), historyDesat(deepH, 0.4) * vec3(0.96, 0.95, 0.99), smoothstep(0.55, 0.95, lv)), fd);
        }
        vec3 m = mix(vec3(1.0), deepH, clamp(depth * fade * depthK, 0.0, 1.0));
        if (m.g > 0.998) discard;
        gl_FragColor = vec4(m, 1.0);
      } else {
        // Screened: src * (1 - dst) + dst.
        vec3 silverH = uSilverS;
        float finishH = finish;
        if (uHistMode.x > 0.0) {
          // (docs/87) Where life circulates, hydrated: a wetter sheen (its highlight narrower, brighter toward low
          // angles) with a delicate drift of colour within it. Old matter frosted: its sheen broad and matte, a cool
          // pale mineral lavender, and quieter the longer its place has been silent.
          vec3 hq = historyAt(vWorld.xz);
          float wet = clamp(hq.x * (1.0 - 0.5 * hq.y) * uHistMode.x * uHistAmp.x, 0.0, 1.0);
          float old = clamp(hq.y * (1.0 - 0.35 * arrive) * (1.0 + 0.3 * uHistMode.z) * uHistMode.x * uHistAmp.x, 0.0, 1.0);
          // (Hydrated: a wet highlight laid on its satin, never taken from it, and a delicate drift of colour.)
          float wetSheen = 0.7 * pow(max(dot(gn, normalize(uLightDir + gv)), 0.0), 30.0) + 0.45 * gfres * gfres;
          vec3 drift = mix(vec3(0.93, 0.98, 1.1), vec3(1.06, 0.97, 1.02), historyLayer(vWorld.xz * 1.3 + 2.0));
          silverH = mix(silverH, silverH * drift, 0.7 * wet);
          finishH = finish + 0.6 * wet * amount * wetSheen;
          // (Old: frosted, an even matte pearl, no sheen, paler and cooler than the living satin.)
          float matte = pow(amount, 1.4) * (0.6 + 0.4 * share) * (0.8 + 0.2 * facing);
          silverH = mix(silverH, vec3(0.4, 0.39, 0.46), old);
          finishH = mix(finishH, max(finish, matte), old);
        }
        if (uHistStage.x > 0.0) {
          // (docs/88, staged) Weathered pearl: an even, pale, matte lift, a little cool.
          vec2 heD = historyEnds(historyAt(vWorld.xz));
          float fd = clamp((heD.x + 0.8 * heD.y) * (1.0 - 0.35 * arrive) * uHistStage.x, 0.0, 1.0);
          silverH = mix(silverH, vec3(0.42, 0.42, 0.5), fd);
          finishH = mix(finishH, max(finish, pow(amount, 1.3) * 0.95 * (0.6 + 0.4 * share)), fd);
        }
        if (uWZo.z > 0.0) {
          // (docs/90) Mineral layers in the deposit's satin.
          float fz = wzFlow(vWorld.xz * 1.7 + 4.0);
          vec3 zr = mix(uWZr[0], uWZr[1], smoothstep(0.35, 0.65, fz));
          zr = mix(zr, uWZr[2], smoothstep(0.6, 0.85, wzFlow(vWorld.xz * 3.1 + 9.0)) * 0.7);
          silverH = mix(silverH, zr, uWZo.z);
        }
        vec3 s = silverH * clamp(finishH * fade, 0.0, 1.0);
        // (docs/82) One slow pearl lift of this satin where a resident's matter settles: within the matter already
        // here (by its amount), turning a little with the view; nothing is added to the ground.
        for (int k = 0; k < 4; k++) {
          vec4 P = uPulse[k];
          if (P.w <= 0.0) continue;
          float pd = length(vWorld.xz - P.xy) / max(P.z, 1e-3);
          s += mix(uPulseTint, uPulseTint * vec3(0.87, 1.02, 1.09), gfres) * P.w * exp(-1.6 * pd * pd) * amount * fade;
        }
        if (s.g < 0.002) discard;
        gl_FragColor = vec4(s, 1.0);
      }
      return;
    }
    // Denser and sparser within; a fine grain close by.
    float mottle = vnoise(p * 4.2 + 9.9) * 0.6 + vnoise(p * 11.0 + 3.3) * 0.4;
    float px = max(length(fwidth(p)), 1e-5);
    float grain = (vnoise(p * 260.0) * 0.6 + vnoise(p * 610.0 + 7.7) * 0.4) - 0.5;
    grain *= smoothstep(1.2, 3.0, 0.004 / px);

    float thick = smoothstep(0.2, 0.95, lv) * (0.75 + 0.5 * mottle);
    vec3 col = mix(uThin, uFull, clamp(thick, 0.0, 1.0));
    col *= 1.0 + 0.12 * grain;
    // The old Deposit's fold: a faint, lighter band where it thins out.
    float fold = edge * (1.0 - edge) * 4.0;
    col *= 1.0 + 0.05 * fold;
    float wet = arrive * 0.55;
    col *= 1.0 - 0.1 * wet;

    // A02's final study (uMaterial): the same field, spread and outline; the material's own colour, structure and
    // sheen. Its structure is laid one way here and another there (three fixed directions weighted by region:
    // turning the place by a varying angle swirls it), streaks some 25 cm long and 2 cm across, seen from walking
    // distance; its edge seeps along that structure rather than ending in a line (no fold band, no outline).
    float flow = 0.5;
    float matEdge = edge;
    if (uMaterial > 0.5) {
      float fsum = 0.0;
      float fw = 0.0;
      for (int k = 0; k < 3; k++) {
        float fk = float(k);
        float a = 0.5 + 1.05 * fk;
        vec2 r = vec2(cos(a) * p.x + sin(a) * p.y, -sin(a) * p.x + cos(a) * p.y);
        // One family mostly holds a region (summed evenly they wove into a cloth).
        float wk = 0.03 + pow(smoothstep(0.3, 0.7, vnoise(p * 0.7 + vec2(3.1, 7.7) * fk)), 3.0);
        float st = vnoise(vec2(r.x * 4.0, r.y * 45.0) + fk * 11.0) * 0.65 + vnoise(vec2(r.x * 9.0, r.y * 110.0) + fk * 5.0) * 0.35;
        st = mix(0.5, st, smoothstep(0.25, 0.65, vnoise(vec2(r.x * 2.2, r.y * 9.0) + fk * 3.7)));
        fsum += st * wk;
        fw += wk;
      }
      flow = mix(0.5, fsum / fw, smoothstep(1.2, 3.0, 0.02 / px));
      matEdge = clamp(edge + (flow - 0.5) * 1.6 * edge * (1.0 - edge), 0.0, 1.0);
      float body = clamp(thick, 0.0, 1.0);
      if (uMaterial < 1.5) {
        // Violet infusion: the ground deepened toward violet as matter seeps into it, darker fibres within.
        col = mix(uMatDeep, uMatMid, clamp(smoothstep(0.3, 0.7, flow) + 0.2 * (mottle - 0.5), 0.0, 1.0));
        col *= mix(0.7, 1.0, smoothstep(0.15, 0.4, flow));
        // Its brighter streaks carry a little silver-violet at any angle, so it is matter, not shade.
        col = mix(col, uSheen * 0.8, 0.28 * smoothstep(0.6, 0.85, flow) * smoothstep(0.2, 0.8, body));
      } else {
        // Silver accumulation: a thin silver-lavender film, its layering in low contrast.
        col = mix(uMatMid, uMatLight, clamp(0.15 + 0.6 * smoothstep(0.25, 0.75, flow) + 0.3 * (mottle - 0.5) + 0.15 * body, 0.0, 1.0));
        col *= 1.0 + 0.07 * smoothstep(0.62, 0.85, flow);
      }
      col *= 1.0 + 0.08 * grain;
      col *= 1.0 - 0.1 * wet;
    }

    vec3 n = normalize(vNormal);
    vec3 v = normalize(cameraPosition - vWorld);
    float ndl = dot(n, uLightDir);
    vec3 ambient = mix(uGroundAmbient, uSkyAmbient, n.y * 0.5 + 0.5);
    vec3 lit = col * (ambient * 0.9 + uLightColor * (ndl * 0.5 + 0.5) * 0.75);
    float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
    vec3 hv = normalize(uLightDir + v);
    lit += uLightColor * (0.04 * fres + (0.3 * pow(max(dot(n, hv), 0.0), 60.0) + 0.08 * fres) * wet);
    lit = mix(lit, lit * uWarmTint * 1.08, 0.3 * arrive * edge);
    if (uMaterial > 0.5) {
      float ndv = clamp(dot(n, v), 0.0, 1.0);
      float nh = max(dot(n, hv), 0.0);
      if (uMaterial < 1.5) {
        // A little silver-violet rising from within its brighter streaks, turning with the view.
        float within = smoothstep(0.55, 0.85, flow) * smoothstep(0.25, 0.85, clamp(thick, 0.0, 1.0));
        lit += uSheen * within * (0.22 * pow(1.0 - ndv, 2.0) + 0.3 * pow(nh, 24.0));
      } else {
        // Satin along its layering, and a nacre's quiet turn of tone with the view (no rainbow).
        lit += uSheen * (0.06 * fres + 0.22 * pow(nh, 30.0) * (0.4 + 0.6 * flow));
        lit *= mix(vec3(1.0), mix(vec3(1.02, 0.99, 1.02), vec3(0.97, 0.99, 1.03), 0.5 + 0.5 * cos(6.0 * ndv + 4.0 * flow)), 0.6);
      }
    }
    float under = smoothstep(0.0, 0.25, uWaterY - vWorld.y);
    lit *= 1.0 - 0.5 * under;

    float alpha = edge * mix(0.3, 0.72, clamp(thick, 0.0, 1.0)) * (0.85 + 0.15 * mottle);
    if (uMaterial > 0.5) alpha = matEdge * (uMaterial < 1.5 ? mix(0.32, 0.66, clamp(thick, 0.0, 1.0)) : mix(0.24, 0.52, clamp(thick, 0.0, 1.0))) * (0.88 + 0.12 * mottle);
    if (uGold > 0.0) {
      // Fine lines along the outline and two inner layers, wavering and broken, as if drawn.
      float s = lv + 0.42 * (broad - 0.5) + 0.03 * (vnoise(p * 40.0 + 2.2) - 0.5);
      float w = max(fwidth(s), 1e-4);
      float trace = 0.0;
      for (int i = 0; i < 4; i++) {
        float fi = float(i);
        float level = 0.24 + 0.17 * fi;
        float line = 1.0 - smoothstep(0.8 * w, 2.2 * w, abs(s - level));
        float drawnOn = smoothstep(0.25, 0.55, vnoise(p * (12.0 + 4.0 * fi) + vec2(3.1, 7.7) * fi));
        trace = max(trace, line * drawnOn * (1.0 - 0.17 * fi));
      }
      float glint = uGold * trace * (0.6 + 0.4 * arrive);
      // Its own colour, catching a little more light where the ground faces it (not tinted lilac by the scene's light).
      lit = mix(lit, uGoldTint * (0.85 + 0.25 * (ndl * 0.5 + 0.5)), clamp(glint, 0.0, 1.0));
      alpha = max(alpha, 0.85 * glint);
    }
    alpha *= smoothstep(0.015, 0.08, v.y);
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(lit, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

// A02 final study's two materials (uMaterial 1, 2): their colours as seen, before the scene's light.
const MATERIALS = {
  violet: { id: 1, deep: '#5A5096', mid: '#7C72B6', light: '#9A92CC', sheen: '#C4BDF0' },
  silver: { id: 2, deep: '#8C8AAE', mid: '#A9A8C6', light: '#D2D0E4', sheen: '#EEECF7' },
}

// A02's final refinement (uMaterial 3, 'ground'), on the ground as drawn (display values), where matter is full: its
// depth multiplies the ground (less red and green, blue held: a deeper, cooler violet in the ground's own colour; with
// red held, the pale crust went pink), its satin is a screen's lift (toward silver-lavender). (Blending the ground toward the palettes' deep violet and silver read grey
// or olive beside the saturated ground: the x01c ground is already as deep as that violet.)
const GROUND = { deep: [0.93, 0.89, 1.0], silver: [0.4, 0.39, 0.31] }

// `pass` ('ground' only): 'depth' (multiplied) or 'finish' (screened); SharedResidue draws both.
// `dense` (B02c): a dense deposit drawn at its own extent, deeper and less silvered (DENSE).
/**
 * docs/82: one slow pearl lift of the satin where a resident's matter settles (x, z, its width in m, how much): shared
 * by every patch material (set by the farewell study's resident; nothing else sets it, so it is otherwise 0).
 */
export const RESIDUE_PULSE = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) }
const PULSE_KEYS = [null, null, null, null]
/** (docs/85) A resident's pulse in a free slot while it lasts (none if four are already lit). */
export function setResiduePulse(key, x, z, r, amount) {
  let i = PULSE_KEYS.indexOf(key)
  if (!(amount > 1e-3)) {
    if (i >= 0) {
      PULSE_KEYS[i] = null
      RESIDUE_PULSE.value[i].set(0, 0, 1, 0)
    }
    return
  }
  if (i < 0) {
    i = PULSE_KEYS.indexOf(null)
    if (i < 0) return
    PULSE_KEYS[i] = key
  }
  RESIDUE_PULSE.value[i].set(x, z, r, amount)
}
/** Its colour (docs/82: a pearl; docs/83: a little rose and champagne warmth, cooling toward opal with the view). */
export const RESIDUE_PULSE_TINT = { value: new THREE.Vector3(0.54, 0.47, 0.58) }

export function createPatchMaterial({ world, light = null, gold = 0, material = null, pass = 'depth', dense = false }) {
  const ground = material === 'ground'
  const M = ground ? { id: 3 } : (MATERIALS[material] ?? null)
  const [u0, v0] = world.toUV(0, 0)
  const [u1, v1] = world.toUV(1, 1)
  const L = residueLight(light)
  const made = new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    depthWrite: false,
    // 'ground' changes what is drawn: its depth multiplied (dst * src), its satin screened (src * (1 - dst) + dst).
    ...(ground
      ? {
          blending: THREE.CustomBlending,
          blendEquation: THREE.AddEquation,
          blendSrc: pass === 'finish' ? THREE.OneMinusDstColorFactor : THREE.ZeroFactor,
          blendDst: pass === 'finish' ? THREE.OneFactor : THREE.SrcColorFactor,
        }
      : {}),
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
        uLevels: { value: new THREE.Vector2(...PATCH.levels) },
        uWaterY: { value: 0 },
        uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
        uLightColor: { value: L.color },
        uSkyAmbient: { value: L.sky },
        uGroundAmbient: { value: L.ground },
        uThin: { value: new THREE.Color('#C9C1D8') },
        uFull: { value: new THREE.Color('#E9E3F1') },
        uWarmTint: { value: new THREE.Color('#EFDCC0') },
        uGold: { value: gold },
        uMaterial: { value: M ? M.id : 0 },
        uMatDeep: { value: new THREE.Color(M?.deep ?? '#000000') },
        uMatMid: { value: new THREE.Color(M?.mid ?? '#000000') },
        uMatLight: { value: new THREE.Color(M?.light ?? '#000000') },
        uSheen: { value: new THREE.Color(M?.sheen ?? '#000000') },
        uPass: { value: pass === 'finish' ? 1 : 0 },
        uDeepM: { value: new THREE.Vector3(...GROUND.deep) },
        uSilverS: { value: new THREE.Vector3(...GROUND.silver) },
        uGoldTint: { value: new THREE.Color('#E7C68A') },
      },
    ]),
    defines: dense ? { DENSE: '' } : {},
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  })
  // (Shared after the merge, which copies its uniforms.)
  made.uniforms.uPulse = RESIDUE_PULSE
  made.uniforms.uPulseTint = RESIDUE_PULSE_TINT
  attachHistory(made)
  return made
}
