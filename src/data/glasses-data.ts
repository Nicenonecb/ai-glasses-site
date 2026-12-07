export type Locale = "zh" | "en";

export type LocalizedText = {
  zh: string;
  en: string;
};

export type HardwareModule = {
  index: string;
  id: string;
  shortTab: string;
  name: LocalizedText;
  model: string;
  price: LocalizedText;
  priceValue: number;
  costRatio: number;
  bay: LocalizedText;
  bus: string;
  spec: LocalizedText;
  role: LocalizedText;
  detail: LocalizedText;
  image: string;
  accent: string;
  /** 在 xray-blueprint.jpg 上的归一化标注坐标 (0~1) */
  blueprintPoint: { x: number; y: number };
  /** 3D 聚焦该模块时的最佳相机角度 */
  cameraPreset: { yaw: number; pitch: number; distance: number };
};

export const GLASSES_ASSETS = {
  xrayBlueprint: "/assets/glasses/xray-blueprint.jpg",
  esp32: "/assets/glasses/esp32-s3.jpg",
  visionConsole: "/assets/glasses/vision-console.jpg",
  ov2640: "/assets/glasses/ov2640-camera.jpg",
  imu: "/assets/glasses/imu-icm42688.jpg",
  amp: "/assets/glasses/amp-max98357a.jpg",
  battery: "/assets/glasses/battery-lipo.jpg",
  breadboard: "/assets/glasses/breadboard-proto.jpg",
  frameProto: "/assets/glasses/frame-proto.jpg",
} as const;

export const HARDWARE_MODULES: HardwareModule[] = [
  {
    index: "01",
    id: "camera",
    shortTab: "OV2640",
    name: { zh: "平视微距光学模组", en: "Flush Micro Camera" },
    model: "OV2640",
    price: { zh: "¥37.6", en: "¥37.6 (~$5.2)" },
    priceValue: 37.6,
    costRatio: 10.9,
    bay: { zh: "右桩头隐式光学舱", en: "Right Lug Optical Bay" },
    bus: "DVP 8-bit · FPC",
    spec: { zh: "2MP · 68° 平视视场", en: "2MP · 68° Eye-Level FOV" },
    role: {
      zh: "第一视角连续感知盲道、信号灯与近距文字",
      en: "Continuous eye-level perception for tactile paving, signals & text",
    },
    detail: {
      zh: "4mm 蓝宝石增透微孔镜头平齐内嵌于右侧桩头，平视采集自然视线，通过沉金柔性 FPC 排线低功耗传输实时画面。",
      en: "Flush 4mm sapphire-coated micro-lens recessed into the right endpiece, capturing natural eye-level frames over a shielded FPC bus.",
    },
    image: GLASSES_ASSETS.ov2640,
    accent: "#8fb9ff",
    blueprintPoint: { x: 0.645, y: 0.768 },
    cameraPreset: { yaw: -0.46, pitch: 0.19, distance: 6.55 },
  },
  {
    index: "02",
    id: "mcu",
    shortTab: "ESP32-S3",
    name: { zh: "双核边缘计算主板", en: "Dual-Core Edge SoC" },
    model: "XIAO ESP32-S3",
    price: { zh: "¥157", en: "¥157 (~$21.8)" },
    priceValue: 157,
    costRatio: 45.4,
    bay: { zh: "右镜腿前段算力舱", en: "Right Temple Compute Bay" },
    bus: "Wi-Fi 4 / BLE 5.0",
    spec: { zh: "LX7 双核 · 240MHz", en: "Dual LX7 · 240MHz" },
    role: {
      zh: "视觉帧压缩、双向音频流与多模态无线协同中枢",
      en: "Edge hub orchestrating frame compression & low-latency multimodal audio",
    },
    detail: {
      zh: "21×17.5mm 沉金邮票孔超紧凑主板，同步调度 DVP 图像流采样、I2S 数字音频输出及长期记忆型多模态模型链路。",
      en: "Ultra-compact 21×17.5mm castellated SoC board coordinating DVP frame capture, I2S audio streaming, and cloud memory models.",
    },
    image: GLASSES_ASSETS.esp32,
    accent: "#a5b4fc",
    blueprintPoint: { x: 0.475, y: 0.812 },
    cameraPreset: { yaw: -0.72, pitch: 0.22, distance: 6.65 },
  },
  {
    index: "03",
    id: "imu",
    shortTab: "ICM-42688",
    name: { zh: "六轴惯性姿态单元", en: "6-Axis Motion IMU" },
    model: "IMU ICM-42688",
    price: { zh: "¥139", en: "¥139 (~$19.3)" },
    priceValue: 139,
    costRatio: 40.2,
    bay: { zh: "右镜腿中段姿态舱", en: "Right Temple Motion Bay" },
    bus: "SPI / I2C · 1kHz",
    spec: { zh: "6-Axis MEMS · 超低噪", en: "6-Axis MEMS · Ultra-Low Noise" },
    role: {
      zh: "毫秒级头部朝向追踪、步行稳像补偿与失衡守护",
      en: "Millisecond head-pose tracking, gait stabilization & fall detection",
    },
    detail: {
      zh: "医疗级低噪声六轴 MEMS 传感器，实时融合偏航与重力矢量，消除步行点头残影并在突发失衡瞬间触发安全预警。",
      en: "Precision 6-axis MEMS sensor fusing yaw and gravity vectors at 1kHz to compensate walking motion and detect sudden falls.",
    },
    image: GLASSES_ASSETS.imu,
    accent: "#7dd3fc",
    blueprintPoint: { x: 0.398, y: 0.716 },
    cameraPreset: { yaw: -0.88, pitch: 0.27, distance: 6.75 },
  },
  {
    index: "04",
    id: "amp",
    shortTab: "MAX98357A",
    name: { zh: "近耳定向数字功放", en: "Open-Ear Class-D Amp" },
    model: "MAX98357A",
    price: { zh: "¥12.4", en: "¥12.4 (~$1.7)" },
    priceValue: 12.4,
    costRatio: 3.5,
    bay: { zh: "右镜腿后段声学舱", en: "Right Temple Acoustic Bay" },
    bus: "I2S PCM · Direct",
    spec: { zh: "3.2W Class-D · 开放声场", en: "3.2W Class-D · Open-Ear" },
    role: {
      zh: "驱动耳际定向微扬声器，零物理遮蔽环境车流音",
      en: "Drives directional micro-speaker without blocking ambient street audio",
    },
    detail: {
      zh: "纯数字 I2S 功放直驱右耳廓上方定向发声腔，清晰传递导航语音的同时完整保留真实环境声场方位。",
      en: "Filterless I2S digital amplifier driving an open-ear acoustic chamber, preserving natural spatial hearing for safety.",
    },
    image: GLASSES_ASSETS.amp,
    accent: "#93c5fd",
    blueprintPoint: { x: 0.401, y: 0.818 },
    cameraPreset: { yaw: -1.04, pitch: 0.22, distance: 6.85 },
  },
  {
    index: "05",
    id: "battery",
    shortTab: "3.7V LiPo",
    name: { zh: "对称配重软包锂电", en: "Counterweight LiPo Cell" },
    model: "3.7V LiPo",
    price: { zh: "¥0 (复用)", en: "$0 (Reused)" },
    priceValue: 0,
    costRatio: 0,
    bay: { zh: "左镜腿平衡电芯舱", en: "Left Temple Battery Bay" },
    bus: "3.7V BMS · Type-C",
    spec: { zh: "1:1 力矩配平 · 独立电源键", en: "1:1 Mass Balance · Tactile Switch" },
    role: {
      zh: "隐藏式左镜腿反向力矩配平与全天续航供电",
      en: "Concealed left-temple counterweight balancing right-side compute mass",
    },
    detail: {
      zh: "狭长铝塑膜软包电芯内嵌于左侧镜腿，经跨眉梁微母线供电，与右侧四模组达成精密左右配重平衡，久戴不压鼻梁。",
      en: "High-density pouch cell housed in the left temple, routing power across the brow bar to achieve zero nose-bridge fatigue.",
    },
    image: GLASSES_ASSETS.battery,
    accent: "#cbd5e1",
    blueprintPoint: { x: 0.613, y: 0.413 },
    cameraPreset: { yaw: 0.52, pitch: 0.23, distance: 7.35 },
  },
];

export const TOTAL_BOM_COST = "¥346";

export const AI_VOICE_PROMPTS: Record<Locale, readonly string[]> = {
  zh: [
    "前方 2.4 米人行绿灯亮起，右侧有静止单车，请略向左偏行。",
    "检测到前方 1.1 米台阶向下三级，请放慢脚步。",
    "识别药盒说明：布洛芬缓释胶囊，每日两次，每次一粒。",
    "盲道连续畅通，前方 5 米右转进入无障碍通道。",
  ],
  en: [
    "Crosswalk signal green 2.4 meters ahead. Parked bicycle on your right; veer slightly left.",
    "Three steps descending in 1.1 meters. Please slow your pace.",
    "Label read: Ibuprofen sustained-release, one capsule twice daily after meals.",
    "Tactile path clear. Turn right in 5 meters toward the accessible entrance.",
  ],
};

export const RESHAPING_CAPABILITIES = [
  {
    id: "vision",
    index: { zh: "01 / 视觉解译", en: "01 / EGOCENTRIC VISION" },
    title: { zh: "第一视角路况与微距识读", en: "Eye-Level Scene & Micro-Text Reading" },
    subtitle: "Continuous Optical Perception",
    body: {
      zh: "平齐内嵌的微孔镜头贴合自然视线，对红绿灯、盲道断头与药盒细小文字进行低延迟语义提炼，只播报最关键的行动依据。",
      en: "The flush micro-camera aligns with natural gaze to distill crosswalk signals, obstacles, and fine print into calm, actionable cues.",
    },
    metric: { zh: "68° 平视视场", en: "68° Eye-Level FOV" },
  },
  {
    id: "acoustic",
    index: { zh: "02 / 定向声场", en: "02 / OPEN-EAR AUDIO" },
    title: { zh: "近耳开放式无遮挡听觉", en: "Zero-Occlusion Directional Acoustics" },
    subtitle: "Open-Ear Directional Acoustics",
    body: {
      zh: "双耳是感知环境风险的生命线。MAX98357A 驱动镜腿近耳定向声学腔，将语音精准投射至耳廓上方，绝不遮蔽真实车流方位音。",
      en: "Hearing is vital for street safety. A directional chamber projects crisp speech above the ear canal while keeping ambient traffic fully audible.",
    },
    metric: { zh: "零耳道压迫", en: "Zero Ear Occlusion" },
  },
  {
    id: "posture",
    index: { zh: "03 / 姿态守护", en: "03 / SPATIAL POSTURE" },
    title: { zh: "六轴空间朝向与失衡预警", en: "6-DOF Head Tracking & Fall Guard" },
    subtitle: "6-DOF Spatial & Safety Guard",
    body: {
      zh: "ICM-42688 以毫秒级精度融合角速度与重力矢量，为视觉推理补偿步行晃动与转头角度，并在突发失衡瞬间触发守护响应。",
      en: "ICM-42688 fuses angular velocity and gravity at 1kHz to stabilize walking frames, track head yaw, and trigger instant fall alerts.",
    },
    metric: { zh: "1kHz 姿态融合", en: "1kHz Sensor Fusion" },
  },
  {
    id: "memory",
    index: { zh: "04 / 记忆协同", en: "04 / MEMORY SYNERGY" },
    title: { zh: "长期空间记忆与默契陪伴", en: "Long-Term Spatial Memory" },
    subtitle: "Memory-Native Multimodal Synergy",
    body: {
      zh: "通过 ESP32-S3 无线协同具备长期记忆能力的全模态基座，沉淀常走路线、桌面物品位置与语速偏好，越使用越克制默契。",
      en: "Wireless synergy with memory-native multimodal models retains familiar routes, object placements, and preferred pacing over time.",
    },
    metric: { zh: "端云记忆协同", en: "Edge + Memory AI" },
  },
] as const;

export const LAB_RECORDS = [
  {
    id: "console",
    tag: "TELEMETRY CONSOLE",
    title: { zh: "多模态遥测协助台实测", en: "Multimodal Telemetry Console" },
    caption: {
      zh: "UDP 六轴姿态流、实时视觉推理与无障碍过街状态机联调闭环。",
      en: "Closed-loop verification of UDP 6-axis telemetry, live video inference, and crosswalk navigation states.",
    },
    image: GLASSES_ASSETS.visionConsole,
  },
  {
    id: "frame",
    tag: "STRUCTURAL PROTO",
    title: { zh: "一体式镜框与分舱走线验证", en: "Chassis & Internal Harness Fit" },
    caption: {
      zh: "验证跨眉梁隐藏排线槽、左右镜腿密封腔容积与散热分布。",
      en: "Validating concealed brow-bar routing, left/right temple bay tolerances, and thermal balance.",
    },
    image: GLASSES_ASSETS.frameProto,
  },
  {
    id: "breadboard",
    tag: "CIRCUIT BENCH",
    title: { zh: "声光链路与功耗桌面标定", en: "Acoustic & Power Bench Calibration" },
    caption: {
      zh: "装入狭长镜腿前完成 I2S 声压级、Wi-Fi 图传与整机电流标定。",
      en: "Bench-characterizing I2S acoustic gain, Wi-Fi frame throughput, and power draw prior to assembly.",
    },
    image: GLASSES_ASSETS.breadboard,
  },
] as const;

export const UI_COPY = {
  zh: {
    navStage: "空间展台",
    navStory: "感知叙事",
    navBlueprint: "透视架构",
    navCapabilities: "核心感知",
    navBom: "开源清单",
    headerActionDeconstruct: "拆解构造",
    headerActionAssemble: "合拢整机",
    veilEyebrow: "Be You Eyes",
    veilTitle: "看不见的世界，听得见",
    veilSub: "智能助盲光学眼镜",
    introHint: "轻触揭幕",
    stageEyebrow: "Be You Eyes · FLAGSHIP ASSISTIVE EYEWEAR",
    stageTitleAssembled: "形如高定光学镜，内藏全栈感知",
    stageSubAssembled: "轻量化左右配平机身 · 点击 3D 眼镜解构内部五枚精密模组",
    clickGlassesHint: "点击眼镜 · 展开内部构造",
    clickGlassesAssembleHint: "点击镜框 · 合拢整机外观",
    dockDeconstruct: "拆解内部构造",
    dockAssemble: "合拢整机外观",
    dockXray: "X-Ray 透视",
    dockVoice: "声场试听",
    dockReplayVeil: "重播揭幕",
    dockReset: "重置视角",
    scrubLabel: "拆解度",
    inspectorHeader: "INTERNAL ARCHITECTURE · ¥346 BOM",
    protocolLabel: "通信总线",
    specLabel: "核心指标",
    voiceBadge: "近耳定向声场模拟",
    voicePlayBtn: "切换播报",
    scrollExplore: "向下滑动 · 开启感知叙事",
    bpEyebrow: "INTERNAL TOPOLOGY",
    bpTitle: "毫米级分舱集成，左右力矩自然配平",
    bpDesc: "摒弃笨重外挂盒。右侧镜腿紧凑串联视觉、主控、六轴姿态与数字功放；左侧镜腿内嵌软包锂电构成对称反向配重。",
    bpDiagramBadge: "X-RAY CAD TOPOLOGY · 点击光点切换舱位",
    bpInspect3DBtn: "在顶部 3D 展台中拆解查看",
    metrics: [
      { val: "5 枚", label: "核心开源模组全内置" },
      { val: "1 : 1", label: "右算力舱 / 左电芯力矩配平" },
      { val: "0 遮蔽", label: "开放式定向声场保留环境音" },
      { val: "¥346", label: "零溢价透明硬件物料成本" },
    ],
    capEyebrow: "ASSISTIVE INTELLIGENCE",
    capTitle: "从瞬时路况解译，到有记忆的全天候陪伴",
    capDesc: "不止于拍照识物。Be You Eyes 将平视微距光学、六轴姿态、开放声学与长期记忆大模型深度协同，交付克制、可信的行动指引。",
    bomEyebrow: "OPEN HARDWARE & LAB PROOF",
    bomTitle: "精密，不该昂贵",
    bomDesc: "整机结构支持桌面光固化打印，核心电路采用标准邮票孔开源模组构建，任何开发者与公益团队均可完整复刻。",
    bomTableEyebrow: "BILL OF MATERIALS · REV 3.0",
    bomTableTitle: "Be You Eyes 整机开源物料清单",
    bomTotalLabel: "整机硬件总成本",
    footerTagline: "以克制的工业设计与开源多模态智能，让每一双眼睛都能听见世界的轮廓。",
    footerReplay: "重播揭幕动画",
    storyPlayVoice: "试听定向语音",
    storyPlayingVoice: "声场播报中...",
    storyInspectModule: "在 3D 展台拆解",
    storyScrollHint: "继续向下滚动推进下一幕",
    railActs: [
      { id: "stage", index: "01", label: "3D 展台" },
      { id: "story", index: "02", label: "感知叙事" },
      { id: "blueprint", index: "03", label: "透视架构" },
      { id: "capabilities", index: "04", label: "核心感知" },
      { id: "bom", index: "05", label: "开源清单" },
    ],
  },
  en: {
    navStage: "3D Stage",
    navStory: "Story",
    navBlueprint: "Architecture",
    navCapabilities: "Capabilities",
    navBom: "Open BOM",
    headerActionDeconstruct: "Deconstruct",
    headerActionAssemble: "Assemble",
    veilEyebrow: "Be You Eyes",
    veilTitle: "The unseen world, made audible.",
    veilSub: "ASSISTIVE AI EYEWEAR",
    introHint: "TAP TO UNVEIL",
    stageEyebrow: "Be You Eyes · FLAGSHIP ASSISTIVE EYEWEAR",
    stageTitleAssembled: "Sculpted Like Fine Eyewear. Built to See by Sound.",
    stageSubAssembled: "Balanced lightweight chassis · Click the 3D eyewear to deconstruct all 5 internal modules",
    clickGlassesHint: "Click Eyewear · Deconstruct Internals",
    clickGlassesAssembleHint: "Click Frame · Assemble Eyewear",
    dockDeconstruct: "Deconstruct Internals",
    dockAssemble: "Assemble Eyewear",
    dockXray: "X-Ray View",
    dockVoice: "Voice Demo",
    dockReplayVeil: "Replay Unveil",
    dockReset: "Reset View",
    scrubLabel: "Explode",
    inspectorHeader: "INTERNAL ARCHITECTURE · ¥346 (~$48)",
    protocolLabel: "Interface",
    specLabel: "Key Spec",
    voiceBadge: "Open-Ear Acoustic Prompt",
    voicePlayBtn: "Next Prompt",
    scrollExplore: "Scroll to Begin the Story",
    bpEyebrow: "INTERNAL TOPOLOGY",
    bpTitle: "Millimeter-Scale Packaging. Balanced Mass.",
    bpDesc: "Zero external packs. Vision, dual-core compute, 6-axis IMU, and Class-D audio nest inside the right temple, counter-balanced by a left-temple pouch cell.",
    bpDiagramBadge: "X-RAY CAD TOPOLOGY · Select hotspot to inspect",
    bpInspect3DBtn: "Inspect in 3D Stage Above",
    metrics: [
      { val: "5 Units", label: "Fully Integrated Open Modules" },
      { val: "1 : 1", label: "Right Compute / Left Battery Balance" },
      { val: "0 Block", label: "Open-Ear Audio Preserves Street Sound" },
      { val: "¥346", label: "Transparent Total Hardware BOM (~$48)" },
    ],
    capEyebrow: "ASSISTIVE INTELLIGENCE",
    capTitle: "From Instant Scene Reading to Memory-Driven Guidance",
    capDesc: "Beyond snapshot recognition. Be You Eyes fuses eye-level optics, 1kHz motion sensing, open-ear acoustics, and long-term memory models.",
    bomEyebrow: "OPEN HARDWARE & LAB PROOF",
    bomTitle: "Precision Shouldn't Cost a Fortune",
    bomDesc: "Designed for desktop SLA printing and off-the-shelf castellated modules so researchers, makers, and non-profits can reproduce every unit.",
    bomTableEyebrow: "BILL OF MATERIALS · REV 3.0",
    bomTableTitle: "Be You Eyes Open Hardware Bill of Materials",
    bomTotalLabel: "Total Hardware BOM",
    footerTagline: "Crafted open-source eyewear and memory-native AI—helping every pair of eyes hear the contours of the world.",
    footerReplay: "Replay Unveiling",
    storyPlayVoice: "Hear Acoustic Cue",
    storyPlayingVoice: "Playing Spatial Cue...",
    storyInspectModule: "Inspect in 3D Stage",
    storyScrollHint: "Keep scrolling to advance chapters",
    railActs: [
      { id: "stage", index: "01", label: "3D Stage" },
      { id: "story", index: "02", label: "Story" },
      { id: "blueprint", index: "03", label: "Topology" },
      { id: "capabilities", index: "04", label: "Sensing" },
      { id: "bom", index: "05", label: "Open BOM" },
    ],
  },
} as const;

export const MANIFESTO_COPY = {
  zh: {
    eyebrow: "ACT 01 → 02 · SENSORY TRANSLATION",
    segments: [
      "视觉，",
      "不止于",
      "眼球。",
      "当光线",
      "被译作",
      "耳畔的",
      "空间声场，",
      "每一毫米",
      "街道轮廓，",
      "都清晰可听。",
    ],
    sub: "向下滚动，沿 120ms 全链路步入 Be You Eyes 的四重感知幕",
    bgTop: "OPTICAL PERCEPTION · DIRECTIONAL ACOUSTICS",
    bgBottom: "6-DOF TELEMETRY · MEMORY-NATIVE COMPANION",
  },
  en: {
    eyebrow: "ACT 01 → 02 · SENSORY TRANSLATION",
    segments: [
      "Vision",
      "goes",
      "beyond",
      "sight.",
      "When",
      "light",
      "turns",
      "into",
      "spatial",
      "sound,",
      "every",
      "contour",
      "becomes",
      "audible.",
    ],
    sub: "Scroll forward to step through Be You Eyes's four-layer sensory pipeline",
    bgTop: "OPTICAL PERCEPTION · DIRECTIONAL ACOUSTICS",
    bgBottom: "6-DOF TELEMETRY · MEMORY-NATIVE COMPANION",
  },
} as const;

export type StoryChapterId = "vision" | "acoustics" | "posture" | "memory";

export type StoryChapter = {
  id: StoryChapterId;
  index: string;
  shortLabel: LocalizedText;
  eyebrow: string;
  title: LocalizedText;
  lead: LocalizedText;
  moduleId: string;
  moduleCode: string;
  metrics: ReadonlyArray<{ val: LocalizedText; label: LocalizedText }>;
  hudCode: string;
  hudTags: { zh: readonly string[]; en: readonly string[] };
  voiceIdx?: number;
};

export const STORY_CHAPTERS: readonly StoryChapter[] = [
  {
    id: "vision",
    index: "01",
    shortLabel: { zh: "光学感知", en: "Optics" },
    eyebrow: "SCENE 01 · EYE-LEVEL OPTICAL PERCEPTION",
    title: {
      zh: "一眼平视，万物成距",
      en: "Eye-Level Optics. Instant Depth.",
    },
    lead: {
      zh: "4mm 蓝宝石微孔镜头平齐隐入右桩头，以 68° 自然人眼视场实时扫描盲道、信号灯与近距文字，端到端语义响应低至 120ms。",
      en: "A flush 4mm sapphire lens recessed into the right endpiece reads tactile paving, crosswalk signals, and close text across a natural 68° view in 120ms.",
    },
    moduleId: "camera",
    moduleCode: "OV2640",
    metrics: [
      { val: { zh: "68°", en: "68°" }, label: { zh: "自然平视视场", en: "Natural FOV" } },
      { val: { zh: "120ms", en: "120ms" }, label: { zh: "端到端解译", en: "Latency" } },
      { val: { zh: "0.4–8.5m", en: "0.4–8.5m" }, label: { zh: "实时测距范围", en: "Depth Range" } },
    ],
    hudCode: "OPTIC.SCAN // DVP 8-BIT",
    hudTags: {
      zh: ["斑马线 · 2.4m", "绿灯剩余 · 11s", "路缘台阶 · 1.1m"],
      en: ["CROSSWALK · 2.4M", "GREEN · 11S", "CURB STEP · 1.1M"],
    },
  },
  {
    id: "acoustics",
    index: "02",
    shortLabel: { zh: "开放声场", en: "Acoustics" },
    eyebrow: "SCENE 02 · OPEN-EAR DIRECTIONAL SOUND",
    title: {
      zh: "把光线，译成耳畔低语",
      en: "Light, Translated Into Sound.",
    },
    lead: {
      zh: "双耳是洞察街区风险的生命线。MAX98357A 驱动镜腿近耳微腔，将克制清晰的语音以 32° 定向波束送至耳廓上方，完整保留真实环境车流音。",
      en: "Your ears remain completely open to street traffic. A Class-D micro-chamber projects crisp speech along a 32° acoustic beam right above the ear canal.",
    },
    moduleId: "amp",
    moduleCode: "MAX98357A",
    metrics: [
      { val: { zh: "0 遮蔽", en: "0 Block" }, label: { zh: "全开放耳道", en: "Open Ear" } },
      { val: { zh: "32°", en: "32°" }, label: { zh: "近耳定向波束", en: "Acoustic Beam" } },
      { val: { zh: "24-bit", en: "24-bit" }, label: { zh: "I2S 数字直驱", en: "I2S Digital" } },
    ],
    hudCode: "ACOUSTIC.BEAM // I2S 48kHz",
    hudTags: {
      zh: ["定向声束锁定", "环境音透传 100%", "低漏音私密播报"],
      en: ["BEAM LOCKED", "AMBIENT 100%", "LOW-LEAK SPEECH"],
    },
    voiceIdx: 0,
  },
  {
    id: "posture",
    index: "03",
    shortLabel: { zh: "空间姿态", en: "Posture" },
    eyebrow: "SCENE 03 · 1kHz 6-DOF SPATIAL GYRO",
    title: {
      zh: "千赫兹稳像，时刻守护平衡",
      en: "1kHz Balance. Unshakeable Poise.",
    },
    lead: {
      zh: "ICM-42688 每秒 1,000 次融合角速度与重力矢量，动态补偿步行抖动与头部转向，并在突发失衡跌倒的瞬间触发守护响应。",
      en: "ICM-42688 samples head orientation and gravity 1,000 times per second to stabilize walking frames and trigger instant fall-guard protection.",
    },
    moduleId: "imu",
    moduleCode: "ICM-42688",
    metrics: [
      { val: { zh: "1,000Hz", en: "1,000Hz" }, label: { zh: "六轴姿态采样", en: "IMU Rate" } },
      { val: { zh: "6-DOF", en: "6-DOF" }, label: { zh: "空间矢量融合", en: "Vector Fusion" } },
      { val: { zh: "<180ms", en: "<180ms" }, label: { zh: "失衡跌倒预警", en: "Fall Alert" } },
    ],
    hudCode: "IMU.HORIZON // SPI 1000Hz",
    hudTags: {
      zh: ["步态稳像补偿", "水平基准锁定", "安全守护待命"],
      en: ["GAIT STABILIZED", "HORIZON LOCKED", "GUARD ARMED"],
    },
  },
  {
    id: "memory",
    index: "04",
    shortLabel: { zh: "记忆协同", en: "Memory" },
    eyebrow: "SCENE 04 · MEMORY-NATIVE MULTIMODAL AI",
    title: {
      zh: "越同行，越懂你的节奏",
      en: "A Companion That Remembers.",
    },
    lead: {
      zh: "ESP32-S3 双核算力中枢无线协同长期记忆多模态基座，沉淀常走路线、常放物件与播报语速偏好——从精密硬件，演进为默契同伴。",
      en: "Dual-core ESP32-S3 bridges edge sensing with long-term memory models, remembering daily corners, object placements, and your preferred speech cadence.",
    },
    moduleId: "mcu",
    moduleCode: "ESP32-S3",
    metrics: [
      { val: { zh: "240MHz", en: "240MHz" }, label: { zh: "双核边缘调度", en: "Dual-Core SoC" } },
      { val: { zh: "BLE 5.0", en: "BLE 5.0" }, label: { zh: "低功耗无线协同", en: "Edge + Cloud" } },
      { val: { zh: "长期记忆", en: "Persistent" }, label: { zh: "个人空间图谱", en: "Spatial Graph" } },
    ],
    hudCode: "NEURAL.GRAPH // MEMORY SYNC",
    hudTags: {
      zh: ["家门口转角", "常去咖啡馆", "药盒位置", "偏爱 1.1x 语速", "地铁 A 口盲道"],
      en: ["Home Corner", "Daily Cafe", "Medicine Tray", "1.1x Pace", "Metro Exit A"],
    },
  },
];

export const SPEC_TICKER_ITEMS = {
  zh: [
    "OV2640 · 68° 平视微距光学",
    "ESP32-S3 · 240MHz 双核协同",
    "ICM-42688 · 1kHz 六轴稳像",
    "MAX98357A · 开放式定向声场",
    "1 : 1 左右配重均衡",
    "¥346 零溢价开源硬件 BOM",
    "桌面级 SLA 光固化可复刻",
  ],
  en: [
    "OV2640 · 68° EYE-LEVEL OPTICS",
    "ESP32-S3 · 240MHz DUAL-CORE",
    "ICM-42688 · 1kHz 6-DOF IMU",
    "MAX98357A · OPEN-EAR AUDIO",
    "1 : 1 SYMMETRIC MASS BALANCE",
    "¥346 (~$48) OPEN HARDWARE BOM",
    "DESKTOP SLA 3D PRINTABLE",
  ],
} as const;

export const FINALE_COPY = {
  zh: {
    eyebrow: "EPILOGUE · OPEN ASSISTIVE HARDWARE",
    title: "让每一双眼睛，听见世界的轮廓。",
    desc: "全部结构 CAD、固件与 ¥346 硬件清单保持透明可复刻。现在回到顶部 3D 展台，亲手拆解每一枚微电子舱位。",
    primaryBtn: "拆解 3D 内部构造",
    secondaryBtn: "重播真丝揭幕",
  },
  en: {
    eyebrow: "EPILOGUE · OPEN ASSISTIVE HARDWARE",
    title: "Helping every pair of eyes hear the contours of the world.",
    desc: "CAD chassis, firmware, and the ¥346 (~$48) BOM stay transparent and reproducible. Return to the 3D stage to inspect every bay up close.",
    primaryBtn: "Deconstruct in 3D",
    secondaryBtn: "Replay Silk Unveil",
  },
} as const;
