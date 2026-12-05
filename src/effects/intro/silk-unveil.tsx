import { useFrame, useThree } from "@react-three/fiber";
import type { RefObject } from "react";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { UI_COPY, type Locale } from "../../data/glasses-data";
import styles from "./silk-unveil.module.css";

export const INTRO_HOLD_SEC = 1.85;
const LIFT_SPEED = 0.72;
const VEIL_DISTANCE = 2.2;

const VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform float uLift;
uniform vec2 uSize;
uniform vec2 uPointer;
varying vec3 vViewPos;
varying vec3 vNormalV;
varying vec3 vTangentV;
varying vec2 vUv;
varying float vPeel;

const float PI = 3.14159265;

float peelAt(vec2 uv) {
  float delay = uv.x * 0.34 + uv.y * 0.3;
  return smoothstep(delay * 0.62, delay * 0.62 + 0.52, uLift);
}

vec3 drape(vec2 uv) {
  float x = (uv.x - 0.5) * uSize.x;
  float y = (uv.y - 0.5) * uSize.y;
  float diag = x * 2.6 - y * 1.75;
  float gust = sin(diag - uTime * 1.65) * 0.055 + sin(diag * 1.9 - uTime * 2.45 + y * 2.1) * 0.024;
  float drapeWave = sin(x * 4.2 + y * 1.4 - uTime * 0.95) * 0.032;
  float silkRipple = sin(x * 11.5 - y * 5.2 - uTime * 1.8) * 0.009;
  float z = gust + drapeWave * (0.4 + 0.6 * (1.0 - uv.y)) + silkRipple;

  vec2 d = uv - uPointer;
  d.x *= uSize.x / uSize.y;
  z += exp(-dot(d, d) * 18.0) * 0.065;

  float peel = peelAt(uv);
  float arc = sin(peel * PI);
  z += arc * 0.58 + gust * arc * 3.6;
  x += peel * peel * uSize.x * 0.62 + arc * 0.1;
  y += peel * peel * uSize.y * 1.18;
  return vec3(x, y, z);
}

void main() {
  vUv = uv;
  float e = 0.0025;
  vec3 p0 = drape(uv);
  vec3 px = drape(uv + vec2(e, 0.0));
  vec3 py = drape(uv + vec2(0.0, e));
  vec3 n = normalize(cross(px - p0, py - p0));
  vPeel = peelAt(uv);
  vec4 mv = modelViewMatrix * vec4(p0, 1.0);
  vViewPos = mv.xyz;
  vNormalV = normalize(normalMatrix * n);
  vTangentV = normalize(mat3(modelViewMatrix) * (px - p0));
  gl_Position = projectionMatrix * mv;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform float uLight;
uniform float uSweep;
uniform float uOpacity;
uniform float uLift;
uniform vec2 uSize;
uniform vec2 uPointer;
varying vec3 vViewPos;
varying vec3 vNormalV;
varying vec3 vTangentV;
varying vec2 vUv;
varying float vPeel;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float satin(vec3 T, vec3 H, float tight, float soft) {
  float th = dot(T, H);
  float s = sqrt(max(1.0 - th * th, 0.0));
  return pow(s, tight) + pow(s, soft) * 0.12;
}

void main() {
  vec3 N = normalize(vNormalV);
  if (!gl_FrontFacing) N = -N;
  vec3 T = normalize(vTangentV - N * dot(vTangentV, N));
  vec3 V = normalize(-vViewPos);
  vec3 base = vec3(0.006, 0.011, 0.026);

  vec3 keyDir = normalize(vec3(-0.45, 0.75, 0.55));
  float wrapDiffuse = max(dot(N, keyDir) * 0.7 + 0.3, 0.0);
  vec3 color = base * wrapDiffuse * 1.45;

  // OpenBear 风格深海钴蓝 → 冰青极光流光带
  vec2 centered = (vUv - 0.5) * vec2(uSize.x / max(uSize.y, 0.001), 1.0);
  float auroraBand = exp(-pow((centered.y * 1.55 + sin(centered.x * 2.1 - uSweep * 2.6) * 0.22), 2.0) * 7.5);
  color += vec3(0.04, 0.15, 0.44) * auroraBand * 0.24;

  vec3 sweepPos = vec3((mix(-0.58, 0.58, uSweep) + (uPointer.x - 0.5) * 0.2) * uSize.x, 0.18, -1.25);
  vec3 toSweep = sweepPos - vViewPos;
  float falloff = 1.0 / (1.0 + dot(toSweep.xy, toSweep.xy) * 1.55);
  vec3 sweepH = normalize(normalize(toSweep) + V);
  color += vec3(0.26, 0.64, 1.0) * satin(T, sweepH, 95.0, 14.0) * falloff * 0.17;

  // 声纳波纹微脉冲（呼应“看不见的世界，听得见”，隐约映出幕后全息眼镜轮廓）
  float r = length(centered);
  float sonar = exp(-pow((r - fract(uSweep * 0.85) * 0.92) * 28.0, 2.0)) * (1.0 - smoothstep(0.32, 0.92, r));
  color += vec3(0.22, 0.66, 1.0) * sonar * 0.15;

  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  color += vec3(0.12, 0.42, 0.92) * fresnel * 0.3;

  float edgeGlow = (1.0 - smoothstep(0.0, 0.008, vUv.y)) + (1.0 - smoothstep(0.0, 0.006, vUv.x));
  color += vec3(0.42, 0.78, 1.0) * min(edgeGlow, 1.0) * 0.48;

  color *= uLight;
  color = min(color / (1.0 + color * 1.35), vec3(0.95));
  color += (hash(gl_FragCoord.xy) - 0.5) * 0.006;

  // 中央微透薄纱窗口：让底层旋转的冰蓝全息 CAD 眼镜线框隐约透出，彻底告别死黑幕布
  float sheerWindow = mix(0.8, 0.965, smoothstep(0.14, 0.7, r));
  float alpha = uOpacity * sheerWindow * (1.0 - smoothstep(0.5, 0.96, vPeel)) * (1.0 - smoothstep(0.82, 1.0, uLift));
  gl_FragColor = vec4(max(color, 0.0), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

type PointerRef = RefObject<{ x: number; y: number }>;

type SilkVeilProps = {
  lifting: boolean;
  fadeIn: boolean;
  pointer: PointerRef;
  onAutoLift: () => void;
  onMidway: () => void;
  onDone: () => void;
};

function easeOutCubic(value: number): number {
  const clamped = THREE.MathUtils.clamp(value, 0, 1);
  return 1 - Math.pow(1 - clamped, 3);
}

/** 锁定在镜头前的真丝暗幕：先被扫光点亮、随风起伏，再从左下角被长风掀起飞离画面 */
export function SilkVeil({ lifting, fadeIn, pointer, onAutoLift, onMidway, onDone }: SilkVeilProps) {
  const { camera, size } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const timelineRef = useRef({
    elapsed: 0,
    frames: 0,
    lift: 0,
    autoSent: false,
    midwaySent: false,
    doneSent: false,
    pointerU: 0.5,
    pointerV: 0.5,
  });

  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1, 240, 160), []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uLift: { value: 0 },
          uSize: { value: new THREE.Vector2(1, 1) },
          uPointer: { value: new THREE.Vector2(0.5, 0.5) },
          uLight: { value: 0 },
          uSweep: { value: 0 },
          uOpacity: { value: fadeIn ? 0 : 1 },
        },
      }),
    [fadeIn],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    const timeline = timelineRef.current;
    const dt = Math.min(delta, 1 / 20);
    timeline.frames += 1;
    if (timeline.frames > 2) timeline.elapsed += dt;
    const time = timeline.elapsed;

    if (!timeline.autoSent && time >= INTRO_HOLD_SEC) {
      timeline.autoSent = true;
      onAutoLift();
    }
    if (lifting) timeline.lift = Math.min(1, timeline.lift + dt * LIFT_SPEED);
    if (!timeline.midwaySent && timeline.lift > 0.12) {
      timeline.midwaySent = true;
      onMidway();
    }
    if (!timeline.doneSent && timeline.lift >= 1) {
      timeline.doneSent = true;
      onDone();
    }

    const perspective = camera as THREE.PerspectiveCamera;
    const viewHeight = 2 * VEIL_DISTANCE * Math.tan(THREE.MathUtils.degToRad(perspective.fov / 2));
    const viewWidth = viewHeight * (size.width / Math.max(1, size.height));
    if (groupRef.current) {
      groupRef.current.position.copy(camera.position);
      groupRef.current.quaternion.copy(camera.quaternion);
    }

    const pointerNow = pointer.current;
    timeline.pointerU += ((pointerNow.x + 1) / 2 - timeline.pointerU) * Math.min(1, dt * 4);
    timeline.pointerV += ((pointerNow.y + 1) / 2 - timeline.pointerV) * Math.min(1, dt * 4);

    const sweepRaw = (time - 0.08) / 1.75;
    const uniforms = material.uniforms;
    uniforms.uTime.value = time;
    uniforms.uLift.value = timeline.lift;
    uniforms.uSize.value.set(viewWidth * 1.4, viewHeight * 1.4);
    uniforms.uPointer.value.set(timeline.pointerU, timeline.pointerV);
    uniforms.uLight.value = easeOutCubic(time / 0.95);
    uniforms.uSweep.value = sweepRaw < 1 ? THREE.MathUtils.smoothstep(sweepRaw, 0, 1) : sweepRaw;
    if (fadeIn) uniforms.uOpacity.value = easeOutCubic(time / 0.5);
  });

  return (
    <group ref={groupRef} renderOrder={100}>
      <mesh
        geometry={geometry}
        material={material}
        position={[0, 0, -VEIL_DISTANCE]}
        frustumCulled={false}
        renderOrder={30}
      />
    </group>
  );
}

type IntroOverlayProps = {
  locale: Locale;
  hidden: boolean;
  onSkip: () => void;
};

export function IntroOverlay({ locale, hidden, onSkip }: IntroOverlayProps) {
  const copy = UI_COPY[locale];
  const glyphs = locale === "zh" ? Array.from(copy.veilTitle) : copy.veilTitle.split(" ");

  return (
    <div
      className={`${styles.overlay} ${hidden ? styles.overlayHidden : ""}`}
      onClick={onSkip}
      role="button"
      tabIndex={0}
      aria-label={copy.introHint}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onSkip();
      }}
    >
      <span className={styles.telemetryPill}>
        <span className={styles.telemetryDot} aria-hidden="true" />
        <span>OMIGLASS CAD · SPATIAL ACOUSTIC AI</span>
      </span>
      <span className={styles.eyebrow}>{copy.veilEyebrow}</span>
      <h1 className={`${styles.title} ${locale === "en" ? styles.titleEn : ""}`}>
        {glyphs.map((glyph, index) => (
          <span
            key={`${glyph}-${index}`}
            className={styles.glyph}
            style={{ animationDelay: `${0.18 + index * (locale === "zh" ? 0.045 : 0.08)}s` }}
          >
            {glyph}
          </span>
        ))}
      </h1>
      <span className={styles.divider} aria-hidden="true" />
      <p className={styles.sub}>{copy.veilSub}</p>

      <div className={styles.hint}>
        <span className={styles.hintTrack}>
          <span className={styles.hintFill} style={{ animationDuration: `${INTRO_HOLD_SEC}s` }} />
        </span>
        <span>{copy.introHint}</span>
      </div>
    </div>
  );
}
