---
cssclasses: [erp-dashboard]
obsidianUIMode: preview
tags: [dashboard, career]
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

root.empty();
const shell = root.createDiv({ cls: "lin-dash-root" });

function addDomainShareButton(parent, mode = "workspace") {
  const btn = parent.createEl("button", { cls: "kasturi-share-btn" });
  btn.type = "button";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  for (const [tag, attrs] of [
    ["circle", { cx: "18", cy: "5", r: "3" }],
    ["circle", { cx: "6", cy: "12", r: "3" }],
    ["circle", { cx: "18", cy: "19", r: "3" }],
    ["line", { x1: "8.59", x2: "15.42", y1: "13.51", y2: "17.49" }],
    ["line", { x1: "15.41", x2: "8.59", y1: "6.51", y2: "10.49" }],
  ]) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    svg.appendChild(el);
  }
  btn.appendChild(svg);
  btn.createSpan({ text: "Share" });
  btn.addEventListener("click", async (e) => {
    e.preventDefault();
    try {
      const raw = await app.vault.adapter.read("Templates/Scripts/shareables/studio.js");
      const openStudio = new Function("app", "dv", "Notice", raw)(app, dv, Notice);
      openStudio({ mode });
      return;
    } catch (_) {}
    const plugin = app?.plugins?.plugins?.["kasturi-pdf-studio"];
    if (plugin && typeof plugin.openShareableModal === "function") {
      await plugin.openShareableModal({ mode, popout: true });
    } else {
      new Notice("Share Studio script not found.");
    }
  });
}

const header = shell.createDiv({ cls: "lin-header" });
const hLeft = header.createDiv();
const sl = hLeft.createDiv({ cls: "lin-status-line" });
sl.createSpan({ cls: "lin-dot" });
sl.createSpan({ text: "CAREER & APPLICATION OPS" });
hLeft.createDiv({ cls: "lin-greeting", text: "Career & Jobs Dashboard" });
hLeft.createDiv({ cls: "lin-date", text: "Application pipeline, company research & interview prep" });
const hRight = header.createDiv({ cls: "lin-header-right" });
addDomainShareButton(hRight, "workspace");

const actions = shell.createDiv({ cls: "lin-actions" });
for (const b of [
  { label: "← Main Dashboard", path: "Dashboard.md", primary: true },
  { label: "Application Kanban", path: "Career & Jobs/Application Board.md" },
  { label: "Career Database", path: "Career & Jobs/Career & Jobs Tracker.base" },
  { label: "Library Dashboard", path: "Library Dashboard.md" },
]) {
  const btn = actions.createEl("button", { cls: b.primary ? "lin-btn primary" : "lin-btn", text: b.label });
  btn.addEventListener("click", (e) => { e.preventDefault(); app.workspace.openLinkText(b.path, "", false); });
}

const total = dv.pages('"Career & Jobs"').length;
const kb = dv.page("Career & Jobs/Application Board.md");
const openApps = kb ? kb.file.tasks.where((t) => !t.completed).length : 0;
const doneApps = kb ? kb.file.tasks.where((t) => t.completed).length : 0;

const kpiGrid = shell.createDiv({ cls: "lin-kpi-grid" });
for (const k of [
  { label: "Career Docs", val: total, sub: "Pipeline & prep notes" },
  { label: "Active Pipeline", val: openApps, sub: "Open applications" },
  { label: "Completed", val: doneApps, sub: "Closed / submitted items" },
  { label: "Tracker Sync", val: "Live", sub: "Synced with Master Kanban" },
]) {
  const card = kpiGrid.createDiv({ cls: "lin-kpi" });
  card.createDiv({ cls: "lin-kpi-head" }).createSpan({ text: k.label });
  card.createDiv({ cls: "lin-kpi-val", text: String(k.val) });
  card.createDiv({ cls: "lin-kpi-sub", text: k.sub });
}
```

### Career & Prep Documents
```dataview
TABLE file.folder AS "Category", status AS "Status", dateformat(file.mtime, "yyyy-MM-dd") AS "Updated"
FROM "Career & Jobs"
SORT file.mtime DESC
```
