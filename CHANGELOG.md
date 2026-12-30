# Changelog — Kasturi Workspace OS

**Kasturi — Official Obsidian Theme Ecosystem** *(Pre-Wired Reference Vault)*  
Made by [Hardik Sankhla](https://github.com/Hardik-Sankhla) (`https://github.com/Hardik-Sankhla`)

---

## [v1.2.0] — 2026-12-30 *(Canonical Kasturi Workbench Rebrand, CSS Decoupling & GPU Optimization)*

### Changed & Synced
- **Canonical Community Directory Branding (`Kasturi 1.2.0`, `Kasturi Workbench 1.2.0`):** Locked canonical plugin `name: "Kasturi Workbench"` (`id: kasturi-pdf-studio`), Lucide `"layers"` icon, and plain-text `Hardik Sankhla` authorship across manifests, UI headers, templates, `Projects/Kasturi/` tracker, and `AGENTS.md` release rules.
- **CSS Decoupling & Compositor Acceleration (`.obsidian/themes/Kasturi/theme.css 1.2.0`, `erp-dashboard.css`):** Removed duplicate `.pdf-container`/`.pdf-toolbar`/`.textLayer` rules from `theme.css`, retired `.obsidian/snippets/pdf-viewer-fix.css`, eliminated `backdrop-filter: blur(...)` across cards/kanban/modals, switched PDF highlight overlays & sepia paper wash to `mix-blend-mode: normal` RGBA fills, added `contain: layout style` on `.pdfViewer .page` and `.lin-card`, and added `.textLayer` pixel-locking + `ResizeObserver`/scroll popover clamping below `.pdf-toolbar`.

---

## [v1.1.4] — 2026-12-29 *(Large-Folder `infinityScroll` Cache Invalidation & High-DPI Listing Assets)*

### Fixed & Synced
- **Large-Folder File Explorer `infinityScroll` Cache Invalidation (`Kasturi PDF Studio 1.1.4`):** Invalidates stale `info.computed` / `info.hidden` flags across `view.fileItems` and `infinityScroll.rootEl` when root items reorder so expanding directories with 20–100+ files never hides folders or creates blank gaps.
- **Synced `Kasturi 1.1.4` &amp; High-DPI Cover Assets:** Updated bundled `Kasturi 1.1.4` theme, `kasturi-pdf-studio 1.1.4`, and `Projects/Kasturi/` release tracker (`v1.1.4`).

---

## [v1.1.3] — 2026-12-29 *(Obsidian Community Directory Compliance, Virtual-Scroller Sync & Ribbon Icon Fix)*

### Fixed & Synced
- **Obsidian Community Directory Compliance (`Kasturi PDF Studio 1.1.3`):** Restored `"name": "Kasturi PDF Studio"` in `manifest.json` to match the Community Directory entry, eliminated `new Function()` dynamic code execution and `vault.adapter` reads completely, and standardized Command Palette / Settings labels to Obsidian sentence-case guidelines.
- **Eliminated File Explorer Virtual-Scroll Gaps (`.obsidian/themes/Kasturi/theme.css 1.1.3`, `.obsidian/snippets/erp-dashboard.css`, `Kasturi PDF Studio 1.1.3`):** Removed CSS `display: flex` + `order` from `.nav-files-container > div` and moved root folder/dashboard prioritization into native `FileExplorerView.getSortedFolderItems`, eliminating mid-list blank voids and vanished root files when large folders expand.
- **Full-Size Leftmost Ribbon Reset Icon (`Kasturi PDF Studio 1.1.3`):** Switched top-left Reset Default Layout ribbon button to Obsidian's built-in Lucide `"undo-2"` icon so it renders crisp and full-sized matching native ribbon icons.

---

## [v1.1.2] — 2026-12-28 *(Large-PDF Zero-Lag Engine & Clean File Explorer Tree)*

### Fixed & Synced
- **Removed File Explorer Vertical Guide Lines &amp; Subfolder Arrows (`.obsidian/themes/Kasturi/theme.css`, `.obsidian/snippets/erp-dashboard.css`):** Removed `border-inline-start` vertical guide lines when folders expand, hid nested `.collapse-icon` chevrons at all folder depths, and removed all `:has()` selectors from `erp-dashboard.css`.
- **Synced `Kasturi PDF Studio 1.1.2` Zero-Lag Hotfix:** Eliminated `revealLeaf` focus-stealing loops, stopped `.md` disk rewrites and full-vault metadata scans on PDF page scroll (`5.1 ms` / 100 pages on 2,020-page PDFs), fixed sidebar-to-main-pane `openPdfAtPage`, and replaced GPU `filter: sepia(...)` canvas shaders with a zero-shader warm vellum tint.

---

## [v1.1.1] — 2026-12-28 *(One-Stop `☰` Command Navigator, Live Cursor Glimpse & Vault Parity)*

### Added & Synced
- **One-Stop Right Sidebar w/ `☰` Selector &amp; Cursor Glimpse (`Kasturi PDF Studio 1.1.1`):** Upgraded docked right sidebar with a 3-line `☰` navigator (`HOME`, `LIBRARY`, `KANBAN`, `KASTURI`, `SYSTEMS`, `ENG &amp; CAREER`, `READING &amp; NOTES`, `APPEARANCE`) updating a live preview card under the cursor with telemetry, clickable library/note links, and 1-click **Appearance Studio** controls (`Dusk`, `Midnight`, `Vellum`, `Alabaster`, paper styles, petals, `Open Share Studio`).
- **Leftmost `↩` Reset Default Layout Ribbon Action (`theme.css 1.1.1` &amp; `kasturi-pdf-studio 1.1.1`):** Pinned a curved reset-arrow button at the top of the leftmost Obsidian ribbon and Command Palette (`Reset workspace layout to default`) to restore default left, main, and right splits in one click.
- **Synced Theme, Plugin, Media &amp; Project Tracker:** Updated bundled `Kasturi 1.1.1` (`~88.8 KB`), `kasturi-pdf-studio 1.1.1`, `.github/` showcase media, and `Projects/Kasturi/` release tracker (`v1.1.1`).

---

## [v1.1.0] — 2026-12-28 *(Personal Library OS, Root Dashboards & Unified UI/UX Redesign)*

### Added & Redesigned
- **Root Dashboards, Zero-Arrow Monochrome Explorer & Smart Shelf:** Placed `Dashboard.md`, `Library Dashboard.md`, and `Kanban Dashboard.md` at vault root, hid File Explorer folder arrows, unified folder icons into warm Kasturi monochrome tints (`#a69b9f` → `#f5e0dc`), and auto-populated `Continue Reading & Research` with available vault PDFs when idle.
- **Personal Library OS (`Library Dashboard.md` & `Library/Library Tracker.base`):** Added `Templates/Scripts/library-dashboard/view.js`, `Templates/Library Book Note.md`, live Continue Reading integration inside `Dashboard.md`, and seamless Right Sidebar access.
- **Unified Kasturi Button System, Symmetry &amp; Editorial Share Studio:** Standardized all 6 dashboards (`Dashboard`, `Library`, `Kanban`, `ML Systems`, `Engineering`, `Career`) onto identical `.lin-dash-root` header/KPI scale, `44×44` progress rings, and `30px` / `7px` controls, with a single unified `.kasturi-share-btn` (`Share`) in every dashboard header opening a centered wide curved popup (`860px`, `16px` radius) for PNG cards + GitHub README SVG exports.
- **Synced Bundled Theme &amp; Plugin (`Kasturi 1.1.0` &amp; `kasturi-pdf-studio 1.1.0`):** Updated `.obsidian/themes/Kasturi/theme.css` (`~86.8 KB`, zero `!important`, zero `:has()`, WCAG AA Light contrast, `72ch` note measure, responsive tables) and `.obsidian/plugins/kasturi-pdf-studio/` (context-aware `Reading & Notes` / `Kasturi Studio` + `Kasturi Library` right-sidebar tabs, single-row 6-ink bar, compact two-tier floating popover, Deliverables exporters).

---

## [v1.0.3] — 2026-12-26 *(Sub-90 KB Kasturi 1.0.2 Theme Sync)*

- Updated bundled **Kasturi `1.0.2`** theme (`.obsidian/themes/Kasturi/`): compacted `theme.css` cleanly below `90 KB` (`~89.2 KB`) while preserving 100% style parity and Kasturi visual checks.

---

## [v1.0.2] — 2026-12-26 *(Theme & Plugin Scorecard Polish)*

- Updated bundled **Kasturi `1.0.1`** theme (`.obsidian/themes/Kasturi/`): compacted `theme.css` (`253 KB → 110 KB`) with zero `!important`, zero `:has()`, and zero `text-indent` overrides.
- Updated bundled **Kasturi PDF Studio `1.0.2`** (`.obsidian/plugins/kasturi-pdf-studio/`): zero-`!important` `styles.css`, deterministic `esbuild` build output, and build provenance workflow upstream.
- Added [`CONTRIBUTING.md`](./CONTRIBUTING.md).

---

## [v1.0.1] — 2026-12-26 *(Plugin Community Compliance Update)*

- Updated bundled **Kasturi PDF Studio `1.0.1`** (`.obsidian/plugins/kasturi-pdf-studio/`) with zero-`innerHTML` SVG DOM rendering, `Setting.setHeading()` settings tab, popout window `activeDocument` hooks, `window` timers, and `eslint-plugin-obsidianmd` compliance.

---

## [v1.0.0] — 2026-12-26 *(First Stable Public Release)*

### Upgraded & Verified
- Bundled **Kasturi `1.0.0`** (`theme.css`) with full syntax `--code-*` palette, Core Bases / Command Palette / Graph Controls / Mobile polish, Light Mode checkbox contrast, and narrow status bar guards.
- Bundled **Kasturi PDF Studio `1.0.0`** (`main.js`, `manifest.json`, `versions.json`) with Command Palette actions, `PluginSettingTab`, `vault.on("delete")` cleanup, `pointerup` touch/stylus capture, and async distant-page pulse timing.
- Fixed 5-board heading alignment in [`Templates/Scripts/kanban-dashboard/view.js`](Templates/Scripts/kanban-dashboard/view.js) (`Studying` classification and exact `Done`/`Completed`/`In Progress`/`Backlog` section writes without duplicate headings).

---

## [v0.9.0] — 2026-12-26 *(Pre-1.0 Stabilization Release)*

- Initial sanitized reference vault with example notebooks, `.base` trackers, Canvas architectures, DataviewJS Bento dashboard, Master Kanban, and `kasturi-workspace-os.zip`.
