import { useEffect, useState } from "react";
import type { Locale } from "../data/glasses-data";
import styles from "./story-scene-visuals.module.css";

type StorySceneVisualsProps = {
  locale: Locale;
  activeIndex: number;
  isVoicePlaying: boolean;
  activeVoicePrompt: string;
};

type MemoryAnchorItem = {
  id: string;
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  anchorX: number;
  anchorY: number;
  accent: string;
  tag: { zh: string; en: string };
  title: { zh: string; en: string };
  detail: { zh: string; en: string };
  recallVoice: { zh: string; en: string };
};

const MEMORY_ANCHORS: readonly MemoryAnchorItem[] = [
  {
    id: "home-stairs",
    boxX: 24,
    boxY: 54,
    boxW: 208,
    boxH: 84,
    anchorX: 232,
    anchorY: 96,
    accent: "#60a5fa",
    tag: { zh: "居家记忆 · 01", en: "HOME MEMORY · 01" },
    title: { zh: "家门口 3 级玄关台阶", en: "Home Entry · 3 Steps" },
    detail: { zh: "出门下行 3 级 · 右侧木扶手", en: "3 steps down · right handrail" },
    recallVoice: {
      zh: "“已到家门口，前方 1.2 米是熟悉的 3 级下行台阶，右手边有扶手。”",
      en: "“Home entrance ahead: 3 familiar steps down in 1.2m, handrail on your right.”",
    },
  },
  {
    id: "metro-exit",
    boxX: 448,
    boxY: 54,
    boxW: 208,
    boxH: 84,
    anchorX: 448,
    anchorY: 96,
    accent: "#34d399",
    tag: { zh: "通勤熟路 · 02", en: "COMMUTE ROUTE · 02" },
    title: { zh: "地铁 A 口盲道衔接", en: "Metro Exit A Tactile" },
    detail: { zh: "出闸右转 8 米接黄色盲道", en: "Right 8m past gate to tactile" },
    recallVoice: {
      zh: "“已出地铁闸机，按您日常路线右转 8 米即可接上 A 口黄色盲道。”",
      en: "“Past metro gate: turn right 8m along your usual path to Exit A tactile paving.”",
    },
  },
  {
    id: "medicine-box",
    boxX: 24,
    boxY: 246,
    boxW: 208,
    boxH: 86,
    anchorX: 232,
    anchorY: 286,
    accent: "#a78bfa",
    tag: { zh: "桌面物品 · 03", en: "OBJECT ANCHOR · 03" },
    title: { zh: "餐桌左前 · 常用药盒", en: "Dining Table · Pill Box" },
    detail: { zh: "白色分格药盒 · 早 8:00 提醒", en: "White pill box · 8:00 AM cue" },
    recallVoice: {
      zh: "“在餐桌左前方找到您的白色分格药盒，距右手约 35 厘米。”",
      en: "“Found your white pill organizer on the front-left table, 35cm from your right hand.”",
    },
  },
  {
    id: "corner-cafe",
    boxX: 448,
    boxY: 246,
    boxW: 208,
    boxH: 86,
    anchorX: 448,
    anchorY: 286,
    accent: "#fbbf24",
    tag: { zh: "熟悉商户 · 04", en: "FAMILIAR SPOT · 04" },
    title: { zh: "街角常去咖啡馆", en: "Familiar Corner Cafe" },
    detail: { zh: "玻璃门向外拉 · 常点热美式", en: "Pull door · hot Americano" },
    recallVoice: {
      zh: "“右侧是常去的街角咖啡馆，门口无台阶，玻璃门需向外拉。”",
      en: "“Your usual corner cafe is on the right — level entry, pull the glass door outward.”",
    },
  },
  {
    id: "voice-pace",
    boxX: 242,
    boxY: 266,
    boxW: 196,
    boxH: 86,
    anchorX: 340,
    anchorY: 266,
    accent: "#38bdf8",
    tag: { zh: "交互默契 · 05", en: "VOICE HABIT · 05" },
    title: { zh: "1.15x 熟路极简播报", en: "1.15x Concise Pace" },
    detail: { zh: "干脆语速 · 熟路自动省去冗余", en: "Crisp pace · skips known cues" },
    recallVoice: {
      zh: "“识别到每日熟路，已自动切换 1.15 倍速极简播报，仅提示动态变化。”",
      en: "“Familiar daily route detected — switched to 1.15x concise cues for dynamic changes only.”",
    },
  },
];

function CornerBrackets({
  boxX,
  boxY,
  boxW,
  boxH,
  color,
  cornerLen = 12,
}: {
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  color: string;
  cornerLen?: number;
}) {
  return (
    <g stroke={color} strokeWidth="1.8" fill="none" strokeLinecap="round">
      <path d={`M ${boxX} ${boxY + cornerLen} L ${boxX} ${boxY} L ${boxX + cornerLen} ${boxY}`} />
      <path
        d={`M ${boxX + boxW - cornerLen} ${boxY} L ${boxX + boxW} ${boxY} L ${boxX + boxW} ${boxY + cornerLen}`}
      />
      <path
        d={`M ${boxX} ${boxY + boxH - cornerLen} L ${boxX} ${boxY + boxH} L ${boxX + cornerLen} ${boxY + boxH}`}
      />
      <path
        d={`M ${boxX + boxW - cornerLen} ${boxY + boxH} L ${boxX + boxW} ${boxY + boxH} L ${boxX + boxW} ${boxY + boxH - cornerLen}`}
      />
    </g>
  );
}

function MemoryCardIcon({ id, centerX, centerY, accent }: { id: string; centerX: number; centerY: number; accent: string }) {
  if (id === "home-stairs") {
    return (
      <g transform={`translate(${centerX - 16}, ${centerY - 16})`}>
        <path
          d="M 4 26 L 11 26 L 11 20 L 18 20 L 18 14 L 26 14 L 26 26 Z"
          fill="rgba(96, 165, 250, 0.22)"
          stroke={accent}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M 6 18 L 24 6 M 24 6 L 24 14 M 15 12 L 15 20" stroke="#dbeafe" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    );
  }
  if (id === "metro-exit") {
    return (
      <g transform={`translate(${centerX - 16}, ${centerY - 16})`}>
        <rect x="6" y="4" width="20" height="15" rx="4" fill="rgba(52, 211, 153, 0.18)" stroke={accent} strokeWidth="1.6" />
        <rect x="9" y="7" width="14" height="6" rx="1.5" fill="rgba(209, 250, 229, 0.75)" />
        <circle cx="11" cy="16" r="1.3" fill="#6ee7b7" />
        <circle cx="21" cy="16" r="1.3" fill="#6ee7b7" />
        <path d="M 8 28 L 12 21 M 16 28 L 16 21 M 24 28 L 20 21" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    );
  }
  if (id === "medicine-box") {
    return (
      <g transform={`translate(${centerX - 16}, ${centerY - 16})`}>
        <rect x="4" y="7" width="24" height="18" rx="4" fill="rgba(167, 139, 250, 0.2)" stroke={accent} strokeWidth="1.6" />
        <line x1="12" y1="7" x2="12" y2="25" stroke="rgba(221, 214, 254, 0.45)" strokeWidth="1.2" />
        <line x1="20" y1="7" x2="20" y2="25" stroke="rgba(221, 214, 254, 0.45)" strokeWidth="1.2" />
        <path d="M 16 12.5 L 16 19.5 M 12.5 16 L 19.5 16" stroke="#ede9fe" strokeWidth="1.9" strokeLinecap="round" />
      </g>
    );
  }
  if (id === "corner-cafe") {
    return (
      <g transform={`translate(${centerX - 16}, ${centerY - 16})`}>
        <path d="M 11 6 C 11 8, 13 8.5, 12 10.5 M 17 5.5 C 17 7.5, 19 8, 18 10.5" stroke="#fde68a" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        <path
          d="M 7 13 L 21 13 L 19.5 23 C 19.2 24.8, 17.8 26, 16 26 L 12 26 C 10.2 26, 8.8 24.8, 8.5 23 Z"
          fill="rgba(251, 191, 36, 0.22)"
          stroke={accent}
          strokeWidth="1.6"
        />
        <path d="M 21 15 L 24 15 C 25.5 15, 26.5 16.2, 26.5 17.6 C 26.5 19, 25.5 20.2, 24 20.2 L 20.2 20.2" stroke={accent} strokeWidth="1.5" fill="none" />
      </g>
    );
  }
  return (
    <g transform={`translate(${centerX - 16}, ${centerY - 16})`}>
      <path
        d="M 5 17 L 5 15 M 9 21 L 9 11 M 13 24 L 13 8 M 17 19 L 17 13 M 21 22 L 21 10 M 25 18 L 25 14"
        stroke={accent}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  );
}

export function StorySceneVisuals({
  locale,
  activeIndex,
  isVoicePlaying,
  activeVoicePrompt,
}: StorySceneVisualsProps) {
  const [greenSeconds, setGreenSeconds] = useState(11);
  const [selectedMemory, setSelectedMemory] = useState(0);
  const [isMemoryHovered, setIsMemoryHovered] = useState(false);

  useEffect(() => {
    if (activeIndex !== 0) return undefined;
    const timer = window.setInterval(() => {
      setGreenSeconds((prev) => (prev <= 7 ? 12 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex !== 3 || isMemoryHovered) return undefined;
    const timer = window.setInterval(() => {
      setSelectedMemory((prev) => (prev + 1) % MEMORY_ANCHORS.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [activeIndex, isMemoryHovered]);

  const isZh = locale === "zh";
  const formattedCountdown = String(greenSeconds).padStart(2, "0");
  const activeMemoryItem = MEMORY_ANCHORS[selectedMemory] ?? MEMORY_ANCHORS[0];

  const shortSpokenCue = isVoicePlaying
    ? activeVoicePrompt
    : isZh
      ? "“前方 2.4 米斑马线绿灯，请沿盲道直行，注意右侧单车”"
      : "“Green crosswalk 2.4m ahead. Follow tactile path; bike on right.”";

  const getLayerClass = (sceneIdx: number) => {
    if (sceneIdx === activeIndex) return `${styles.sceneLayer} ${styles.sceneLayerActive}`;
    if (sceneIdx < activeIndex) return `${styles.sceneLayer} ${styles.sceneLayerPast}`;
    return styles.sceneLayer;
  };

  return (
    <div className={styles.viewportShell} role="img" aria-label="Be You Eyes Real-Time Assistive Perception Stage">
      <div className={getLayerClass(0)} aria-hidden={activeIndex !== 0}>
        <svg viewBox="0 0 680 440" className={styles.sceneSvg}>
          <defs>
            <clipPath id="scene01StreetClip">
              <rect x="18" y="44" width="644" height="336" rx="14" />
            </clipPath>
            <linearGradient id="scene01SkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#08101f" />
              <stop offset="65%" stopColor="#0d192e" />
              <stop offset="100%" stopColor="#13233f" />
            </linearGradient>
            <linearGradient id="scene01RoadGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d1522" />
              <stop offset="100%" stopColor="#080c14" />
            </linearGradient>
            <linearGradient id="scene01CorridorGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="rgba(52, 211, 153, 0.04)" />
              <stop offset="45%" stopColor="rgba(56, 189, 248, 0.22)" />
              <stop offset="100%" stopColor="rgba(52, 211, 153, 0.05)" />
            </linearGradient>
            <radialGradient id="greenLampHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(74, 222, 128, 0.9)" />
              <stop offset="45%" stopColor="rgba(34, 197, 94, 0.35)" />
              <stop offset="100%" stopColor="rgba(34, 197, 94, 0)" />
            </radialGradient>
            <linearGradient id="opticScanLineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(96, 165, 250, 0)" />
              <stop offset="50%" stopColor="rgba(147, 197, 253, 0.65)" />
              <stop offset="100%" stopColor="rgba(96, 165, 250, 0)" />
            </linearGradient>
          </defs>

          <rect x="18" y="12" width="268" height="24" rx="12" fill="rgba(14, 22, 36, 0.85)" stroke="rgba(147, 197, 253, 0.24)" />
          <circle cx="32" cy="24" r="3.5" fill="#34d399" />
          <text x="42" y="28" fill="#dbeafe" fontSize="10.5" fontFamily="SFMono-Regular, Menlo, monospace">
            {isZh ? "LIVE · OV2640 第一视角街口实况 (68°)" : "LIVE · OV2640 STREET VIEW (68° FOV)"}
          </text>

          <rect x="454" y="12" width="208" height="24" rx="12" fill="rgba(14, 22, 36, 0.85)" stroke="rgba(147, 197, 253, 0.2)" />
          <text x="558" y="28" textAnchor="middle" fill="#93c5fd" fontSize="10.5" fontFamily="SFMono-Regular, Menlo, monospace">
            {isZh ? "120ms 测距 · 3 处目标已识别" : "120ms · 3 OBJECTS DETECTED"}
          </text>

          <g clipPath="url(#scene01StreetClip)">
            <rect x="18" y="44" width="644" height="132" fill="url(#scene01SkyGrad)" />

            <path
              d="M 18 176 L 18 118 L 62 118 L 62 96 L 114 96 L 114 128 L 154 128 L 154 106 L 204 106 L 204 176 Z"
              fill="#0a1220"
              stroke="rgba(148, 184, 240, 0.12)"
            />
            <path
              d="M 468 176 L 468 110 L 522 110 L 522 88 L 584 88 L 584 118 L 662 118 L 662 176 Z"
              fill="#0a1220"
              stroke="rgba(148, 184, 240, 0.12)"
            />
            <g fill="rgba(186, 214, 255, 0.16)">
              <rect x="74" y="108" width="8" height="5" rx="1" />
              <rect x="90" y="108" width="8" height="5" rx="1" />
              <rect x="74" y="120" width="8" height="5" rx="1" />
              <rect x="166" y="118" width="10" height="5" rx="1" />
              <rect x="536" y="100" width="9" height="5" rx="1" />
              <rect x="554" y="100" width="9" height="5" rx="1" />
              <rect x="536" y="114" width="9" height="5" rx="1" />
              <rect x="606" y="130" width="12" height="5" rx="1" />
            </g>

            <rect x="18" y="174" width="644" height="206" fill="url(#scene01RoadGrad)" />
            <polygon points="18,174 214,174 42,380 18,380" fill="#111a2b" stroke="rgba(148, 184, 240, 0.2)" />
            <polygon points="396,174 662,174 662,380 520,380" fill="#131e31" />
            <polygon
              points="384,174 396,174 520,380 492,380"
              fill="#22324d"
              stroke="rgba(251, 191, 36, 0.55)"
              strokeWidth="1.3"
            />
            <line x1="436" y1="240" x2="662" y2="240" stroke="rgba(148, 184, 240, 0.1)" strokeWidth="1" />
            <line x1="478" y1="310" x2="662" y2="310" stroke="rgba(148, 184, 240, 0.12)" strokeWidth="1" />

            <line x1="300" y1="174" x2="120" y2="380" stroke="rgba(148, 184, 240, 0.08)" strokeWidth="1" />
            <line x1="300" y1="174" x2="412" y2="380" stroke="rgba(148, 184, 240, 0.08)" strokeWidth="1" />
            <line x1="212" y1="196" x2="394" y2="196" stroke="rgba(148, 184, 240, 0.14)" strokeDasharray="4 4" />

            <polygon points="274,186 322,186 354,380 218,380" fill="url(#scene01CorridorGrad)" />

            <g fill="rgba(226, 238, 255, 0.84)" stroke="rgba(147, 197, 253, 0.3)" strokeWidth="0.6">
              <polygon points="178,214 202,214 176,258 142,258" />
              <polygon points="216,214 240,214 224,258 192,258" />
              <polygon points="254,214 278,214 272,258 240,258" />
              <polygon points="292,214 316,214 320,258 288,258" />
              <polygon points="330,214 354,214 368,258 336,258" />
              <polygon points="368,214 392,214 416,258 384,258" />
            </g>

            <path
              className={styles.corridorChevronC}
              d="M 284 204 L 296 195 L 308 204"
              fill="none"
              stroke="#6ee7b7"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className={styles.corridorChevronB}
              d="M 280 232 L 295 221 L 310 232"
              fill="none"
              stroke="#6ee7b7"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className={styles.corridorChevronA}
              d="M 274 262 L 293 249 L 312 262"
              fill="none"
              stroke="#34d399"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <g>
              <polygon
                points="266,268 314,268 318,292 260,292"
                fill="rgba(245, 158, 11, 0.34)"
                stroke="#fbbf24"
                strokeWidth="1.4"
              />
              {[273, 285, 297, 308].map((dotX) =>
                [275, 285].map((dotY) => (
                  <circle key={`${dotX}-${dotY}`} cx={dotX} cy={dotY} r="2.1" fill="#fde047" />
                )),
              )}

              <polygon
                points="260,295 318,295 330,380 242,380"
                fill="rgba(234, 179, 8, 0.26)"
                stroke="#f59e0b"
                strokeWidth="1.5"
              />
              <line x1="254" y1="334" x2="324" y2="334" stroke="rgba(253, 224, 71, 0.45)" strokeWidth="1.1" />
              <line x1="270" y1="299" x2="256" y2="377" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" />
              <line x1="283" y1="299" x2="276" y2="377" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" />
              <line x1="296" y1="299" x2="296" y2="377" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" />
              <line x1="309" y1="299" x2="316" y2="377" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" />
            </g>

            <g>
              <rect x="448" y="68" width="6" height="134" rx="2" fill="#293852" stroke="rgba(186, 214, 255, 0.35)" strokeWidth="1" />
              <ellipse cx="451" cy="202" rx="10" ry="3.5" fill="#1c283d" />
              <rect x="332" y="72" width="120" height="5" rx="2.5" fill="#2e3f5c" stroke="rgba(186, 214, 255, 0.3)" strokeWidth="0.9" />

              <rect
                x="338"
                y="58"
                width="38"
                height="90"
                rx="10"
                fill="#0d131f"
                stroke="rgba(196, 218, 255, 0.48)"
                strokeWidth="1.4"
              />
              <circle cx="357" cy="76" r="9" fill="#47171d" stroke="#991b1b" strokeWidth="1.2" />
              <path d="M 347 74 A 10 8 0 0 1 367 74" fill="none" stroke="#64748b" strokeWidth="1.5" />
              <circle cx="357" cy="103" r="9" fill="#4a3511" stroke="#b45309" strokeWidth="1.2" />
              <path d="M 347 101 A 10 8 0 0 1 367 101" fill="none" stroke="#64748b" strokeWidth="1.5" />
              <circle cx="357" cy="130" r="24" fill="url(#greenLampHalo)" className={styles.signalGlowPulse} />
              <circle cx="357" cy="130" r="9.5" fill="#22c55e" stroke="#bbf7d0" strokeWidth="1.5" />
              <circle cx="354.5" cy="127.5" r="3" fill="#dcfce7" />
              <path d="M 347 127 A 10 8 0 0 1 367 127" fill="none" stroke="#94a3b8" strokeWidth="1.5" />

              <rect
                x="384"
                y="64"
                width="54"
                height="80"
                rx="9"
                fill="#0d131f"
                stroke="rgba(110, 231, 183, 0.55)"
                strokeWidth="1.3"
              />
              <line x1="388" y1="109" x2="434" y2="109" stroke="rgba(148, 184, 240, 0.2)" strokeWidth="1" />
              <circle cx="411" cy="75" r="3.6" fill="#4ade80" />
              <path
                d="M 411 80 L 409 92 M 411 83 L 403 89 M 411 83 L 419 88 M 409 92 L 403 103 M 409 92 L 417 103"
                stroke="#4ade80"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text
                x="411"
                y="133"
                textAnchor="middle"
                fill="#4ade80"
                fontSize="19"
                fontWeight="700"
                fontFamily="SFMono-Regular, Menlo, monospace"
              >
                {formattedCountdown}
              </text>
            </g>

            <g>
              <path d="M 480 318 L 480 342" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M 477 321 L 480 317 L 483 321 M 477 339 L 480 343 L 483 339" fill="none" stroke="#fbbf24" strokeWidth="1.4" />

              <g opacity="0.92">
                <circle cx="606" cy="316" r="24" fill="rgba(15, 23, 42, 0.55)" stroke="#94a3b8" strokeWidth="2.6" />
                <circle cx="606" cy="316" r="19" fill="none" stroke="rgba(203, 213, 225, 0.35)" strokeDasharray="3 4" />
                <circle cx="606" cy="316" r="3" fill="#e2e8f0" />
                <path
                  d="M 606 316 L 594 268 L 583 266 M 597 280 L 634 292 L 644 316"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>

              <ellipse cx="543" cy="348" rx="16" ry="5" fill="rgba(0, 0, 0, 0.55)" />
              <rect x="531" y="272" width="24" height="74" rx="10" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.3" />
              <ellipse cx="543" cy="274" rx="11.5" ry="4.5" fill="#475569" />
              <rect x="532" y="287" width="22" height="8" rx="2" fill="#fbbf24" />
              <rect x="532" y="304" width="22" height="8" rx="2" fill="#fbbf24" />
            </g>

            <rect
              x="328"
              y="52"
              width="118"
              height="100"
              rx="8"
              fill="rgba(16, 185, 129, 0.05)"
              stroke="rgba(52, 211, 153, 0.28)"
              strokeDasharray="4 4"
            />
            <CornerBrackets boxX={328} boxY={52} boxW={118} boxH={100} color="#34d399" />
            <line x1="446" y1="82" x2="466" y2="82" stroke="#34d399" strokeWidth="1.2" />
            <rect x="466" y="56" width="184" height="46" rx="10" fill="rgba(8, 18, 24, 0.9)" stroke="rgba(52, 211, 153, 0.55)" />
            <text x="476" y="75" fill="#6ee7b7" fontSize="11.5" fontWeight="600">
              {isZh ? `信号灯：绿灯通行 · ${greenSeconds}s` : `SIGNAL: GREEN WALK · ${greenSeconds}s`}
            </text>
            <text x="476" y="92" fill="rgba(209, 250, 229, 0.78)" fontSize="10" fontFamily="SFMono-Regular, Menlo, monospace">
              {isZh ? "行人步行灯亮 · 置信度 99.4%" : "PEDESTRIAN ON · CONF 99.4%"}
            </text>

            <rect
              x="130"
              y="206"
              width="294"
              height="92"
              rx="8"
              fill="rgba(56, 189, 248, 0.05)"
              stroke="rgba(96, 165, 250, 0.28)"
              strokeDasharray="4 4"
            />
            <CornerBrackets boxX={130} boxY={206} boxW={294} boxH={92} color="#60a5fa" />
            <line x1="168" y1="206" x2="168" y2="194" stroke="#60a5fa" strokeWidth="1.2" />
            <rect x="30" y="148" width="214" height="46" rx="10" fill="rgba(10, 17, 30, 0.9)" stroke="rgba(96, 165, 250, 0.55)" />
            <text x="40" y="167" fill="#93c5fd" fontSize="11.5" fontWeight="600">
              {isZh ? "斑马线 + 黄色盲道 · 正前 2.4m" : "CROSSWALK & TACTILE · 2.4m"}
            </text>
            <text x="40" y="184" fill="rgba(219, 234, 254, 0.78)" fontSize="10" fontFamily="SFMono-Regular, Menlo, monospace">
              {isZh ? "安全直行走廊 · 偏航 0.0°" : "SAFE WALK CORRIDOR · YAW 0.0°"}
            </text>

            <rect
              x="468"
              y="250"
              width="180"
              height="114"
              rx="8"
              fill="rgba(245, 158, 11, 0.06)"
              stroke="rgba(251, 191, 36, 0.32)"
              strokeDasharray="4 4"
            />
            <CornerBrackets boxX={468} boxY={250} boxW={180} boxH={114} color="#fbbf24" />
            <rect x="462" y="196" width="188" height="46" rx="10" fill="rgba(24, 18, 10, 0.9)" stroke="rgba(251, 191, 36, 0.55)" />
            <text x="472" y="215" fill="#fcd34d" fontSize="11.5" fontWeight="600">
              {isZh ? "台阶(14cm) & 路桩单车 · 1.1m" : "CURB(14cm) & BIKE/POST · 1.1m"}
            </text>
            <text x="472" y="232" fill="rgba(254, 243, 199, 0.8)" fontSize="10" fontFamily="SFMono-Regular, Menlo, monospace">
              {isZh ? "右侧障碍提示 · 请沿盲道靠左" : "RIGHT OBSTACLE · KEEP LEFT"}
            </text>

            <line
              x1="24"
              y1="54"
              x2="656"
              y2="54"
              stroke="url(#opticScanLineGrad)"
              strokeWidth="2"
              className={styles.opticScanBeam}
            />
          </g>

          <rect x="18" y="44" width="644" height="336" rx="14" fill="none" stroke="rgba(147, 197, 253, 0.22)" />

          <rect x="18" y="388" width="644" height="38" rx="11" fill="rgba(12, 19, 32, 0.92)" stroke="rgba(96, 165, 250, 0.28)" />
          <circle cx="38" cy="407" r="5" fill="rgba(52, 211, 153, 0.22)" stroke="#34d399" strokeWidth="1.4" />
          <text x="52" y="411" fill="#e2e8f0" fontSize="11.5">
            {isZh
              ? `实时语音解译：“正前 2.4 米斑马线，绿灯余 ${greenSeconds} 秒；右侧 1.1 米有台阶与单车，请沿盲道直行。”`
              : `AI Voice Cue: “Crosswalk 2.4m ahead, green ${greenSeconds}s left; curb & bike 1.1m right — follow tactile path.”`}
          </text>
        </svg>
      </div>

      <div className={getLayerClass(1)} aria-hidden={activeIndex !== 1}>
        <svg viewBox="0 0 680 440" className={styles.sceneSvg}>
          <defs>
            <linearGradient id="beamConeGrad" x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0%" stopColor="rgba(96, 165, 250, 0.55)" />
              <stop offset="65%" stopColor="rgba(56, 189, 248, 0.22)" />
              <stop offset="100%" stopColor="rgba(56, 189, 248, 0.02)" />
            </linearGradient>
            <linearGradient id="headProfileGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="rgba(26, 38, 62, 0.72)" />
              <stop offset="100%" stopColor="rgba(11, 16, 28, 0.9)" />
            </linearGradient>
          </defs>

          <rect x="18" y="12" width="292" height="24" rx="12" fill="rgba(14, 22, 36, 0.85)" stroke="rgba(147, 197, 253, 0.24)" />
          <circle cx="32" cy="24" r="3.5" fill="#38bdf8" />
          <text x="42" y="28" fill="#dbeafe" fontSize="10.5" fontFamily="SFMono-Regular, Menlo, monospace">
            {isZh ? "MAX98357A 近耳定向声束 + 开放耳道实况" : "MAX98357A OPEN-EAR DUAL-AUDIO PROFILE"}
          </text>

          <rect x="442" y="12" width="220" height="24" rx="12" fill="rgba(14, 22, 36, 0.85)" stroke="rgba(52, 211, 153, 0.3)" />
          <text x="552" y="28" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontFamily="SFMono-Regular, Menlo, monospace">
            {isZh ? "耳道堵塞 0% · 环境车流 100% 入耳" : "0% EAR BLOCK · 100% TRAFFIC SOUND"}
          </text>

          <rect x="18" y="44" width="644" height="336" rx="14" fill="rgba(9, 13, 22, 0.76)" stroke="rgba(147, 197, 253, 0.2)" />

          <g>
            <path
              d="M 152 366 L 146 318 C 122 316, 98 310, 92 294 C 89 286, 94 277, 90 270 C 84 264, 86 254, 93 248 C 85 243, 86 234, 94 228 L 72 214 C 66 210, 67 201, 74 194 L 94 166 C 95 142, 106 112, 132 90 C 166 64, 226 64, 264 94 C 296 120, 304 168, 294 218 C 287 254, 272 284, 264 316 L 266 366 Z"
              fill="url(#headProfileGrad)"
              stroke="rgba(165, 198, 255, 0.38)"
              strokeWidth="1.6"
            />

            <path
              d="M 178 148 A 66 40 0 0 1 268 152"
              fill="none"
              stroke="rgba(148, 184, 240, 0.36)"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            <text x="224" y="138" textAnchor="middle" fill="rgba(186, 214, 255, 0.72)" fontSize="9.5" fontFamily="SFMono-Regular, Menlo, monospace">
              {isZh ? "外部防漏音衰减 -18dB" : "PRIVACY SHIELD -18dB"}
            </text>

            <rect x="82" y="168" width="18" height="32" rx="4" fill="rgba(56, 189, 248, 0.16)" stroke="#93c5fd" strokeWidth="1.8" />
            <path
              d="M 98 175 L 254 178 C 272 178, 282 190, 284 216 L 281 236"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M 100 175 L 252 178"
              fill="none"
              stroke="#60a5fa"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <rect x="206" y="179" width="26" height="6" rx="3" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1" />

            <polygon points="219,185 198,236 248,236" fill="url(#beamConeGrad)" />
            <path
              d="M 209 199 A 18 14 0 0 0 231 199"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="1.8"
              className={`${styles.beamArcA} ${isVoicePlaying ? styles.beamBoost : ""}`}
            />
            <path
              d="M 204 211 A 26 20 0 0 0 238 211"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.8"
              className={`${styles.beamArcB} ${isVoicePlaying ? styles.beamBoost : ""}`}
            />
            <path
              d="M 199 223 A 34 24 0 0 0 245 223"
              fill="none"
              stroke="#bae6fd"
              strokeWidth="1.8"
              className={`${styles.beamArcC} ${isVoicePlaying ? styles.beamBoost : ""}`}
            />

            <path
              d="M 224 202 C 244 196, 258 214, 253 240 C 249 260, 236 272, 224 266 C 217 262, 216 252, 220 246"
              fill="rgba(22, 32, 52, 0.85)"
              stroke="#93c5fd"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M 228 212 C 240 210, 246 224, 241 240"
              fill="none"
              stroke="rgba(147, 197, 253, 0.55)"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <circle cx="229" cy="236" r="10" fill="rgba(52, 211, 153, 0.2)" stroke="#34d399" strokeWidth="2" />
            <circle cx="229" cy="236" r="4" fill="#6ee7b7" />

            <line x1="221" y1="243" x2="176" y2="314" stroke="rgba(52, 211, 153, 0.55)" strokeWidth="1.2" />
            <rect x="36" y="314" width="214" height="48" rx="10" fill="rgba(8, 22, 22, 0.9)" stroke="rgba(52, 211, 153, 0.55)" />
            <text x="48" y="334" fill="#6ee7b7" fontSize="11.5" fontWeight="600">
              {isZh ? "全开放耳道 · 零堵塞零压迫" : "100% Open Ear Canal · Zero Block"}
            </text>
            <text x="48" y="351" fill="rgba(209, 250, 229, 0.8)" fontSize="10">
              {isZh ? "导航语音与街区真声在此自然融合" : "Navigation voice & street audio blend naturally"}
            </text>
          </g>

          <path
            d="M 348 222 C 306 222, 274 230, 241 235"
            fill="none"
            stroke="#34d399"
            strokeWidth="2"
            className={styles.ambientWavePath}
          />
          <path
            d="M 348 318 C 302 312, 268 274, 240 241"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2"
            className={styles.ambientWavePath}
          />
          <path d="M 262 222 A 22 22 0 0 0 260 252" fill="none" stroke="rgba(52, 211, 153, 0.65)" strokeWidth="1.5" />
          <path d="M 278 216 A 32 32 0 0 0 275 262" fill="none" stroke="rgba(251, 191, 36, 0.55)" strokeWidth="1.5" />

          <line x1="232" y1="181" x2="336" y2="108" stroke="rgba(96, 165, 250, 0.55)" strokeWidth="1.3" />
          <rect x="336" y="56" width="310" height="106" rx="12" fill="rgba(12, 20, 36, 0.92)" stroke="rgba(96, 165, 250, 0.55)" />
          <text x="350" y="78" fill="#93c5fd" fontSize="12" fontWeight="600">
            {isZh ? "① 镜腿 32° 定向导航声束 (MAX98357A)" : "① 32° Temple Directional Voice Beam"}
          </text>
          <rect x="572" y="64" width="62" height="18" rx="9" fill="rgba(56, 189, 248, 0.18)" />
          <text x="603" y="76.5" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontFamily="SFMono-Regular, Menlo, monospace">
            I2S 24bit
          </text>
          <rect x="350" y="88" width="282" height="36" rx="8" fill="rgba(30, 58, 108, 0.34)" stroke="rgba(147, 197, 253, 0.26)" />
          <g stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round">
            <line x1="362" y1="111" x2="362" y2="101" />
            <line x1="368" y1="115" x2="368" y2="97" />
            <line x1="374" y1="112" x2="374" y2="100" />
          </g>
          <text x="384" y="110" fill="#f0f9ff" fontSize="10.5">
            {shortSpokenCue.length > (isZh ? 21 : 36)
              ? `${shortSpokenCue.slice(0, isZh ? 20 : 35)}…”`
              : shortSpokenCue}
          </text>
          <text x="350" y="146" fill="rgba(191, 219, 254, 0.72)" fontSize="10.5">
            {isZh ? "悬空投射至耳廓上方 · 清晰温和且旁人不可闻" : "Projected above ear canal · crisp, calm & private"}
          </text>

          <rect x="348" y="174" width="298" height="92" rx="12" fill="rgba(10, 24, 22, 0.88)" stroke="rgba(52, 211, 153, 0.48)" />
          <g transform="translate(360, 196)">
            <rect x="0" y="0" width="48" height="48" rx="10" fill="rgba(52, 211, 153, 0.14)" />
            <path
              d="M 8 28 L 11 19 C 12 16.5, 14 15, 17 15 L 29 15 C 32 15, 34 16.5, 35.5 19 L 40 28 L 41 34 L 7 34 Z"
              fill="rgba(52, 211, 153, 0.28)"
              stroke="#6ee7b7"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <line x1="12" y1="24" x2="36" y2="24" stroke="#a7f3d0" strokeWidth="1.1" />
            <circle cx="15" cy="34" r="4" fill="#0f172a" stroke="#6ee7b7" strokeWidth="1.6" />
            <circle cx="33" cy="34" r="4" fill="#0f172a" stroke="#6ee7b7" strokeWidth="1.6" />
            <circle cx="10" cy="28" r="1.5" fill="#fef08a" />
          </g>
          <text x="420" y="202" fill="#6ee7b7" fontSize="12" fontWeight="600">
            {isZh ? "② 左后方转弯车流声 · 6.5m" : "② Turning Car Traffic · 6.5m"}
          </text>
          <text x="420" y="223" fill="#e2e8f0" fontSize="11">
            {isZh ? "68 dB 胎噪与鸣笛方位 100% 原生入耳" : "68 dB tire & horn direction heard 100% naturally"}
          </text>
          <text x="420" y="244" fill="rgba(167, 243, 208, 0.72)" fontSize="10.5">
            {isZh ? "不经麦克风延迟转录，第一时间预判避让" : "Zero mic latency — instant spatial hazard awareness"}
          </text>

          <rect x="348" y="278" width="298" height="90" rx="12" fill="rgba(24, 19, 10, 0.88)" stroke="rgba(251, 191, 36, 0.46)" />
          <g transform="translate(360, 299)">
            <rect x="0" y="0" width="48" height="48" rx="10" fill="rgba(251, 191, 36, 0.14)" />
            <circle cx="14" cy="32" r="7" fill="none" stroke="#fcd34d" strokeWidth="1.7" />
            <circle cx="34" cy="32" r="7" fill="none" stroke="#fcd34d" strokeWidth="1.7" />
            <path
              d="M 14 32 L 22 20 L 32 20 L 24 32 Z M 32 20 L 34 32 M 30 15 L 35 15 L 32 20 M 19 17 L 24 17"
              fill="none"
              stroke="#fde68a"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M 36 10 A 6 6 0 0 1 41 15 M 38 7 A 9 9 0 0 1 44 14" fill="none" stroke="#fbbf24" strokeWidth="1.3" />
          </g>
          <text x="420" y="305" fill="#fcd34d" fontSize="12" fontWeight="600">
            {isZh ? "③ 人行道单车铃声与脚步 · 3.2m" : "③ Sidewalk Bicycle Bell · 3.2m"}
          </text>
          <text x="420" y="326" fill="#e2e8f0" fontSize="11">
            {isZh ? "54 dB 近距单车清脆铃声直达开放耳道" : "54 dB nearby bike bell enters open ear directly"}
          </text>
          <text x="420" y="347" fill="rgba(254, 243, 199, 0.72)" fontSize="10.5">
            {isZh ? "保留双耳天然空间听觉，绝不与外界隔绝" : "Preserves natural binaural distance & direction"}
          </text>

          <rect x="18" y="388" width="644" height="38" rx="11" fill="rgba(12, 19, 32, 0.92)" stroke="rgba(147, 197, 253, 0.24)" />
          <text x="34" y="411" fill="#6ee7b7" fontSize="11.5" fontWeight="500">
            {isZh
              ? "✓ Be You Eyes 开放声场：导航语音 + 车流单车方位双双清晰"
              : "✓ Be You Eyes Open-Ear: Clear AI cues + full street traffic sound"}
          </text>
          <text x="394" y="411" fill="rgba(248, 113, 113, 0.88)" fontSize="11">
            {isZh ? "✕ 传统入耳式耳机：堵住耳道，易漏听后方来车" : "✕ In-Ear Buds: Blocks traffic cues"}
          </text>
        </svg>
      </div>

      <div className={getLayerClass(2)} aria-hidden={activeIndex !== 2}>
        <svg viewBox="0 0 680 440" className={styles.sceneSvg}>
          <defs>
            <clipPath id="gaitPlotClip">
              <rect x="34" y="336" width="612" height="76" rx="8" />
            </clipPath>
          </defs>

          <rect x="18" y="12" width="298" height="24" rx="12" fill="rgba(14, 22, 36, 0.85)" stroke="rgba(147, 197, 253, 0.24)" />
          <circle cx="32" cy="24" r="3.5" fill="#60a5fa" />
          <text x="42" y="28" fill="#dbeafe" fontSize="10.5" fontFamily="SFMono-Regular, Menlo, monospace">
            {isZh ? "ICM-42688 · 1,000Hz 步行稳像与跌倒守护" : "ICM-42688 · 1kHz STABILIZATION & FALL GUARD"}
          </text>

          <rect x="420" y="12" width="242" height="24" rx="12" fill="rgba(14, 22, 36, 0.85)" stroke="rgba(147, 197, 253, 0.2)" />
          <text x="541" y="28" textAnchor="middle" fill="#93c5fd" fontSize="10" fontFamily="SFMono-Regular, Menlo, monospace">
            PITCH +1.8° · ROLL -0.2° · GUARD ON
          </text>

          <rect x="18" y="48" width="404" height="236" rx="14" fill="rgba(10, 15, 26, 0.86)" stroke="rgba(147, 197, 253, 0.24)" />
          <text x="34" y="72" fill="#e2e8f0" fontSize="12.5" fontWeight="600">
            {isZh ? "① 步行颠簸实时稳像对比 (1,000Hz 反向姿态补偿)" : "① Walking Bounce vs 1kHz Horizon Stabilization"}
          </text>

          <g transform="translate(166, 80)">
            <path
              d="M 6 12 C 18 9, 40 9, 48 13 C 51 14, 57 14, 60 13 C 68 9, 90 9, 102 12 L 104 16 L 98 18 C 96 28, 88 33, 76 33 C 64 33, 59 26, 57 18 L 51 18 C 49 26, 44 33, 32 33 C 20 33, 12 28, 10 18 L 4 16 Z"
              fill="rgba(30, 46, 74, 0.72)"
              stroke="#93c5fd"
              strokeWidth="1.4"
            />
            <circle cx="99" cy="14" r="3.2" fill="#34d399" />
            <circle cx="99" cy="14" r="7" fill="none" stroke="rgba(52, 211, 153, 0.5)" strokeWidth="1" />
            <text x="112" y="18" fill="#6ee7b7" fontSize="9.5" fontFamily="SFMono-Regular, Menlo, monospace">
              ICM-42688
            </text>
          </g>

          <line x1="36" y1="176" x2="136" y2="176" stroke="rgba(56, 189, 248, 0.45)" strokeWidth="1.3" />
          <line x1="304" y1="176" x2="404" y2="176" stroke="rgba(56, 189, 248, 0.45)" strokeWidth="1.3" />
          <text x="40" y="171" fill="rgba(125, 211, 252, 0.75)" fontSize="9.5" fontFamily="SFMono-Regular, Menlo, monospace">
            0° HORIZON
          </text>
          <line x1="96" y1="146" x2="122" y2="146" stroke="rgba(148, 184, 240, 0.25)" strokeWidth="1" />
          <line x1="318" y1="146" x2="344" y2="146" stroke="rgba(148, 184, 240, 0.25)" strokeWidth="1" />
          <line x1="96" y1="206" x2="122" y2="206" stroke="rgba(148, 184, 240, 0.25)" strokeWidth="1" />
          <line x1="318" y1="206" x2="344" y2="206" stroke="rgba(148, 184, 240, 0.25)" strokeWidth="1" />

          <g transform="translate(184, 138)">
            <rect x="27" y="4" width="18" height="42" rx="5" fill="#111827" stroke="rgba(191, 219, 254, 0.45)" strokeWidth="1.1" />
            <circle cx="36" cy="13" r="3.5" fill="#4c1d24" />
            <circle cx="36" cy="25" r="3.5" fill="#4d3814" />
            <circle cx="36" cy="37" r="4" fill="#22c55e" />
            <polygon points="8,56 17,56 13,68 2,68" fill="rgba(226, 238, 255, 0.75)" />
            <polygon points="23,56 32,56 30,68 19,68" fill="rgba(226, 238, 255, 0.75)" />
            <polygon points="38,56 47,56 49,68 38,68" fill="rgba(226, 238, 255, 0.75)" />
            <polygon points="53,56 62,56 68,68 57,68" fill="rgba(226, 238, 255, 0.75)" />
          </g>

          <g className={styles.rawJitterFrame}>
            <rect
              x="136"
              y="128"
              width="168"
              height="96"
              rx="10"
              fill="none"
              stroke="rgba(251, 191, 36, 0.72)"
              strokeWidth="1.6"
              strokeDasharray="6 5"
            />
          </g>

          <rect
            x="146"
            y="133"
            width="148"
            height="86"
            rx="9"
            fill="rgba(56, 189, 248, 0.06)"
            stroke="rgba(56, 189, 248, 0.45)"
            strokeWidth="1.4"
          />
          <CornerBrackets boxX={146} boxY={133} boxW={148} boxH={86} color="#34d399" cornerLen={11} />
          <text x="286" y="147" textAnchor="end" fill="#6ee7b7" fontSize="9.5" fontFamily="SFMono-Regular, Menlo, monospace">
            LOCKED
          </text>

          <rect x="32" y="242" width="182" height="28" rx="8" fill="rgba(28, 20, 10, 0.85)" stroke="rgba(251, 191, 36, 0.45)" />
          <line x1="42" y1="256" x2="56" y2="256" stroke="#fbbf24" strokeWidth="2" strokeDasharray="3 2" />
          <text x="63" y="260" fill="#fde68a" fontSize="10.5">
            {isZh ? "步行原始抖动 ±6.8° (易糊)" : "Raw Gait Bounce ±6.8°"}
          </text>

          <rect x="224" y="242" width="184" height="28" rx="8" fill="rgba(10, 24, 28, 0.88)" stroke="rgba(52, 211, 153, 0.5)" />
          <line x1="234" y1="256" x2="248" y2="256" stroke="#34d399" strokeWidth="2.2" />
          <text x="255" y="260" fill="#a7f3d0" fontSize="10.5">
            {isZh ? "1kHz 稳像锁定 ±0.2° (清晰)" : "1kHz IMU Locked ±0.2°"}
          </text>

          <rect x="434" y="48" width="228" height="236" rx="14" fill="rgba(10, 15, 26, 0.86)" stroke="rgba(147, 197, 253, 0.24)" />
          <text x="450" y="72" fill="#e2e8f0" fontSize="12.5" fontWeight="600">
            {isZh ? "② 人体姿态与跌倒守护仪" : "② Posture & Fall-Alert Guard"}
          </text>

          <path d="M 480 186 A 68 68 0 0 1 500 138" fill="none" stroke="#ef4444" strokeWidth="7" strokeLinecap="round" />
          <path d="M 502 136 A 68 68 0 0 1 519 124" fill="none" stroke="#f59e0b" strokeWidth="7" />
          <path d="M 521 123 A 68 68 0 0 1 575 123" fill="none" stroke="#22c55e" strokeWidth="7" strokeLinecap="round" />
          <path d="M 577 124 A 68 68 0 0 1 594 136" fill="none" stroke="#f59e0b" strokeWidth="7" />
          <path d="M 596 138 A 68 68 0 0 1 616 186" fill="none" stroke="#ef4444" strokeWidth="7" strokeLinecap="round" />

          <text x="548" y="109" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontFamily="SFMono-Regular, Menlo, monospace">
            {isZh ? "0° 安全直立区" : "0° SAFE"}
          </text>
          <text x="466" y="152" textAnchor="middle" fill="#fca5a5" fontSize="9">
            {isZh ? "跌倒" : "FALL"}
          </text>
          <text x="630" y="152" textAnchor="middle" fill="#fca5a5" fontSize="9">
            {isZh ? ">45°" : ">45°"}
          </text>

          <line x1="474" y1="186" x2="622" y2="186" stroke="rgba(148, 184, 240, 0.25)" strokeWidth="1.2" />
          <g className={styles.postureNeedle}>
            <line x1="548" y1="186" x2="548" y2="122" stroke="rgba(110, 231, 183, 0.65)" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx="548" cy="140" r="5" fill="#93c5fd" />
            <path
              d="M 548 147 L 548 166 M 548 152 L 539 161 M 548 152 L 557 161 M 548 166 L 542 184 M 548 166 L 554 184"
              stroke="#e0f2fe"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <circle cx="548" cy="186" r="4" fill="#34d399" />

          <rect x="448" y="200" width="200" height="28" rx="8" fill="rgba(10, 28, 22, 0.88)" stroke="rgba(52, 211, 153, 0.45)" />
          <text x="548" y="218" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="600">
            {isZh ? "当前体态倾角 4.2° · 行走平稳" : "Body Tilt 4.2° · Balanced"}
          </text>

          <rect x="448" y="236" width="200" height="36" rx="8" fill="rgba(30, 14, 18, 0.78)" stroke="rgba(248, 113, 113, 0.35)" />
          <text x="548" y="252" textAnchor="middle" fill="#fecaca" fontSize="10">
            {isZh ? "突发失衡 >45° 冲击 → <180ms" : "Sudden >45° Fall Impact → <180ms"}
          </text>
          <text x="548" y="266" textAnchor="middle" fill="rgba(254, 202, 202, 0.8)" fontSize="9.5">
            {isZh ? "自动语音确认并向家属发送定位" : "Auto voice check & emergency GPS SOS"}
          </text>

          <rect x="18" y="296" width="644" height="130" rx="14" fill="rgba(10, 15, 26, 0.88)" stroke="rgba(147, 197, 253, 0.22)" />
          <text x="36" y="320" fill="#e2e8f0" fontSize="12" fontWeight="600">
            {isZh
              ? "③ 实时步态冲击滤波曲线（步频 112 步/分 · 垂直震动滤除 94%）"
              : "③ Real-Time Gait Impact Filter (112 Steps/Min · 94% Bounce Removed)"}
          </text>
          <line x1="428" y1="316" x2="444" y2="316" stroke="#fbbf24" strokeWidth="2" />
          <text x="450" y="320" fill="#fde68a" fontSize="10.5">
            {isZh ? "脚步触地冲击" : "Step Impact"}
          </text>
          <line x1="534" y1="316" x2="550" y2="316" stroke="#38bdf8" strokeWidth="2.4" />
          <text x="556" y="320" fill="#bae6fd" fontSize="10.5">
            {isZh ? "稳像后视轴" : "Stabilized"}
          </text>

          <rect x="34" y="334" width="612" height="78" rx="9" fill="rgba(6, 10, 18, 0.85)" stroke="rgba(148, 184, 240, 0.14)" />
          <line x1="34" y1="373" x2="646" y2="373" stroke="rgba(148, 184, 240, 0.16)" strokeDasharray="4 4" />

          <g clipPath="url(#gaitPlotClip)">
            <g className={styles.gaitWaveScroll}>
              <path
                d="M 34 373 L 50 370 L 62 345 L 74 398 L 86 364 L 100 375 L 114 373 L 130 370 L 142 345 L 154 398 L 166 364 L 180 375 L 194 373 L 210 370 L 222 345 L 234 398 L 246 364 L 260 375 L 274 373 L 290 370 L 302 345 L 314 398 L 326 364 L 340 375 L 354 373 L 370 370 L 382 345 L 394 398 L 406 364 L 420 375 L 434 373 L 450 370 L 462 345 L 474 398 L 486 364 L 500 375 L 514 373 L 530 370 L 542 345 L 554 398 L 566 364 L 580 375 L 594 373 L 610 370 L 622 345 L 634 398 L 646 364 L 660 375 L 674 373 L 690 370 L 702 345 L 714 398 L 726 364"
                fill="none"
                stroke="rgba(251, 191, 36, 0.78)"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                d="M 34 373 Q 74 369, 114 373 T 194 373 T 274 373 T 354 373 T 434 373 T 514 373 T 594 373 T 674 373 T 754 373"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
              />
            </g>
          </g>
        </svg>
      </div>

      <div className={getLayerClass(3)} aria-hidden={activeIndex !== 3}>
        <svg viewBox="0 0 680 440" className={styles.sceneSvg}>
          <defs>
            <radialGradient id="memoryHubGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(96, 165, 250, 0.34)" />
              <stop offset="100%" stopColor="rgba(96, 165, 250, 0)" />
            </radialGradient>
          </defs>

          <rect x="18" y="12" width="286" height="24" rx="12" fill="rgba(14, 22, 36, 0.85)" stroke="rgba(147, 197, 253, 0.24)" />
          <circle cx="32" cy="24" r="3.5" fill="#a78bfa" />
          <text x="42" y="28" fill="#dbeafe" fontSize="10.5" fontFamily="SFMono-Regular, Menlo, monospace">
            {isZh ? "ESP32-S3 ⇄ 长期记忆图谱 · 个人生活空间地图" : "ESP32-S3 ⇄ PERSONAL LIFE MEMORY MAP"}
          </text>

          <rect x="424" y="12" width="238" height="24" rx="12" fill="rgba(14, 22, 36, 0.85)" stroke="rgba(167, 139, 250, 0.28)" />
          <text x="543" y="28" textAnchor="middle" fill="#c4b5fd" fontSize="10.5">
            {isZh ? "点击或悬停卡片 · 预览专属记忆播报" : "Click or hover card to preview recall"}
          </text>

          <rect x="18" y="44" width="644" height="330" rx="14" fill="rgba(9, 13, 23, 0.82)" stroke="rgba(147, 197, 253, 0.2)" />

          <g opacity="0.5">
            <line x1="24" y1="186" x2="656" y2="186" stroke="rgba(148, 184, 240, 0.14)" strokeWidth="18" />
            <line x1="340" y1="50" x2="340" y2="368" stroke="rgba(148, 184, 240, 0.12)" strokeWidth="16" />
            <line x1="254" y1="179" x2="254" y2="193" stroke="rgba(191, 219, 254, 0.3)" strokeWidth="2" />
            <line x1="260" y1="179" x2="260" y2="193" stroke="rgba(191, 219, 254, 0.3)" strokeWidth="2" />
            <line x1="420" y1="179" x2="420" y2="193" stroke="rgba(191, 219, 254, 0.3)" strokeWidth="2" />
            <line x1="426" y1="179" x2="426" y2="193" stroke="rgba(191, 219, 254, 0.3)" strokeWidth="2" />
          </g>

          <path
            d="M 130 138 C 190 186, 480 186, 548 138"
            fill="none"
            stroke="rgba(52, 211, 153, 0.35)"
            strokeWidth="2"
            className={styles.memoryRouteLine}
          />
          <text
            x="196"
            y="164"
            textAnchor="middle"
            fill="rgba(167, 243, 208, 0.68)"
            fontSize="9"
            fontFamily="SFMono-Regular, Menlo, monospace"
          >
            {isZh ? "常走通勤熟路轨迹" : "FAMILIAR DAILY PATH"}
          </text>

          {MEMORY_ANCHORS.map((item, idx) => {
            const isSelected = idx === selectedMemory;
            const midX = (340 + item.anchorX) * 0.5;
            const midY = item.anchorY;
            return (
              <g key={`link-${item.id}`}>
                <path
                  d={`M 340 186 Q ${midX} ${midY} ${item.anchorX} ${item.anchorY}`}
                  fill="none"
                  stroke={isSelected ? item.accent : "rgba(148, 184, 240, 0.22)"}
                  strokeWidth={isSelected ? "2.2" : "1.2"}
                  className={isSelected ? styles.memoryRouteLine : undefined}
                />
                <circle
                  cx={item.anchorX}
                  cy={item.anchorY}
                  r={isSelected ? "4.5" : "3"}
                  fill={isSelected ? item.accent : "#64748b"}
                />
              </g>
            );
          })}

          <circle cx="340" cy="186" r="64" fill="url(#memoryHubGlow)" />
          <rect
            x="266"
            y="148"
            width="148"
            height="76"
            rx="16"
            fill="rgba(15, 23, 42, 0.95)"
            stroke="rgba(147, 197, 253, 0.58)"
            strokeWidth="1.6"
          />
          <path
            d="M 314 166 C 320 164, 332 164, 336 167 L 344 167 C 348 164, 360 164, 366 166 L 364 175 C 362 179, 352 179, 347 174 L 345 169 L 335 169 L 333 174 C 328 179, 318 179, 316 175 Z"
            fill="rgba(96, 165, 250, 0.28)"
            stroke="#bae6fd"
            strokeWidth="1.2"
          />
          <text x="340" y="196" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700" fontFamily="SFMono-Regular, Menlo, monospace">
            ESP32-S3
          </text>
          <text x="340" y="213" textAnchor="middle" fill="#93c5fd" fontSize="10">
            {isZh ? "双核边缘 + 长期记忆中枢" : "Edge + Cloud Memory Hub"}
          </text>

          {MEMORY_ANCHORS.map((item, idx) => {
            const isSelected = idx === selectedMemory;
            const iconCenterX = item.boxX + 24;
            const iconCenterY = item.boxY + item.boxH * 0.5;
            const textStartX = item.boxX + 46;
            return (
              <g
                key={item.id}
                className={styles.memoryCardGroup}
                onMouseEnter={() => {
                  setIsMemoryHovered(true);
                  setSelectedMemory(idx);
                }}
                onMouseLeave={() => setIsMemoryHovered(false)}
                onClick={() => setSelectedMemory(idx)}
              >
                <rect
                  x={item.boxX}
                  y={item.boxY}
                  width={item.boxW}
                  height={item.boxH}
                  rx="12"
                  fill={isSelected ? "rgba(18, 28, 48, 0.95)" : "rgba(12, 18, 30, 0.88)"}
                  stroke={isSelected ? item.accent : "rgba(148, 184, 240, 0.24)"}
                  strokeWidth={isSelected ? "1.8" : "1.1"}
                />
                <rect
                  x={item.boxX + 8}
                  y={item.boxY + 14}
                  width="32"
                  height={item.boxH - 28}
                  rx="8"
                  fill="rgba(255, 255, 255, 0.04)"
                />
                <MemoryCardIcon id={item.id} centerX={iconCenterX} centerY={iconCenterY} accent={item.accent} />

                <text
                  x={textStartX}
                  y={item.boxY + 24}
                  fill={item.accent}
                  fontSize="9.5"
                  fontFamily="SFMono-Regular, Menlo, monospace"
                >
                  {item.tag[locale]}
                </text>
                <text x={textStartX} y={item.boxY + 46} fill="#f8fafc" fontSize="12" fontWeight="600">
                  {item.title[locale]}
                </text>
                <text x={textStartX} y={item.boxY + 66} fill="rgba(203, 213, 225, 0.82)" fontSize="9.8">
                  {item.detail[locale]}
                </text>
              </g>
            );
          })}

          <rect
            x="18"
            y="384"
            width="644"
            height="42"
            rx="11"
            fill="rgba(14, 20, 36, 0.94)"
            stroke={activeMemoryItem.accent}
            strokeWidth="1.3"
          />
          <rect x="30" y="395" width="70" height="20" rx="10" fill="rgba(167, 139, 250, 0.2)" />
          <text x="65" y="409" textAnchor="middle" fill="#ddd6fe" fontSize="10" fontWeight="600">
            {isZh ? "记忆唤醒" : "RECALL"}
          </text>
          <text x="112" y="409" fill="#f1f5f9" fontSize="11.5">
            {activeMemoryItem.recallVoice[locale]}
          </text>
        </svg>
      </div>
    </div>
  );
}
