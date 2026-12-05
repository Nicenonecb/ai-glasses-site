import { ArrowUpRight, ChevronDown, Download, Layers } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ParticleField } from "./components/particle-field";
import {
  CAD_STRUCTURAL_PARTS,
  GLASSES_ASSETS,
  HARDWARE_MODULES,
  LAB_RECORDS,
  RESHAPING_CAPABILITIES,
  TOTAL_BOM_COST,
  UI_COPY,
  type HardwareModule,
  type Locale,
} from "./data/glasses-data";
import { Glasses3DStage } from "./effects/glasses-3d/glasses-3d-stage";
import "./App.css";

export function App() {
  const [locale, setLocale] = useState<Locale>("zh");
  const [veilCovered, setVeilCovered] = useState(true);
  const [veilKey, setVeilKey] = useState(1);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [deconstructed, setDeconstructed] = useState(false);
  const [blueprintModuleId, setBlueprintModuleId] = useState<string>(HARDWARE_MODULES[0].id);
  const [externalFocus, setExternalFocus] = useState<{ id: string; nonce: number } | null>(null);

  const copy = UI_COPY[locale];

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
    document.title =
      locale === "zh"
        ? "LUMEN ONE · 智能助盲光学眼镜"
        : "LUMEN ONE · Assistive AI Eyewear";
  }, [locale]);

  useEffect(() => {
    const onScroll = () => setHeaderScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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
          <a href="#stage" className="official-brand" aria-label="LUMEN ONE">
            <span className="official-brand__ring" aria-hidden="true" />
            <span className="official-brand__wordmark">LUMEN</span>
            <span className="official-brand__edition">ONE</span>
          </a>

          <nav className="official-nav" aria-label="Primary Navigation">
            <a href="#stage" className="official-nav__link">{copy.navStage}</a>
            <a href="#blueprint" className="official-nav__link">{copy.navBlueprint}</a>
            <a href="#capabilities" className="official-nav__link">{copy.navCapabilities}</a>
            <a href="#bom" className="official-nav__link">{copy.navBom}</a>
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

      <main>
        {/* ==================== 第一屏：风吹真丝帷幕自动揭幕 + 整机/拆解双态高定 3D 展台 ==================== */}
        <section id="stage" className="hero-stage-section">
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

          {!veilCovered && (
            <a href="#blueprint" className="stage-scroll-cue">
              <span>{copy.scrollExplore}</span>
              <ChevronDown size={13} />
            </a>
          )}
        </section>

        {/* ==================== 第二屏：透视工程拓扑与单行分段硬件检视 ==================== */}
        <section id="blueprint" className="official-section">
          <div className="section-glow--subtle" aria-hidden="true" />
          <div className="official-container">
            <div className="section-heading">
              <span className="section-eyebrow">{copy.bpEyebrow}</span>
              <h2 className="section-title">{copy.bpTitle}</h2>
              <p className="section-desc">{copy.bpDesc}</p>
            </div>

            <div className="blueprint-showcase">
              {/* 左侧：裁除原始亮青色文字横幅后的纯净 X-Ray 结构图 + 交互光点 */}
              <div className="blueprint-canvas-card obsidian-card">
                <div className="blueprint-card-topbar">
                  <span className="blueprint-card-badge">{copy.bpDiagramBadge}</span>
                  <span className="blueprint-card-active-code">
                    {activeBlueprintMod.index} · {activeBlueprintMod.model}
                  </span>
                </div>

                <div className="blueprint-viewport">
                  <div className="blueprint-coord-space">
                    <img
                      src={GLASSES_ASSETS.xrayBlueprint}
                      alt="LUMEN X-Ray Topology"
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
              </div>

              {/* 右侧：统一纯黑曜石底色 + 单行 5 格分段导航（彻底消除图二色块不统一与折行杂乱） */}
              <div className="blueprint-detail-card obsidian-card">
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
              </div>
            </div>

            <div className="metrics-strip">
              {copy.metrics.map((m) => (
                <div key={m.label} className="metric-card obsidian-card">
                  <strong className="metric-card__val">{m.val}</strong>
                  <span className="metric-card__label">{m.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== 第三屏：四大全模态无障碍核心能力 ==================== */}
        <section id="capabilities" className="official-section">
          <ParticleField className="section-particles" density={0.45} />
          <div className="official-container">
            <div className="section-heading">
              <span className="section-eyebrow">{copy.capEyebrow}</span>
              <h2 className="section-title">{copy.capTitle}</h2>
              <p className="section-desc">{copy.capDesc}</p>
            </div>

            <div className="reshaping-grid">
              {RESHAPING_CAPABILITIES.map((cap) => (
                <article key={cap.id} className="reshaping-card obsidian-card">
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
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== 第四屏：实验室实测记录与 ¥346 开源 BOM 明细表 ==================== */}
        <section id="bom" className="official-section">
          <div className="official-container">
            <div className="section-heading">
              <span className="section-eyebrow">{copy.bomEyebrow}</span>
              <h2 className="section-title">{copy.bomTitle}</h2>
              <p className="section-desc">{copy.bomDesc}</p>
            </div>

            <div className="lab-grid">
              {LAB_RECORDS.map((item) => (
                <figure key={item.id} className="lab-card obsidian-card">
                  <div className="lab-card__img-wrap">
                    <img src={item.image} alt={item.title[locale]} loading="lazy" />
                    <div className="studio-photo-vignette" aria-hidden="true" />
                    <span className="lab-card__tag">{item.tag}</span>
                  </div>
                  <figcaption className="lab-card__body">
                    <h3>{item.title[locale]}</h3>
                    <p>{item.caption[locale]}</p>
                  </figcaption>
                </figure>
              ))}
            </div>

            <div className="bom-table-card obsidian-card">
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
                {HARDWARE_MODULES.map((mod) => (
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
                        style={{ width: `${Math.max(4, mod.costRatio)}%` }}
                      />
                    </div>
                    <span className="bom-row__price">{mod.price[locale]}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="cad-pack-card obsidian-card">
              <div className="cad-pack__header">
                <div className="cad-pack__intro">
                  <span className="section-eyebrow">{copy.cadPackEyebrow}</span>
                  <h3 className="bom-table__title">{copy.cadPackTitle}</h3>
                  <p className="cad-pack__desc">{copy.cadPackDesc}</p>
                </div>
                <div className="cad-pack__actions">
                  <button
                    type="button"
                    className="cad-pack__ghost-btn"
                    onClick={() => {
                      setVeilCovered(false);
                      setDeconstructed(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    <Layers size={14} />
                    <span>{copy.cadInspectBtn}</span>
                  </button>
                  <a
                    href="/downloads/lumen-omiglass-stl-pack.zip"
                    download="lumen-omiglass-stl-pack.zip"
                    className="cad-pack__primary-btn"
                  >
                    <Download size={14} />
                    <span>{copy.cadDownloadBtn}</span>
                  </a>
                </div>
              </div>

              <div className="cad-pack__grid">
                {CAD_STRUCTURAL_PARTS.map((part) => (
                  <div key={part.code} className="cad-part-item">
                    <span className="cad-part-item__code">{part.code}</span>
                    <strong className="cad-part-item__name">{part.name[locale]}</strong>
                    <span className="cad-part-item__file">{part.file}</span>
                    <span className="cad-part-item__spec">{part.spec}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="official-footer">
        <div className="official-container official-footer__inner">
          <div className="official-footer__brand">
            <span className="official-brand__wordmark">LUMEN ONE</span>
            <p>{copy.footerTagline}</p>
          </div>
          <div className="official-footer__links">
            <button type="button" className="footer-link-btn" onClick={handleReplayVeil}>
              {copy.footerReplay}
            </button>
            <a href="#stage">{copy.navStage}</a>
            <a href="#blueprint">{copy.navBlueprint}</a>
            <a href="#bom">{copy.navBom}</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
