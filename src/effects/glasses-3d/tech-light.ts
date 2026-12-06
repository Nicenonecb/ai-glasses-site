import * as THREE from "three";

export const GLOW_BLUE = new THREE.Color("#7fb4ff");
export const GLOW_WHITE = new THREE.Color("#dff0ff");

const STRIP_VERTEX = /* glsl */ `
#include <common>
#include <clipping_planes_pars_vertex>
varying vec2 vUv;
varying vec3 vNormalV;
varying vec3 vViewPos;
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vViewPos = mvPosition.xyz;
  vNormalV = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}
`;

const STRIP_FRAGMENT = /* glsl */ `
#include <common>
#include <clipping_planes_pars_fragment>
uniform float uTime;
uniform float uIgnite;
uniform float uIntensity;
uniform float uDim;
uniform float uMode;
uniform float uPhase;
uniform vec3 uColorA;
uniform vec3 uColorB;
varying vec2 vUv;
varying vec3 vNormalV;
varying vec3 vViewPos;
void main() {
  #include <clipping_planes_fragment>
  float u = vUv.x;
  float s = uMode < 0.5 ? abs(u - 0.5) * 2.0 : u;
  float head = uIgnite * 1.12;
  float reveal = 1.0 - smoothstep(head - 0.1, head, s);
  float booting = smoothstep(0.0, 0.04, uIgnite) * (1.0 - smoothstep(0.82, 1.0, uIgnite));
  float flash = exp(-pow((s - head + 0.05) * 16.0, 2.0)) * booting;
  float wave = fract(s * 0.8 - uTime * 0.14 + uPhase);
  float pulse = smoothstep(0.0, 0.1, wave) * (1.0 - smoothstep(0.1, 0.48, wave));
  float ends = smoothstep(0.0, 0.035, u) * (1.0 - smoothstep(0.965, 1.0, u));
  vec3 N = normalize(vNormalV);
  vec3 V = normalize(-vViewPos);
  float core = 0.3 + 0.7 * pow(abs(dot(N, V)), 1.4);
  vec3 col = mix(uColorA, uColorB, 0.2 + 0.8 * pulse);
  float energy = uIntensity * core * (0.62 + 0.9 * pulse) * reveal + flash * 1.4;
  gl_FragColor = vec4(col * energy * ends * uDim, 1.0);
  #include <colorspace_fragment>
}
`;

export type LightStripUniforms = {
  uTime: { value: number };
  uIgnite: { value: number };
  uIntensity: { value: number };
  uDim: { value: number };
  uMode: { value: number };
  uPhase: { value: number };
  uColorA: { value: THREE.Color };
  uColorB: { value: THREE.Color };
};

/** 导光条材质：线性 HDR 输出（>1 供 Bloom 捕获），支持点亮进度、流光脉冲与渲染器裁剪平面 */
export function createLightStripMaterial({
  mode,
  intensity,
  phase = 0,
}: {
  mode: "center" | "linear";
  intensity: number;
  phase?: number;
}): THREE.ShaderMaterial & { uniforms: LightStripUniforms } {
  const uniforms: LightStripUniforms = {
    uTime: { value: 0 },
    uIgnite: { value: 1 },
    uIntensity: { value: intensity },
    uDim: { value: 1 },
    uMode: { value: mode === "center" ? 0 : 1 },
    uPhase: { value: phase },
    uColorA: { value: GLOW_BLUE.clone() },
    uColorB: { value: GLOW_WHITE.clone() },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: STRIP_VERTEX,
    fragmentShader: STRIP_FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    clipping: true,
  });
  return material as THREE.ShaderMaterial & { uniforms: LightStripUniforms };
}

/** 呼吸光环 / 状态灯材质：颜色由每帧写入（线性亮度可 >1），黑色即熄灭 */
export function createGlowMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

export function setGlow(material: THREE.MeshBasicMaterial, base: THREE.Color, level: number): void {
  material.color.copy(base).multiplyScalar(Math.max(0, level));
}

const HDR_CLAMP_FLAG = "__hdrClamp";

/** 将实体表面输出亮度钳制在 Bloom 阈值以下，只让导光条/光环这类发光件产生辉光 */
export function clampSurfaceHdr(material: THREE.Material, max = 1.85): void {
  if (material.userData[HDR_CLAMP_FLAG]) return;
  if ((material as THREE.ShaderMaterial).isShaderMaterial || material.toneMapped === false) return;
  material.userData[HDR_CLAMP_FLAG] = true;
  const previousCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previousCompile.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `#include <dithering_fragment>\n  gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(${max.toFixed(3)}));`,
    );
  };
  const previousKey = material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey = () => `${previousKey()}|hdrclamp${max}`;
  material.needsUpdate = true;
}
