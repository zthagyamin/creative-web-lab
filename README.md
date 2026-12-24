# Creative Web Lab

> **A curated showcase of four interactive 3D, motion-choreography, and editorial web studies — with live GitHub Pages deployment and automated unit tests.**  
> **四个原创 WebGL 3D、动态叙事与零依赖概念商业页交互实验展厅，自带在线预览与自动化单元测试。**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

- **Live Exhibition (GitHub Pages)**: <https://zthagyamin.github.io/creative-web-lab/>
- **Companion Skill**: [`adaptive-frontend-design`](https://github.com/zthagyamin/adaptive-frontend-design)

---

## Exhibits / 收录作品

| # | Study | Stack | Highlights | Tests |
| :---: | :--- | :--- | :--- | :---: |
| **01** | **[Motion Field / 运动场](projects/motion-field)** | Three.js · Vite | Generative line field, deterministic scroll-coupled 3D camera journey, reduced-motion handoff, and 2D motion narrative | 41 tests |
| **02** | **[Weightless Gallery / 悬序·失重展场](projects/weightless-gallery)** | Three.js · Vite | Real-time procedural 3D art gallery with floating observer navigation, collision bounds, and surface-anchored inspection markers | 10 tests |
| **03** | **[WAKE Coffee / 醒场](projects/wake-coffee)** | Vanilla HTML/CSS/ESM | Zero-dependency bold editorial commerce prototype with flavor/spec/grind switching and immutable local bag state | 7 tests |
| **04** | **[RESONANCE / 声音的形状](projects/resonance-exhibition)** | Three.js · Motion | Three-chapter interactive 3D sound-object exhibition with camera interpolation, lighting toggles, and CC0 GLB/HDRI assets | Static |

---

## Run Locally / 本地运行与测试

Requires **Node.js 20+**.

```bash
git clone https://github.com/zthagyamin/creative-web-lab.git
cd creative-web-lab

# 01. Motion Field (run in subshell or return to repo root between demos)
(cd projects/motion-field && npm install && npm test && npm run dev)

# 02. Weightless Gallery
(cd projects/weightless-gallery && npm install && npm test && npm run dev)

# 03. WAKE Coffee (zero dependencies)
(cd projects/wake-coffee && npm test && npm run dev)

# 04. RESONANCE (static files; serve with any static HTTP server)
npx serve projects/resonance-exhibition
```

---

## License & Attribution

Original code and designs are released under the [MIT License](LICENSE). Third-party libraries and open-licensed 3D/HDRI/font assets are documented in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
