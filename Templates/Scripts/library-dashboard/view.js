// Kasturi Personal Library & Research OS Dashboard (DataviewJS)
// Clean-room MIT implementation powered by Kasturi Research & PDF Studio + Dataview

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

const root = dv.container;
const comp = dv.component;

const COVER_PALETTE = [
  "#f5e0dc",
  "#e8b878",
  "#a6e3a1",
  "#89b4fa",
  "#cba6f7",
  "#94e2d5",
  "#f38ba8",
  "#f9e2af",
];

const OBS_SPECS = [
  { id: "claim", label: "Claims", color: "#f5e0dc" },
  { id: "evidence", label: "Evidence", color: "#8ce99a" },
  { id: "method", label: "Methods", color: "#74c0fc" },
  { id: "question", label: "Questions", color: "#ffe066" },
  { id: "limitation", label: "Limitations", color: "#ff8787" },
  { id: "note", label: "Notes", color: "#a69b9f" },
];

const STATUS_LABELS = {
  reading: "Reading",
  "to-read": "To Read",
  completed: "Completed",
  paused: "Paused",
  archived: "Archived",
};

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "reading", label: "Reading" },
  { id: "to-read", label: "To Read" },
  { id: "completed", label: "Completed" },
  { id: "paused", label: "Paused" },
  { id: "archived", label: "Archived" },
];

let activeFilter = "all";
let searchQuery = "";
let sortBy = "recent";
let refreshTimer = null;

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function normalizeStatus(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (["reading", "active", "in-progress"].includes(s)) return "reading";
  if (["completed", "done", "finished"].includes(s)) return "completed";
  if (["paused", "on-hold", "hold"].includes(s)) return "paused";
  if (["archived", "archive"].includes(s)) return "archived";
  if (["to-read", "unread", "queued", "planned", "new"].includes(s)) return "to-read";
  return s || "to-read";
}

function normalizeTargetPath(raw) {
  if (!raw) return "";
  if (typeof raw === "object" && raw.path) return String(raw.path);
  const str = String(raw).trim();
  const wiki = str.match(/^\[\[([^\]|#]+)/);
  if (wiki) return wiki[1].trim();
  return str.replace(/^['"]|['"]$/g, "").trim();
}

function stripExt(name) {
  return String(name || "").replace(/\.(pdf|epub|md)$/i, "");
}

function formatDuration(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  if (m < 60) return m + "m";
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? hrs + "h " + rem + "m" : hrs + "h";
}

function formatRelativeTime(ts) {
  if (!ts) return "Not opened";
  const ms = typeof ts === "number" ? ts : Date.parse(String(ts));
  if (!Number.isFinite(ms) || ms <= 0) return String(ts);
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 90) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return diffMin + "m ago";
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return diffHr + "h ago";
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return diffDay + "d ago";
  return new Date(ms).toISOString().slice(0, 10);
}

function isDormantItem(item) {
  if (item.status !== "reading" || !item.lastReadAt) return false;
  const ms = typeof item.lastReadAt === "number" ? item.lastReadAt : Date.parse(String(item.lastReadAt));
  if (!Number.isFinite(ms)) return false;
  return Date.now() - ms > 7 * 24 * 60 * 60 * 1000;
}

function getPlugin() {
  return app?.plugins?.plugins?.["kasturi-pdf-studio"] || null;
}

async function openShareStudio(opts = {}) {
  const plugin = getPlugin();
  if (plugin && typeof plugin.openSidebarTab === "function") {
    const docked = await plugin.openSidebarTab("share", opts);
    if (docked) return;
  }
  try {
    const raw = await app.vault.adapter.read("Templates/Scripts/shareables/studio.js");
    const openModal = new Function("app", "dv", "Notice", raw)(app, dv, Notice);
    openModal(opts);
    return;
  } catch (err) {
    console.warn("Share studio script fallback:", err);
  }
  if (plugin && typeof plugin.openShareableModal === "function") {
    await plugin.openShareableModal(opts);
    return;
  }
  new Notice("Shareables Studio script not found.");
}

function collectLibraryItems() {
  const plugin = getPlugin();
  const byKey = new Map();

  if (plugin && typeof plugin.getLibrarySummary === "function") {
    const pluginItems = plugin.getLibrarySummary() || [];
    for (const entry of pluginItems) {
      if (!entry || !entry.path) continue;
      const totalPages = Number(entry.totalPages) || 0;
      const currentPage = Number(entry.currentPage) || 1;
      const percent = Number.isFinite(Number(entry.percentComplete))
        ? Math.max(0, Math.min(100, Math.round(Number(entry.percentComplete))))
        : totalPages > 0
          ? Math.min(100, Math.round((currentPage / totalPages) * 100))
          : 0;
      const status = normalizeStatus(entry.status || (percent >= 100 ? "completed" : entry.lastReadAt ? "reading" : "to-read"));
      byKey.set(entry.path, {
        key: entry.path,
        path: entry.path,
        title: entry.title || stripExt(entry.path.split("/").pop()),
        author: entry.author || "",
        year: entry.year || "",
        status,
        currentPage,
        totalPages,
        percentComplete: percent,
        rating: Number(entry.rating) || 0,
        coverColor: entry.coverColor || COVER_PALETTE[hashString(entry.path) % COVER_PALETTE.length],
        readingTimeMinutes: Number(entry.readingTimeMinutes) || 0,
        lastReadAt: Number(entry.lastReadAt) || 0,
        addedAt: Number(entry.addedAt) || 0,
        notePath: entry.notePath || "",
        annotationsCount: Number(entry.annotationsCount) || 0,
        notesCount: Number(entry.notesCount) || 0,
        observationsBreakdown: entry.observationsBreakdown || { note: 0, claim: 0, evidence: 0, method: 0, question: 0, limitation: 0 },
        tags: Array.isArray(entry.tags) ? entry.tags.slice() : [],
        sourceType: "pdf",
      });
    }
  }

  try {
    const pages = dv.pages('""');
    for (const p of pages) {
      const targetRaw = p["library-target"];
      if (!targetRaw) continue;
      const targetPath = normalizeTargetPath(targetRaw);
      const mapKey = targetPath || p.file.path;
      const existing = byKey.get(mapKey);

      const noteStatus = normalizeStatus(p.status);
      const noteCurr = Number(p["current-page"]) || 0;
      const noteTotal = Number(p["total-pages"]) || 0;
      const rawProg = String(p.progress || "").replace("%", "").trim();
      const notePct = Number.isFinite(Number(rawProg)) && rawProg !== "" ? Math.round(Number(rawProg)) : 0;
      const noteHighlights = Number(p["highlights-count"]) || 0;
      const noteMinutes = Number(p["reading-minutes"]) || 0;
      const noteRating = Number(p.rating) || 0;
      const noteLastRead = p["last-read"] ? Date.parse(String(p["last-read"])) : 0;
      const tags = Array.isArray(p.file?.tags) ? p.file.tags.map((t) => String(t).replace(/^#/, "")) : [];

      if (existing) {
        if (!existing.notePath) existing.notePath = p.file.path;
        if (p.title) existing.title = String(p.title);
        if (p.author && !existing.author) existing.author = String(p.author);
        if (p.year && !existing.year) existing.year = String(p.year);
        if (p.status) existing.status = noteStatus;
        if (noteRating > existing.rating) existing.rating = noteRating;
        if (noteTotal > existing.totalPages) existing.totalPages = noteTotal;
        if (noteCurr > existing.currentPage) existing.currentPage = noteCurr;
        if (noteHighlights > existing.annotationsCount) existing.annotationsCount = noteHighlights;
        if (noteMinutes > existing.readingTimeMinutes) existing.readingTimeMinutes = noteMinutes;
        if (Number.isFinite(noteLastRead) && noteLastRead > existing.lastReadAt) existing.lastReadAt = noteLastRead;
        if (existing.totalPages > 0) {
          existing.percentComplete = Math.min(100, Math.round((existing.currentPage / existing.totalPages) * 100));
        } else if (notePct > existing.percentComplete) {
          existing.percentComplete = notePct;
        }
        const mergedTags = new Set([...existing.tags, ...tags.filter((t) => t !== "library" && t !== "reading")]);
        existing.tags = Array.from(mergedTags);
      } else {
        const totalPages = noteTotal;
        const currentPage = noteCurr || 1;
        const percentComplete = totalPages > 0 ? Math.min(100, Math.round((currentPage / totalPages) * 100)) : notePct;
        const title = String(p.title || stripExt(p.file.name).replace(/ - Notes$/i, ""));
        byKey.set(mapKey, {
          key: mapKey,
          path: targetPath || p.file.path,
          title,
          author: p.author ? String(p.author) : "",
          year: p.year ? String(p.year) : "",
          status: noteStatus,
          currentPage,
          totalPages,
          percentComplete,
          rating: noteRating,
          coverColor: COVER_PALETTE[hashString(mapKey) % COVER_PALETTE.length],
          readingTimeMinutes: noteMinutes,
          lastReadAt: Number.isFinite(noteLastRead) && noteLastRead > 0 ? noteLastRead : (p.file?.mtime?.toMillis?.() || 0),
          addedAt: p.file?.ctime?.toMillis?.() || 0,
          notePath: p.file.path,
          annotationsCount: noteHighlights,
          notesCount: 0,
          observationsBreakdown: { note: noteHighlights, claim: Number(p["claims-count"]) || 0, evidence: 0, method: 0, question: 0, limitation: 0 },
          tags: tags.filter((t) => t !== "library" && t !== "reading"),
          sourceType: targetPath && targetPath.toLowerCase().endsWith(".pdf") ? "pdf" : "note",
        });
      }
    }
  } catch (err) {
    console.warn("Library dashboard Dataview scan error:", err);
  }

  try {
    const pdfFiles = (app?.vault?.getFiles?.() || []).filter((f) => String(f.extension || "").toLowerCase() === "pdf");
    for (const f of pdfFiles) {
      if (byKey.has(f.path)) continue;
      byKey.set(f.path, {
        key: f.path,
        path: f.path,
        title: stripExt(f.basename || f.name),
        author: "",
        year: "",
        status: "to-read",
        currentPage: 1,
        totalPages: 0,
        percentComplete: 0,
        rating: 0,
        coverColor: COVER_PALETTE[hashString(f.path) % COVER_PALETTE.length],
        readingTimeMinutes: 0,
        lastReadAt: f.stat?.mtime || 0,
        addedAt: f.stat?.ctime || 0,
        notePath: "",
        annotationsCount: 0,
        notesCount: 0,
        observationsBreakdown: { note: 0, claim: 0, evidence: 0, method: 0, question: 0, limitation: 0 },
        tags: [],
        sourceType: "pdf",
      });
    }
  } catch (err) {
    console.warn("Library dashboard PDF discovery error:", err);
  }

  return Array.from(byKey.values());
}

function openBookOrPdf(item) {
  const plugin = getPlugin();
  if (item.path && item.path.toLowerCase().endsWith(".pdf")) {
    if (plugin && typeof plugin.openPdfAtPage === "function") {
      plugin.openPdfAtPage(item.path, item.currentPage || 1);
      return;
    }
    const target = (item.currentPage || 1) > 1 ? item.path + "#page=" + item.currentPage : item.path;
    app.workspace.openLinkText(target, "", false);
    return;
  }
  const fallbackPath = item.notePath || item.path;
  if (fallbackPath) app.workspace.openLinkText(fallbackPath, "", false);
}

async function openOrCreateCompanionNote(item) {
  const plugin = getPlugin();
  if (item.notePath && app.vault.getAbstractFileByPath(item.notePath)) {
    app.workspace.openLinkText(item.notePath, "", false);
    return;
  }
  if (plugin && typeof plugin.openCompanionNote === "function" && item.path.toLowerCase().endsWith(".pdf")) {
    await plugin.openCompanionNote(item.path);
    return;
  }
  const safeTitle = (item.title || "Untitled").replace(/[\\/:*?"<>|]/g, "-").trim() || "Untitled";
  const folder = "Library/Notes";
  const targetPath = folder + "/" + safeTitle + " - Notes.md";
  try {
    if (!app.vault.getAbstractFileByPath("Library")) await app.vault.createFolder("Library");
    if (!app.vault.getAbstractFileByPath(folder)) await app.vault.createFolder(folder);
  } catch (_) {}
  if (!app.vault.getAbstractFileByPath(targetPath)) {
    const today = new Date().toISOString().slice(0, 10);
    const content = [
      "---",
      'library-target: "[[' + item.path + ']]"',
      'title: "' + safeTitle.replace(/"/g, '\\"') + '"',
      'author: "' + String(item.author || "").replace(/"/g, '\\"') + '"',
      'year: "' + String(item.year || "").replace(/"/g, '\\"') + '"',
      "status: " + (item.status || "reading"),
      "current-page: " + (item.currentPage || 1),
      "total-pages: " + (item.totalPages || 0),
      "progress: " + (item.percentComplete || 0) + "%",
      "rating: " + (item.rating || 0),
      "highlights-count: " + (item.annotationsCount || 0),
      "reading-minutes: " + (item.readingTimeMinutes || 0),
      "last-read: " + today,
      "cssclasses: [kasturi-book-note]",
      "tags: [library, reading]",
      "---",
      "",
      "# " + safeTitle,
      "",
      "> [!abstract] Core Thesis & Overview",
      "> Capture key ideas, questions, and takeaways.",
      "",
      "<!-- kasturi-annotations:start -->",
      "<!-- kasturi-annotations:end -->",
      "",
    ].join("\n");
    await app.vault.create(targetPath, content);
  }
  app.workspace.openLinkText(targetPath, "", false);
}

function createProgressRingSvg(percent) {
  const ns = "http://www.w3.org/2000/svg";
  const size = 48;
  const r = 18;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, Number(percent) || 0));
  const offset = c - (pct / 100) * c;

  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 48 48");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("class", "lib-kpi-ring");

  const track = document.createElementNS(ns, "circle");
  track.setAttribute("cx", "24");
  track.setAttribute("cy", "24");
  track.setAttribute("r", String(r));
  track.setAttribute("class", "lib-kpi-ring-track");
  svg.appendChild(track);

  const prog = document.createElementNS(ns, "circle");
  prog.setAttribute("cx", "24");
  prog.setAttribute("cy", "24");
  prog.setAttribute("r", String(r));
  prog.setAttribute("class", "lib-kpi-ring-fill");
  prog.setAttribute("stroke-dasharray", c.toFixed(2));
  prog.setAttribute("stroke-dashoffset", offset.toFixed(2));
  svg.appendChild(prog);

  const txt = document.createElementNS(ns, "text");
  txt.setAttribute("x", "24");
  txt.setAttribute("y", "27");
  txt.setAttribute("text-anchor", "middle");
  txt.setAttribute("class", "lib-kpi-ring-text");
  txt.textContent = pct + "%";
  svg.appendChild(txt);

  return svg;
}

async function createQuickBookNotePrompt(shell) {
  const existingModal = shell.querySelector(".lib-create-bar");
  if (existingModal) {
    existingModal.remove();
    return;
  }
  const bar = shell.createDiv({ cls: "lin-card lib-create-bar" });
  const actionsNode = shell.querySelector(".lin-actions");
  if (actionsNode && actionsNode.nextSibling) {
    shell.insertBefore(bar, actionsNode.nextSibling);
  }

  const head = bar.createDiv({ cls: "lib-create-head" });
  head.createEl("span", { text: "New Library Book / Paper Note", cls: "lib-create-title" });

  const row = bar.createDiv({ cls: "lib-create-row" });
  const titleIn = row.createEl("input", {
    type: "text",
    cls: "lib-input",
    placeholder: "Book or Paper Title (e.g. Attention Is All You Need)",
  });
  const authorIn = row.createEl("input", {
    type: "text",
    cls: "lib-input",
    placeholder: "Author (optional)",
  });
  const targetIn = row.createEl("input", {
    type: "text",
    cls: "lib-input",
    placeholder: "PDF path or URL (optional, e.g. ML Systems/Book.pdf)",
  });

  const btns = row.createDiv({ cls: "lib-create-actions" });
  const saveBtn = btns.createEl("button", { cls: "lin-btn primary", text: "Create Note" });
  const cancelBtn = btns.createEl("button", { cls: "lin-btn", text: "Cancel" });

  cancelBtn.addEventListener("click", () => bar.remove());
  saveBtn.addEventListener("click", async () => {
    const title = titleIn.value.trim() || "Untitled Reading";
    const author = authorIn.value.trim();
    const target = targetIn.value.trim();
    await openOrCreateCompanionNote({
      title,
      author,
      path: target || title,
      status: "reading",
      currentPage: 1,
      totalPages: 0,
      percentComplete: 0,
      rating: 0,
      annotationsCount: 0,
      readingTimeMinutes: 0,
    });
    bar.remove();
  });

  titleIn.focus();
}

function buildRatingText(rating) {
  const r = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  if (r <= 0) return "";
  return "★".repeat(r) + "☆".repeat(5 - r);
}

function sortItems(items, mode) {
  const copy = items.slice();
  copy.sort((a, b) => {
    if (mode === "progress") return b.percentComplete - a.percentComplete || b.lastReadAt - a.lastReadAt;
    if (mode === "highlights") return b.annotationsCount - a.annotationsCount || b.lastReadAt - a.lastReadAt;
    if (mode === "title") return a.title.localeCompare(b.title);
    const aActive = a.status === "reading" ? 1 : 0;
    const bActive = b.status === "reading" ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;
    return (b.lastReadAt || 0) - (a.lastReadAt || 0);
  });
  return copy;
}

// === Render Scaffold ===
root.empty();
const shell = root.createDiv({ cls: "lin-dash-root lib-dash-root" });

const header = shell.createDiv({ cls: "lin-header" });
const hLeft = header.createDiv();
hLeft.createEl("h1", { text: "Personal Library & Research OS" });
const subtitleEl = hLeft.createEl("div", {
  cls: "lin-subtitle",
  text: "Offline PDF Library · Structured Observations · Deliverables & Social Shareables",
});
const hRight = header.createDiv({ cls: "lin-badge" });
const badgeText = hRight.createSpan({ text: "Initializing..." });

function decorateShareFlexBtn(btn, subLabel) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "12");
  svg.setAttribute("height", "12");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const p = document.createElementNS(ns, "path");
  p.setAttribute("d", "M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z");
  svg.appendChild(p);
  btn.appendChild(svg);
  btn.createSpan({ cls: "kasturi-shareflex-tag", text: "ShareFlex" });
  if (subLabel) btn.createSpan({ cls: "kasturi-shareflex-sub", text: subLabel });
}

// Primary Navigation & Creation Actions
const actions = shell.createDiv({ cls: "lin-actions" });
const actionSpecs = [
  {
    label: "← Home",
    primary: true,
    onClick: () => app.workspace.openLinkText("Dashboard.md", "", false),
  },
  {
    label: "+ Add Book",
    onClick: () => createQuickBookNotePrompt(shell),
  },
  {
    label: "Search Marks",
    onClick: () => {
      const ok = app.commands.executeCommandById("kasturi-pdf-studio:search-all-highlights");
      if (!ok) new Notice("Enable Kasturi Research & PDF Studio to search indexed highlights.");
    },
  },
  {
    label: "Scan PDFs",
    onClick: async () => {
      const plugin = getPlugin();
      if (plugin && typeof plugin.scanVaultPdfs === "function") {
        await plugin.scanVaultPdfs();
        renderDynamicSections();
      } else {
        app.commands.executeCommandById("kasturi-pdf-studio:scan-vault-pdfs");
      }
    },
  },
  {
    label: "Tracker (.base)",
    onClick: () => app.workspace.openLinkText("Library/Library Tracker.base", "", false),
  },
  {
    label: "Wrapped",
    shareflex: true,
    onClick: () => void openShareStudio({ mode: "reading" }),
  },
  {
    label: "Dock Right ⇥",
    onClick: async () => {
      const plugin = getPlugin();
      if (!plugin || typeof plugin.openSidebarTab !== "function") {
        new Notice("Reload Kasturi Research & PDF Studio (Ctrl+R) to dock in the right sidebar.");
        return;
      }
      await plugin.openSidebarTab("library");
      const curPath = dv.current()?.file?.path;
      const rootLeaves = [];
      app.workspace.iterateRootLeaves?.((leaf) => rootLeaves.push(leaf));
      if (rootLeaves.length > 1) {
        const selfLeaf = rootLeaves.find((l) => l.view?.file?.path === curPath);
        if (selfLeaf && typeof selfLeaf.detach === "function") selfLeaf.detach();
      }
    },
  },
];

for (const spec of actionSpecs) {
  const btn = actions.createEl("button", {
    cls: spec.shareflex ? "kasturi-shareflex-btn" : spec.primary ? "lin-btn primary" : "lin-btn",
    text: spec.shareflex ? "" : spec.label,
  });
  if (spec.shareflex) decorateShareFlexBtn(btn, spec.label);
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    spec.onClick();
  });
}

const kpiContainer = shell.createDiv({ cls: "lin-kpi-grid lib-kpi-grid" });
const obsAndDeliverablesRow = shell.createDiv({ cls: "lin-grid-2 lib-insights-row" });
const continueContainer = shell.createDiv({ cls: "lib-continue-section" });
const shelfSection = shell.createDiv({ cls: "lib-shelf-section" });

const shelfControls = shelfSection.createDiv({ cls: "lin-card lib-controls-card" });
const tabsRow = shelfControls.createDiv({ cls: "lib-filter-tabs" });
const controlsRight = shelfControls.createDiv({ cls: "lib-controls-right" });

const searchInput = controlsRight.createEl("input", {
  type: "search",
  cls: "lib-search-input",
  placeholder: "Search title, author, path, tag...",
});
searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value.trim().toLowerCase();
  renderShelfGrid();
});

const sortSelect = controlsRight.createEl("select", { cls: "lib-sort-select" });
for (const opt of [
  { value: "recent", label: "Sort: Recently Read" },
  { value: "progress", label: "Sort: Progress %" },
  { value: "highlights", label: "Sort: Highlights" },
  { value: "title", label: "Sort: Title A-Z" },
]) {
  const o = sortSelect.createEl("option", { value: opt.value, text: opt.label });
  if (opt.value === sortBy) o.selected = true;
}
sortSelect.addEventListener("change", () => {
  sortBy = sortSelect.value;
  renderShelfGrid();
});

const shelfGridContainer = shelfSection.createDiv({ cls: "lib-shelf-grid" });

let cachedItems = [];

function renderKpis(items) {
  kpiContainer.empty();

  const readingItems = items.filter((i) => i.status === "reading");
  const completedItems = items.filter((i) => i.status === "completed");
  const dormantCount = items.filter(isDormantItem).length;
  const totalAnnotations = items.reduce((s, i) => s + (i.annotationsCount || 0), 0);
  const totalNotes = items.reduce((s, i) => s + (i.notesCount || 0), 0);
  const totalMinutes = items.reduce((s, i) => s + (i.readingTimeMinutes || 0), 0);
  const totalPagesRead = items.reduce((s, i) => s + (i.totalPages > 0 ? Math.min(i.currentPage, i.totalPages) : 0), 0);
  const trackedForPct = items.filter((i) => i.totalPages > 0 || i.percentComplete > 0);
  const avgPct = trackedForPct.length
    ? Math.round(trackedForPct.reduce((s, i) => s + i.percentComplete, 0) / trackedForPct.length)
    : 0;

  const k1 = kpiContainer.createDiv({ cls: "lin-kpi accent" });
  k1.createEl("div", { cls: "lin-kpi-label", text: "Active" });
  k1.createEl("div", { cls: "lin-kpi-val", text: String(readingItems.length) });
  k1.createEl("div", {
    cls: "lin-kpi-sub",
    text: items.length + " in library" + (dormantCount > 0 ? " · " + dormantCount + " dormant" : ""),
  });

  const k2 = kpiContainer.createDiv({ cls: "lin-kpi lib-kpi-ring-card" });
  const k2Text = k2.createDiv({ cls: "lib-kpi-ring-copy" });
  k2Text.createEl("div", { cls: "lin-kpi-label", text: "Progress" });
  k2Text.createEl("div", { cls: "lin-kpi-val", text: avgPct + "%" });
  const k2Bar = k2Text.createDiv({ cls: "lin-progress-track lib-kpi-compact-bar" });
  k2Bar.createDiv({ cls: "lin-progress-fill" }).style.width = avgPct + "%";
  k2Text.createEl("div", {
    cls: "lin-kpi-sub",
    text: totalPagesRead + "p · " + completedItems.length + " done",
  });
  k2.appendChild(createProgressRingSvg(avgPct));

  const k3 = kpiContainer.createDiv({ cls: "lin-kpi" });
  k3.createEl("div", { cls: "lin-kpi-label", text: "Highlights" });
  k3.createEl("div", { cls: "lin-kpi-val", text: String(totalAnnotations) });
  k3.createEl("div", {
    cls: "lin-kpi-sub",
    text: totalNotes + " Markdown synced",
  });

  const k4 = kpiContainer.createDiv({ cls: "lin-kpi" });
  k4.createEl("div", { cls: "lin-kpi-label", text: "Study Time" });
  k4.createEl("div", { cls: "lin-kpi-val", text: formatDuration(totalMinutes) });
  k4.createEl("div", {
    cls: "lin-kpi-sub",
    text: completedItems.length + " done · " + (getPlugin() ? "Studio live" : "Note index"),
  });

  subtitleEl.textContent =
    readingItems.length + " active · " + items.length + " indexed works · " + totalAnnotations + " highlights captured";
  badgeText.textContent = items.length + " Library Items";
}

function renderInsightsAndDeliverables(items) {
  obsAndDeliverablesRow.empty();
  const plugin = getPlugin();

  // Left card: Research Observations & Milestones
  const obsCard = obsAndDeliverablesRow.createDiv({ cls: "lin-card" });
  const obsHead = obsCard.createDiv({ cls: "lin-card-title" });
  obsHead.createSpan({ text: "Observations & Milestones" });
  const shareMini = obsHead.createEl("button", { cls: "kasturi-shareflex-btn is-compact" });
  decorateShareFlexBtn(shareMini, "Milestones");
  shareMini.addEventListener("click", (e) => {
    e.preventDefault();
    void openShareStudio({ mode: "reading" });
  });

  const obsCounts = { claim: 0, evidence: 0, method: 0, question: 0, limitation: 0, note: 0 };
  for (const it of items) {
    for (const [k, v] of Object.entries(it.observationsBreakdown || {})) {
      obsCounts[k] = (obsCounts[k] || 0) + (v || 0);
    }
  }

  const obsGrid = obsCard.createDiv({ cls: "lib-obs-grid" });
  for (const spec of OBS_SPECS) {
    const pill = obsGrid.createDiv({ cls: "lib-obs-stat" });
    pill.style.setProperty("--lib-obs-color", spec.color);
    pill.createSpan({ cls: "lib-obs-label", text: spec.label });
    pill.createSpan({ cls: "lib-obs-val", text: String(obsCounts[spec.id] || 0) });
  }

  const totalHighlights = items.reduce((s, i) => s + (i.annotationsCount || 0), 0);
  const completedCount = items.filter((i) => i.status === "completed").length;
  const totalMinutes = items.reduce((s, i) => s + (i.readingTimeMinutes || 0), 0);
  const researchCount = obsCounts.claim + obsCounts.evidence + obsCounts.method + obsCounts.question + obsCounts.limitation;
  const badges = [];
  if (totalHighlights >= 1) badges.push("First Highlight");
  if (researchCount >= 5) badges.push("Research Synthesizer");
  if (totalMinutes >= 60) badges.push("1h+ Deep Focus");
  if (completedCount >= 1) badges.push("Book Finisher");
  if (!badges.length) badges.push("Highlight a PDF to unlock milestones");

  const msWrap = obsCard.createDiv({ cls: "lib-milestones-row" });
  for (const b of badges) {
    msWrap.createEl("span", { cls: "lin-tag amber", text: "★ " + b });
  }

  // Right card: 1-Click Research Deliverable Exporters
  const delivCard = obsAndDeliverablesRow.createDiv({ cls: "lin-card" });
  const delivHead = delivCard.createDiv({ cls: "lin-card-title" });
  delivHead.createSpan({ text: "Deliverable Exporters & GitHub" });
  delivHead.createSpan({ cls: "lin-tag purple", text: "1-Click .md / SVG" });

  const delivBody = delivCard.createDiv({ cls: "lib-deliverables-grid" });
  const exporters = [
    {
      title: "Literature Synthesis Matrix",
      desc: "Compare Claim, Method, Results & Limitations across sources.",
      btn: "Matrix (.md)",
      run: async () => {
        if (plugin && typeof plugin.exportSynthesisMatrix === "function") {
          await plugin.exportSynthesisMatrix();
        } else {
          new Notice("Enable Kasturi Research & PDF Studio to generate the Synthesis Matrix.");
        }
      },
    },
    {
      title: "Study & Exam Flashcards",
      desc: "Convert #definition, #question, #thesis & Claims into Q&A cards.",
      btn: "Flashcards (.md)",
      run: async () => {
        if (plugin && typeof plugin.exportStudyFlashcards === "function") {
          await plugin.exportStudyFlashcards();
        } else {
          new Notice("Enable Kasturi Research & PDF Studio to generate Flashcards.");
        }
      },
    },
    {
      title: "Annotated Bibliography Dossier",
      desc: "Citation quote pack grouped by source with [[file#page=N]] links.",
      btn: "Bib Dossier (.md)",
      run: async () => {
        if (plugin && typeof plugin.exportAnnotatedBibliography === "function") {
          await plugin.exportAnnotatedBibliography();
        } else {
          new Notice("Enable Kasturi Research & PDF Studio to generate Annotated Bibliography.");
        }
      },
    },
  ];

  for (const ex of exporters) {
    const row = delivBody.createDiv({ cls: "lib-deliverable-row" });
    const info = row.createDiv({ cls: "lib-deliverable-info" });
    info.createEl("div", { cls: "lib-deliverable-title", text: ex.title });
    info.createEl("div", { cls: "lib-deliverable-desc", text: ex.desc });
    const b = row.createEl("button", { cls: "lin-btn lib-mini-btn", text: ex.btn });
    b.addEventListener("click", (e) => {
      e.preventDefault();
      void ex.run();
    });
  }
}

function renderContinueReading(items) {
  continueContainer.empty();
  const card = continueContainer.createDiv({ cls: "lin-card" });
  const head = card.createDiv({ cls: "lin-card-head" });
  const titleWrap = head.createDiv({ cls: "lin-card-title" });
  titleWrap.createSpan({ text: "Continue Reading" });
  const candidates = sortItems(
    items.filter((i) => i.status === "reading" || (i.lastReadAt > 0 && i.status !== "archived" && i.status !== "completed")),
    "recent"
  ).slice(0, 4);

  head.createEl("span", {
    cls: "lin-tag blue",
    text: candidates.length ? candidates.length + " Active" : "Start a Book",
  });

  if (!candidates.length) {
    const empty = card.createDiv({ cls: "lib-empty-state" });
    empty.createEl("div", {
      cls: "lib-empty-text",
      text: "No active books yet. Open any PDF in your vault or pick a work below to begin tracking pages & highlights.",
    });
    return;
  }

  const shelf = card.createDiv({ cls: "lib-continue-grid" });
  for (const item of candidates) {
    const book = shelf.createDiv({ cls: "lib-continue-card" });
    const spine = book.createDiv({ cls: "lib-book-spine" });
    spine.style.backgroundColor = item.coverColor || "#f5e0dc";

    const body = book.createDiv({ cls: "lib-continue-body" });
    const topRow = body.createDiv({ cls: "lib-continue-top" });
    topRow.createEl("div", { cls: "lib-book-title", text: item.title });
    const metaRight = topRow.createDiv({ cls: "lib-badges-row" });
    if (isDormantItem(item)) {
      metaRight.createEl("span", { cls: "lin-tag amber", text: "Dormant" });
    }
    metaRight.createEl("span", {
      cls: "lin-tag blue",
      text: STATUS_LABELS[item.status] || item.status,
    });

    const sub = [
      item.author || (item.sourceType === "pdf" ? "PDF Document" : "Library Note"),
      formatRelativeTime(item.lastReadAt),
      item.readingTimeMinutes > 0 ? formatDuration(item.readingTimeMinutes) : "",
    ]
      .filter(Boolean)
      .join(" · ");
    body.createEl("div", { cls: "lib-book-sub", text: sub });

    const progRow = body.createDiv({ cls: "lib-progress-row" });
    const track = progRow.createDiv({ cls: "lib-progress-track" });
    const fill = track.createDiv({ cls: "lib-progress-fill" });
    fill.style.width = item.percentComplete + "%";

    const pageInfo = item.totalPages > 0
      ? "Page " + item.currentPage + " / " + item.totalPages + " (" + item.percentComplete + "%)"
      : item.percentComplete + "%";
    progRow.createEl("span", { cls: "lib-progress-label", text: pageInfo });

    const footRow = body.createDiv({ cls: "lib-continue-foot" });
    footRow.createEl("span", {
      cls: "lib-meta-counts",
      text: item.annotationsCount + " highlights · " + item.notesCount + " notes",
    });

    const actGroup = footRow.createDiv({ cls: "lib-card-actions" });
    const resumeBtn = actGroup.createEl("button", {
      cls: "lin-btn primary lib-mini-btn",
      text: item.currentPage > 1 ? "Resume p." + item.currentPage : "Open Reader",
    });
    resumeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      openBookOrPdf(item);
    });

    const noteBtn = actGroup.createEl("button", {
      cls: "lin-btn lib-mini-btn",
      text: "Notes",
    });
    noteBtn.addEventListener("click", (e) => {
      e.preventDefault();
      openOrCreateCompanionNote(item);
    });
  }
}

function renderFilterTabs(items) {
  tabsRow.empty();
  const counts = { all: items.length };
  for (const it of items) {
    counts[it.status] = (counts[it.status] || 0) + 1;
  }

  for (const tab of FILTER_TABS) {
    const c = counts[tab.id] || 0;
    const btn = tabsRow.createEl("button", {
      cls: "lib-tab-btn" + (activeFilter === tab.id ? " is-active" : ""),
      text: tab.label + " (" + c + ")",
    });
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      activeFilter = tab.id;
      renderFilterTabs(cachedItems);
      renderShelfGrid();
    });
  }
}

function renderShelfGrid() {
  shelfGridContainer.empty();

  let filtered = cachedItems;
  if (activeFilter !== "all") {
    filtered = filtered.filter((i) => i.status === activeFilter);
  }
  if (searchQuery) {
    filtered = filtered.filter((i) => {
      const hay = [i.title, i.author, i.path, ...(i.tags || [])].join(" ").toLowerCase();
      return hay.includes(searchQuery);
    });
  }
  filtered = sortItems(filtered, sortBy);

  if (!filtered.length) {
    const empty = shelfGridContainer.createDiv({ cls: "lin-card lib-empty-card" });
    empty.createEl("div", {
      cls: "lib-empty-text",
      text: searchQuery
        ? 'No library items match "' + searchQuery + '".'
        : "No works in this shelf view yet. Click Scan Vault PDFs or + Add Book / Paper Note.",
    });
    return;
  }

  for (const item of filtered) {
    const card = shelfGridContainer.createDiv({ cls: "lin-card lib-book-card" });
    const spine = card.createDiv({ cls: "lib-book-spine" });
    spine.style.backgroundColor = item.coverColor || "#f5e0dc";

    const content = card.createDiv({ cls: "lib-book-card-body" });
    const top = content.createDiv({ cls: "lib-book-card-top" });
    top.createEl("div", { cls: "lib-book-title", text: item.title });

    const statusTone =
      item.status === "completed"
        ? "green"
        : item.status === "reading"
          ? "blue"
          : item.status === "paused"
            ? "amber"
            : "purple";
    top.createEl("span", { cls: "lin-tag " + statusTone, text: STATUS_LABELS[item.status] || item.status });

    const authorLine = content.createDiv({ cls: "lib-book-sub" });
    const ratingStr = buildRatingText(item.rating);
    authorLine.textContent = [item.author || item.path, ratingStr].filter(Boolean).join(" · ");

    const progRow = content.createDiv({ cls: "lib-progress-row" });
    const track = progRow.createDiv({ cls: "lib-progress-track" });
    const fill = track.createDiv({ cls: "lib-progress-fill" });
    fill.style.width = item.percentComplete + "%";
    progRow.createEl("span", {
      cls: "lib-progress-label",
      text: item.totalPages > 0 ? item.currentPage + "/" + item.totalPages + " (" + item.percentComplete + "%)" : item.percentComplete + "%",
    });

    if (item.tags && item.tags.length) {
      const tagsRow = content.createDiv({ cls: "lib-tags-row" });
      for (const tg of item.tags.slice(0, 4)) {
        tagsRow.createEl("span", { cls: "lib-tag-pill", text: "#" + tg });
      }
    }

    const foot = content.createDiv({ cls: "lib-continue-foot" });
    foot.createEl("span", {
      cls: "lib-meta-counts",
      text: item.annotationsCount + " marks · " + formatDuration(item.readingTimeMinutes),
    });

    const act = foot.createDiv({ cls: "lib-card-actions" });
    const openBtn = act.createEl("button", {
      cls: "lin-btn primary lib-mini-btn",
      text: item.sourceType === "pdf" ? "Read" : "Open",
    });
    openBtn.addEventListener("click", (e) => {
      e.preventDefault();
      openBookOrPdf(item);
    });

    const notesBtn = act.createEl("button", {
      cls: "lin-btn lib-mini-btn",
      text: "Note",
    });
    notesBtn.addEventListener("click", (e) => {
      e.preventDefault();
      openOrCreateCompanionNote(item);
    });
  }
}

function renderDynamicSections() {
  cachedItems = collectLibraryItems();
  renderKpis(cachedItems);
  renderInsightsAndDeliverables(cachedItems);
  renderContinueReading(cachedItems);
  renderFilterTabs(cachedItems);
  renderShelfGrid();
}

function scheduleRefresh() {
  if (refreshTimer) window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => {
    refreshTimer = null;
    renderDynamicSections();
  }, 250);
}

renderDynamicSections();

if (comp && typeof comp.registerEvent === "function") {
  comp.registerEvent(app.metadataCache.on("changed", (file) => {
    if (file && (file.path.startsWith("Library/") || file.extension === "pdf")) scheduleRefresh();
  }));
  comp.registerEvent(app.vault.on("create", (file) => {
    if (file && (file.path.startsWith("Library/") || file.extension === "pdf")) scheduleRefresh();
  }));
  comp.registerEvent(app.vault.on("delete", (file) => {
    if (file && (file.path.startsWith("Library/") || file.extension === "pdf")) scheduleRefresh();
  }));
}
