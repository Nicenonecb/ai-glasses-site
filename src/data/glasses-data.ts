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

export const CAD_STRUCTURAL_PARTS = [
  {
    code: "CAD-01",
    file: "01-front-bezel.stl",
    name: { zh: "一体式光学前框", en: "Monolithic Front Bezel" },
    spec: "155.0 × 51.4 × 4.1 mm · 30,122 Tris",
  },
  {
    code: "CAD-02",
    file: "02-frame-back-v5.stl",
    name: { zh: "分舱走线内骨骼背框 v5", en: "Internal Routing Chassis v5" },
    spec: "163.3 × 51.4 × 41.3 mm · 17,046 Tris",
  },
  {
    code: "CAD-03/04",
    file: "03/04-temple-legs.stl",
    name: { zh: "左右主镜腿算力与电芯舱", en: "Right & Left Temple Bays" },
    spec: "116.6 × 66.4 × 13.6 mm · 8,288 Tris",
  },
  {
    code: "CAD-05..08",
    file: "05..08-covers-ear-tips.stl",
    name: { zh: "镜腿密封盖板与耳际声学尾盖", en: "Temple & Open-Ear Tip Covers" },
    spec: "SLA 0.05mm Snap-Fit · 5,514 Tris",
  },
  {
    code: "CAD-09..11",
    file: "09..11-hinge-wire-covers.stl",
    name: { zh: "前桩头铰链与跨梁导线护盖", en: "Hinge & Brow Wire Covers" },
    spec: "Precision Cap Set · 560 Tris",
  },
] as const;

export const UI_COPY = {
  zh: {
    navStage: "空间展台",
    navBlueprint: "透视架构",
    navCapabilities: "核心感知",
    navBom: "开源清单",
    headerActionDeconstruct: "拆解构造",
    headerActionAssemble: "合拢整机",
    veilEyebrow: "LUMEN ONE",
    veilTitle: "看不见的世界，听得见",
    veilSub: "智能助盲光学眼镜",
    introHint: "轻触揭幕",
    stageEyebrow: "LUMEN ONE · FLAGSHIP ASSISTIVE EYEWEAR",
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
    scrollExplore: "向下探索工程细节",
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
    capDesc: "不止于拍照识物。LUMEN 将平视微距光学、六轴姿态、开放声学与长期记忆大模型深度协同，交付克制、可信的行动指引。",
    bomEyebrow: "OPEN HARDWARE & LAB PROOF",
    bomTitle: "精密，不该昂贵",
    bomDesc: "整机结构支持桌面光固化打印，核心电路采用标准邮票孔开源模组构建，任何开发者与公益团队均可完整复刻。",
    bomTableEyebrow: "BILL OF MATERIALS · REV 3.0",
    bomTableTitle: "LUMEN 整机开源物料清单",
    bomTotalLabel: "整机硬件总成本",
    cadPackEyebrow: "OPEN-SOURCE 3D CAD SHELL · OMIGLASS",
    cadPackTitle: "全套光固化 3D 打印结构件包（11 STL 分件）",
    cadPackDesc: "与顶部 3D 展台同源的毫米级真实装配模型，含前框 9.15mm 光学通孔、背框走线槽与双侧配平镜腿舱，可直接导入切片软件打印。",
    cadDownloadBtn: "下载 11 件 STL 结构包 (.zip)",
    cadInspectBtn: "在 3D 展台中拆解预览",
    footerTagline: "以克制的工业设计与开源多模态智能，让每一双眼睛都能听见世界的轮廓。",
    footerReplay: "重播揭幕动画",
  },
  en: {
    navStage: "3D Stage",
    navBlueprint: "Architecture",
    navCapabilities: "Capabilities",
    navBom: "Open BOM",
    headerActionDeconstruct: "Deconstruct",
    headerActionAssemble: "Assemble",
    veilEyebrow: "LUMEN ONE",
    veilTitle: "The unseen world, made audible.",
    veilSub: "ASSISTIVE AI EYEWEAR",
    introHint: "TAP TO UNVEIL",
    stageEyebrow: "LUMEN ONE · FLAGSHIP ASSISTIVE EYEWEAR",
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
    scrollExplore: "Scroll for Engineering",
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
    capDesc: "Beyond snapshot recognition. LUMEN fuses eye-level optics, 1kHz motion sensing, open-ear acoustics, and long-term memory models.",
    bomEyebrow: "OPEN HARDWARE & LAB PROOF",
    bomTitle: "Precision Shouldn't Cost a Fortune",
    bomDesc: "Designed for desktop SLA printing and off-the-shelf castellated modules so researchers, makers, and non-profits can reproduce every unit.",
    bomTableEyebrow: "BILL OF MATERIALS · REV 3.0",
    bomTableTitle: "LUMEN Open Hardware Bill of Materials",
    bomTotalLabel: "Total Hardware BOM",
    cadPackEyebrow: "OPEN-SOURCE 3D CAD SHELL · OMIGLASS",
    cadPackTitle: "SLA 3D-Printable Structural Kit (11 STL Parts)",
    cadPackDesc: "Millimeter-accurate CAD assembly powering the 3D stage above—including the 9.15mm camera bore, brow routing channels, and balanced temple bays.",
    cadDownloadBtn: "Download 11-Part STL Kit (.zip)",
    cadInspectBtn: "Explode in 3D Stage",
    footerTagline: "Crafted open-source eyewear and memory-native AI—helping every pair of eyes hear the contours of the world.",
    footerReplay: "Replay Unveiling",
  },
} as const;
