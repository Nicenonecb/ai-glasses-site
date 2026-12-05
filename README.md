# LUMEN ONE · AI Glasses Site

开源视障辅助 AI 眼镜官网（中 / EN）。Open-source assistive AI eyewear landing page.

- 暗夜真丝揭幕开场 → 光刃扫描成像 → 机身光带依次点火
- 基于真实 omiGlass 8 分件 CAD 模型与全息特征棱线的 3D 展台：点击眼镜分层拆解内部模组，支持 X-Ray 透视
- 预录音色的“声场试听”、全套 11 件 SLA 光固化 3D 打印结构件包（`.zip`）一键下载与开源 BOM 清单

## 开发 / Development

```bash
pnpm install
pnpm dev        # http://localhost:5188
pnpm build
```

技术栈：Vite · React 19 · TypeScript · three.js · @react-three/fiber。

## 3D 模型 / Model

`public/models/omiglass/` 由 omiGlass 开源硬件的装配预览 STL（毫米单位）预处理而来：

```bash
node scripts/build-omiglass-asset.mjs path/to/omiGlass-assembled-preview.stl public/models/omiglass
```

脚本按连通分量拆出前框、内骨骼背框、双主镜腿、双密封盖板与双耳际尾盖共 8 组网格及特征棱线，并同步提供 `public/downloads/lumen-omiglass-stl-pack.zip`（11 件光固化打印 STL 原件）。
模型版权归 omiGlass 原作者所有，使用前请遵循其上游开源许可。

## 语音 / Voice

`public/audio/voice/` 由 `scripts/render-voice.sh`（macOS `say`）生成。
