import { ArrowUpRight, ChevronDown, Layers, Wind } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ParticleField } from "./components/particle-field";
import {
  ActProgressRail,
  ScrollReveal,
  SpecTicker,
  SpotlightCard,
} from "./components/scroll-effects";
import { ManifestoBridge, ScrollStoryStage } from "./components/scroll-story";
import {
  FINALE_COPY,
  GLASSES_ASSETS,
  HARDWARE_MODULES,
  LAB_RECORDS,
  RESHAPING_CAPABILITIES,
  SPEC_TICKER_ITEMS,
  TOTAL_BOM_COST,
  UI_COPY,
  type HardwareModule,
  type Locale,
} from "./data/glasses-data";
import { Glasses3DStage } from "./effects/glasses-3d/glasses-3d-stage";
import "./App.css";

const SECTION_IDS = ["stage", "story", "blueprint", "capabilities", "bom"] as const;

export function App() {
  const [locale, setLocale] = useState<Locale>("zh");
  const [veilCovered, setVeilCovered] = useState(true);
  const [veilKey, setVeilKey] = useState(1);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState<string>("stage");
  const [bomInView, setBomInView] = useState(false);
  const [deconstructed, setDeconstructed] = useState(false);
  const [blueprintModuleId, setBlueprintModuleId] = useState<string>(HARDWARE_MODULES[0].id);
  const [externalFocus, setExternalFocus] = useState<{ id: string; nonce: number } | null>(null);
  const heroInnerRef = useRef<HTMLDivElement | null>(null);
  const bomTableRef = useRef<HTMLDivElement | null>(null);

  const copy = UI_COPY[locale];
  const finaleCopy = FINALE_COPY[locale];

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
    document.title =
      locale === "zh"
        ? "Be You Eyes · 智能助盲光学眼镜"
        : "Be You Eyes · Assistive AI Eyewear";
  }, [locale]);

  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      setHeaderScrolled(scrollY > 24);

      const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.max(0, Math.min(1, scrollY / docHeight)));

      const heroEl = heroInnerRef.current;
      if (heroEl) {
        const ratio = Math.max(0, Math.min(1, scrollY / Math.max(1, window.innerHeight)));
        const scaleVal = 1 - ratio * 0.045;
        const shiftY = ratio * 36;
        const opacityVal = 1 - ratio * 0.55;
        heroEl.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scaleVal.toFixed(4)})`;
        heroEl.style.opacity = opacityVal.toFixed(3);
      }

      const probeLine = window.innerHeight * 0.36;
      let current: string = SECTION_IDS[0];
      for (const sectionId of SECTION_IDS) {
        const node = document.getElementById(sectionId);
        if (!node) continue;
        const rect = node.getBoundingClientRect();
        if (rect.top <= probeLine) {
          current = sectionId;
        }
      }
      setActiveSection((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    const node = bomTableRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setBomInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.16 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const activeBlueprintMod: HardwareModule =
    HARDWARE_MODULES.find((item) => item.id === blueprintModuleId) ?? HARDWARE_MODULES[0];

  const handleUnveiled = useCallback(() => {
    setVeilCovered(false);
  }, []);

  const handleReplayVeil = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setDeconstructed(false);
    setVeilCovered(true);
    setVeilKey((k) => k + 1);
  }, []);

  const handleHeaderStageToggle = useCallback(() => {
    setVeilCovered(false);
    setDeconstructed((prev) => !prev);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleInspectIn3D = useCallback((moduleId: string) => {
    setVeilCovered(false);
    setDeconstructed(true);
    setExternalFocus({ id: moduleId, nonce: Date.now() });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className="official-root">
      {/* ==================== 极简奢品级顶栏导航（含中 / EN 实时切换） ==================== */}
      <header
        className={`official-header ${headerScrolled ? "official-header--scrolled" : ""} ${
          veilCovered ? "official-header--intro" : ""
        }`}
      >
        <div className="official-header__inner">
          <a href="#stage" className="official-brand" aria-label="Be You Eyes">
            <span className="official-brand__wordmark">Be You Eyes</span>
          </a>

          <nav className="official-nav" aria-label="Primary Navigation">
            <a
              href="#stage"
              className={`official-nav__link ${activeSection === "stage" ? "official-nav__link--active" : ""}`}
            >
              {copy.navStage}
            </a>
            <a
              href="#story"
              className={`official-nav__link ${activeSection === "story" ? "official-nav__link--active" : ""}`}
            >
              {copy.navStory}
            </a>
            <a
              href="#blueprint"
              className={`official-nav__link ${activeSection === "blueprint" ? "official-nav__link--active" : ""}`}
            >
              {copy.navBlueprint}
            </a>
            <a
              href="#capabilities"
              className={`official-nav__link ${activeSection === "capabilities" ? "official-nav__link--active" : ""}`}
            >
              {copy.navCapabilities}
            </a>
            <a
              href="#bom"
              className={`official-nav__link ${activeSection === "bom" ? "official-nav__link--active" : ""}`}
            >
              {copy.navBom}
            </a>
          </nav>

          <div className="official-header__actions">
            <div className="lang-switch" role="group" aria-label="Language Switch">
              <button
                type="button"
                className={`lang-switch__btn ${locale === "zh" ? "lang-switch__btn--active" : ""}`}
                onClick={() => setLocale("zh")}
              >
                中
              </button>
              <button
                type="button"
                className={`lang-switch__btn ${locale === "en" ? "lang-switch__btn--active" : ""}`}
                onClick={() => setLocale("en")}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              className="official-cta-btn"
              onClick={handleHeaderStageToggle}
            >
              <Layers size={13} />
              <span>{deconstructed ? copy.headerActionAssemble : copy.headerActionDeconstruct}</span>
            </button>
          </div>
        </div>
      </header>

      <ActProgressRail
        acts={copy.railActs}
        activeId={activeSection}
        scrollProgress={scrollProgress}
        visible={!veilCovered && headerScrolled}
      />

      <main>
        {/* ==================== 第一屏：风吹真丝帷幕自动揭幕 + 整机/拆解双态高定 3D 展台 ==================== */}
        <section id="stage" className="hero-stage-section">
          <div ref={heroInnerRef} className="hero-stage__inner">
            <ParticleField
              className={`hero-stage__particles ${veilCovered ? "hero-stage__particles--hidden" : ""}`}
              density={0.65}
            />

            <Glasses3DStage
              locale={locale}
              veilCovered={veilCovered}
              introKey={veilKey}
              onIntroRevealed={handleUnveiled}
              deconstructed={deconstructed}
              onDeconstructedChange={setDeconstructed}
              onReplayVeil={handleReplayVeil}
              externalFocus={externalFocus}
            />
          </div>

          {!veilCovered && (
            <a href="#manifesto" className="stage-scroll-cue">
              <span>{copy.scrollExplore}</span>
              <ChevronDown size={13} />
            </a>
          )}
        </section>

        {/* ==================== 衔接幕：滚动逐字点亮宣言 ==================== */}
        <ManifestoBridge locale={locale} />

        {/* ==================== 第二幕：四章固定滚动叙事舞台（光学 / 声场 / 姿态 / 记忆） ==================== */}
        <ScrollStoryStage locale={locale} onInspectModule={handleInspectIn3D} />

        {/* ==================== 硬件工程参数流节奏条 ==================== */}
        <SpecTicker items={SPEC_TICKER_ITEMS[locale]} />

        {/* ==================== 第三幕：透视工程拓扑与单行分段硬件检视 ==================== */}
        <section id="blueprint" className="official-section">
          <div className="section-glow--subtle" aria-hidden="true" />
          <div className="official-container">
            <ScrollReveal>
              <div className="section-heading">
                <span className="section-eyebrow">{copy.bpEyebrow}</span>
                <h2 className="section-title">{copy.bpTitle}</h2>
                <p className="section-desc">{copy.bpDesc}</p>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={90}>
              <div className="blueprint-showcase">
              {/* 左侧：裁除原始亮青色文字横幅后的纯净 X-Ray 结构图 + 交互光点 */}
              <SpotlightCard className="blueprint-canvas-card obsidian-card">
                <div className="blueprint-card-topbar">
                  <span className="blueprint-card-badge">{copy.bpDiagramBadge}</span>
                  <span className="blueprint-card-active-code">
                    {activeBlueprintMod.index} · {activeBlueprintMod.model}
                  </span>
                </div>

                <div className="blueprint-viewport">
                  <div className="blueprint-scanline" aria-hidden="true" />
                  <div className="blueprint-reticle-corners" aria-hidden="true" />
                  <div className="blueprint-coord-space">
                    <img
                      src={GLASSES_ASSETS.xrayBlueprint}
                      alt="Be You Eyes X-Ray Topology"
                      className="blueprint-image"
                      loading="lazy"
                    />
                    {HARDWARE_MODULES.map((mod) => {
                      const active = mod.id === activeBlueprintMod.id;
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          className={`blueprint-hotspot ${active ? "blueprint-hotspot--active" : ""}`}
                          style={{
                            left: `${mod.blueprintPoint.x * 100}%`,
                            top: `${mod.blueprintPoint.y * 100}%`,
                          }}
                          onClick={() => setBlueprintModuleId(mod.id)}
                          aria-label={`${mod.index} ${mod.name[locale]}`}
                        >
                          <span className="blueprint-hotspot__ring" />
                          <span className="blueprint-hotspot__core" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </SpotlightCard>

              {/* 右侧：统一纯黑曜石底色 + 单行 5 格分段导航（彻底消除图二色块不统一与折行杂乱） */}
              <SpotlightCard className="blueprint-detail-card obsidian-card">
                <div className="blueprint-seg-bar" role="tablist" aria-label="Module Selector">
                  {HARDWARE_MODULES.map((mod) => {
                    const active = mod.id === activeBlueprintMod.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        className={`blueprint-seg-btn ${active ? "blueprint-seg-btn--active" : ""}`}
                        onClick={() => setBlueprintModuleId(mod.id)}
                      >
                        <span className="blueprint-seg-btn__idx">{mod.index}</span>
                        <span className="blueprint-seg-btn__model">
                          {mod.shortTab.split(" ")[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="blueprint-selected">
                  <div className="blueprint-selected__media">
                    <img
                      src={activeBlueprintMod.image}
                      alt={activeBlueprintMod.name[locale]}
                      loading="lazy"
                    />
                    <div className="studio-photo-vignette" aria-hidden="true" />
                    <span className="blueprint-selected__price">
                      {activeBlueprintMod.price[locale]}
                    </span>
                  </div>

                  <div className="blueprint-selected__meta">
                    <span className="blueprint-selected__bay">
                      {activeBlueprintMod.bay[locale]} · {activeBlueprintMod.bus}
                    </span>
                    <h3>
                      <span>{activeBlueprintMod.name[locale]}</span>
                      <small>{activeBlueprintMod.model}</small>
                    </h3>
                    <p>{activeBlueprintMod.detail[locale]}</p>
                  </div>

                  <button
                    type="button"
                    className="blueprint-jump-btn"
                    onClick={() => handleInspectIn3D(activeBlueprintMod.id)}
                  >
                    <span>{copy.bpInspect3DBtn}</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </SpotlightCard>
              </div>
            </ScrollReveal>

            <div className="metrics-strip">
              {copy.metrics.map((metric, idx) => (
                <ScrollReveal key={metric.label} delayMs={idx * 70} yOffset={22}>
                  <SpotlightCard className="metric-card obsidian-card">
                    <strong className="metric-card__val">{metric.val}</strong>
                    <span className="metric-card__label">{metric.label}</span>
                  </SpotlightCard>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== 第四幕：四大全模态无障碍核心能力 ==================== */}
        <section id="capabilities" className="official-section">
          <ParticleField className="section-particles" density={0.45} />
          <div className="official-container">
            <ScrollReveal>
              <div className="section-heading">
                <span className="section-eyebrow">{copy.capEyebrow}</span>
                <h2 className="section-title">{copy.capTitle}</h2>
                <p className="section-desc">{copy.capDesc}</p>
              </div>
            </ScrollReveal>

            <div className="reshaping-grid">
              {RESHAPING_CAPABILITIES.map((cap, idx) => (
                <ScrollReveal key={cap.id} delayMs={idx * 85} yOffset={30}>
                  <SpotlightCard as="article" className="reshaping-card obsidian-card">
                    <div className="reshaping-card__orbit" aria-hidden="true">
                      <svg viewBox="0 0 200 200" fill="none">
                        <circle cx="100" cy="100" r="76" stroke="rgba(165, 198, 255, 0.12)" strokeWidth="1" />
                        <circle cx="100" cy="100" r="52" stroke="rgba(165, 198, 255, 0.08)" strokeDasharray="3 5" strokeWidth="1" />
                        <circle cx="100" cy="24" r="2.5" fill="#9ec5ff" />
                      </svg>
                    </div>
                    <div className="reshaping-card__top">
                      <span className="reshaping-card__idx">{cap.index[locale]}</span>
                      <span className="reshaping-card__metric">{cap.metric[locale]}</span>
                    </div>
                    <h3 className="reshaping-card__title">{cap.title[locale]}</h3>
                    <span className="reshaping-card__en">{cap.subtitle}</span>
                    <p className="reshaping-card__body">{cap.body[locale]}</p>
                  </SpotlightCard>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== 第五幕：实验室实测记录与 ¥346 开源 BOM 明细表 ==================== */}
        <section id="bom" className="official-section">
          <div className="official-container">
            <ScrollReveal>
              <div className="section-heading">
                <span className="section-eyebrow">{copy.bomEyebrow}</span>
                <h2 className="section-title">{copy.bomTitle}</h2>
                <p className="section-desc">{copy.bomDesc}</p>
              </div>
            </ScrollReveal>

            <div className="lab-grid">
              {LAB_RECORDS.map((item, idx) => (
                <ScrollReveal key={item.id} delayMs={idx * 90} yOffset={28}>
                  <SpotlightCard as="figure" className="lab-card obsidian-card">
                    <div className="lab-card__img-wrap">
                      <img src={item.image} alt={item.title[locale]} loading="lazy" />
                      <div className="studio-photo-vignette" aria-hidden="true" />
                      <span className="lab-card__tag">{item.tag}</span>
                    </div>
                    <figcaption className="lab-card__body">
                      <h3>{item.title[locale]}</h3>
                      <p>{item.caption[locale]}</p>
                    </figcaption>
                  </SpotlightCard>
                </ScrollReveal>
              ))}
            </div>

            <ScrollReveal delayMs={80}>
              <div ref={bomTableRef} className="bom-table-card obsidian-card">
              <div className="bom-table__header">
                <div>
                  <span className="section-eyebrow">{copy.bomTableEyebrow}</span>
                  <h3 className="bom-table__title">{copy.bomTableTitle}</h3>
                </div>
                <div className="bom-table__total">
                  <span>{copy.bomTotalLabel}</span>
                  <strong>{locale === "zh" ? TOTAL_BOM_COST : "¥346 (~$48)"}</strong>
                </div>
              </div>

              <div className="bom-rows">
                {HARDWARE_MODULES.map((mod, idx) => (
                  <div
                    key={mod.id}
                    className="bom-row"
                    onClick={() => handleInspectIn3D(mod.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleInspectIn3D(mod.id);
                      }
                    }}
                  >
                    <span className="bom-row__idx">{mod.index}</span>
                    <div className="bom-row__main">
                      <span className="bom-row__name">{mod.name[locale]}</span>
                      <span className="bom-row__role">{mod.role[locale]}</span>
                    </div>
                    <span className="bom-row__model">{mod.model}</span>
                    <span className="bom-row__bay">{mod.bay[locale]}</span>
                    <div className="bom-row__bar-wrap" aria-hidden="true">
                      <div
                        className="bom-row__bar"
                        style={{
                          width: bomInView ? `${Math.max(4, mod.costRatio)}%` : "0%",
                          transitionDelay: `${idx * 90}ms`,
                        }}
                      />
                    </div>
                    <span className="bom-row__price">{mod.price[locale]}</span>
                  </div>
                ))}
              </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* ==================== 终幕：余韵宣言与回环入口 ==================== */}
        <section className="finale-section">
          <div className="finale-horizon-glow" aria-hidden="true" />
          <div className="official-container">
            <ScrollReveal className="finale-inner">
              <span className="section-eyebrow">{finaleCopy.eyebrow}</span>
              <h2 className="finale-title">{finaleCopy.title}</h2>
              <p className="finale-desc">{finaleCopy.desc}</p>
              <div className="finale-actions">
                <button
                  type="button"
                  className="finale-primary-btn"
                  onClick={() => handleInspectIn3D(HARDWARE_MODULES[0].id)}
                >
                  <Layers size={14} />
                  <span>{finaleCopy.primaryBtn}</span>
                </button>
                <button
                  type="button"
                  className="finale-secondary-btn"
                  onClick={handleReplayVeil}
                >
                  <Wind size={14} />
                  <span>{finaleCopy.secondaryBtn}</span>
                </button>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      <footer className="official-footer">
        <div className="official-container official-footer__inner">
          <div className="official-footer__brand">
            <span className="official-brand__wordmark">Be You Eyes</span>
            <p>{copy.footerTagline}</p>
          </div>
          <div className="official-footer__links">
            <button type="button" className="footer-link-btn" onClick={handleReplayVeil}>
              {copy.footerReplay}
            </button>
            <a href="#stage">{copy.navStage}</a>
            <a href="#story">{copy.navStory}</a>
            <a href="#blueprint">{copy.navBlueprint}</a>
            <a href="#bom">{copy.navBom}</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
