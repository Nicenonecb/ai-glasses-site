import type { ThreeEvent } from "@react-three/fiber";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  createBatteryTexture,
  createLensHudTexture,
  createPcbTexture,
} from "./studio-env";
import {
  GLOW_BLUE,
  GLOW_WHITE,
  clampSurfaceHdr,
  createGlowMaterial,
  createLightStripMaterial,
  setGlow,
} from "./tech-light";
import {
  CAMERA_ANCHOR,
  LENS_CENTER,
  LENS_PLANE_Z,
  SENSOR_ANCHOR,
  createBrowCurve,
  createLensGeometry,
  createTempleStripCurve,
} from "./tech-omi-anchors";
import { OMIGLASS_EXPLODE_OFFSETS, OmiGlassFrame, type OmiGlassFrameState } from "./omiglass-frame";

export const MODEL_ROOT_OFFSET: readonly [number, number, number] = [0, 0.02, 0.42];

export type ModuleExplodeRigItem = {
  base: readonly [number, number, number];
  delta: readonly [number, number, number];
  pinOffset: readonly [number, number, number];
  accent: string;
};

export const MODULE_EXPLODE_RIG: Record<string, ModuleExplodeRigItem> = {
  camera: {
    base: [-1.29, 0.362, 0.72],
    delta: [-0.28, 0.24, 0.82],
    pinOffset: [0.02, 0.22, 0.1],
    accent: "#9ec5ff",
  },
  mcu: {
    base: [-1.33, 0.19, 0.32],
    delta: [-0.58, -0.32, 0.24],
    pinOffset: [-0.06, -0.22, 0.05],
    accent: "#b4c6ff",
  },
  imu: {
    base: [-1.43, 0.19, -0.38],
    delta: [-0.5, 0.42, 0.04],
    pinOffset: [0.06, 0.22, 0.04],
    accent: "#8fd3ff",
  },
  amp: {
    base: [-1.47, 0.18, -0.86],
    delta: [-0.52, -0.3, -0.22],
    pinOffset: [-0.02, -0.22, -0.04],
    accent: "#a5c8ff",
  },
  battery: {
    base: [1.432, 0.18, -0.58],
    delta: [0.58, 0.36, -0.08],
    pinOffset: [0.0, 0.23, 0.0],
    accent: "#dce6f7",
  },
};

type GlassesModel3DProps = {
  explode: number;
  xray?: boolean;
  pulseEnergy: number;
  pointer?: { x: number; y: number };
  highlightedModule?: string | null;
  autoFloat?: boolean;
  scale?: number;
  onSelectModule?: (id: string) => void;
  onToggleFrameClick?: () => void;
  ignite?: number;
  igniteRef?: { current: number };
};

const SOLID_OBSIDIAN_COLOR = new THREE.Color("#181e2a");
const SOLID_GRAPHITE_COLOR = new THREE.Color("#262d3c");
const XRAY_QUARTZ_COLOR = new THREE.Color("#5674a6");
const SOLID_EMISSIVE = new THREE.Color("#03050a");
const XRAY_EMISSIVE = new THREE.Color("#13274c");

export function GlassesModel3D({
  explode,
  xray = false,
  pulseEnergy,
  pointer = { x: 0, y: 0 },
  highlightedModule = null,
  autoFloat = false,
  scale = 1,
  onSelectModule,
  onToggleFrameClick,
  ignite = 1,
  igniteRef,
}: GlassesModel3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const internalsGroupRef = useRef<THREE.Group>(null);
  const smoothExplodeRef = useRef(explode);
  const smoothXrayRef = useRef(xray ? 1 : 0);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);

  const camLensMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const frameStateRef = useRef<OmiGlassFrameState>({ explode: 0, xray: 0 });
  const frontAttachRef = useRef<THREE.Group>(null);
  const legRightAttachRef = useRef<THREE.Group>(null);
  const legLeftAttachRef = useRef<THREE.Group>(null);
  const lensAttachRef = useRef<THREE.Group>(null);

  /** 真实镜架材质：哑光丝缎黑曜石机身 + 微喷砂石墨钛外盖板，透视态平滑化作烟熏蓝水晶 */
  const frameMats = useMemo(() => {
    const body = new THREE.MeshPhysicalMaterial({
      color: "#181e2a",
      emissive: "#03050a",
      emissiveIntensity: 0.05,
      metalness: 0.24,
      roughness: 0.48,
      clearcoat: 0.14,
      clearcoatRoughness: 0.44,
      specularIntensity: 0.42,
      envMapIntensity: 0.72,
      side: THREE.DoubleSide,
    });
    const accent = new THREE.MeshPhysicalMaterial({
      color: "#262d3c",
      emissive: "#03050a",
      emissiveIntensity: 0.04,
      metalness: 0.52,
      roughness: 0.5,
      clearcoat: 0.08,
      clearcoatRoughness: 0.48,
      specularIntensity: 0.4,
      envMapIntensity: 0.74,
      side: THREE.DoubleSide,
    });
    clampSurfaceHdr(body, 0.92);
    clampSurfaceHdr(accent, 0.92);
    return { body, accent };
  }, []);

  const lightMats = useMemo(
    () => ({
      brow: createLightStripMaterial({ mode: "center", intensity: 0.62 }),
      templeRight: createLightStripMaterial({ mode: "linear", intensity: 0.56, phase: 0 }),
      templeLeft: createLightStripMaterial({ mode: "linear", intensity: 0.56, phase: 0.5 }),
      camRing: createGlowMaterial(),
      statusDot: createGlowMaterial(),
    }),
    [],
  );

  const modGroupRefs = useRef<Record<string, THREE.Group | null>>({});
  const leaderLines = useMemo(() => {
    const map: Record<string, THREE.Line> = {};
    for (const [id, rig] of Object.entries(MODULE_EXPLODE_RIG)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
      const m = new THREE.LineBasicMaterial({
        color: rig.accent,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      map[id] = new THREE.Line(g, m);
    }
    return map;
  }, []);

  const scanConeRef = useRef<THREE.Group>(null);
  const acousticWaveRef = useRef<THREE.Group>(null);
  const hudPlaneRef = useRef<THREE.Mesh>(null);

  const geometries = useMemo(() => {
    // 右镜腿内部沉金柔性排线与跨眉梁供电线
    const rightBusCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.29, 0.33, 0.7),
      new THREE.Vector3(-1.34, 0.28, 0.5),
      new THREE.Vector3(-1.37, 0.27, 0.05),
      new THREE.Vector3(-1.43, 0.27, -0.6),
      new THREE.Vector3(-1.48, 0.25, -1.2),
      new THREE.Vector3(-1.45, -0.05, -1.55),
    ]);
    const rightBusTube = new THREE.TubeGeometry(rightBusCurve, 48, 0.009, 8, false);

    const browPowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.4, 0.27, -0.3),
      new THREE.Vector3(1.33, 0.3, 0.3),
      new THREE.Vector3(1.15, 0.42, 0.68),
      new THREE.Vector3(0, 0.36, 0.7),
      new THREE.Vector3(-1.15, 0.42, 0.68),
      new THREE.Vector3(-1.33, 0.3, 0.3),
    ]);
    const browPowerTube = new THREE.TubeGeometry(browPowerCurve, 52, 0.0065, 6, false);

    const browLight = new THREE.TubeGeometry(createBrowCurve(0.0023), 220, 0.0023, 10, false);
    const browGroove = new THREE.TubeGeometry(createBrowCurve(-0.0018), 220, 0.0066, 10, false);
    const rightTempleLight = new THREE.TubeGeometry(createTempleStripCurve(-1, 0.0012), 120, 0.0021, 8, false);
    const leftTempleLight = new THREE.TubeGeometry(createTempleStripCurve(1, 0.0012), 120, 0.0021, 8, false);
    const rightTempleGroove = new THREE.TubeGeometry(createTempleStripCurve(-1, -0.0026), 120, 0.006, 8, false);
    const leftTempleGroove = new THREE.TubeGeometry(createTempleStripCurve(1, -0.0026), 120, 0.006, 8, false);

    return {
      rightLens: createLensGeometry(-1),
      leftLens: createLensGeometry(1),
      rightBusTube,
      browPowerTube,
      browLight,
      browGroove,
      rightTempleLight,
      leftTempleLight,
      rightTempleGroove,
      leftTempleGroove,
    };
  }, []);

  const textures = useMemo(() => {
    const mcu = createPcbTexture("ESP32-S3", "LX7 · 240MHz", 7);
    const imu = createPcbTexture("ICM-42688", "6-AXIS MEMS", 6);
    const amp = createPcbTexture("MAX98357A", "I2S CLASS-D", 5);
    const battery = createBatteryTexture();
    const hud = createLensHudTexture();
    return { mcu, imu, amp, battery, hud };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(textures).forEach((t) => t.dispose());
      Object.values(lightMats).forEach((m) => m.dispose());
      Object.values(frameMats).forEach((m) => m.dispose());
      Object.values(leaderLines).forEach((l) => {
        l.geometry.dispose();
        (l.material as THREE.Material).dispose();
      });
    };
  }, [frameMats, geometries, leaderLines, lightMats, textures]);

  // 实体表面统一钳制 HDR 亮度（< Bloom 阈值），杜绝镜圈 / 镜片高光糊成白色光晕
  useEffect(() => {
    rootRef.current?.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material) => clampSurfaceHdr(material));
    });
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(1, delta * 6.5);
    smoothExplodeRef.current += (explode - smoothExplodeRef.current) * dt;
    const e = smoothExplodeRef.current;

    const wantXray = xray || e > 0.06 ? 1 : 0;
    smoothXrayRef.current += (wantXray - smoothXrayRef.current) * Math.min(1, delta * 6);
    const xr = smoothXrayRef.current;

    // 丝滑插值外壳材质：整机态为纯正钢琴黑曜石高光镜框，拆解/透视态平滑化作深邃烟熏蓝水晶
    const updateShellMaterial = (
      mat: THREE.MeshPhysicalMaterial,
      solidColor: THREE.Color,
      solidMetalness: number,
      solidRoughness: number,
      solidClearcoat: number,
      solidEnvIntensity: number,
    ) => {
      mat.color.lerpColors(solidColor, XRAY_QUARTZ_COLOR, xr);
      mat.emissive.lerpColors(SOLID_EMISSIVE, XRAY_EMISSIVE, xr);
      mat.emissiveIntensity = THREE.MathUtils.lerp(0.05, 0.22, xr);
      mat.metalness = THREE.MathUtils.lerp(solidMetalness, 0.16, xr);
      mat.roughness = THREE.MathUtils.lerp(solidRoughness, 0.24, xr);
      mat.clearcoat = THREE.MathUtils.lerp(solidClearcoat, 0.25, xr);
      mat.envMapIntensity = THREE.MathUtils.lerp(solidEnvIntensity, 0.78, xr);
      mat.opacity = THREE.MathUtils.lerp(1, 0.26, xr);
      const isTrans = xr > 0.02;
      if (mat.transparent !== isTrans || mat.depthWrite !== !isTrans) {
        mat.transparent = isTrans;
        mat.depthWrite = !isTrans;
        mat.needsUpdate = true;
      }
    };

    updateShellMaterial(frameMats.body, SOLID_OBSIDIAN_COLOR, 0.24, 0.48, 0.14, 0.72);
    updateShellMaterial(frameMats.accent, SOLID_GRAPHITE_COLOR, 0.52, 0.5, 0.08, 0.74);

    // 真实结构件拆解位移：前框 / 双镜腿上的导光条、镜头、镜片随所属零件同步平移
    frameStateRef.current.explode = e;
    frameStateRef.current.xray = xr;
    const attach = (group: THREE.Group | null, offset: readonly [number, number, number]) => {
      group?.position.set(offset[0] * e, offset[1] * e, offset[2] * e);
    };
    attach(frontAttachRef.current, OMIGLASS_EXPLODE_OFFSETS.front);
    attach(lensAttachRef.current, OMIGLASS_EXPLODE_OFFSETS.front);
    attach(legRightAttachRef.current, OMIGLASS_EXPLODE_OFFSETS.legR);
    attach(legLeftAttachRef.current, OMIGLASS_EXPLODE_OFFSETS.legL);

    // 整机纯黑态下完全隐藏内部元件，杜绝任何穿模伪影；一旦透视或拆解立即丝滑浮现
    if (internalsGroupRef.current) {
      internalsGroupRef.current.visible = xr > 0.03 || e > 0.015;
    }

    // 开机点亮时序：眉梁导光条由中心向两端点亮 → 镜腿导光槽前后流光 → 镜头呼吸光环
    const ig = THREE.MathUtils.clamp(igniteRef ? igniteRef.current : ignite, 0, 1);
    const browIg = THREE.MathUtils.clamp(ig / 0.55, 0, 1);
    const templeIg = THREE.MathUtils.clamp((ig - 0.3) / 0.5, 0, 1);
    const camIg = THREE.MathUtils.smoothstep(ig, 0.62, 1);
    const lightDim = THREE.MathUtils.lerp(1, 0.6, xr);
    const strips = [
      [lightMats.brow, browIg],
      [lightMats.templeRight, templeIg],
      [lightMats.templeLeft, templeIg],
    ] as const;
    for (const [mat, level] of strips) {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uIgnite.value = level;
      mat.uniforms.uDim.value = lightDim;
    }
    const breath = 0.5 + 0.5 * Math.sin(t * 1.6);
    setGlow(lightMats.camRing, GLOW_BLUE, camIg * (0.62 + 0.24 * breath + pulseEnergy * 0.45) * lightDim);
    setGlow(
      lightMats.statusDot,
      GLOW_WHITE,
      camIg * (0.48 + 0.26 * (0.5 + 0.5 * Math.sin(t * 0.9))) * lightDim,
    );
    if (camLensMatRef.current) {
      camLensMatRef.current.emissiveIntensity = (0.08 + pulseEnergy * 0.32) * (0.3 + 0.7 * camIg);
    }

    if (rootRef.current) {
      const floatY = Math.sin(t * 1.15) * (autoFloat ? 0.036 : 0.016);
      const targetRotY = pointer.x * (autoFloat ? 0.12 : 0.045);
      const targetRotX = -pointer.y * (autoFloat ? 0.07 : 0.03);

      rootRef.current.position.set(
        MODEL_ROOT_OFFSET[0],
        MODEL_ROOT_OFFSET[1] + floatY,
        MODEL_ROOT_OFFSET[2],
      );
      rootRef.current.rotation.y += (targetRotY - rootRef.current.rotation.y) * Math.min(1, delta * 4);
      rootRef.current.rotation.x += (targetRotX - rootRef.current.rotation.x) * Math.min(1, delta * 4);
    }

    for (const [id, rig] of Object.entries(MODULE_EXPLODE_RIG)) {
      const grp = modGroupRefs.current[id];
      const isFocused = highlightedModule === id;
      const focusLift = isFocused && e > 0.12 ? 0.055 : 0;
      const curX = rig.base[0] + rig.delta[0] * (e + focusLift);
      const curY = rig.base[1] + rig.delta[1] * (e + focusLift);
      const curZ = rig.base[2] + rig.delta[2] * (e + focusLift);

      if (grp) {
        grp.position.set(curX, curY, curZ);
        const targetScale = isFocused && e > 0.1 ? 1.08 : e < 0.08 ? 0.82 : 1;
        const nextScale = grp.scale.x + (targetScale - grp.scale.x) * Math.min(1, delta * 8);
        grp.scale.setScalar(nextScale);
      }

      const line = leaderLines[id];
      if (line) {
        const attr = line.geometry.attributes.position as THREE.BufferAttribute;
        attr.setXYZ(0, rig.base[0], rig.base[1], rig.base[2]);
        attr.setXYZ(1, curX, curY, curZ);
        attr.needsUpdate = true;
        const mat = line.material as THREE.LineBasicMaterial;
        mat.opacity = e > 0.08 ? Math.min(0.78, e * (isFocused ? 0.9 : 0.42)) : 0;
      }
    }

    if (scanConeRef.current) {
      const showPulseRings = pulseEnergy > 0.42;
      scanConeRef.current.visible = showPulseRings;
      const p = Math.max(0, (pulseEnergy - 0.42) / 0.58) * 0.55;
      scanConeRef.current.scale.setScalar(0.94 + Math.sin(t * 4.2) * 0.04);
      scanConeRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
          child.material.opacity = (child.userData.baseOpacity ?? 0.12) * p;
        }
      });
    }

    if (acousticWaveRef.current) {
      const activeAudio = pulseEnergy > 0.02 || (highlightedModule === "amp" && e > 0.15);
      acousticWaveRef.current.visible = activeAudio;
      if (activeAudio) {
        const energy = Math.max(highlightedModule === "amp" ? 0.42 : 0, pulseEnergy);
        acousticWaveRef.current.children.forEach((ring, idx) => {
          const phase = (t * 1.4 + idx * 0.33) % 1;
          ring.scale.setScalar(0.55 + phase * 1.1);
          ring.position.x = phase * 0.32;
          if (ring instanceof THREE.Mesh && ring.material instanceof THREE.MeshBasicMaterial) {
            ring.material.opacity = (1 - phase) * 0.38 * energy;
          }
        });
      }
    }

    if (hudPlaneRef.current && hudPlaneRef.current.material instanceof THREE.MeshBasicMaterial) {
      hudPlaneRef.current.material.opacity =
        (0.2 + pulseEnergy * 0.4 + Math.sin(t * 2.1) * 0.03) * camIg;
    }
  });

  const handleFramePointerDown = (ev: ThreeEvent<PointerEvent>) => {
    pointerDownPosRef.current = { x: ev.clientX, y: ev.clientY };
  };

  const handleFrameClick = (ev: ThreeEvent<MouseEvent>) => {
    const down = pointerDownPosRef.current;
    if (down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 6) {
      return;
    }
    ev.stopPropagation();
    onToggleFrameClick?.();
  };

  const handleModuleClick = (id: string) => (ev: ThreeEvent<MouseEvent>) => {
    const down = pointerDownPosRef.current;
    if (down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 6) {
      return;
    }
    ev.stopPropagation();
    if (smoothExplodeRef.current < 0.15) {
      onToggleFrameClick?.();
    }
    onSelectModule?.(id);
  };

  return (
    <group ref={rootRef} scale={scale} onPointerDown={handleFramePointerDown}>
      {/* ==================== 1. 真实 omiGlass 镜架（黑曜石枪灰机身 + 石墨钛外盖板）与随件发光细节 ==================== */}
      <group onClick={handleFrameClick}>
        <OmiGlassFrame
          stateRef={frameStateRef}
          bodyMaterial={frameMats.body}
          accentMaterial={frameMats.accent}
        />

        <group ref={frontAttachRef}>
          {/* 眉梁内嵌导光条：暗色凹槽 + 极细冷白流光 */}
          <mesh geometry={geometries.browGroove} renderOrder={7}>
            <meshStandardMaterial color="#04060b" metalness={0.7} roughness={0.38} envMapIntensity={0.8} />
          </mesh>
          <mesh geometry={geometries.browLight} material={lightMats.brow} renderOrder={9} />

          {/* 右前桩头：OV2640 同心多环镜头窗（枪灰外圈 + 呼吸光环 + 抛光切边 + 蓝宝石镜面） */}
          <group position={CAMERA_ANCHOR} scale={0.78}>
            <mesh renderOrder={7}>
              <ringGeometry args={[0.0505, 0.06, 48]} />
              <meshStandardMaterial color="#262c38" metalness={0.68} roughness={0.44} envMapIntensity={0.6} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0, 0.0004]} material={lightMats.camRing} renderOrder={9}>
              <ringGeometry args={[0.0468, 0.0502, 48]} />
            </mesh>
            <mesh position={[0, 0, 0.0002]} renderOrder={7}>
              <ringGeometry args={[0.037, 0.0465, 48]} />
              <meshStandardMaterial
                color="#7c879a"
                metalness={0.72}
                roughness={0.38}
                envMapIntensity={0.65}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[0, 0, -0.0005]} renderOrder={7}>
              <circleGeometry args={[0.037, 40]} />
              <meshPhysicalMaterial color="#03050a" metalness={0.18} roughness={0.22} clearcoat={0.35} clearcoatRoughness={0.22} envMapIntensity={0.6} />
            </mesh>
            <mesh position={[0, 0, 0.0015]} scale={[1, 1, 0.3]} renderOrder={8}>
              <sphereGeometry args={[0.024, 32, 24]} />
              <meshPhysicalMaterial
                ref={camLensMatRef}
                color="#07122a"
                emissive="#2f6fd8"
                emissiveIntensity={0.08}
                metalness={0.15}
                roughness={0.18}
                clearcoat={0.45}
                clearcoatRoughness={0.2}
                iridescence={0.55}
                iridescenceIOR={1.5}
                envMapIntensity={0.75}
              />
            </mesh>
          </group>

          {/* 左前桩头：环境光传感窗 + 居中状态呼吸点 */}
          <group position={SENSOR_ANCHOR} scale={0.78}>
            <mesh renderOrder={7}>
              <ringGeometry args={[0.03, 0.04, 40]} />
              <meshStandardMaterial
                color="#7c879a"
                metalness={0.72}
                roughness={0.4}
                envMapIntensity={0.65}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[0, 0, 0.0005]} renderOrder={7}>
              <circleGeometry args={[0.03, 32]} />
              <meshPhysicalMaterial color="#04070e" metalness={0.18} roughness={0.24} clearcoat={0.3} clearcoatRoughness={0.24} envMapIntensity={0.55} />
            </mesh>
            <mesh position={[0, 0, 0.0012]} material={lightMats.statusDot} renderOrder={9}>
              <circleGeometry args={[0.0065, 24]} />
            </mesh>
          </group>
        </group>

        {/* 镜腿外侧导光槽（随镜腿拆解平移） */}
        <group ref={legRightAttachRef}>
          <mesh geometry={geometries.rightTempleGroove} renderOrder={7}>
            <meshStandardMaterial color="#04060b" metalness={0.7} roughness={0.38} envMapIntensity={0.8} />
          </mesh>
          <mesh geometry={geometries.rightTempleLight} material={lightMats.templeRight} renderOrder={9} />
        </group>
        <group ref={legLeftAttachRef}>
          <mesh geometry={geometries.leftTempleGroove} renderOrder={7}>
            <meshStandardMaterial color="#04060b" metalness={0.7} roughness={0.38} envMapIntensity={0.8} />
          </mesh>
          <mesh geometry={geometries.leftTempleLight} material={lightMats.templeLeft} renderOrder={9} />
        </group>
      </group>

      {/* ==================== 2. 幻彩镀膜烟熏镜片（贴合真实镜框开口）+ 右眼波导 HUD ==================== */}
      <group ref={lensAttachRef} renderOrder={5} onClick={handleFrameClick}>
        {[geometries.rightLens, geometries.leftLens].map((lensGeo, idx) => (
          <mesh key={`lens-${idx}`} geometry={lensGeo}>
            <meshPhysicalMaterial
              color="#060d1c"
              emissive="#040a18"
              emissiveIntensity={0.07}
              metalness={0.04}
              roughness={0.16}
              clearcoat={0.22}
              clearcoatRoughness={0.24}
              specularIntensity={0.35}
              iridescence={0.32}
              iridescenceIOR={1.45}
              iridescenceThicknessRange={[180, 520]}
              envMapIntensity={0.62}
              transparent
              opacity={0.42}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}

        <mesh ref={hudPlaneRef} position={[LENS_CENTER[0], LENS_CENTER[1], LENS_PLANE_Z + 0.014]}>
          <planeGeometry args={[0.5, 0.31]} />
          <meshBasicMaterial
            map={textures.hud}
            transparent
            opacity={0.24}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* ==================== 3. 拆解与透视态专属内部精密微电子总成 ==================== */}
      <group ref={internalsGroupRef} visible={false}>
        <mesh geometry={geometries.rightBusTube}>
          <meshStandardMaterial
            color="#d97706"
            emissive="#b45309"
            emissiveIntensity={0.2 + pulseEnergy * 0.45}
            metalness={0.85}
            roughness={0.24}
          />
        </mesh>

        <mesh geometry={geometries.browPowerTube}>
          <meshStandardMaterial
            color="#93c5fd"
            emissive="#3b82f6"
            emissiveIntensity={0.18 + pulseEnergy * 0.3}
            metalness={0.78}
            roughness={0.28}
          />
        </mesh>

        {/* 右镜腿耳际定向扬声器腔 + 底部 Type-C 接口 */}
        <group position={[-1.47, 0.02, -1.42]} rotation={[0.3, 0.1, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[0.15, 0.082, 0.034]} />
            <meshStandardMaterial color="#334155" metalness={0.86} roughness={0.22} />
          </mesh>
          <mesh position={[0.022, -0.016, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.115, 0.042]} />
            <meshStandardMaterial
              color="#93c5fd"
              emissive="#3b82f6"
              emissiveIntensity={0.4}
              metalness={0.9}
              roughness={0.2}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[-0.008, -0.072, -0.068]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[0.028, 0.018, 0.064]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.96} roughness={0.14} />
          </mesh>

          <group ref={acousticWaveRef} position={[0.036, -0.01, 0]} visible={false}>
            {[0, 1, 2].map((idx) => (
              <mesh key={idx} rotation={[0, Math.PI / 2, 0]}>
                <ringGeometry args={[0.075, 0.086, 36]} />
                <meshBasicMaterial
                  color="#9ec5ff"
                  transparent
                  opacity={0.28}
                  side={THREE.DoubleSide}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
        </group>

        {/* 左镜腿尾端微动开关 */}
        <group position={[1.47, -0.02, -1.48]} rotation={[0.35, -0.1, 0]}>
          <mesh>
            <boxGeometry args={[0.026, 0.038, 0.076]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>

        {/* 爆炸 CAD 轴测引线 */}
        {Object.entries(MODULE_EXPLODE_RIG).map(([id, rig]) => (
          <group key={`leader-${id}`}>
            <primitive object={leaderLines[id]} />
            {explode > 0.08 && (
              <mesh position={[rig.base[0], rig.base[1], rig.base[2]]}>
                <sphereGeometry args={[0.016, 12, 12]} />
                <meshBasicMaterial color={rig.accent} transparent opacity={Math.min(0.8, explode)} />
              </mesh>
            )}
          </group>
        ))}

        {/* 01 · OV2640 微缩光学模组 */}
        <group
          ref={(el) => {
            modGroupRefs.current.camera = el;
          }}
          onClick={handleModuleClick("camera")}
        >
          <group rotation={[0, -0.22, 0]}>
            <mesh position={[0, 0, -0.032]}>
              <boxGeometry args={[0.115, 0.115, 0.034]} />
              <meshStandardMaterial
                color="#0f172a"
                emissive={highlightedModule === "camera" ? "#2563eb" : "#000000"}
                emissiveIntensity={highlightedModule === "camera" ? 0.35 : 0}
                metalness={0.62}
                roughness={0.3}
              />
            </mesh>
            <mesh position={[0, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.056, 0.064, 0.062, 36]} />
              <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0, 0.048]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.048, 0.054, 0.022, 36]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.96} roughness={0.12} />
            </mesh>
            <mesh position={[0, 0, 0.055]} scale={[1, 1, 0.36]}>
              <sphereGeometry args={[0.042, 24, 24]} />
              <meshPhysicalMaterial
                color="#0f294a"
                emissive="#38bdf8"
                emissiveIntensity={0.28 + pulseEnergy * 0.55}
                metalness={0.15}
                roughness={0.04}
                clearcoat={1}
                envMapIntensity={3}
              />
            </mesh>
            <mesh position={[-0.02, -0.014, -0.092]} rotation={[0.1, 0.28, 0]}>
              <boxGeometry args={[0.064, 0.009, 0.11]} />
              <meshStandardMaterial color="#d97706" metalness={0.84} roughness={0.24} />
            </mesh>

            <group ref={scanConeRef} position={[0, 0, 0.08]} visible={false}>
              <mesh position={[0, 0, 0.24]} userData={{ baseOpacity: 0.32 }}>
                <ringGeometry args={[0.09, 0.098, 40]} />
                <meshBasicMaterial
                  color="#9ec5ff"
                  transparent
                  opacity={0}
                  side={THREE.DoubleSide}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
          </group>
        </group>

        {/* 02 · XIAO ESP32-S3 双核边缘主板 */}
        <group
          ref={(el) => {
            modGroupRefs.current.mcu = el;
          }}
          onClick={handleModuleClick("mcu")}
        >
          <group rotation={[0, -0.05, 0]}>
            <mesh>
              <boxGeometry args={[0.026, 0.195, 0.285]} />
              <meshStandardMaterial
                map={textures.mcu}
                emissive={highlightedModule === "mcu" ? "#4f46e5" : "#0b1120"}
                emissiveIntensity={highlightedModule === "mcu" ? 0.36 : 0.1}
                metalness={0.45}
                roughness={0.34}
              />
            </mesh>
            <mesh position={[-0.02, 0.008, 0.024]}>
              <boxGeometry args={[0.022, 0.12, 0.14]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.94} roughness={0.16} />
            </mesh>
            <mesh position={[-0.019, -0.038, -0.082]}>
              <boxGeometry args={[0.015, 0.038, 0.048]} />
              <meshStandardMaterial color="#eab308" metalness={0.92} roughness={0.18} />
            </mesh>
          </group>
        </group>

        {/* 03 · ICM-42688 六轴姿态传感器 */}
        <group
          ref={(el) => {
            modGroupRefs.current.imu = el;
          }}
          onClick={handleModuleClick("imu")}
        >
          <group rotation={[0, -0.04, 0]}>
            <mesh>
              <boxGeometry args={[0.024, 0.168, 0.215]} />
              <meshStandardMaterial
                map={textures.imu}
                emissive={highlightedModule === "imu" ? "#0284c7" : "#091220"}
                emissiveIntensity={highlightedModule === "imu" ? 0.38 : 0.1}
                metalness={0.42}
                roughness={0.34}
              />
            </mesh>
            <mesh position={[-0.018, 0.004, 0]}>
              <boxGeometry args={[0.018, 0.062, 0.062]} />
              <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.22} />
            </mesh>
            <mesh position={[-0.028, 0.02, 0.02]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.0055, 0.0055, 0.004, 12]} />
              <meshBasicMaterial color="#7dd3fc" />
            </mesh>
          </group>
        </group>

        {/* 04 · MAX98357A 近耳数字音频功放 */}
        <group
          ref={(el) => {
            modGroupRefs.current.amp = el;
          }}
          onClick={handleModuleClick("amp")}
        >
          <group rotation={[0, 0.04, 0]}>
            <mesh>
              <boxGeometry args={[0.024, 0.162, 0.205]} />
              <meshStandardMaterial
                map={textures.amp}
                emissive={highlightedModule === "amp" ? "#2563eb" : "#091220"}
                emissiveIntensity={highlightedModule === "amp" ? 0.38 : 0.1}
                metalness={0.42}
                roughness={0.34}
              />
            </mesh>
            <mesh position={[-0.018, 0.016, 0.02]}>
              <boxGeometry args={[0.017, 0.054, 0.054]} />
              <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.2} />
            </mesh>
            <mesh position={[-0.02, -0.026, -0.045]}>
              <boxGeometry args={[0.022, 0.06, 0.06]} />
              <meshStandardMaterial color="#64748b" metalness={0.86} roughness={0.22} />
            </mesh>
          </group>
        </group>

        {/* 05 · 3.7V 对称配重软包锂电芯 */}
        <group
          ref={(el) => {
            modGroupRefs.current.battery = el;
          }}
          onClick={handleModuleClick("battery")}
        >
          <group rotation={[0, 0.03, 0]}>
            <mesh>
              <boxGeometry args={[0.056, 0.195, 0.56]} />
              <meshStandardMaterial
                map={textures.battery}
                emissive={highlightedModule === "battery" ? "#3b82f6" : "#0f172a"}
                emissiveIntensity={highlightedModule === "battery" ? 0.26 : 0.08}
                metalness={0.8}
                roughness={0.24}
              />
            </mesh>
            <mesh position={[0, 0, 0.292]}>
              <boxGeometry args={[0.052, 0.184, 0.038]} />
              <meshPhysicalMaterial
                color="#d97706"
                transparent
                opacity={0.85}
                roughness={0.2}
                metalness={0.3}
                clearcoat={0.8}
              />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
