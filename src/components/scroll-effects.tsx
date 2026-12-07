import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./scroll-effects.module.css";

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  yOffset?: number;
  threshold?: number;
};

/** 视口渐显容器：滚动进入时从微虚焦平滑抬升并清晰定格 */
export function ScrollReveal({
  children,
  className = "",
  delayMs = 0,
  yOffset = 28,
  threshold = 0.12,
}: ScrollRevealProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  const style = {
    "--reveal-delay": `${delayMs}ms`,
    "--reveal-y": `${yOffset}px`,
  } as CSSProperties;

  return (
    <div
      ref={hostRef}
      className={`${styles.reveal} ${visible ? styles.revealVisible : ""} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

type SpotlightCardProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "article" | "figure";
};

/** 鼠标追踪黑曜石微光卡片：光标滑过时在边框与表面投射克制蓝银金属高光 */
export function SpotlightCard({
  children,
  className = "",
  as = "div",
}: SpotlightCardProps) {
  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const posX = event.clientX - rect.left;
    const posY = event.clientY - rect.top;
    event.currentTarget.style.setProperty("--mx", `${posX}px`);
    event.currentTarget.style.setProperty("--my", `${posY}px`);
  }, []);

  const combinedClass = `${styles.spotlightCard} ${className}`;

  if (as === "article") {
    return (
      <article className={combinedClass} onPointerMove={handlePointerMove}>
        {children}
      </article>
    );
  }
  if (as === "figure") {
    return (
      <figure className={combinedClass} onPointerMove={handlePointerMove}>
        {children}
      </figure>
    );
  }
  return (
    <div className={combinedClass} onPointerMove={handlePointerMove}>
      {children}
    </div>
  );
}

type SpecTickerProps = {
  items: readonly string[];
};

/** 硬件参数横带：连接不同叙事章节的精密工程节奏条 */
export function SpecTicker({ items }: SpecTickerProps) {
  const doubled = [...items, ...items];
  return (
    <div className={styles.tickerBand} aria-hidden="true">
      <div className={styles.tickerTrack}>
        {doubled.map((item, idx) => (
          <span key={`${item}-${idx}`} className={styles.tickerItem}>
            <span className={styles.tickerDot} />
            <span>{item}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export type RailActItem = {
  readonly id: string;
  readonly index: string;
  readonly label: string;
};

type ActProgressRailProps = {
  acts: readonly RailActItem[];
  activeId: string;
  scrollProgress: number;
  visible: boolean;
};

/** 顶部 1.5px 全局滚动丝线 + 右侧极简分幕跳转标尺 */
export function ActProgressRail({
  acts,
  activeId,
  scrollProgress,
  visible,
}: ActProgressRailProps) {
  const jumpToAct = useCallback((sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <>
      <div
        className={`${styles.topProgressTrack} ${visible ? styles.topProgressTrackVisible : ""}`}
        aria-hidden="true"
      >
        <div
          className={styles.topProgressFill}
          style={{ transform: `scaleX(${Math.max(0, Math.min(1, scrollProgress))})` }}
        />
      </div>

      <nav
        className={`${styles.actRail} ${visible ? styles.actRailVisible : ""}`}
        aria-label="Chapter Navigation"
      >
        {acts.map((act) => {
          const active = act.id === activeId;
          return (
            <button
              key={act.id}
              type="button"
              className={`${styles.actRailItem} ${active ? styles.actRailItemActive : ""}`}
              onClick={() => jumpToAct(act.id)}
              aria-current={active ? "location" : undefined}
            >
              <span className={styles.actRailLabel}>{act.label}</span>
              <span className={styles.actRailCode}>{act.index}</span>
              <span className={styles.actRailTick} aria-hidden="true" />
            </button>
          );
        })}
      </nav>
    </>
  );
}
