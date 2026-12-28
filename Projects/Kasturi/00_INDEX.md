---
domain: "Projects"
status: active
version: "1.1.1"
tags: [projects, kasturi, theme, plugin, release]
---

# Kasturi 🌸 — Ecosystem Hub & Project Tracker

**Canonical Release Series:** `v1.1.1` (`2026-12-28`) · **License:** MIT · **Author:** [Hardik Sankhla](https://github.com/Hardik-Sankhla)

> Track releases, feature evolution, documentation parity, GitHub Community Portal submissions, and live roadmaps for all three **Kasturi** repositories directly inside Obsidian.

---

## Repositories & Live Releases

| Component | Repository | Latest Release | Purpose |
| :--- | :--- | :--- | :--- |
| **Kasturi Theme** | [Hardik-Sankhla/obsidian-kasturi](https://github.com/Hardik-Sankhla/obsidian-kasturi) | [`1.1.1`](https://github.com/Hardik-Sankhla/obsidian-kasturi/releases/tag/1.1.1) | 4 WCAG AA flavors (`Dusk`, `Midnight`, `Vellum`, `Alabaster`), Cherry Blossom stationery layers, leftmost layout reset button, unified UI (`< 90 KB`, `0 !important`, `0 :has()`) |
| **Research & PDF Studio** | [Hardik-Sankhla/kasturi-pdf-studio](https://github.com/Hardik-Sankhla/kasturi-pdf-studio) | [`1.1.1`](https://github.com/Hardik-Sankhla/kasturi-pdf-studio/releases/tag/1.1.1) | One-Stop `☰` Command Navigator + live Cursor Glimpse, leftmost `↩` layout reset, modular zero-reload PDF highlights, compact popover, Library OS, Deliverables & Share cards (SLSA attested) |
| **Workspace OS Vault** | [Hardik-Sankhla/kasturi-workspace-os](https://github.com/Hardik-Sankhla/kasturi-workspace-os) | [`v1.1.1`](https://github.com/Hardik-Sankhla/kasturi-workspace-os/releases/tag/v1.1.1) | Pre-wired 6-dashboard productivity, Library OS & multi-vault synced setup (`Dashboard.md`, `Library Dashboard.md`, `Kanban Dashboard.md`) |

---

## Project Navigation

- [[Projects/Kasturi/Kasturi Kanban|📋 Kasturi Roadmap & Release Kanban]] *(synced live in [[Kanban Dashboard]])*
- [[Projects/Kasturi/Release & Feature Log|🧾 Release & Feature Log (v1.0.0 → v1.1.1)]]
- [[Dashboard|🏠 Home Dashboard]] · [[Library Dashboard|📚 Library Dashboard]] · [[Kanban Dashboard|🗂️ Master Kanban]]
- [[Projects/Project Board|📌 Master Project Board]] · [[Projects/Projects & Ideas.base|🗃️ Projects & Ideas Tracker]]

---

## Live Kasturi Feature & Release Tasks

```dataview
TASK
FROM "Projects/Kasturi"
WHERE !completed
SORT file.name ASC
```

```dataview
TASK
FROM "Projects/Kasturi"
WHERE completed
SORT file.name ASC
```
