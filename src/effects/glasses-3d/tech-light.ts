import * as THREE from "three";

export const GLOW_BLUE = new THREE.Color("#38bdf8");
export const GLOW_WHITE = new THREE.Color("#e0f2fe");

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
  float flash = exp(-pow((s - head + 0.05) * 14.0, 2.0)) * booting;
  float wave = fract(s * 0.72 - uTime * 0.22 + uPhase);
  float pulse = exp(-pow((wave - 0.22) * 5.2, 2.0)) + 0.45 * exp(-pow((wave - 0.72) * 6.5, 2.0));
  float ends = smoothstep(0.0, 0.045, u) * (1.0 - smoothstep(0.955, 1.0, u));
  vec3 N = normalize(vNormalV);
  vec3 V = normalize(-vViewPos);
  float core = 0.78 + 0.22 * abs(dot(N, V));
  vec3 col = mix(uColorA, uColorB, clamp(0.28 + 0.68 * pulse + flash * 0.6, 0.0, 1.0));
  float energy = uIntensity * core * (0.78 + 0.66 * pulse) * reveal + flash * 1.75;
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

export type CadEdgeUniforms = {
  uScanCenter: { value: THREE.Vector3 };
  uScanRight: { value: THREE.Vector3 };
  uPlaneOffset: { value: number };
  uScanActive: { value: number };
  uXray: { value: number };
  uIgnite: { value: number };
  uPulse: { value: number };
  uTime: { value: number };
};

const CAD_EDGE_VERTEX = /* glsl */ `
varying vec3 vWorldPos;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const CAD_EDGE_FRAGMENT = /* glsl */ `
uniform vec3 uScanCenter;
uniform vec3 uScanRight;
uniform float uPlaneOffset;
uniform float uScanActive;
uniform float uXray;
uniform float uIgnite;
uniform float uPulse;
uniform float uTime;
varying vec3 vWorldPos;
void main() {
  float proj = dot(vWorldPos - uScanCenter, uScanRight);
  float d = proj - uPlaneOffset;
  float ahead = smoothstep(-0.015, 0.025, d);
  float scanRipple = 0.82 + 0.18 * sin(vWorldPos.y * 28.0 - uTime * 3.4 + vWorldPos.x * 6.0);
  float holoAlpha = mix(0.26, 0.54, uScanActive) * scanRipple;
  float settledAlpha = mix(0.115 * (0.35 + 0.65 * uIgnite), 0.42, uXray) + uPulse * 0.24;
  float flare = uScanActive * exp(-(d * d) / (0.085 * 0.085));
  vec3 holoCol = vec3(0.22, 0.68, 1.0);
  vec3 settledCol = mix(vec3(0.38, 0.66, 0.98), vec3(0.58, 0.82, 1.0), uXray);
  vec3 col = mix(settledCol, holoCol, ahead) * mix(settledAlpha, holoAlpha, ahead);
  col += vec3(0.82, 0.94, 1.0) * flare * 2.35;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

/** 真实 CAD 特征棱线材质：激光扫过前呈全息蓝图线框，激光锋面高亮爆发，实体化后化作精密微光倒角线 */
export function createCadEdgeMaterial(): THREE.ShaderMaterial & { uniforms: CadEdgeUniforms } {
  const uniforms: CadEdgeUniforms = {
    uScanCenter: { value: new THREE.Vector3() },
    uScanRight: { value: new THREE.Vector3(1, 0, 0) },
    uPlaneOffset: { value: 40 },
    uScanActive: { value: 0 },
    uXray: { value: 0 },
    uIgnite: { value: 1 },
    uPulse: { value: 0 },
    uTime: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: CAD_EDGE_VERTEX,
    fragmentShader: CAD_EDGE_FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  material.userData.skipRevealClip = true;
  return material as THREE.ShaderMaterial & { uniforms: CadEdgeUniforms };
}

const HDR_CLAMP_FLAG = "__hdrClamp";

/** 将实体表面输出亮度钳制在 Bloom 阈值以下，只让导光条/光环这类发光件产生辉光 */
export function clampSurfaceHdr(material: THREE.Material, max = 1.02): void {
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
