import { useFrame, useThree } from "@react-three/fiber";
import type { RefObject } from "react";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const SWEEP_SEC = 1.9;
const SWEEP_HALF_SPAN = 2.7;
const HIDDEN_OFFSET = -40;
const SHOWN_OFFSET = 40;
const SPARK_COUNT = 220;

const SHEET_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SHEET_FRAGMENT = /* glsl */ `
uniform float uIntensity;
uniform float uTime;
varying vec2 vUv;
void main() {
  float x = (vUv.x - 0.5) * 2.0;
  float y = abs(vUv.y - 0.5) * 2.0;
  float flicker = 0.92 + 0.08 * sin(uTime * 61.0 + vUv.y * 40.0);
  float core = exp(-x * x * 2600.0) * 3.2 * flicker;
  float halo = exp(-x * x * 90.0) * 0.32 + exp(-abs(x) * 7.0) * 0.07;
  float trail = x < 0.0 ? exp(x * 5.0) * 0.06 : 0.0;
  float vfade = pow(1.0 - smoothstep(0.0, 1.0, y), 1.6);
  vec3 color = vec3(0.82, 0.91, 1.0) * core + vec3(0.32, 0.52, 1.0) * (halo + trail);
  gl_FragColor = vec4(color * vfade * uIntensity, 1.0);
}
`;

const SPARK_VERTEX = /* glsl */ `
attribute vec3 aSeed;
uniform vec3 uCenter;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
uniform float uOffset;
uniform float uTime;
uniform float uPixelRatio;
varying float vAlpha;
void main() {
  float lag = fract(aSeed.y + uTime * (0.35 + aSeed.z * 0.4));
  vec3 p = uCenter
    + uRight * (uOffset - lag * 0.75)
    + uUp * (aSeed.x * 0.95 + lag * lag * 0.35 * (aSeed.z - 0.3))
    + uForward * ((aSeed.z - 0.5) * 0.9);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vAlpha = pow(1.0 - lag, 2.2) * (1.0 - smoothstep(0.55, 1.0, abs(aSeed.x)));
  gl_PointSize = (2.0 + aSeed.z * 3.5) * uPixelRatio * (3.2 / -mv.z) * (1.0 - lag * 0.6);
  gl_Position = projectionMatrix * mv;
}
`;

const SPARK_FRAGMENT = /* glsl */ `
uniform float uIntensity;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c) * 4.0;
  float a = exp(-d * 3.5) * vAlpha * uIntensity;
  gl_FragColor = vec4(vec3(0.78, 0.88, 1.0) * 2.4 * a, 1.0);
}
`;

type RevealSweepProps = {
  active: boolean;
  delayHide: boolean;
  target: RefObject<THREE.Group | null>;
  igniteRef: { current: number };
  bloomBoostRef: { current: number };
};

function easeInOutCubic(value: number): number {
  const v = THREE.MathUtils.clamp(value, 0, 1);
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
}

/**
 * 揭幕后的“光刃成像”：一道竖向冷白光刃沿屏幕横扫，眼镜在光刃身后逐层成像，
 * 掠过的切面被同步点亮，随后机身光带依次点火、泛光微微膨胀。
 */
export function RevealSweep({ active, delayHide, target, igniteRef, bloomBoostRef }: RevealSweepProps) {
  const { camera, gl } = useThree();
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), HIDDEN_OFFSET), []);
  const sheetRef = useRef<THREE.Mesh>(null);
  const sparksRef = useRef<THREE.Points>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const stateRef = useRef({ elapsed: 0, mounted: 0, finished: false, clipped: new WeakSet<THREE.Material>() });
  const vectors = useMemo(
    () => ({
      center: new THREE.Vector3(),
      right: new THREE.Vector3(),
      up: new THREE.Vector3(),
      forward: new THREE.Vector3(),
      sheetPos: new THREE.Vector3(),
    }),
    [],
  );

  const sheetMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SHEET_VERTEX,
        fragmentShader: SHEET_FRAGMENT,
        uniforms: { uIntensity: { value: 0 }, uTime: { value: 0 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  const sparkGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const seeds = new Float32Array(SPARK_COUNT * 3);
    for (let i = 0; i < SPARK_COUNT; i += 1) {
      seeds[i * 3] = (Math.random() * 2 - 1) * Math.random();
      seeds[i * 3 + 1] = Math.random();
      seeds[i * 3 + 2] = Math.random();
    }
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SPARK_COUNT * 3), 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 3));
    return geometry;
  }, []);

  const sparkMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SPARK_VERTEX,
        fragmentShader: SPARK_FRAGMENT,
        uniforms: {
          uCenter: { value: new THREE.Vector3() },
          uRight: { value: new THREE.Vector3(1, 0, 0) },
          uUp: { value: new THREE.Vector3(0, 1, 0) },
          uForward: { value: new THREE.Vector3(0, 0, -1) },
          uOffset: { value: 0 },
          uTime: { value: 0 },
          uIntensity: { value: 0 },
          uPixelRatio: { value: 1 },
        },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  useEffect(() => {
    gl.localClippingEnabled = true;
    igniteRef.current = 0;
    bloomBoostRef.current = 0;
    return () => {
      sheetMaterial.dispose();
      sparkMaterial.dispose();
      sparkGeometry.dispose();
    };
  }, [gl, igniteRef, bloomBoostRef, sheetMaterial, sparkMaterial, sparkGeometry]);

  useFrame((state, delta) => {
    const s = stateRef.current;
    const dt = Math.min(delta, 1 / 20);
    s.mounted += dt;

    target.current?.traverse((object) => {
      const material = (object as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!material) return;
      const list = Array.isArray(material) ? material : [material];
      for (const mat of list) {
        if (s.clipped.has(mat)) continue;
        mat.clippingPlanes = [plane];
        mat.needsUpdate = true;
        s.clipped.add(mat);
      }
    });

    camera.getWorldDirection(vectors.forward);
    vectors.right.crossVectors(vectors.forward, camera.up).normalize();
    vectors.up.crossVectors(vectors.right, vectors.forward).normalize();
    if (target.current) target.current.getWorldPosition(vectors.center);

    if (active && !s.finished) s.elapsed += dt;
    const progress = s.elapsed / SWEEP_SEC;
    const offset = THREE.MathUtils.lerp(-SWEEP_HALF_SPAN, SWEEP_HALF_SPAN, easeInOutCubic(progress));

    let planeOffset: number;
    if (s.finished) planeOffset = SHOWN_OFFSET;
    else if (!active) planeOffset = delayHide && s.mounted < 0.6 ? SHOWN_OFFSET : HIDDEN_OFFSET;
    else planeOffset = progress >= 1 ? SHOWN_OFFSET : offset;
    plane.normal.copy(vectors.right).negate();
    plane.constant = vectors.right.dot(vectors.center) + planeOffset;

    const sweeping = active && progress > 0 && progress < 1.15;
    const intensity = sweeping
      ? THREE.MathUtils.smoothstep(progress, 0, 0.12) * (1 - THREE.MathUtils.smoothstep(progress, 0.88, 1.12))
      : 0;

    vectors.sheetPos.copy(vectors.center).addScaledVector(vectors.right, offset);
    const sheet = sheetRef.current;
    if (sheet) {
      sheet.visible = intensity > 0.001;
      sheet.position.copy(vectors.sheetPos);
      sheet.quaternion.copy(camera.quaternion);
    }
    sheetMaterial.uniforms.uIntensity.value = intensity;
    sheetMaterial.uniforms.uTime.value = state.clock.elapsedTime;

    const sparks = sparksRef.current;
    if (sparks) sparks.visible = intensity > 0.001;
    const su = sparkMaterial.uniforms;
    su.uCenter.value.copy(vectors.center);
    su.uRight.value.copy(vectors.right);
    su.uUp.value.copy(vectors.up);
    su.uForward.value.copy(vectors.forward);
    su.uOffset.value = offset;
    su.uTime.value = state.clock.elapsedTime;
    su.uIntensity.value = intensity;
    su.uPixelRatio.value = gl.getPixelRatio();

    const light = lightRef.current;
    if (light) {
      light.position.copy(vectors.sheetPos).addScaledVector(vectors.forward, -1.1).addScaledVector(vectors.up, 0.35);
      light.intensity = intensity * 22;
    }

    const igniteT = (s.elapsed - SWEEP_SEC * 0.62) / 1.5;
    igniteRef.current = active ? THREE.MathUtils.clamp(igniteT, 0, 1) : 0;
    const swell = (s.elapsed - SWEEP_SEC * 0.8) / 1.6;
    bloomBoostRef.current = active && swell > 0 && swell < 1 ? Math.sin(Math.PI * swell) : 0;

    if (active && !s.finished && igniteT >= 1 && swell >= 1) s.finished = true;
  });

  return (
    <>
      <mesh ref={sheetRef} material={sheetMaterial} frustumCulled={false} renderOrder={60} visible={false}>
        <planeGeometry args={[1.2, 1.9]} />
      </mesh>
      <points ref={sparksRef} geometry={sparkGeometry} material={sparkMaterial} frustumCulled={false} renderOrder={61} />
      <pointLight ref={lightRef} intensity={0} distance={6} decay={2} color="#e8f1ff" />
    </>
  );
}
