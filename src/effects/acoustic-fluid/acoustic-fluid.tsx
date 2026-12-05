import { Canvas } from "@react-three/fiber";
import type { PointerEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AI_VOICE_PROMPTS, GLASSES_ASSETS, TOTAL_BOM_COST } from "../../data/glasses-data";
import { GlassesModel3D } from "../glasses-3d/glasses-model-3d";
import {
  FLUID_PALETTES,
  ParticleFluid,
  type FluidPaletteId,
  type FluidPointer,
} from "./particle-fluid";
import styles from "./acoustic-fluid.module.css";

type ActivePointer = {
  hasMoved: boolean;
  id: number;
  lastX: number;
  lastY: number;
  x: number;
  y: number;
};

function hasVelocity(pointer: ActivePointer) {
  return Math.abs(pointer.x - pointer.lastX) > 0.001 || Math.abs(pointer.y - pointer.lastY) > 0.001;
}

export function AcousticFluid() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fluidRef = useRef<ParticleFluid | null>(null);
  const pointersRef = useRef(new Map<number, ActivePointer>());

  const [palette, setPalette] = useState<FluidPaletteId>("bio-optic");
  const [gravityTilt, setGravityTilt] = useState(false);
  const [explodePreview, setExplodePreview] = useState(false);
  const [pulseEnergy, setPulseEnergy] = useState(0);
  const [pointerNorm, setPointerNorm] = useState({ x: 0, y: 0 });
  const [promptIndex, setPromptIndex] = useState(0);

  const getLocalPoint = useCallback((event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    return {
      x,
      y,
      nx: (x / Math.max(rect.width, 1)) * 2 - 1,
      ny: (y / Math.max(rect.height, 1)) * 2 - 1,
    };
  }, []);

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (event.target instanceof HTMLElement && event.target.closest("button, [data-hud='true']")) {
        return;
      }
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      const point = getLocalPoint(event);
      event.currentTarget.setPointerCapture(event.pointerId);
      pointersRef.current.set(event.pointerId, {
        hasMoved: false,
        id: event.pointerId,
        lastX: point.x,
        lastY: point.y,
        x: point.x,
        y: point.y,
      });
    },
    [getLocalPoint],
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const point = getLocalPoint(event);
      setPointerNorm({ x: point.nx, y: point.ny });

      if (gravityTilt) {
        fluidRef.current?.setGravity(point.nx * 0.75, 0.88 + point.ny * 0.25);
      }

      const pointer = pointersRef.current.get(event.pointerId);
      if (!pointer) {
        return;
      }
      pointer.hasMoved = true;
      pointer.x = point.x;
      pointer.y = point.y;
    },
    [getLocalPoint, gravityTilt],
  );

  const handlePointerEnd = useCallback((event: PointerEvent<HTMLElement>) => {
    pointersRef.current.delete(event.pointerId);
  }, []);

  const triggerSonarPulse = useCallback(() => {
    fluidRef.current?.emitSonarPulse();
    setPulseEnergy(1);
    setPromptIndex((idx) => (idx + 1) % AI_VOICE_PROMPTS.zh.length);
  }, []);

  useEffect(() => {
    if (pulseEnergy <= 0.01) {
      return;
    }
    let raf = 0;
    const decay = () => {
      setPulseEnergy((prev) => {
        const next = prev * 0.92;
        return next < 0.015 ? 0 : next;
      });
      raf = window.requestAnimationFrame(decay);
    };
    raf = window.requestAnimationFrame(decay);
    return () => window.cancelAnimationFrame(raf);
  }, [pulseEnergy > 0]);

  useEffect(() => {
    fluidRef.current?.setPalette(palette);
  }, [palette]);

  useEffect(() => {
    if (!gravityTilt) {
      fluidRef.current?.setGravity(0, 1);
    }
  }, [gravityTilt]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    let cancelled = false;
    let frameId = 0;
    const fluid = new ParticleFluid(canvas);
    fluid.setPalette(palette);
    const activePointerMap = pointersRef.current;
    fluidRef.current = fluid;

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      fluid.resize(rect.width, rect.height);
    };

    const loop = () => {
      if (cancelled) {
        return;
      }
      const stepPointers: FluidPointer[] = [];
      for (const pointer of activePointerMap.values()) {
        if (pointer.hasMoved && hasVelocity(pointer)) {
          stepPointers.push({
            velX: pointer.x - pointer.lastX,
            velY: pointer.y - pointer.lastY,
            x: pointer.x,
            y: pointer.y,
          });
        }
        pointer.lastX = pointer.x;
        pointer.lastY = pointer.y;
      }
      fluid.step(stepPointers);
      fluid.render();
      frameId = window.requestAnimationFrame(loop);
    };

    const rect = canvas.getBoundingClientRect();
    fluid
      .init(rect.width, rect.height)
      .then(() => {
        if (!cancelled) {
          // 入场自动激发一次声呐波纹
          window.setTimeout(() => fluid.emitSonarPulse(), 260);
          frameId = window.requestAnimationFrame(loop);
        }
      })
      .catch((error: unknown) => {
        console.error("[acoustic-fluid] PVFS init failed", error);
      });

    const observer = new ResizeObserver(updateSize);
    observer.observe(canvas);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
      activePointerMap.clear();
      fluid.destroy();
      fluidRef.current = null;
    };
  }, []);

  return (
    <div
      className={styles.root}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      {/* 底层：20,000 粒子 PVFS WASM 声波流体 */}
      <canvas ref={canvasRef} className={styles.fluidCanvas} />

      {/* 中层：真实透明蓝图背景光影（微妙融合） */}
      <div className={styles.blueprintAura} aria-hidden="true">
        <img src={GLASSES_ASSETS.xrayBlueprint} alt="" className={styles.blueprintImg} />
      </div>

      {/* 顶层：悬浮 3D 程序化 AI 眼镜全息雕塑（不拦截流体拖拽） */}
      <div className={styles.hologramLayer}>
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0.35, 6.2], fov: 36 }}
          gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        >
          <ambientLight intensity={0.9} />
          <directionalLight position={[4, 6, 5]} intensity={1.8} color="#e0f2fe" />
          <pointLight position={[-3.5, 2, 3]} intensity={2.4} color="#38bdf8" />
          <pointLight position={[3.2, -1.5, 2.5]} intensity={1.8} color="#a78bfa" />
          <GlassesModel3D
            explode={explodePreview ? 0.85 : 0}
            pulseEnergy={pulseEnergy}
            pointer={pointerNorm}
            autoFloat
            scale={1.06}
          />
        </Canvas>
      </div>

      {/* 标题与实时 AI 声场字幕浮层 */}
      <div className={styles.heroOverlay}>
        <span className={styles.eyebrow}>PVFS 20,000 PARTICLES · ACOUSTIC PERCEPTION FIELD</span>
        <h1 className={styles.title}>用流动的声波，听见空间轮廓</h1>
        <p className={styles.subtitle}>
          按住屏幕任意处拖拽搅动 2 万颗声光粒子 · 四层流体映射视觉、姿态、语音与避障四维信号（BOM {TOTAL_BOM_COST}）
        </p>
        <div className={`${styles.voiceChip} ${pulseEnergy > 0.1 ? styles.voiceChipPulse : ""}`}>
          <span className={styles.voiceDot} />
          <span>AI 实时播报：{AI_VOICE_PROMPTS.zh[promptIndex]}</span>
        </div>
      </div>

      {/* 底部控制台 */}
      <div className={styles.controlDock} data-hud="true">
        <button type="button" className={styles.pulseBtn} onClick={triggerSonarPulse}>
          ◎ 发射声呐脉冲
        </button>

        <div className={styles.paletteGroup}>
          {(Object.keys(FLUID_PALETTES) as FluidPaletteId[]).map((id) => (
            <button
              key={id}
              type="button"
              className={`${styles.chipBtn} ${palette === id ? styles.chipBtnActive : ""}`}
              onClick={() => setPalette(id)}
            >
              {FLUID_PALETTES[id].label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`${styles.chipBtn} ${explodePreview ? styles.chipBtnActive : ""}`}
          onClick={() => setExplodePreview((v) => !v)}
        >
          {explodePreview ? "收合 3D 眼镜" : "爆炸拆解 3D 眼镜"}
        </button>

        <button
          type="button"
          className={`${styles.chipBtn} ${gravityTilt ? styles.chipBtnActive : ""}`}
          onClick={() => setGravityTilt((v) => !v)}
        >
          重力倾斜：{gravityTilt ? "开" : "关"}
        </button>

        <button
          type="button"
          className={styles.chipBtn}
          onClick={() => fluidRef.current?.resetFluid()}
        >
          重置流体
        </button>
      </div>
    </div>
  );
}
