import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Eye, Layers, RotateCcw, Sparkles, Volume2, Wind } from "lucide-react";
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  AI_VOICE_PROMPTS,
  HARDWARE_MODULES,
  UI_COPY,
  type HardwareModule,
  type Locale,
} from "../../data/glasses-data";
import {
  GlassesModel3D,
  MODEL_ROOT_OFFSET,
  MODULE_EXPLODE_RIG,
} from "./glasses-model-3d";
import { StudioEnvironment } from "./studio-env";
import { playVoicePrompt, stopVoicePrompt } from "../audio/voice-player";
import { IntroOverlay, SilkVeil } from "../intro/silk-unveil";
import { RevealSweep } from "../intro/reveal-sweep";
import { BloomComposer } from "./bloom-composer";
import styles from "./glasses-3d-stage.module.css";

type OrbitState = {
  yaw: number;
  pitch: number;
  distance: number;
  lookX: number;
};

type Glasses3DStageProps = {
  locale: Locale;
  veilCovered: boolean;
  introKey: number;
  onIntroRevealed: () => void;
  deconstructed: boolean;
  onDeconstructedChange: (next: boolean) => void;
  onReplayVeil: () => void;
  externalFocus?: { id: string; nonce: number } | null;
};

/** 整机高定外观展示视角（近距平视微俯，凸显黑曜石钢琴漆眉梁与钛金属内圈） */
const SHOWCASE_ORBIT: OrbitState = {
  yaw: -0.42,
  pitch: 0.16,
  distance: 5.95,
  lookX: 0,
};

/** 开场暗幕下的近距侧逆光机位，揭幕后缓慢环绕拉远至整机展示位 */
const INTRO_ORBIT: OrbitState = {
  yaw: -1.02,
  pitch: 0.02,
  distance: 4.9,
  lookX: 0.1,
};

/** 爆炸拆解工程视角（相机靶心右移，使 3D 眼镜平滑左移居中于左侧留白舞台，完全避开右侧抽屉） */
const DECONSTRUCT_ORBIT: OrbitState = {
  yaw: -0.66,
  pitch: 0.25,
  distance: 7.55,
  lookX: 0.72,
};

function getDeconstructLookX(): number {
  return typeof window !== "undefined" && window.innerWidth < 960 ? 0 : 0.72;
}

const MODEL_SCALE = 1.0;

export function Glasses3DStage({
  locale,
  veilCovered,
  introKey,
  onIntroRevealed,
  deconstructed,
  onDeconstructedChange,
  onReplayVeil,
  externalFocus = null,
}: Glasses3DStageProps) {
  const [explode, setExplode] = useState(0);
  const [xray, setXray] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(HARDWARE_MODULES[0].id);
  const [pulseEnergy, setPulseEnergy] = useState(0);
  const [promptIndex, setPromptIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [introPhase, setIntroPhase] = useState<"veiled" | "lifting" | "done">("veiled");
  const [stageInView, setStageInView] = useState(true);
  const stageRootRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const modelGroupRef = useRef<THREE.Group>(null);
  const igniteRef = useRef(0);
  const bloomBoostRef = useRef(0);

  const copy = UI_COPY[locale];
  const prompts = AI_VOICE_PROMPTS[locale];

  const startIntroLift = useCallback(() => {
    setIntroPhase((phase) => (phase === "veiled" ? "lifting" : phase));
  }, []);

  const finishIntro = useCallback(() => setIntroPhase("done"), []);

  useEffect(() => {
    setIntroPhase("veiled");
  }, [introKey]);

  useEffect(() => {
    if (!veilCovered) startIntroLift();
  }, [veilCovered, startIntroLift]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      pointerRef.current.x = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerRef.current.y = -((event.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => {
    const el = stageRootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setStageInView(entries[0]?.isIntersecting ?? true);
      },
      { rootMargin: "120px 0px 120px 0px", threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const orbitTargetRef = useRef<OrbitState>({ ...SHOWCASE_ORBIT });
  const dragRef = useRef<{
    active: boolean;
    captured: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    x: number;
    y: number;
  }>({ active: false, captured: false, pointerId: -1, startX: 0, startY: 0, x: 0, y: 0 });
  const scrubTrackRef = useRef<HTMLDivElement | null>(null);
  const pinDomRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const selectedModule: HardwareModule =
    HARDWARE_MODULES.find((mod) => mod.id === selectedId) ?? HARDWARE_MODULES[0];

  // 同步父级拆解开关状态：默认整机合拢展示，切换拆解时平滑展开至 68% 并开启烟熏水晶透视
  useEffect(() => {
    if (deconstructed) {
      setExplode((prev) => (prev < 0.25 ? 0.68 : prev));
      setXray(true);
      setPulseEnergy(0.24);
      orbitTargetRef.current = {
        ...DECONSTRUCT_ORBIT,
        lookX: getDeconstructLookX(),
      };
    } else {
      setExplode(0);
      setXray(false);
      orbitTargetRef.current = { ...SHOWCASE_ORBIT };
    }
  }, [deconstructed]);

  // 响应下方章节联动聚焦
  useEffect(() => {
    if (!externalFocus) return;
    const mod = HARDWARE_MODULES.find((item) => item.id === externalFocus.id);
    if (!mod) return;
    setSelectedId(mod.id);
    onDeconstructedChange(true);
    setExplode(0.74);
    setXray(true);
    setPulseEnergy(0.35);
    orbitTargetRef.current = {
      ...mod.cameraPreset,
      lookX: getDeconstructLookX(),
    };
  }, [externalFocus, onDeconstructedChange]);

  const handleToggleDeconstruct = useCallback(() => {
    onDeconstructedChange(!deconstructed);
  }, [deconstructed, onDeconstructedChange]);

  const focusModule = useCallback(
    (mod: HardwareModule) => {
      setSelectedId(mod.id);
      if (!deconstructed) {
        onDeconstructedChange(true);
      }
      setExplode((prev) => (prev < 0.35 ? 0.68 : prev));
      setXray(true);
      setPulseEnergy(0.32);
      orbitTargetRef.current = {
        ...mod.cameraPreset,
        lookX: getDeconstructLookX(),
      };
    },
    [deconstructed, onDeconstructedChange],
  );

  const handleSelectById = useCallback(
    (id: string) => {
      const mod = HARDWARE_MODULES.find((item) => item.id === id);
      if (mod) focusModule(mod);
    },
    [focusModule],
  );

  const triggerVoiceBroadcast = useCallback(() => {
    const nextIdx = (promptIndex + 1) % prompts.length;
    setPromptIndex(nextIdx);
    setPulseEnergy(1);
    setIsSpeaking(true);
    playVoicePrompt(locale, nextIdx, {
      onEnd: () => setIsSpeaking(false),
    });
  }, [locale, promptIndex, prompts]);

  useEffect(() => {
    return () => stopVoicePrompt();
  }, [locale]);

  useEffect(() => {
    if (pulseEnergy <= 0.01) return;
    let raf = 0;
    const decay = () => {
      setPulseEnergy((prev) => (prev * 0.93 < 0.015 ? 0 : prev * 0.93));
      raf = window.requestAnimationFrame(decay);
    };
    raf = window.requestAnimationFrame(decay);
    return () => window.cancelAnimationFrame(raf);
  }, [pulseEnergy > 0]);

  const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (veilCovered) return;
    if (event.target instanceof Element && event.target.closest("[data-hud='true']")) {
      return;
    }
    // 不在 pointerdown 立即捕获指针，保留 3D Canvas 点击眼镜触发拆解/合拢事件
    dragRef.current = {
      active: true,
      captured: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
    };
  };

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const totalMove = Math.hypot(
      event.clientX - dragRef.current.startX,
      event.clientY - dragRef.current.startY,
    );
    if (!dragRef.current.captured && totalMove > 5) {
      dragRef.current.captured = true;
      try {
        event.currentTarget.setPointerCapture(dragRef.current.pointerId);
      } catch {
        // 忽略偶发未激活指针捕获异常
      }
    }
    const dx = event.clientX - dragRef.current.x;
    const dy = event.clientY - dragRef.current.y;
    dragRef.current.x = event.clientX;
    dragRef.current.y = event.clientY;

    orbitTargetRef.current.yaw -= dx * 0.007;
    orbitTargetRef.current.pitch = THREE.MathUtils.clamp(
      orbitTargetRef.current.pitch + dy * 0.0055,
      -0.55,
      0.88,
    );
  };

  const handleStagePointerUp = () => {
    dragRef.current.active = false;
    dragRef.current.captured = false;
  };

  const handleStageWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    orbitTargetRef.current.distance = THREE.MathUtils.clamp(
      orbitTargetRef.current.distance + event.deltaY * 0.006,
      4.6,
      9.6,
    );
  };

  const updateScrubFromClientX = (clientX: number) => {
    const rect = scrubTrackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = THREE.MathUtils.clamp((clientX - rect.left) / rect.width, 0, 1);
    setExplode(ratio);
    if (ratio > 0.08 && !deconstructed) {
      onDeconstructedChange(true);
    } else if (ratio <= 0.02 && deconstructed) {
      onDeconstructedChange(false);
    }
  };

  const handleScrubPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    updateScrubFromClientX(event.clientX);
  };

  const handleScrubPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.buttons !== 1) return;
    updateScrubFromClientX(event.clientX);
  };

  const hudVisible = !veilCovered;
  const isExpanded = explode > 0.16;

  return (
    <div
      ref={stageRootRef}
      className={`${styles.root} ${introPhase === "veiled" ? styles.rootIntro : ""}`}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
      onWheel={handleStageWheel}
    >
      <div className={styles.topCelestialGlow} aria-hidden="true" />

      <Canvas
        className={styles.canvas}
        frameloop={stageInView ? "always" : "never"}
        dpr={[1, 2]}
        camera={{ position: [-2.6, 1.15, 5.4], fov: 33 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
      >
        <color attach="background" args={["#050505"]} />
        <fog attach="fog" args={["#050505", 13.5, 27]} />

        <StudioEnvironment />
        <ambientLight intensity={0.54} color="#dce7ff" />
        <directionalLight position={[-3.5, 6.8, 5.5]} intensity={1.42} color="#f5f8ff" />
        <directionalLight position={[5.2, 4.2, -3.6]} intensity={1.12} color="#b2ccff" />
        <directionalLight position={[-5.4, 2.8, -4.6]} intensity={0.85} color="#a2bef7" />
        <directionalLight position={[0.4, -4.0, 3.2]} intensity={0.32} color="#6c89c8" />
        <pointLight position={[-4.6, 2.0, 4.2]} intensity={0.85} color="#7aa7ff" distance={18} />
        <pointLight position={[4.0, -1.2, 4.0]} intensity={0.55} color="#9ec5ff" distance={16} />

        <OrbitCameraRig targetRef={orbitTargetRef} veilCovered={veilCovered} />
        {introPhase !== "done" && (
          <SilkVeil
            key={introKey}
            lifting={introPhase === "lifting"}
            fadeIn={introKey > 1}
            pointer={pointerRef}
            onAutoLift={startIntroLift}
            onMidway={onIntroRevealed}
            onDone={finishIntro}
          />
        )}
        <RevealSweep
          key={`sweep-${introKey}`}
          active={!veilCovered}
          delayHide={introKey > 1}
          target={modelGroupRef}
          igniteRef={igniteRef}
          bloomBoostRef={bloomBoostRef}
        />
        <AmbientDepthDust />

        <group ref={modelGroupRef}>
          <GlassesModel3D
            explode={explode}
            xray={xray}
            pulseEnergy={pulseEnergy}
            pointer={pointerRef.current}
            highlightedModule={hudVisible && isExpanded ? selectedId : null}
            autoFloat={!isExpanded}
            scale={MODEL_SCALE}
            onSelectModule={handleSelectById}
            onToggleFrameClick={handleToggleDeconstruct}
            igniteRef={igniteRef}
          />
        </group>

        <SpatialPinProjector
          explode={explode}
          visible={hudVisible && isExpanded}
          pinDomRefs={pinDomRefs}
        />
        <BloomComposer boostRef={bloomBoostRef} />
      </Canvas>

      {introPhase !== "done" && (
        <IntroOverlay
          key={introKey}
          locale={locale}
          hidden={introPhase !== "veiled"}
          onSkip={startIntroLift}
        />
      )}

      {/* 整机展示态顶部极简高定标题（拆解展开时平滑上隐，把空间完全交给 3D 爆炸视图） */}
      <div
        className={`${styles.showcaseHeader} ${
          hudVisible && !isExpanded ? styles.showcaseHeaderVisible : styles.showcaseHeaderHidden
        }`}
        data-hud="true"
      >
        <span className={styles.showcaseEyebrow}>{copy.stageEyebrow}</span>
        <h2 className={styles.showcaseTitle}>{copy.stageTitleAssembled}</h2>
        <p className={styles.showcaseSub}>{copy.stageSubAssembled}</p>
        <button
          type="button"
          className={styles.clickGlassesCue}
          onClick={handleToggleDeconstruct}
        >
          <span className={styles.cuePulseDot} aria-hidden="true" />
          <span>{copy.clickGlassesHint}</span>
        </button>
      </div>

      {/* 拆解态 3D 空间悬浮微锚点 */}
      <div
        className={`${styles.pinLayer} ${hudVisible && isExpanded ? styles.pinLayerVisible : ""}`}
        data-hud="true"
      >
        {HARDWARE_MODULES.map((mod) => {
          const active = selectedId === mod.id;
          return (
            <button
              key={mod.id}
              ref={(el) => {
                pinDomRefs.current[mod.id] = el;
              }}
              type="button"
              className={`${styles.spatialPin} ${active ? styles.spatialPinActive : ""}`}
              onClick={() => focusModule(mod)}
            >
              <span className={styles.pinIdx}>{mod.index}</span>
              <span className={styles.pinModel}>{mod.shortTab}</span>
            </button>
          );
        })}
      </div>

      {/* 拆解态右侧一体化黑曜石检视抽屉（单行 5 格分段导航，彻底告别色斑与折行杂乱） */}
      <aside
        className={`${styles.rightInspector} ${
          hudVisible && isExpanded ? styles.inspectorVisible : styles.inspectorHidden
        }`}
        data-hud="true"
      >
        <div className={styles.obsidianPanel}>
          <div className={styles.panelHeaderRow}>
            <span className={styles.panelEyebrow}>{copy.inspectorHeader}</span>
            <button
              type="button"
              className={styles.inlineCollapseBtn}
              onClick={() => onDeconstructedChange(false)}
            >
              {copy.dockAssemble}
            </button>
          </div>

          {/* 单行 5 等分精密模组切换槽 */}
          <div className={styles.segmentedTabs} role="tablist" aria-label="Hardware Modules">
            {HARDWARE_MODULES.map((mod) => {
              const active = mod.id === selectedId;
              return (
                <button
                  key={mod.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`${styles.segTab} ${active ? styles.segTabActive : ""}`}
                  onClick={() => focusModule(mod)}
                >
                  <span className={styles.segIdx}>{mod.index}</span>
                  <span className={styles.segCode}>{mod.shortTab.split(" ")[0]}</span>
                </button>
              );
            })}
          </div>

          <div className={styles.inspectorMedia}>
            <img src={selectedModule.image} alt={selectedModule.name[locale]} />
            <div className={styles.mediaVignette} aria-hidden="true" />
            <span className={styles.mediaPrice}>{selectedModule.price[locale]}</span>
            <span className={styles.mediaBay}>
              {selectedModule.index} · {selectedModule.bay[locale]}
            </span>
          </div>

          <div className={styles.inspectorBody}>
            <div className={styles.inspectorTitleRow}>
              <h3 className={styles.inspectorTitle}>{selectedModule.name[locale]}</h3>
              <span className={styles.inspectorModel}>{selectedModule.model}</span>
            </div>
            <p className={styles.inspectorRole}>{selectedModule.role[locale]}</p>
            <p className={styles.inspectorDesc}>{selectedModule.detail[locale]}</p>

            <div className={styles.specGrid}>
              <div className={styles.specCell}>
                <span className={styles.specKey}>{copy.protocolLabel}</span>
                <span className={styles.specVal}>{selectedModule.bus}</span>
              </div>
              <div className={styles.specCell}>
                <span className={styles.specKey}>{copy.specLabel}</span>
                <span className={styles.specVal}>{selectedModule.spec[locale]}</span>
              </div>
            </div>
          </div>

          <div className={styles.voiceBox}>
            <div className={styles.voiceHeader}>
              <span className={styles.voiceBadge}>
                <span className={`${styles.voiceDot} ${isSpeaking ? styles.voiceDotActive : ""}`} />
                <span>{copy.voiceBadge}</span>
              </span>
              <button
                type="button"
                className={styles.voiceBtn}
                onClick={triggerVoiceBroadcast}
              >
                <Volume2 size={12} />
                <span>{copy.voicePlayBtn}</span>
              </button>
            </div>
            <p className={styles.voiceQuote}>“{prompts[promptIndex % prompts.length]}”</p>
          </div>
        </div>
      </aside>

      {/* 底部极简悬浮胶囊控台 */}
      <div
        className={`${styles.bottomDockWrap} ${hudVisible ? styles.hudVisible : styles.hudHidden}`}
        data-hud="true"
      >
        <div className={`${styles.obsidianPanel} ${styles.bottomDock}`}>
          <button
            type="button"
            className={`${styles.primaryDockBtn} ${isExpanded ? styles.primaryDockBtnAlt : ""}`}
            onClick={handleToggleDeconstruct}
          >
            <Layers size={13} />
            <span>{isExpanded ? copy.dockAssemble : copy.dockDeconstruct}</span>
          </button>

          {isExpanded && (
            <>
              <div className={styles.dockDivider} />
              <div className={styles.scrubGroup}>
                <span className={styles.scrubLabel}>{copy.scrubLabel}</span>
                <div
                  ref={scrubTrackRef}
                  className={styles.scrubTrack}
                  onPointerDown={handleScrubPointerDown}
                  onPointerMove={handleScrubPointerMove}
                  role="slider"
                  aria-label={copy.scrubLabel}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(explode * 100)}
                >
                  <div className={styles.scrubFill} style={{ width: `${explode * 100}%` }} />
                  <div className={styles.scrubThumb} style={{ left: `${explode * 100}%` }} />
                </div>
                <span className={styles.scrubValue}>{Math.round(explode * 100)}%</span>
              </div>
            </>
          )}

          <div className={styles.dockDivider} />

          <div className={styles.dockActions}>
            <button
              type="button"
              className={`${styles.ghostDockBtn} ${xray ? styles.ghostDockBtnActive : ""}`}
              onClick={() => setXray((v) => !v)}
            >
              <Eye size={13} />
              <span>{copy.dockXray}</span>
            </button>

            <button
              type="button"
              className={`${styles.ghostDockBtn} ${isSpeaking ? styles.ghostDockBtnActive : ""}`}
              onClick={triggerVoiceBroadcast}
            >
              <Sparkles size={13} />
              <span>{copy.dockVoice}</span>
            </button>

            <button
              type="button"
              className={styles.ghostDockBtn}
              onClick={onReplayVeil}
              title={copy.dockReplayVeil}
            >
              <Wind size={13} />
              <span className={styles.hideOnMobile}>{copy.dockReplayVeil}</span>
            </button>

            <button
              type="button"
              className={styles.iconDockBtn}
              onClick={() => {
                orbitTargetRef.current = isExpanded
                  ? { ...DECONSTRUCT_ORBIT, lookX: getDeconstructLookX() }
                  : { ...SHOWCASE_ORBIT };
              }}
              title={copy.dockReset}
              aria-label={copy.dockReset}
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function OrbitCameraRig({
  targetRef,
  veilCovered,
}: {
  targetRef: React.RefObject<OrbitState>;
  veilCovered: boolean;
}) {
  const { camera } = useThree();
  const currentRef = useRef<OrbitState>({ ...INTRO_ORBIT });
  const sinceUncoverRef = useRef(veilCovered ? 0 : 99);

  useFrame((_, delta) => {
    sinceUncoverRef.current = veilCovered ? 0 : sinceUncoverRef.current + delta;
    const desired = veilCovered ? INTRO_ORBIT : targetRef.current;
    const cur = currentRef.current;
    const cinematic = !veilCovered && sinceUncoverRef.current < 3.2;
    const k = Math.min(1, delta * (cinematic ? 1.35 : veilCovered ? 3 : 5.2));

    cur.yaw += (desired.yaw - cur.yaw) * k;
    cur.pitch += (desired.pitch - cur.pitch) * k;
    cur.distance += (desired.distance - cur.distance) * k;
    cur.lookX += (desired.lookX - cur.lookX) * k;

    const cosP = Math.cos(cur.pitch);
    camera.position.set(
      Math.sin(cur.yaw) * cosP * cur.distance + cur.lookX,
      Math.sin(cur.pitch) * cur.distance + 0.1,
      Math.cos(cur.yaw) * cosP * cur.distance,
    );
    camera.lookAt(cur.lookX, 0.04, -0.02);
  });

  return null;
}

function SpatialPinProjector({
  explode,
  visible,
  pinDomRefs,
}: {
  explode: number;
  visible: boolean;
  pinDomRefs: React.RefObject<Record<string, HTMLButtonElement | null>>;
}) {
  const { camera, size } = useThree();
  const smoothExplodeRef = useRef(explode);
  const vec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    smoothExplodeRef.current += (explode - smoothExplodeRef.current) * Math.min(1, delta * 6.5);
    if (!visible) return;

    const e = smoothExplodeRef.current;
    const s = MODEL_SCALE;

    for (const mod of HARDWARE_MODULES) {
      const el = pinDomRefs.current[mod.id];
      const rig = MODULE_EXPLODE_RIG[mod.id];
      if (!el || !rig) continue;

      vec.set(
        MODEL_ROOT_OFFSET[0] + (rig.base[0] + rig.delta[0] * e + rig.pinOffset[0]) * s,
        MODEL_ROOT_OFFSET[1] + (rig.base[1] + rig.delta[1] * e + rig.pinOffset[1]) * s,
        MODEL_ROOT_OFFSET[2] + (rig.base[2] + rig.delta[2] * e + rig.pinOffset[2]) * s,
      );
      vec.project(camera);

      if (vec.z > 1) {
        el.style.opacity = "0";
        continue;
      }

      const px = (vec.x * 0.5 + 0.5) * size.width;
      const py = (-vec.y * 0.5 + 0.5) * size.height;
      el.style.opacity = "";
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  });

  return null;
}

function AmbientDepthDust() {
  const ref = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const count = 280;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const r = 3.8 + Math.random() * 7.5;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.45) * 4.6;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(theta) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  const sprite = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, "rgba(255,255,255,1)");
      gradient.addColorStop(0.35, "rgba(255,255,255,0.55)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      sprite.dispose();
    };
  }, [geometry, sprite]);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.getElapsedTime() * 0.018;
    }
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        map={sprite}
        color="#b4ccff"
        size={0.03}
        transparent
        opacity={0.32}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
