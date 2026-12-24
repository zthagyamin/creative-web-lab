# 悬序 — 失重展场 / Weightless Gallery

原创实时 3D 当代装置艺术交互展厅。通过键盘与鼠标操控悬浮观测器，在同一实时 Three.js 空间中探索三件程序化生成的概念雕塑：**悬石、折返、息膜**。

- 在线预览：<https://zthagyamin.github.io/creative-web-lab/weightless-gallery/>

## 本地运行与测试

需要 **Node.js 20+**：

```bash
npm ci
npm test
npm run dev
```

使用 `npm run build` 生成静态产物，`npm run preview` 预览构建版本。

## 交互操作

- 点击「启动观测器」进入空间；`WASD` 或方向键移动，鼠标拖动环顾。
- 左侧展品索引可直接飞抵目标作品；点击取景标记、装置或按 `E` 进入近看模式。
- 近看模式中支持拖动环顾、滚轮缩放、点击表面热点部位查看细节，点击「全貌」复位。
- 按住鼠标或按 `Space` 可触发装置响应（断片舒展、光线扫过、薄膜气流形变），释放后平息。
- `Esc` 或「返回探索」恢复原视角；`R` 返回入口；顶部「环境动态」按钮可暂停环境自动运动，并默认遵循系统 `prefers-reduced-motion` 设置。

## 素材与边界

全部作品名称、说明、几何体与程序纹理均由 `src/world.mjs` 原创生成，无外部字体或远程媒体请求。CPU 薄膜形变为艺术化视觉近似，并非物理流体仿真；主要面向桌面端键鼠体验。Three.js 与 Vite 的 MIT 许可文本保留于 `licenses/` 目录。
