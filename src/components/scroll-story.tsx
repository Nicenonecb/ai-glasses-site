import { ArrowUpRight, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AI_VOICE_PROMPTS,
  MANIFESTO_COPY,
  STORY_CHAPTERS,
  UI_COPY,
  type Locale,
} from "../data/glasses-data";
import { playVoicePrompt, stopVoicePrompt } from "../effects/audio/voice-player";
import styles from "./scroll-story.module.css";
import { StorySceneVisuals } from "./story-scene-visuals";

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/* ==================== Act 1 -> Act 2 衔接滚动宣言幕 ==================== */
type ManifestoBridgeProps = {
  locale: Locale;
};

export function ManifestoBridge({ locale }: ManifestoBridgeProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);
  const copy = MANIFESTO_COPY[locale];

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const node = sectionRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const viewportH = window.innerHeight || 800;
      const raw = (viewportH * 0.86 - rect.top) / (viewportH * 0.62 + rect.height * 0.34);
      setProgress(clamp01(raw));
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const drift = (progress - 0.5) * 96;
  const segCount = copy.segments.length;

  return (
    <section id="manifesto" ref={sectionRef} className={styles.manifestoSection}>
      <div
        className={styles.bridgeThreadTop}
        style={{ transform: `translateX(-50%) scaleY(${Math.max(0.15, smoothstep(0, 0.35, progress))})` }}
        aria-hidden="true"
      />

      <div className={styles.manifestoGhostLayer} aria-hidden="true">
        <div
          className={styles.manifestoGhostRow}
          style={{ transform: `translate3d(${drift.toFixed(1)}px, 0, 0)` }}
        >
          {copy.bgTop}
        </div>
        <div
          className={styles.manifestoGhostRow}
          style={{ transform: `translate3d(${(-drift).toFixed(1)}px, 0, 0)` }}
        >
          {copy.bgBottom}
        </div>
      </div>

      <div className={styles.manifestoInner}>
        <span className={styles.manifestoEyebrow}>
          <span className={styles.manifestoEyebrowDot} aria-hidden="true" />
          <span>{copy.eyebrow}</span>
        </span>

        <p className={styles.manifestoText}>
          {copy.segments.map((segment, index) => {
            const segStart = 0.08 + (index / segCount) * 0.68;
            const segEnd = segStart + 0.16;
            const lit = smoothstep(segStart, segEnd, progress);
            const leading = Math.sin(lit * Math.PI);
            const alpha = lerp(0.16, 1, lit);
            return (
              <span
                key={`${segment}-${index}`}
                className={`${styles.manifestoWord} ${locale === "en" ? styles.manifestoWordEn : ""}`}
                style={{
                  color: `rgba(${Math.round(lerp(186, 255, lit))}, ${Math.round(lerp(206, 255, lit))}, 255, ${alpha.toFixed(3)})`,
                  textShadow:
                    leading > 0.25
                      ? `0 0 ${Math.round(leading * 22)}px rgba(158, 197, 255, ${(leading * 0.45).toFixed(2)})`
                      : "none",
                }}
              >
                {segment}
              </span>
            );
          })}
        </p>

        <div className={styles.manifestoBeamWrap} aria-hidden="true">
          <div
            className={styles.manifestoBeamFill}
            style={{ transform: `scaleX(${smoothstep(0.06, 0.9, progress)})` }}
          />
        </div>

        <p className={styles.manifestoSub}>{copy.sub}</p>
      </div>

      <div
        className={styles.bridgeThreadBottom}
        style={{ transform: `translateX(-50%) scaleY(${Math.max(0.15, smoothstep(0.55, 0.98, progress))})` }}
        aria-hidden="true"
      />
    </section>
  );
}

/* ==================== Act 2: 四幕固定滚动叙事舞台 ==================== */
type ScrollStoryStageProps = {
  locale: Locale;
  onInspectModule: (moduleId: string) => void;
};

type MorphParticle = {
  seedA: number;
  seedB: number;
  seedC: number;
  size: number;
  alpha: number;
};

const PARTICLE_COUNT = 156;

function createParticles(): MorphParticle[] {
  const items: MorphParticle[] = [];
  for (let idx = 0; idx < PARTICLE_COUNT; idx += 1) {
    const golden = (idx * 0.61803398875) % 1;
    const ratio = (idx + 0.5) / PARTICLE_COUNT;
    items.push({
      seedA: golden,
      seedB: ratio,
      seedC: ((idx * 17) % 97) / 97,
      size: 1.0 + (idx % 4) * 0.48,
      alpha: 0.28 + ((idx * 13) % 10) * 0.055,
    });
  }
  return items;
}

const MEMORY_NODE_COORDS: ReadonlyArray<readonly [number, number]> = [
  [-0.58, -0.44],
  [0.54, -0.46],
  [0.64, 0.18],
  [-0.56, 0.36],
  [0.08, 0.58],
];

export function ScrollStoryStage({ locale, onInspectModule }: ScrollStoryStageProps) {
  const trackRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const audioEnergyRef = useRef(0);
  const inViewRef = useRef(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [uiProgress, setUiProgress] = useState(0);
  const [isVoicePlaying, setIsVoicePlaying] = useState(false);
  const [voiceIndex, setVoiceIndex] = useState(0);

  const copy = UI_COPY[locale];
  const voicePrompts = AI_VOICE_PROMPTS[locale];

  useEffect(() => {
    stopVoicePrompt();
    setIsVoicePlaying(false);
  }, [locale]);

  useEffect(() => () => stopVoicePrompt(), []);

  const handlePlayAcousticCue = useCallback(() => {
    const nextIdx = (voiceIndex + 1) % voicePrompts.length;
    setVoiceIndex(nextIdx);
    setIsVoicePlaying(true);
    audioEnergyRef.current = 1.0;
    playVoicePrompt(locale, nextIdx, {
      onEnd: () => {
        setIsVoicePlaying(false);
      },
    });
  }, [locale, voiceIndex, voicePrompts.length]);

  const jumpToChapter = useCallback((chapterIndex: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const trackTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    const targetRatio = Math.min(0.96, chapterIndex * 0.25 + 0.08);
    window.scrollTo({
      top: trackTop + scrollable * targetRatio,
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastBucket = -1;
    const syncScroll = () => {
      rafId = 0;
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const nextProgress = clamp01(-rect.top / scrollable);
      progressRef.current = nextProgress;
      const chapterIdx = Math.min(STORY_CHAPTERS.length - 1, Math.floor(nextProgress * STORY_CHAPTERS.length));
      setActiveIndex((prev) => (prev === chapterIdx ? prev : chapterIdx));
      const bucket = Math.round(nextProgress * 200);
      if (bucket !== lastBucket) {
        lastBucket = bucket;
        setUiProgress(nextProgress);
      }
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScroll);
    };
    syncScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const track = trackRef.current;
    if (!canvas || !track) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const particles = createParticles();
    let width = 1280;
    let height = 720;
    let rafId = 0;
    let lastNow = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, canvas.clientWidth || window.innerWidth);
      height = Math.max(420, canvas.clientHeight || window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        inViewRef.current = entries[0]?.isIntersecting ?? false;
      },
      { rootMargin: "160px 0px 160px 0px", threshold: 0.01 },
    );
    io.observe(track);

    const onPointerMove = (event: PointerEvent) => {
      pointerRef.current.tx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerRef.current.ty = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const project3D = (
      vx: number,
      vy: number,
      vz: number,
      yaw: number,
      pitch: number,
      roll: number,
      cx: number,
      cy: number,
      radius: number,
    ) => {
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const x1 = vx * cosY + vz * sinY;
      const z1 = -vx * sinY + vz * cosY;

      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const y2 = vy * cosP - z1 * sinP;
      const z2 = vy * sinP + z1 * cosP;

      const cosR = Math.cos(roll);
      const sinR = Math.sin(roll);
      const x3 = x1 * cosR - y2 * sinR;
      const y3 = x1 * sinR + y2 * cosR;

      const persp = 3.2 / (3.2 - z2 * 0.85);
      return {
        x: cx + x3 * radius * persp,
        y: cy + y3 * radius * persp,
        z: z2,
      };
    };

    const drawScene = (now: number) => {
      rafId = window.requestAnimationFrame(drawScene);
      if (!inViewRef.current) {
        lastNow = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      const elapsed = now * 0.001;

      smoothProgressRef.current += (progressRef.current - smoothProgressRef.current) * Math.min(1, dt * 7.5);
      const prog = smoothProgressRef.current;

      pointerRef.current.x += (pointerRef.current.tx - pointerRef.current.x) * Math.min(1, dt * 4.5);
      pointerRef.current.y += (pointerRef.current.ty - pointerRef.current.y) * Math.min(1, dt * 4.5);
      const ptrX = pointerRef.current.x;
      const ptrY = pointerRef.current.y;

      audioEnergyRef.current = Math.max(0, audioEnergyRef.current - dt * 0.36);
      const voiceBoost = audioEnergyRef.current;

      // 计算四幕平滑融合权重（仅在章间边界自然形变，章内画面保持 100% 纯净）
      const rawW0 = 1 - smoothstep(0.21, 0.28, prog);
      const rawW1 = smoothstep(0.21, 0.28, prog) * (1 - smoothstep(0.46, 0.53, prog));
      const rawW2 = smoothstep(0.46, 0.53, prog) * (1 - smoothstep(0.71, 0.78, prog));
      const rawW3 = smoothstep(0.71, 0.78, prog);
      const weightSum = rawW0 + rawW1 + rawW2 + rawW3 || 1;
      const w0 = rawW0 / weightSum;
      const w1 = rawW1 / weightSum;
      const w2 = rawW2 / weightSum;
      const w3 = rawW3 / weightSum;

      ctx.clearRect(0, 0, width, height);

      const isCompact = width < 980;
      const cx = (isCompact ? width * 0.5 : width * 0.69) + ptrX * 14;
      const cy = (isCompact ? height * 0.31 : height * 0.5) + ptrY * 10;
      const unit = Math.min(width * (isCompact ? 0.4 : 0.25), height * (isCompact ? 0.25 : 0.35));

      // 氛围底光（随四幕微调冷蓝与冰青色温）
      const auraGrad = ctx.createRadialGradient(cx, cy, unit * 0.08, cx, cy, unit * 1.65);
      const auraR = Math.round(68 * w0 + 52 * w1 + 88 * w2 + 96 * w3);
      const auraG = Math.round(124 * w0 + 162 * w1 + 132 * w2 + 128 * w3);
      const auraB = Math.round(236 * w0 + 245 * w1 + 235 * w2 + 255 * w3);
      auraGrad.addColorStop(0, `rgba(${auraR}, ${auraG}, ${auraB}, ${(0.17 + voiceBoost * 0.08).toFixed(3)})`);
      auraGrad.addColorStop(0.5, `rgba(${auraR}, ${auraG}, ${auraB}, 0.045)`);
      auraGrad.addColorStop(1, "rgba(5, 5, 5, 0)");
      ctx.fillStyle = auraGrad;
      ctx.fillRect(0, 0, width, height);

      const gyroYaw = elapsed * 0.42 + prog * 4.2 + ptrX * 0.48;
      const gyroPitch = 0.32 + Math.sin(elapsed * 0.7) * 0.18 + ptrY * 0.34;
      const gyroRoll = Math.cos(elapsed * 0.55) * 0.14 - ptrX * 0.2;
      const gyroRadius = unit * 0.76;

      for (let idx = 0; idx < particles.length; idx += 1) {
        const item = particles[idx];

        // 态 0：透视深度点云流
        const zLoop = (item.seedB + elapsed * 0.16) % 1;
        const laneX = (item.seedA - 0.5) * 2.4;
        const p0x = cx + laneX * unit * (0.15 + zLoop * 1.25);
        const p0y = cy - unit * 0.18 + (item.seedC - 0.32) * unit * (0.18 + zLoop * 1.18);

        // 态 1：声学谐波粒子流
        const waveNorm = item.seedA;
        const p1x = cx + (waveNorm - 0.45) * unit * 2.15;
        const env = Math.sin(waveNorm * Math.PI);
        const p1y =
          cy +
          Math.sin(waveNorm * 11 - elapsed * 2.6 + item.seedC * 6) * unit * 0.34 * env * (1 + voiceBoost * 0.65) +
          (item.seedB - 0.5) * unit * 0.32 * env;

        // 态 2：3D 斐波那契球面陀螺仪粒子
        const phi = Math.acos(1 - 2 * item.seedB);
        const theta = Math.PI * (1 + Math.sqrt(5)) * idx;
        const sx = Math.sin(phi) * Math.cos(theta);
        const sy = Math.cos(phi);
        const sz = Math.sin(phi) * Math.sin(theta);
        const proj = project3D(sx, sy, sz, gyroYaw, gyroPitch, gyroRoll, cx, cy, gyroRadius * 0.94);
        const p2x = proj.x;
        const p2y = proj.y;

        // 态 3：记忆星图轨道微粒
        const anchor = MEMORY_NODE_COORDS[idx % MEMORY_NODE_COORDS.length];
        const orbitAngle = elapsed * (0.35 + item.seedC * 0.5) + item.seedA * Math.PI * 2;
        const orbitR = unit * (0.12 + item.seedC * 0.24);
        const p3x = cx + anchor[0] * unit * 1.05 + Math.cos(orbitAngle) * orbitR;
        const p3y = cy + anchor[1] * unit * 0.88 + Math.sin(orbitAngle) * orbitR;

        const drawX = p0x * w0 + p1x * w1 + p2x * w2 + p3x * w3;
        const drawY = p0y * w0 + p1y * w1 + p2y * w2 + p3y * w3;
        const depthFade = w2 > 0.2 ? lerp(1, clamp01(0.45 + proj.z * 0.55), w2) : 1;
        const twinkle = 0.72 + 0.28 * Math.sin(elapsed * 2.0 + item.seedA * 18);
        const alpha = item.alpha * twinkle * depthFade * 0.42;

        ctx.beginPath();
        ctx.arc(drawX, drawY, item.size, 0, Math.PI * 2);
        ctx.fillStyle =
          idx % 3 === 0
            ? `rgba(154, 198, 255, ${alpha.toFixed(3)})`
            : `rgba(236, 244, 255, ${(alpha * 0.85).toFixed(3)})`;
        ctx.fill();
      }
    };

    rafId = window.requestAnimationFrame(drawScene);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  const activeChapter = STORY_CHAPTERS[activeIndex] ?? STORY_CHAPTERS[0];

  return (
    <section id="story" ref={trackRef} className={styles.storyTrack}>
      <div className={styles.storySticky}>
        <canvas ref={canvasRef} className={styles.storyCanvas} aria-hidden="true" />
        <div className={styles.storyVignette} aria-hidden="true" />

        <div className={styles.storyContent}>
          <div className={styles.storyTopBar}>
            <div className={styles.storyCounter}>
              <span className={styles.storyCounterIndex}>{activeChapter.index}</span>
              <span>/ 0{STORY_CHAPTERS.length}</span>
              <div className={styles.storyCounterBar} aria-hidden="true">
                <div
                  className={styles.storyCounterBarFill}
                  style={{ transform: `scaleX(${Math.max(0.06, uiProgress)})` }}
                />
              </div>
            </div>

            <span className={styles.storyHudCode}>{activeChapter.hudCode}</span>
          </div>

          <div className={styles.storyMainGrid}>
            <div className={styles.chapterStack}>
              {STORY_CHAPTERS.map((chapter, idx) => {
                const isActive = idx === activeIndex;
                const isPast = idx < activeIndex;
                return (
                  <article
                    key={chapter.id}
                    className={`${styles.chapterCard} ${
                      isActive ? styles.chapterCardActive : isPast ? styles.chapterCardPast : ""
                    }`}
                    aria-hidden={!isActive}
                  >
                    <span className={styles.chapterEyebrow}>{chapter.eyebrow}</span>
                    <h2 className={styles.chapterTitle}>{chapter.title[locale]}</h2>
                    <p className={styles.chapterLead}>{chapter.lead[locale]}</p>

                    <div className={styles.chapterMetrics}>
                      {chapter.metrics.map((metric) => (
                        <div key={metric.label.en} className={styles.chapterMetric}>
                          <strong>{metric.val[locale]}</strong>
                          <span>{metric.label[locale]}</span>
                        </div>
                      ))}
                    </div>

                    <div className={styles.chapterActions}>
                      {chapter.id === "acoustics" && (
                        <button
                          type="button"
                          className={`${styles.voiceDemoBtn} ${
                            isVoicePlaying ? styles.voiceDemoBtnActive : ""
                          }`}
                          onClick={handlePlayAcousticCue}
                        >
                          <Volume2 size={14} />
                          <span>
                            {isVoicePlaying ? copy.storyPlayingVoice : copy.storyPlayVoice}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        className={styles.inspectModuleBtn}
                        onClick={() => onInspectModule(chapter.moduleId)}
                      >
                        <span>
                          {copy.storyInspectModule} · {chapter.moduleCode}
                        </span>
                        <ArrowUpRight size={14} />
                      </button>
                    </div>

                    {chapter.id === "acoustics" && (
                      <p className={styles.voiceQuotePill}>
                        “{voicePrompts[voiceIndex % voicePrompts.length]}”
                      </p>
                    )}
                  </article>
                );
              })}
            </div>

            <div className={styles.visualStageColumn}>
              <StorySceneVisuals
                locale={locale}
                activeIndex={activeIndex}
                isVoicePlaying={isVoicePlaying}
                activeVoicePrompt={`“${voicePrompts[voiceIndex % voicePrompts.length]}”`}
              />
            </div>
          </div>

          <div className={styles.storyFooterBar}>
            <div className={styles.chapterTabs} role="tablist" aria-label="Story Chapters">
              {STORY_CHAPTERS.map((chapter, idx) => {
                const start = idx * 0.25;
                const fill = clamp01((uiProgress - start) / 0.25);
                const active = idx === activeIndex;
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`${styles.chapterTab} ${active ? styles.chapterTabActive : ""}`}
                    onClick={() => jumpToChapter(idx)}
                  >
                    <div className={styles.chapterTabTop}>
                      <span>{chapter.index}</span>
                      <span>{chapter.moduleCode}</span>
                    </div>
                    <span className={styles.chapterTabLabel}>{chapter.shortLabel[locale]}</span>
                    <div className={styles.chapterTabProgress} aria-hidden="true">
                      <div
                        className={styles.chapterTabProgressFill}
                        style={{ transform: `scaleX(${fill})` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <span className={styles.storyScrollHint}>{copy.storyScrollHint}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
