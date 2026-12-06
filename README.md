# LUMEN ONE · AI Glasses Site

开源视障辅助 AI 眼镜官网（中 / EN）。Open-source assistive AI eyewear landing page.

- 暗夜真丝揭幕开场 → 光刃扫描成像 → 机身光带依次点火
- 基于真实 omiGlass 装配 CAD 模型的 3D 展台：点击眼镜拆解内部模组，X-Ray 透视
- 预录音色的“声场试听”、声学流体粒子、BOM 清单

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

脚本按连通分量拆出前框、后壳、双镜腿与外盖板，转换到场景坐标并输出紧凑的索引网格。
模型版权归 omiGlass 原作者所有，使用前请遵循其上游开源许可。

## 语音 / Voice

`public/audio/voice/` 由 `scripts/render-voice.sh`（macOS `say`）生成。
