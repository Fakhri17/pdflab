# Third-Party Licenses & Audit

`pdflab` is dual-licensed under the [MIT License](../LICENSE-MIT) or the [GNU General Public License v3.0](../LICENSE-GPL) (`MIT OR GPL-3.0-only`).

This document summarizes the third-party software dependencies and non-code assets used in this repository, audited from `package.json`, `package-lock.json`, installed `node_modules`, and repository assets (`index.html`, `public/`, `src/`).

---

## Audit Findings & Flagged Items

**Blocking conflicts with MIT / GPL-3.0 dual licensing:** None found.

- **0** GPL-only packages
- **0** AGPL packages
- **0** LGPL packages
- **0** Non-Commercial (NC) or proprietary packages
- **0** Packages without a declared license

### Items Flagged for Awareness

| Item | License | Scope | Status / Notes |
| --- | --- | --- | --- |
| `jszip` (`3.10.1`) | `(MIT OR GPL-3.0-or-later)` | Direct production | **Compatible** — Dual-licensed; under pdflab's MIT option JSZip is used under MIT, and under pdflab's GPL-3.0 option it is compatible with GPL-3.0. |
| `lightningcss` & platform packages (`1.32.0`, `1.33.0`, 24 entries) | `MPL-2.0` | Build-time (currently in `dependencies` tree) | **Weak copyleft (file-level), build-time only** — Pulled in via `@tailwindcss/vite` / `tailwindcss` (which are currently listed in `dependencies` instead of `devDependencies`) and `vite`. Not bundled into the client browser output (`dist/`), and MPL-2.0 is compatible with both MIT and GPL-3.0 as long as MPL-licensed files themselves remain unmodified or their modifications are disclosed. |
| `caniuse-lite` (`1.0.30001806`) | `CC-BY-4.0` | Dev / build-time only | **Attribution license (dev only)** — Browser compatibility data used by dev/build tooling; not bundled into client output. |
| `memorystream` (`0.3.1`) | Legacy `licenses` array (`MIT`) | Dev only | **Non-SPDX metadata format** — Uses legacy npm `licenses: [{ type: "MIT", ... }]` metadata instead of an SPDX `license` string; actual license is MIT. |
| `public/og-image.png`, `public/apple-touch-icon.png`, `public/favicon.*` | Proprietary / Branding | Static public assets | **Not open-source licensed** — Excluded from MIT/GPL-3.0 per the README branding notice. Verify that raster assets (`og-image.png`, `apple-touch-icon.png`) do not embed third-party stock media or restricted fonts. |

---

## Overall npm Dependency Summary

Total locked packages audited (`package-lock.json`): **377**

| License (SPDX / Declared) | Count | Notes |
| --- | ---: | --- |
| `MIT` | 297 | Production & dev |
| `MPL-2.0` | 24 | `lightningcss` + platform binaries (build-time CSS engine) |
| `ISC` | 21 | Includes `@lucide/vue` (prod) and dev utilities |
| `Apache-2.0` | 16 | Includes `pdfjs-dist` (prod) and ESLint/dev utilities |
| `BSD-2-Clause` | 8 | `entities` (prod transitive) + ESLint/AST dev packages |
| `BSD-3-Clause` | 3 | `source-map-js`, `speakingurl`, `esquery` |
| `0BSD` | 2 | `tslib` |
| `BlueOak-1.0.0` | 2 | `minimatch`, `isexe` (dev only) |
| `(MIT OR GPL-3.0-or-later)` | 1 | `jszip` (direct prod) |
| `(MIT AND Zlib)` | 1 | `pako` (prod transitive via `jszip` / `pdf-lib`) |
| `CC-BY-4.0` | 1 | `caniuse-lite` (dev only) |
| Legacy `MIT` (`licenses` array) | 1 | `memorystream` (dev only) |

---

## Direct Production Dependencies

| Package | Version (Locked) | License | Purpose | Source |
| --- | --- | --- | --- | --- |
| `vue` | `3.5.40` | `MIT` | UI framework | https://github.com/vuejs/core |
| `vue-router` | `5.2.0` | `MIT` | Client-side routing | https://github.com/vuejs/router |
| `pinia` | `3.0.4` | `MIT` | State management | https://github.com/vuejs/pinia |
| `pdfjs-dist` | `6.1.200` | `Apache-2.0` | PDF parsing, text extraction, canvas rendering | https://github.com/mozilla/pdf.js |
| `pdf-lib` | `1.17.1` | `MIT` | PDF creation and modification | https://github.com/Hopding/pdf-lib |
| `jszip` | `3.10.1` | `(MIT OR GPL-3.0-or-later)` | Client-side ZIP archive creation | https://github.com/Stuk/jszip |
| `file-saver` | `2.0.5` | `MIT` | Browser file downloads | https://github.com/eligrey/FileSaver.js |
| `vuedraggable` | `4.1.0` | `MIT` | Drag-and-drop page reordering | https://github.com/SortableJS/Vue.Draggable |
| `@lucide/vue` | `1.25.0` | `ISC` (Feather-derived icons: `MIT`) | UI icons | https://github.com/lucide-icons/lucide |
| `tailwindcss` | `4.3.3` | `MIT` | Utility CSS framework (build-time) | https://github.com/tailwindlabs/tailwindcss |
| `@tailwindcss/vite` | `4.3.3` | `MIT` | Tailwind CSS Vite plugin (build-time) | https://github.com/tailwindlabs/tailwindcss |

---

## Notable Runtime & Non-MIT Transitive Dependencies

| Package | Version (Locked) | License | Pulled In By / Role |
| --- | --- | --- | --- |
| `sortablejs` | `1.14.0` | `MIT` | `vuedraggable` drag-and-drop engine |
| `pako` | `1.0.11` | `(MIT AND Zlib)` | `jszip` / `pdf-lib` deflate/inflate compression |
| `@pdf-lib/standard-fonts` | `1.0.0` | `MIT` | `pdf-lib` standard PDF font metrics |
| `@pdf-lib/upng` | `1.0.1` | `MIT` | `pdf-lib` PNG decoding |
| `tslib` | `1.14.1` | `0BSD` | `pdf-lib` runtime helpers |
| `entities` | `7.0.1` | `BSD-2-Clause` | Vue compiler HTML entity decoding |
| `source-map-js` | `1.2.1` | `BSD-3-Clause` | PostCSS / CSS tooling |
| `speakingurl` | `14.0.1` | `BSD-3-Clause` | Transitive utility |
| `inherits` | `2.0.4` | `ISC` | `jszip` / readable-stream |
| `picocolors` | `1.1.1` | `ISC` | Build/CSS tooling |
| `yaml` | `2.9.0` | `ISC` | Tooling utility |
| `lightningcss` (+ platform binaries) | `1.32.0`, `1.33.0` | `MPL-2.0` | Build-time CSS parser/minifier via Tailwind/Vite |

### Sub-Components Bundled Inside `pdfjs-dist`

`pdfjs-dist` itself is licensed under `Apache-2.0`. The upstream npm package also ships optional sub-assets in `node_modules/pdfjs-dist/` under permissive/open licenses (`cmaps` under `Apache-2.0` / Adobe `BSD-3-Clause`, `standard_fonts` Liberation under `OFL-1.1` and Foxit under `BSD-3-Clause`, and `wasm` decoders OpenJPEG `BSD-2-Clause`, JBIG2/PDFium `BSD-3-Clause` + `Apache-2.0`, QCMS `MIT`). Currently, `pdflab` only imports `pdfjs-dist/legacy/build/pdf.mjs` and `pdfjs-dist/legacy/build/pdf.worker.min.mjs`.

---

## Direct Development Dependencies

| Package | Version (Locked) | License | Purpose |
| --- | --- | --- | --- |
| `vite` | `8.1.5` | `MIT` | Dev server and production bundler |
| `@vitejs/plugin-vue` | `6.0.8` | `MIT` | Vue SFC plugin for Vite |
| `vite-plugin-vue-devtools` | `8.1.5` | `MIT` | Vue DevTools Vite integration |
| `eslint` | `10.7.0` | `MIT` | JavaScript/Vue linter |
| `@eslint/js` | `10.0.1` | `MIT` | ESLint recommended JS rules |
| `eslint-plugin-vue` | `10.9.2` | `MIT` | Vue lint rules |
| `vue-eslint-parser` | `10.4.1` | `MIT` | Vue template parser for ESLint |
| `eslint-config-prettier` | `10.1.8` | `MIT` | Disable ESLint formatting conflicts |
| `eslint-plugin-oxlint` | `1.69.0` | `MIT` | Turn off rules handled by oxlint |
| `oxlint` | `1.69.0` | `MIT` | Fast JS/TS linter |
| `prettier` | `3.8.4` | `MIT` | Code formatter |
| `globals` | `17.7.0` | `MIT` | Global identifier definitions |
| `npm-run-all2` | `9.0.2` | `MIT` | Run npm scripts sequentially/in parallel |

---

## Non-Code Assets & External Resources

### Web Fonts (Loaded Externally via Google Fonts CDN)

Referenced in `index.html` and `src/assets/main.css` (not committed into the repository):

| Font Family | License | Notes |
| --- | --- | --- |
| `IBM Plex Sans` | `OFL-1.1` (SIL Open Font License 1.1) | Copyright IBM Corp.; loaded via `fonts.googleapis.com` |
| `IBM Plex Mono` | `OFL-1.1` (SIL Open Font License 1.1) | Copyright IBM Corp.; loaded via `fonts.googleapis.com` |
| `Instrument Serif` | `OFL-1.1` (SIL Open Font License 1.1) | Loaded via `fonts.googleapis.com` |

### Icons

| Asset Source | License | Notes |
| --- | --- | --- |
| `@lucide/vue` (`1.25.0`) | `ISC` (with Feather-derived icons under `MIT`) | Used throughout `src/components/` and `src/views/` |

### Branding & Static Public Assets

| File | Type | License / Status |
| --- | --- | --- |
| `public/favicon.svg` | Custom SVG icon | Project branding (uses system fallback `Georgia, 'Times New Roman', serif`); excluded from MIT/GPL-3.0 |
| `public/favicon.ico` | Favicon | Project branding; excluded from MIT/GPL-3.0 |
| `public/apple-touch-icon.png` | Touch icon (PNG) | Project branding; excluded from MIT/GPL-3.0 |
| `public/og-image.png` | Open Graph preview image (PNG) | Project branding; excluded from MIT/GPL-3.0 |

### Copied / Adapted Third-Party Source Code

No third-party copyright notices, vendored scripts, or copied third-party code snippets were found in `src/`.
