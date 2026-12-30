# AGENTS.md — Kasturi Workspace OS (`kasturi-workspace-os`)

Strict governance, privacy, branding, and vault parity rules for this reference vault repository. Every automated agent and contributor must follow these invariants without exception.

## 1. Locked Canonical Naming & Identifiers
- **Theme (`obsidian-kasturi`):** `Kasturi`
- **Plugin (`kasturi-pdf-studio`):** `Kasturi Workbench` *(plugin ID: `kasturi-pdf-studio` — never change the folder name or plugin ID in `.obsidian/community-plugins.json` or scripts)*
- **Reference Vault:** `Kasturi Workspace OS`
- **Author (manifests & headers):** `Hardik Sankhla` *(plain ASCII text inside `manifest.json`, zero emojis)*
- **Forbidden References:** Zero `sakura` / `Sakura` references anywhere; zero `pdf-viewer-fix` enabled in `.obsidian/appearance.json`.

## 2. Privacy & Multi-Vault Sync Rules
- **No Personal Data in Public Vault:** Never commit private journals, personal resumes/career PII, API keys, or private library PDFs into `kasturi-workspace-os`. Keep personal notes strictly inside private local vaults (`/mnt/Storage/workspace/vault-private`).
- **Vault Parity Syncs:** When syncing upstream updates from `obsidian-kasturi` and `kasturi-pdf-studio` into `.obsidian/themes/Kasturi/`, `.obsidian/snippets/`, `.obsidian/plugins/kasturi-pdf-studio/`, `Templates/`, or `Projects/Kasturi/`, mirror identical builds to `/mnt/Storage/workspace/vault-private` without overwriting personal notes or user `data.json`.
- **Release Packaging:** Always exclude `.git/*`, `.obsidian/workspace*.json`, and `*.bak` when building `kasturi-workspace-os.zip` via `package-workspace-os.sh` and attach it to matching GitHub releases.

## 3. Code & Stylesheet Hygiene
- Bundled `.obsidian/themes/Kasturi/theme.css` MUST remain `< 90 KB`, zero `!important`, zero `:has()`.
- Bundled `.obsidian/plugins/kasturi-pdf-studio/styles.css` is the single source of truth for PDF Workbench styling (`0` `!important`, `0` `backdrop-filter: blur(...)`, `0` non-normal `mix-blend-mode`); keep `pdf-viewer-fix` omitted from `.obsidian/appearance.json`.
- Dashboard scripts under `Templates/Scripts/` must never regress WCAG AA Light/Dark contrast, unified `30px / 7px` controls, or multi-viewport responsiveness.
