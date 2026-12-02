import * as THREE from 'three'
import { residueLight } from './sedimentMaterial'

/**
 * A02, organic mineral accretion: the material of the small solid forms (lib/accretionGeometry.js), drawn instanced,
 * each its own tint (`instanceColor`). As chalcedony: a milky body that holds the light (soft wrap), its edges more
 * translucent and a little cooler, light coming through it from behind at its rim, fine growth layers in its body,
 * a soft satin sheen with a small wet highlight, and a restrained nacre (its tone turning between blush and cool
 * with the view). Opaque, so it sorts as any solid does; lit by the light the ground's matter is lit by.
 */
const VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vObject;
  varying vec3 vTint;

  #include <common>
  #include <fog_pars_vertex>

  void main() {
    mat4 m = modelMatrix * instanceMatrix;
    vec4 world = m * vec4(position, 1.0);
    vWorld = world.xyz;
    vObject = position;
    vNormal = normalize(mat3(m) * normal);
    #ifdef USE_INSTANCING_COLOR
    vTint = instanceColor;
    #else
    vTint = vec3(0.85);
    #endif
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uLightDir;
  uniform vec3 uLightColor;
  uniform vec3 uSkyAmbient;
  uniform vec3 uGroundAmbient;
  uniform float uWaterY;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vObject;
  varying vec3 vTint;

  #include <common>
  #include <fog_pars_fragment>

  void main() {
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(cameraPosition - vWorld);
    float ndl = dot(n, uLightDir);
    float ndv = clamp(dot(n, v), 0.0, 1.0);
    // Fine growth layers in its body.
    float layers = 0.5 + 0.5 * sin(length(vObject) * 34.0 + vObject.y * 18.0);
    vec3 col = vTint * (0.95 + 0.07 * layers);
    // Its edges more translucent, a little cooler.
    float rim = pow(1.0 - ndv, 2.0);
    col = mix(col, col * vec3(0.93, 0.95, 1.04), 0.45 * rim);
    // A milky body holds the light.
    float wrap = (ndl + 0.7) / 1.7;
    vec3 ambient = mix(uGroundAmbient, uSkyAmbient, n.y * 0.5 + 0.5);
    vec3 lit = col * (ambient * 0.95 + uLightColor * wrap * 0.72);
    // Light coming through it from behind, at its rim.
    float through = pow(clamp(dot(v, -uLightDir) * 0.5 + 0.5, 0.0, 1.0), 3.0) * rim;
    lit += uLightColor * col * 0.25 * through;
    // Satin, a small wet highlight, and a restrained nacre.
    vec3 hv = normalize(uLightDir + v);
    float nh = max(dot(n, hv), 0.0);
    lit += uLightColor * (0.1 * pow(nh, 20.0) + 0.16 * pow(nh, 110.0));
    lit *= mix(vec3(1.0), mix(vec3(1.02, 0.97, 0.99), vec3(0.96, 0.98, 1.03), 0.5 + 0.5 * cos(6.0 * ndv + vObject.x * 3.0)), 0.5);
    float under = smoothstep(0.0, 0.25, uWaterY - vWorld.y);
    lit *= 1.0 - 0.5 * under;
    gl_FragColor = vec4(lit, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

export function createAccretionMaterial({ light = null } = {}) {
  const L = residueLight(light)
  return new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
        uLightColor: { value: L.color },
        uSkyAmbient: { value: L.sky },
        uGroundAmbient: { value: L.ground },
        uWaterY: { value: 0 },
      },
    ]),
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  })
}
