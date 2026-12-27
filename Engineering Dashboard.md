---
cssclasses: [erp-dashboard]
obsidianUIMode: preview
tags: [dashboard, engineering]
---

```dataviewjs
const root = dv.container;
(() => {
  const currentPath = dv.current()?.file?.path;
  if (!currentPath) return;
  for (const leaf of app.workspace.getLeavesOfType("markdown")) {
    if (leaf.view?.file?.path === currentPath) {
      const vs = leaf.getViewState();
      if (vs?.state?.mode !== "preview") {
        vs.state = { ...vs.state, mode: "preview" };
        leaf.setViewState(vs);
      }
    }
  }
})();

/* From Uiverse.io by yaroslavas2001 - https://uiverse.io/yaroslavas2001/lovely-fox-50 (MIT) */
function addDomainFlexButton(actions, label = "Flex · Engineering") {
  const btn = actions.createEl("button", { cls: "kasturi-flex-btn" });
  btn.type = "button";
  const wrap = btn.createDiv({ cls: "kasturi-flex-wrap" });
  wrap.createSpan({ cls: "kasturi-flex-text", text: label });
  for (let i = 1; i <= 6; i++) {
    const fl = wrap.createDiv({ cls: `kasturi-flex-flower kf-${i}` });
    for (const pCls of ["p1", "p2", "p3", "p4"]) fl.createDiv({ cls: `kasturi-flex-petal ${pCls}` });
  }
  btn.addEventListener("click", async (e) => {
    e.preventDefault();
    const plugin = app?.plugins?.plugins?.["kasturi-pdf-studio"];
    if (plugin && typeof plugin.openSidebarTab === "function") {
      const docked = await plugin.openSidebarTab("share", { mode: "workspace" });
      if (docked) return;
    }
    try {
      const raw = await app.vault.adapter.read("Templates/Scripts/shareables/studio.js");
      const openStudio = new Function("app", "dv", "Notice", raw)(app, dv, Notice);
      openStudio({ mode: "workspace" });
    } catch (_) {
      new Notice("Open Library or Studio sidebar to open Flex.");
    }
  });
}

const header = root.createDiv({ cls: "lin-header" });
const hLeft = header.createDiv();
const sl = hLeft.createDiv({ cls: "lin-status-line" });
sl.createSpan({ cls: "lin-dot" });
sl.createSpan({ text: "SYSTEMS & ENGINEERING" });
hLeft.createDiv({ cls: "lin-greeting", text: "Engineering & Study Dashboard" });
hLeft.createDiv({ cls: "lin-date", text: "Rust Roadmap, Systems Cheat Sheets & Engineering Databases" });

const actions = root.createDiv({ cls: "lin-actions" });
for (const b of [
  { label: "← Main Dashboard", path: "Dashboard.md", primary: true },
  { label: "Rust Kanban", path: "Engineering & Study/Rust/Rust Kanban.md" },
  { label: "Engineering DB", path: "Engineering & Study/Engineering & Study Tracker.base" },
  { label: "Mermaid Patterns", path: "Engineering & Study/Cheat Sheets/Mermaid Architecture Patterns.md" },
  { label: "Library Dashboard", path: "Library Dashboard.md" },
]) {
  const btn = actions.createEl("button", { cls: b.primary ? "lin-btn primary" : "lin-btn", text: b.label });
  btn.addEventListener("click", (e) => { e.preventDefault(); app.workspace.openLinkText(b.path, "", false); });
}
addDomainFlexButton(actions, "Flex · Engineering");

const rustC = dv.pages('"Engineering & Study/Rust"').length;
const csC = dv.pages('"Engineering & Study/Cheat Sheets"').length;
const total = dv.pages('"Engineering & Study"').length;

const kpiGrid = root.createDiv({ cls: "lin-kpi-grid" });
for (const k of [
  { label: "Engineering Notes", val: total, sub: "All technical docs" },
  { label: "Rust Track", val: rustC, sub: "Roadmap & Kanban" },
  { label: "Cheat Sheets", val: csC, sub: "Linux, Mermaid & CLI" },
  { label: "Kanban Sync", val: "Live", sub: "Linked with Master Kanban" },
]) {
  const card = kpiGrid.createDiv({ cls: "lin-kpi" });
  card.createDiv({ cls: "lin-kpi-head" }).createSpan({ text: k.label });
  card.createDiv({ cls: "lin-kpi-val", text: String(k.val) });
  card.createDiv({ cls: "lin-kpi-sub", text: k.sub });
}
```

### Engineering & Study Notes
```dataview
TABLE file.folder AS "Track", status AS "Status", dateformat(file.mtime, "yyyy-MM-dd") AS "Updated"
FROM "Engineering & Study"
SORT file.folder ASC, file.name ASC
```
