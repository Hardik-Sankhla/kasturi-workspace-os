<p align="center">
  <img src="./.github/kasturi-banner.svg" alt="Kasturi — Official Obsidian Theme" width="100%" />
</p>

# Kasturi Workspace OS

**Kasturi — Official Obsidian Theme** *(Pre-Wired Reference Vault)*  
Made by **[Hardik Sankhla](https://github.com/Hardik-Sankhla)** (https://github.com/Hardik-Sankhla) · [MIT License](./LICENSE)

A cohesive Obsidian engineering, research, and deep-reading workspace built on the **[Kasturi](https://github.com/Hardik-Sankhla/obsidian-kasturi)** theme and **[Kasturi Workbench](https://github.com/Hardik-Sankhla/kasturi-pdf-studio)** (`kasturi-pdf-studio`).

### What's Inside v1.2.0
- **One-Stop Right Sidebar (`☰` Navigator &amp; Live Cursor Glimpse) + Leftmost `↩` Layout Reset:** Click the 3-line `☰` toggle inside `Kasturi Workbench` to glide across **HOME**, **LIBRARY**, **KANBAN**, **KASTURI**, **SYSTEMS**, **ENG &amp; CAREER**, **READING &amp; NOTES**, and **APPEARANCE** — hovering any item previews live telemetry, library progress, clickable notes, or 1-click theme/stationery controls before opening. Need a clean reset? Click the top-leftmost **↩ Reset Default Layout** ribbon icon anytime to restore default `Files`, `Dashboard.md`, and Right Sidebar panels.
- **Root-Level Dashboards &amp; Arrow-Free Monochrome Explorer:** [`Dashboard.md`](./Dashboard.md), [`Library Dashboard.md`](./Library%20Dashboard.md), [`Kanban Dashboard.md`](./Kanban%20Dashboard.md), and domain dashboards live cleanly at the vault root, while core folders (`Library/`, `Daily Logs/`, `Inbox/`, `Projects/`, `ML Systems/`, `Engineering & Study/`, `Career & Jobs/`, `Templates/`) order natively via `FileExplorerView.getSortedFolderItems` with unified warm Kasturi monochrome folder icons.
- **Kasturi Ecosystem Project Hub (`Projects/Kasturi/`):** First-class project hub (`00_INDEX.md`), dedicated Kanban board (`Kasturi Kanban.md`, synced live in `Kanban Dashboard.md`), and `Release & Feature Log.md` wired directly into `Dashboard.md` telemetry, Quick Hubs, and `Projects/Projects & Ideas.base` so you can track releases, community submissions, and upcoming milestones right inside Obsidian.
- **Bento &amp; Kanban Productivity Dashboards:** Interactive task tracking (with inline Markdown rendering), dynamically populated Continue Reading shelf, dual terminals, 12-week heatmap, calendar, unified `30px` / `7px` controls, GPU-free (`contain: layout style`, zero `backdrop-filter`) cards, and drag-and-drop Kanban across master boards.
- **Calm Context-Aware Right Sidebar &amp; Personal Library OS ([`Library Dashboard.md`](./Library%20Dashboard.md)):** Offline PDF reading progress + auto-resume, permanent **Kasturi Library** (`All | Reading | Done` + slim telemetry strip) &amp; context-aware **Kasturi Workbench** (`Reading &amp; Notes` clickable rows/quote clipper on Markdown vs `Annotate | Notes` w/ `Matrix | Cards | Bib` strip + inline `4-pill` status bar on PDFs) right-sidebar tabs, pixel-locked `.textLayer` highlights (`mix-blend-mode: normal`), `ResizeObserver`/scroll popover clamping below `.pdf-toolbar`, structured observations (`Claim`, `Evidence`, `Method`, `Question`, `Limitation`), companion notes, `.base` tracker (`Library/Library Tracker.base`), and **Synthesis Matrix**, **Flashcards**, and **Annotated Bibliography** exporters.
- **Centered Wide Share Studio (`Share`):** Unified `30px` `.kasturi-share-btn` header triggers across all 6 dashboards launch a centered wide curved popup (`860px`, `16px` radius) generating high-res PNG social cards (`16:9`, `1:1`, `9:16`) and Dark/Light GitHub `{profile}/README.md` SVGs.

---

## Terminal Setup (Fastest Way)

### Linux &amp; macOS

```bash
# Option A: Interactive guided setup (choose Mode [3] for Kasturi Workspace OS)
curl -fsSL https://raw.githubusercontent.com/Hardik-Sankhla/obsidian-kasturi/main/install.sh | bash

# Option B: Direct clone into ~/Documents/Kasturi-Workspace-OS
git clone --depth 1 https://github.com/Hardik-Sankhla/kasturi-workspace-os.git "$HOME/Documents/Kasturi-Workspace-OS"
```

### Windows (PowerShell)

```powershell
# Option A: Interactive guided setup
irm https://raw.githubusercontent.com/Hardik-Sankhla/obsidian-kasturi/main/install.ps1 | iex

# Option B: Direct clone into Documents\Kasturi-Workspace-OS
git clone --depth 1 https://github.com/Hardik-Sankhla/kasturi-workspace-os.git "$HOME\Documents\Kasturi-Workspace-OS"
```

---

## Guided Setup Walkthrough Video

<p align="center">
  <img src="./.github/kasturi-setup-guide.gif" alt="Kasturi Guided Setup Walkthrough" width="94%" />
</p>

> Full HD MP4: [`./.github/kasturi-setup-guide.mp4`](./.github/kasturi-setup-guide.mp4)

### Opening in Obsidian (3 Clicks)

1. Open **Obsidian** → **Open folder as vault** → select your cloned/unzipped folder (or release `.zip`).
2. Click **Trust author and enable plugins** so **Dataview**, **Kanban**, **Style Settings**, and **Kasturi Workbench** load immediately.
3. Open **Settings → Style Settings → Kasturi** anytime to switch between **Dusk**, **OLED Midnight**, **Vellum (Light)**, and **Alabaster**, pick global notebook paper rules (`Plain`, `Dot Grid`, `Engineering Grid`, `Ruled Lined`), or toggle Cherry Blossom layers.

---

## Live Workspace Previews

| Bento Dashboard &amp; Translucent Blossom Canopy | Kasturi Workbench &amp; Zero-Reload Marginalia |
|---|---|
| ![Kasturi Bento Dashboard](./.github/kasturi-dashboard.png) | ![Kasturi Workbench](./.github/kasturi-hero-preview.png) |

| Personal Library &amp; Research OS (`Library Dashboard.md`) | Kasturi Share Studio (PNG Cards &amp; GitHub README SVG) |
|---|---|
| ![Personal Library OS](./.github/kasturi-library-dashboard.png) | ![Kasturi Share Studio](./.github/kasturi-flex-studio.png) |

| Unified Master Kanban &amp; Filter Chips | Kasturi Vellum (Calibrated Light Mode) |
|---|---|
| ![Kasturi Kanban Dashboard](./.github/kasturi-kanban.png) | ![Kasturi Light Vellum](./.github/kasturi-light-vellum.png) |

> See [`Hardik-Sankhla/obsidian-kasturi`](https://github.com/Hardik-Sankhla/obsidian-kasturi) for all **4 60fps walkthrough videos** (`setup-guide`, `intro`, `pdf-studio-tour`, `flavors-responsive`) and all **18 showcase screenshots**.

---

<p align="center">
  <strong>Kasturi — Official Obsidian Theme</strong> · v1.2.0 (<a href="./CHANGELOG.md">Changelog</a>)<br/>
  Made by <a href="https://github.com/Hardik-Sankhla">Hardik Sankhla</a> (<a href="https://github.com/Hardik-Sankhla">https://github.com/Hardik-Sankhla</a>) · <a href="./LICENSE">MIT License</a>.
</p>
