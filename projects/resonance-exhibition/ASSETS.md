# Resonance exhibition — asset provenance

This original exhibition page reuses the credited assets below. Reusing a model does not imply original product design, fabrication, acoustic measurement, or endorsement. This file records the downloaded artifact state on 2026-10-21.

## Boom Box 3D model

- File: `dist/assets/BoomBox.glb` (10,614,184 bytes).
- Work: **Boom Box**, Microsoft; Khronos Group glTF Sample Assets distribution.
- Official source: https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BoomBox
- Binary: https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/BoomBox/glTF-Binary/BoomBox.glb
- Model and associated images/binary: **CC0-1.0**. Logos and associated trademarks are excluded from the license. Do not represent brand marks as this exhibition's own brand.
- Exact downloaded license: `dist/assets/BoomBox-LICENSE.md`.
- Official README preserved in `dist/assets/BoomBox-README.md` and governed as metadocumentation by **CC-BY-4.0**. Credit Khronos Group / original contributors and retain original links when redistributing these metadata files.
- No modifications were made to the downloaded GLB. Runtime transforms, camera, lighting and exhibit context can differ.
- Geometry inspection: one mesh, one material, 3,575 vertices, node Y rotation 180 degrees. Local POSITION bounds approximately ±0.01 units. Four embedded texture slots: base color, metallic/roughness+occlusion, normal and emissive. The near cubic dimensions are deliberate; normalize by Box3 instead of assuming meters. `BoomBox-inspection.json` records the GLB JSON subset.

## HDR environment

- File: `dist/assets/sky.hdr` (4,225,710 bytes), unchanged copy of the previously downloaded project asset.
- Qwantani Afternoon (Pure Sky), Greg Zaal and Jarod Guest / Poly Haven.
- Source: https://polyhaven.com/a/qwantani_afternoon_puresky
- License: **CC0** (https://polyhaven.com/license).
- The actual retained artifact's SHA-256 is in the asset manifest. This is lighting reference, not an original photograph produced for this project.

## Three.js

- Core: **0.160.1**, `dist/vendor/three.module.js`; unchanged retained project copy.
- Add-ons: official **r160** `GLTFLoader.js`, `BufferGeometryUtils.js`; `RGBELoader.js` retained from the matching prior runtime.
- Upstream: https://github.com/mrdoob/three.js/tree/r160
- License: **MIT**, `dist/vendor/LICENSE-three.txt`.
- Add-on import specifiers changed only: `three` → `./three.module.js`; GLTFLoader's `../utils/BufferGeometryUtils.js` → `./BufferGeometryUtils.js`. The standalone loader chain has no remaining external imports.

## Motion

- **14.5.0**, official npm tarball https://registry.npmjs.org/motion/-/motion-14.5.0.tgz
- Browser UMD file: `dist/vendor/motion.js` (172,010 bytes), unmodified `package/dist/motion.js`.
- Browser global: **`Motion`**; use e.g. `const { animate } = window.Motion` after the script loads.
- Official documentation: https://motion.dev/docs/quick-start and https://motion.dev/docs/animate
- License: **MIT**, `dist/vendor/LICENSE-motion.md` preserved from the archive.

## Space Grotesk

- File: `dist/assets/SpaceGrotesk-Latin.woff2` (22,288 bytes), Google Fonts Latin subset, upstream version v22.
- Family: Space Grotesk, The Space Grotesk Project Authors / Florian Karsten.
- License: **SIL OFL 1.1**, `dist/assets/LICENSE-SpaceGrotesk-OFL.txt`.
- Official family: https://fonts.google.com/specimen/Space+Grotesk
- Downloaded binary: https://fonts.gstatic.com/s/spacegrotesk/v22/V8mDoQDjQSkFtoMM3T6r8E7mPbF4Cw.woff2
- Google Fonts returned the same variable WOFF2 for requested weights 400, 500, 600 and 700. Declare a `font-weight: 400 700` @font-face. This is the Latin subset only; Chinese uses a suitable system fallback unless separately provided.

## Integrity

`dist/assets/asset-manifest.json` records each downloaded/copied file's bytes and SHA-256. It excludes itself. No secrets or original recordings are included. No remote-font or remote-model fetch is required at runtime.
