import { useFrame, useThree } from "@react-three/fiber";
import type { RefObject } from "react";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { UI_COPY, type Locale } from "../../data/glasses-data";
import styles from "./silk-unveil.module.css";

export const INTRO_HOLD_SEC = 2.6;
const LIFT_SPEED = 0.48;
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
  float hang = 0.45 + 0.55 * (1.0 - uv.y);
  float sway = sin(uTime * 0.85 + uv.y * 2.4) * 0.45;
  float pleatWave = sin(x * 7.2 + sway + sin(x * 1.7 + uTime * 0.3) * 1.4);
  float pleat = sign(pleatWave) * pow(abs(pleatWave), 0.65) * 0.05;
  float fine = sin(x * 23.0 + uTime * 0.7) * 0.003;
  float wind = sin(x * 2.4 - uTime * 1.5 + y * 1.3) * 0.05 + sin(x * 4.6 + y * 3.1 - uTime * 2.2) * 0.016;
  float z = (pleat + fine) * hang + wind * (0.35 + 0.65 * (1.0 - uv.y));

  vec2 d = uv - uPointer;
  d.x *= uSize.x / uSize.y;
  z += exp(-dot(d, d) * 22.0) * 0.05;

  float peel = peelAt(uv);
  float arc = sin(peel * PI);
  z += arc * 0.55 + wind * arc * 4.0 + pleat * arc * 2.0;
  x += peel * peel * uSize.x * 0.55 + arc * 0.08;
  y += peel * peel * uSize.y * 1.15;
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
  vec3 base = vec3(0.010, 0.013, 0.027);

  vec3 keyDir = normalize(vec3(-0.45, 0.75, 0.55));
  float wrapDiffuse = max(dot(N, keyDir) * 0.7 + 0.3, 0.0);
  vec3 color = base * wrapDiffuse * 1.5;

  float verticalFade = 0.55 + 0.45 * smoothstep(0.0, 0.9, vUv.y);
  color += vec3(0.42, 0.5, 0.72) * satin(T, normalize(keyDir + V), 90.0, 10.0) * 0.055 * verticalFade;

  vec3 sweepPos = vec3((mix(-0.62, 0.62, uSweep) + (uPointer.x - 0.5) * 0.18) * uSize.x, 0.22, -1.25);
  vec3 toSweep = sweepPos - vViewPos;
  float falloff = 1.0 / (1.0 + dot(toSweep.xy, toSweep.xy) * 1.1);
  vec3 sweepH = normalize(normalize(toSweep) + V);
  color += vec3(0.78, 0.85, 1.0) * satin(T, sweepH, 110.0, 14.0) * falloff * 0.26 * verticalFade;

  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  color += vec3(0.14, 0.26, 0.85) * fresnel * 0.4;

  float pleatShade = smoothstep(-0.25, 0.35, dot(N, V) - 0.75);
  color *= 0.7 + 0.3 * pleatShade;

  float hem = (1.0 - smoothstep(0.0, 0.005, vUv.y)) + (1.0 - smoothstep(0.0, 0.0035, vUv.x));
  color += vec3(0.85, 0.8, 0.66) * min(hem, 1.0) * 0.45;

  color *= uLight;
  color = color / (1.0 + color * 1.6);
  color += (hash(gl_FragCoord.xy) - 0.5) * 0.006;

  float alpha = uOpacity * (1.0 - smoothstep(0.55, 0.98, vPeel)) * (1.0 - smoothstep(0.84, 1.0, uLift));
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
    if (!timeline.midwaySent && timeline.lift > 0.3) {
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

    const sweepRaw = (time - 0.15) / 2.5;
    const uniforms = material.uniforms;
    uniforms.uTime.value = time;
    uniforms.uLift.value = timeline.lift;
    uniforms.uSize.value.set(viewWidth * 1.4, viewHeight * 1.4);
    uniforms.uPointer.value.set(timeline.pointerU, timeline.pointerV);
    uniforms.uLight.value = easeOutCubic(time / 1.6);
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
      <span className={styles.eyebrow}>{copy.veilEyebrow}</span>
      <h1 className={`${styles.title} ${locale === "en" ? styles.titleEn : ""}`}>
        {glyphs.map((glyph, index) => (
          <span
            key={`${glyph}-${index}`}
            className={styles.glyph}
            style={{ animationDelay: `${0.5 + index * (locale === "zh" ? 0.07 : 0.12)}s` }}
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
