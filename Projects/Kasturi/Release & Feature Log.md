---
domain: "Projects"
status: active
version: "1.2.0"
tags: [projects, kasturi, changelog, releases]
---

# Kasturi — Release & Feature Log

Chronological engineering & release log synchronized across [`obsidian-kasturi`](https://github.com/Hardik-Sankhla/obsidian-kasturi), [`kasturi-pdf-studio`](https://github.com/Hardik-Sankhla/kasturi-pdf-studio), and [`kasturi-workspace-os`](https://github.com/Hardik-Sankhla/kasturi-workspace-os).

---

## Release Matrix

| Release | Date | Theme (`theme.css`) | Plugin (`kasturi-pdf-studio`) | Highlights |
| :--- | :--- | :--- | :--- | :--- |
| **`v1.2.0`** | 2026-12-30 | `1.2.0` (`85.3 KB`, `0 !important`, `0 :has()`, zero `backdrop-filter`) | `1.2.0` (Kasturi Workbench + SLSA) | Canonical Community Directory rebrand (`Kasturi Workbench`, id `kasturi-pdf-studio`, Lucide `layers` icon, plain ASCII `Hardik Sankhla` authorship, `AGENTS.md` release guardrails), stripped `.pdf-container`/`.pdf-toolbar`/`.textLayer` CSS from `theme.css` & retired `pdf-viewer-fix.css`, pixel-locked `.textLayer`/`.canvasWrapper` highlights with `mix-blend-mode: normal` RGBA fills, `ResizeObserver`/scroll popover clamping below `.pdf-toolbar`, `.pdfViewer`-scoped selection listeners, and `O(1)` unannotated page exit |
| **`v1.1.4`** | 2026-12-29 | `1.1.4` (`88.4 KB`, `0 !important`, `0 :has()`) | `1.1.4` (`infinityScroll` cache heal + SLSA) | Fixed Obsidian `vChildren.setChildren` stale `info.computed`/`info.hidden` cache when >20-file directories expand; updated `community.obsidian.md` listings (`1.1.4`) with razor-sharp `2400×1600` (`3:2` Retina) & `1024×576` (`16:9` Retina) zero-crop covers |
| **`v1.1.3`** | 2026-12-28 | `1.1.3` (`88.4 KB`, `0 !important`, `0 :has()`) | `1.1.3` (Virtualizer sort + SLSA) | Eliminated File Explorer `vInfinityScroll` blank voids & culled root items by replacing CSS `flex`/`order` with native `FileExplorerView.getSortedFolderItems`; fixed leftmost Reset Layout ribbon button to crisp full-size Lucide `"undo-2"` icon |
| **`v1.1.2`** | 2026-12-28 | `1.1.2` (`89.2 KB`, `0 !important`, `0 :has()`) | `1.1.2` (Zero-lag PDF hotfix + SLSA) | Eliminated `revealLeaf` focus loops, zero `.md` writes & zero vault scans on PDF scroll (`5.1 ms` / 100 pages on 2,020-page PDFs), GPU-free Sepia wash, removed File Explorer vertical guide lines & nested chevrons |
| **`v1.1.1`** | 2026-12-28 | `1.1.1` (`88.8 KB`, `0 !important`) | `1.1.1` (ES modules + SLSA) | One-Stop `☰` Command Navigator + live Cursor Glimpse (`HOME`, `LIBRARY`, `KANBAN`, `KASTURI`, `SYSTEMS`, `ENG & CAREER`, `READING & NOTES`, `APPEARANCE`), leftmost `↩` Reset Default Layout ribbon action, `Notes` deliverables strip, repaired `vault-private` parity |
| **`v1.1.0`** | 2026-12-28 | `1.1.0` (`88.5 KB`, `0 !important`) | `1.1.0` (ES modules + SLSA) | Personal Library OS, calm context-aware Right Sidebar (`Reading & Notes` / 4-pill `Kasturi Studio` / slim `Kasturi Library`), native inspector pane & `<select>` Dark/Light fix, centered wide curved `Share` popup (`860px` / `16px`), unified `30px` controls across all 6 dashboards, `Projects/Kasturi/` tracking hub |
| **`v1.0.3`** | 2026-12-26 | `1.0.2` sync | `1.0.2` sync | Kasturi Workspace OS sub-90 KB sync & `.base` trackers |
| **`1.0.2`** | 2026-12-26 | `89.2 KB` (`csso` + `:is()`) | `1.0.2` SLSA provenance | Sub-90 KB optimization & `screenshot.png` `3:2` Community cover |
| **`1.0.1`** | 2026-12-26 | `1.0.1` | `1.0.1` | Zero `!important` / zero `:has()` stylesheet compliance |
| **`1.0.0`** | 2026-12-25 | Initial public release | Initial public release | 4 Kasturi flavors (`Dusk`, `Midnight`, `Vellum`, `Alabaster`), translucent Cherry Blossoms, zero-reload PDF overlays |

---

## Verification Baselines (`v1.1.1`)

- **Playwright Multi-Viewport Audit (`phase3_verify.mjs`):** Passed `1440×900`, `900×800`, and `390×800` across both `Dusk` (Dark) and `Vellum` (Light) modes with `0` console/page errors, `0` horizontal overflow, unified `30px / 7px` controls, identical symmetry metrics across all 6 dashboards, `colorScheme` lock (`dark` / `light`), `0` `<select>` dropdowns in sidebar, and centered `860px+` `16px`-radius Share modal.
- **Plugin E2E Suite (`test_pdf_studio.mjs`):** Verified zero-reload PDF highlights, compact Tier 1 selection capsule + clamping, structured observations (`Claim` + `#thesis`), click-to-insert quote clipper in Markdown mode, 4-pill PDF status bar, two-way fenced Companion Markdown sync, Deliverables exporters (`Matrix`, `Flashcards`, `Bibliography`), and PNG/SVG Share generator.
- **Showcase Suite:** `18` `1440×900 @ 2x` PNGs, `3:2` Community cover + `512×288` `screenshot.png`, and `4` `60fps` MP4/GIF walkthroughs (`setup-guide`, `intro`, `pdf-studio-tour`, `flavors-responsive`).
