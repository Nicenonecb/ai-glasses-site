import { useEffect, useRef } from "react";

type ParticleFieldProps = {
  className?: string;
  density?: number;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  tint: "white" | "sapphire";
  parallax: number;
  phase: number;
};

export function ParticleField({ className = "", density = 1 }: ParticleFieldProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = wrapRef.current;
    if (!container) return;

    const canvas = document.createElement("canvas");
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas.remove();
      return;
    }

    let width = 1;
    let height = 1;
    let raf = 0;
    let inView = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const particles: Particle[] = [];

    const rebuild = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const areaCount = Math.round(((width * height) / 18500) * density);
      const count = Math.max(24, Math.min(110, areaCount));
      particles.length = 0;
      for (let i = 0; i < count; i += 1) {
        const isSapphire = i % 3 === 0;
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.16,
          vy: -0.05 - Math.random() * 0.14,
          size: isSapphire ? 1.15 + Math.random() * 1.35 : 0.75 + Math.random() * 1.1,
          alpha: isSapphire ? 0.22 + Math.random() * 0.36 : 0.16 + Math.random() * 0.34,
          tint: isSapphire ? "sapphire" : "white",
          parallax: isSapphire ? 18 : 9,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    rebuild();

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointer.ty = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 },
    );
    io.observe(container);

    const ro = new ResizeObserver(rebuild);
    ro.observe(container);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const render = (now: number) => {
      raf = window.requestAnimationFrame(render);
      if (!inView) return;

      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      ctx.clearRect(0, 0, width, height);
      const t = now * 0.001;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;
        if (p.y < -12) p.y = height + 12;
        if (p.y > height + 12) p.y = -12;

        const twinkle = 0.72 + Math.sin(t * 1.3 + p.phase) * 0.28;
        const drawX = p.x + pointer.x * p.parallax;
        const drawY = p.y + pointer.y * p.parallax * 0.65;
        const a = p.alpha * twinkle;

        ctx.beginPath();
        ctx.arc(drawX, drawY, p.size, 0, Math.PI * 2);
        ctx.fillStyle =
          p.tint === "sapphire"
            ? `rgba(143, 185, 255, ${a.toFixed(3)})`
            : `rgba(244, 248, 255, ${a.toFixed(3)})`;
        ctx.fill();
      }
    };

    raf = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
      io.disconnect();
      ro.disconnect();
      canvas.remove();
    };
  }, [density]);

  return <div ref={wrapRef} className={className} aria-hidden="true" />;
}
