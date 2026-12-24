# 运动场 / Motion Field

三个原创交互动态实验，涵盖生成线场、滚动驱动的三维空间镜头旅程，以及以正文为主的二维动态叙事：

- **引力谱系（`#field`）**：支持拖拽、方向键、三种形态切换与复位。
- **越过静默（`#space`）**：原生滚动驱动 Three.js 镜头与观测器轨迹，支持章节直达、确定性倒滚、暂停环境动态与减弱动态（`prefers-reduced-motion`）平滑交接。
- **信号之后（`#story`）**：支持正文滚动与章节跳转。

## 在线预览与本地运行

- 在线预览：<https://zthagyamin.github.io/creative-web-lab/motion-field/>
- 本地运行（需 Node.js 20+）：

```bash
npm install
npm test
npm run dev
```

使用 `npm run build` 构建静态产物，`npm run preview` 本地预览构建结果。

## 素材与许可

源码与程序几何为本项目原创；`public/media/signal-observatory-v1.png` 为 AI 生成概念视觉背景图；Three.js 遵循 MIT 许可。完整第三方声明见根目录 [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md)。
