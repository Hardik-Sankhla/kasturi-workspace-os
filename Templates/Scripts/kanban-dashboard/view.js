// Enforce true Reading View (no text cursor, no accidental typing into note)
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

const boards = [
  {
    name: "Kasturi Board",
    path: "Projects/Kasturi/Kasturi Kanban.md",
    tone: "amber",
    barColor: "#f5e0dc",
    sections: { backlog: "## Backlog", active: "## In Progress", review: "## Review & Community", done: "## Shipped" },
  },
  {
    name: "Project Board",
    path: "Projects/Project Board.md",
    tone: "purple",
    barColor: "#8b5cf6",
    sections: { backlog: "## Backlog", active: "## In Progress", review: "## In Progress", done: "## Done" },
  },
  {
    name: "Atlas Kanban",
    path: "Projects/Atlas/Atlas Kanban.md",
    tone: "cyan",
    barColor: "#06b6d4",
    sections: { backlog: "## Backlog", active: "## In Progress", review: "## In Progress", done: "## Done" },
  },
  {
    name: "Study Kanban",
    path: "ML Systems/Study Kanban.md",
    tone: "blue",
    barColor: "#3b82f6",
    sections: { backlog: "## Planned", active: "## Studying", review: "## Studying", done: "## Completed" },
  },
  {
    name: "Rust Kanban",
    path: "Engineering & Study/Rust/Rust Kanban.md",
    tone: "green",
    barColor: "#10b981",
    sections: { backlog: "## Backlog", active: "## In Progress", review: "## In Progress", done: "## Done" },
  },
  {
    name: "Career Board",
    path: "Career & Jobs/Application Board.md",
    tone: "amber",
    barColor: "#f59e0b",
    sections: { backlog: "## To Apply", active: "## To Apply", review: "## Interviewing", done: "## Completed" },
  },
];

const boardPathSet = new Set(boards.map((b) => b.path));
const boardRawCache = new Map();
const writeQueues = new Map();

let activeFilter = "ALL";
let searchQuery = "";
let showCompleted = true;
let draggedCard = null;
let isDraggingCard = false;

function enqueueFileWrite(filePath, fn) {
  const prev = writeQueues.get(filePath) || Promise.resolve();
  const next = prev.catch(() => {}).then(fn);
  writeQueues.set(filePath, next);
  return next;
}

function getScroller() {
  return root.closest ? root.closest(".markdown-preview-view") : null;
}

function preserveScroll(fn) {
  const scroller = getScroller();
  const prevTop = scroller ? scroller.scrollTop : null;
  const prevLeft = scroller ? scroller.scrollLeft : null;
  fn();
  if (scroller && prevTop !== null) {
    scroller.scrollTop = prevTop;
    if (prevLeft !== null && scroller.scrollLeft !== prevLeft) {
      scroller.scrollLeft = prevLeft;
    }
  }
}

function classifySection(secName, completed) {
  if (completed) return "done";
  const s = (secName || "").toLowerCase();
  if (s.includes("done") || s.includes("shipped") || s.includes("mastered") || s.includes("offer") || s.includes("completed")) return "done";
  if (s.includes("review") || s.includes("test") || s.includes("interview") || s.includes("applied") || s.includes("implement")) return "review";
  if (s.includes("progress") || s.includes("active") || s.includes("study") || s.includes("practic") || s.includes("reading") || s.includes("prepar") || s.includes("arch")) return "active";
  return "backlog";
}

function findCardLineIndex(lines, card) {
  if (card.rawLine !== undefined && lines[card.line] === card.rawLine) {
    return card.line;
  }
  const targetTrim = (card.rawLine ?? "").trim();
  if (targetTrim) {
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim() === targetTrim) {
        const dist = Math.abs(i - card.line);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
    }
    if (bestIdx !== -1) return bestIdx;
  }
  const fallback = lines[card.line];
  return /^\s*-\s*\[[ xX]\]/.test(fallback || "") ? card.line : -1;
}

async function moveCardInFile(card, targetBucket) {
  const bDef = boards.find((b) => b.path === card.path);
  const tFile = app.vault.getAbstractFileByPath(card.path);
  if (!bDef || !tFile) return;

  await enqueueFileWrite(card.path, async () => {
    let latestData = boardRawCache.get(card.path) ?? "";
    await app.vault.process(tFile, (data) => {
      const lines = data.split("\n");
      const idx = findCardLineIndex(lines, card);
      if (idx === -1) {
        latestData = data;
        return data;
      }

      const rawLine = lines[idx];
      lines.splice(idx, 1);

      const updatedLine = targetBucket === "done"
        ? rawLine.replace(/^(\s*-\s*)\[[ xX]\]/, "$1[x]")
        : rawLine.replace(/^(\s*-\s*)\[[ xX]\]/, "$1[ ]");

      const targetHeading = bDef.sections[targetBucket];
      const hIdx = lines.findIndex((l) => l.trim() === targetHeading);
      if (hIdx === -1) {
        const setIdx = lines.findIndex((l) => l.trim().startsWith("%% kanban:settings"));
        const ins = setIdx !== -1 ? setIdx : lines.length;
        lines.splice(ins, 0, targetHeading, "", updatedLine, "");
      } else {
        let insertAt = hIdx + 1;
        while (insertAt < lines.length && lines[insertAt].trim() === "") insertAt++;
        lines.splice(insertAt, 0, updatedLine);
      }

      latestData = lines.join("\n");
      return latestData;
    });
    boardRawCache.set(card.path, latestData);
    renderBoardData();
  });
}

async function toggleCardInFile(card) {
  const tFile = app.vault.getAbstractFileByPath(card.path);
  if (!tFile) return;

  await enqueueFileWrite(card.path, async () => {
    let latestData = boardRawCache.get(card.path) ?? "";
    await app.vault.process(tFile, (data) => {
      const lines = data.split("\n");
      const idx = findCardLineIndex(lines, card);
      if (idx === -1) {
        latestData = data;
        return data;
      }

      const line = lines[idx];
      const isChecked = /^\s*-\s*\[[xX]\]/.test(line);
      lines[idx] = isChecked
        ? line.replace(/^(\s*-\s*)\[[ xX]\]/, "$1[ ]")
        : line.replace(/^(\s*-\s*)\[ \]/, "$1[x]");

      latestData = lines.join("\n");
      return latestData;
    });
    boardRawCache.set(card.path, latestData);
    renderBoardData();
  });
}

async function addCardToBoard(boardPath, bucket, text) {
  const bDef = boards.find((b) => b.path === boardPath);
  const tFile = app.vault.getAbstractFileByPath(boardPath);
  if (!bDef || !tFile || !text.trim()) return;

  const newLine = bucket === "done" ? `- [x] ${text.trim()}` : `- [ ] ${text.trim()}`;
  await enqueueFileWrite(boardPath, async () => {
    let latestData = boardRawCache.get(boardPath) ?? "";
    await app.vault.process(tFile, (data) => {
      const lines = data.split("\n");
      const targetHeading = bDef.sections[bucket];
      const hIdx = lines.findIndex((l) => l.trim() === targetHeading);
      if (hIdx === -1) {
        const setIdx = lines.findIndex((l) => l.trim().startsWith("%% kanban:settings"));
        const ins = setIdx !== -1 ? setIdx : lines.length;
        lines.splice(ins, 0, targetHeading, "", newLine, "");
      } else {
        let insertAt = hIdx + 1;
        while (insertAt < lines.length && lines[insertAt].trim() === "") insertAt++;
        lines.splice(insertAt, 0, newLine);
      }

      latestData = lines.join("\n");
      return latestData;
    });
    boardRawCache.set(boardPath, latestData);
    renderBoardData();
  });
}

function parseBoardsFromCache() {
  const cols = { backlog: [], active: [], review: [], done: [] };
  let totalCards = 0;
  let totalDone = 0;
  const boardStats = [];
  const queryLower = searchQuery.trim().toLowerCase();

  for (const b of boards) {
    const content = boardRawCache.get(b.path) || "";
    const lines = content.split("\n");
    let currentSec = "";
    let bTotal = 0;
    let bDone = 0;

    lines.forEach((line, idx) => {
      const hMatch = line.match(/^##\s+(.+)$/);
      if (hMatch) {
        currentSec = hMatch[1].trim();
        return;
      }
      const tMatch = line.match(/^\s*-\s*\[([ xX])\]\s+(.+)$/);
      if (!tMatch) return;

      const completed = tMatch[1].toLowerCase() === "x";
      const rawText = tMatch[2].trim();
      const displayText = rawText
        .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
        .replace(/\[\[([^\]]+)\]\]/g, "$1");

      bTotal++;
      if (completed) bDone++;

      const matchesSearch = !queryLower || displayText.toLowerCase().includes(queryLower) || b.name.toLowerCase().includes(queryLower);
      if ((activeFilter === "ALL" || activeFilter === b.name) && matchesSearch && (showCompleted || !completed)) {
        const bucket = classifySection(currentSec, completed);
        cols[bucket].push({
          text: displayText,
          completed,
          board: b.name,
          path: b.path,
          tone: b.tone,
          line: idx,
          rawLine: line,
          bucket,
        });
      }
    });

    totalCards += bTotal;
    totalDone += bDone;
    boardStats.push({ ...b, total: bTotal, done: bDone });
  }

  return { cols, totalCards, totalDone, boardStats };
}

// === Build Persistent Shell Once (Never Torn Down on Data/Filter Updates) ===
root.empty();
const shell = root.createDiv({ cls: "lin-dash-root" });

// Header
const header = shell.createDiv({ cls: "lin-header" });
const hLeft = header.createDiv();
const sl = hLeft.createDiv({ cls: "lin-status-line" });
sl.createSpan({ cls: "lin-dot" });
sl.createSpan({ text: "INTERACTIVE MASTER KANBAN" });
hLeft.createDiv({ cls: "lin-greeting", text: "Kanban Dashboard" });
hLeft.createDiv({ cls: "lin-date", text: "Drag & drop cards, add tasks to any board, and sync live with all 5 sub-boards" });

const hRight = header.createDiv({ cls: "lin-header-right" });
const shareBtn = hRight.createEl("button", { cls: "kasturi-share-btn" });
shareBtn.type = "button";
{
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
  shareBtn.appendChild(svg);
  shareBtn.createSpan({ text: "Share" });
}
shareBtn.addEventListener("click", async (e) => {
  e.preventDefault();
  const { totalCards, totalDone } = parseBoardsFromCache();
  try {
    const raw = await app.vault.adapter.read("Templates/Scripts/shareables/studio.js");
    const openStudio = new Function("app", "dv", "Notice", raw)(app, dv, Notice);
    openStudio({ mode: "workspace", tasksDone: totalDone, tasksTotal: totalCards });
    return;
  } catch (_) {}
  const plugin = app?.plugins?.plugins?.["kasturi-pdf-studio"];
  if (plugin && typeof plugin.openShareableModal === "function") {
    await plugin.openShareableModal({ mode: "workspace", tasksDone: totalDone, tasksTotal: totalCards, popout: true });
  } else {
    new Notice("Shareable Studio script not found.");
  }
});

// Action Bar + Filter Pills + Search
const actions = shell.createDiv({ cls: "lin-actions" });
const filterBtns = new Map();

const allBtn = actions.createEl("button", { cls: "lin-btn primary", text: "All Boards" });
filterBtns.set("ALL", allBtn);

for (const b of boards) {
  const btn = actions.createEl("button", { cls: "lin-btn", text: b.name });
  filterBtns.set(b.name, btn);
}

const hideDoneBtn = actions.createEl("button", { cls: "lin-btn", text: "Hide Done" });
const homeBtn = actions.createEl("button", { cls: "lin-btn", text: "Main Dashboard" });
homeBtn.addEventListener("click", (e) => {
  e.preventDefault();
  app.workspace.openLinkText("Dashboard.md", "", false);
});

const searchInput = actions.createEl("input", {
  cls: "lin-kb-search",
  type: "text",
  placeholder: "Filter cards...",
  value: "",
});

// KPI Row
const kpiGrid = shell.createDiv({ cls: "lin-kpi-grid" });

function makeKpiCard(label, withRing = false) {
  const card = kpiGrid.createDiv({ cls: "lin-kpi" });
  card.createDiv({ cls: "lin-kpi-head" }).createSpan({ text: label });
  if (withRing) {
    const row = card.createDiv({ cls: "lin-kpi-ring-row" });
    const lv = row.createDiv();
    const valEl = lv.createDiv({ cls: "lin-kpi-val", text: "0%" });
    const subEl = lv.createDiv({ cls: "lin-kpi-sub", text: "0 done · 0 active" });
    const r = 17;
    const c = 2 * Math.PI * r;
    const svgWrap = row.createDiv();
    svgWrap.innerHTML = `<svg class="lin-ring-svg" viewBox="0 0 44 44"><circle class="lin-ring-bg" cx="22" cy="22" r="${r}"></circle><circle class="lin-ring-fg" cx="22" cy="22" r="${r}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${c.toFixed(1)}"></circle></svg>`;
    const ringFg = svgWrap.querySelector(".lin-ring-fg");
    return { valEl, subEl, ringFg, circumference: c };
  }
  const valEl = card.createDiv({ cls: "lin-kpi-val", text: "0" });
  const subEl = card.createDiv({ cls: "lin-kpi-sub" });
  return { valEl, subEl };
}

const kpiRefs = {
  total: makeKpiCard("Total Cards", false),
  completion: makeKpiCard("Completion", true),
  active: makeKpiCard("Active In-Flight", false),
  review: makeKpiCard("Review & Pipeline", false),
};
kpiRefs.total.subEl.textContent = "Across all 5 Kanban boards";
kpiRefs.active.subEl.textContent = "In Progress / Implementing";
kpiRefs.review.subEl.textContent = "Testing / Applied / Interview";

// Board Progress Strip
const progCard = shell.createDiv({ cls: "lin-card" });
progCard.style.marginBottom = "12px";
const pt = progCard.createDiv({ cls: "lin-card-title" });
pt.createSpan({ text: "Progress by Board" });
const progSummaryEl = pt.createSpan({ text: "0 / 0 shipped" });
const pb = progCard.createDiv({ cls: "lin-card-body" });

const progRows = new Map();
for (const b of boards) {
  const row = pb.createDiv({ cls: "lin-bar-row" });
  row.createSpan({ cls: "lin-bar-name", text: b.name });
  const tr = row.createDiv({ cls: "lin-bar-track" });
  const fl = tr.createDiv({ cls: "lin-bar-fill" });
  fl.style.width = "4%";
  fl.style.backgroundColor = b.barColor;
  const valEl = row.createSpan({ cls: "lin-bar-val", text: "0/0 (0%)" });
  progRows.set(b.path, { fl, valEl });
}

// Persistent 4-Column Kanban Grid (Column Headers & + Add Forms Stay Mounted!)
const colDefs = [
  { key: "backlog", title: "Backlog & Queue" },
  { key: "active", title: "Active / In Progress" },
  { key: "review", title: "Review & Pipeline" },
  { key: "done", title: "Shipped & Done" },
];
const bucketOrder = ["backlog", "active", "review", "done"];
const kbGrid = shell.createDiv({ cls: "lin-kb-grid" });
const colRefs = new Map();

for (const cd of colDefs) {
  const colEl = kbGrid.createDiv({ cls: "lin-kb-col" });

  colEl.addEventListener("dragover", (e) => {
    e.preventDefault();
    colEl.classList.add("is-drop-over");
  });
  colEl.addEventListener("dragleave", (e) => {
    if (!e.relatedTarget || !colEl.contains(e.relatedTarget)) {
      colEl.classList.remove("is-drop-over");
    }
  });
  colEl.addEventListener("drop", async (e) => {
    e.preventDefault();
    colEl.classList.remove("is-drop-over");
    const c = draggedCard;
    draggedCard = null;
    isDraggingCard = false;
    if (c && c.bucket !== cd.key) {
      await moveCardInFile(c, cd.key);
    }
  });

  const ch = colEl.createDiv({ cls: "lin-kb-col-head" });
  ch.createSpan({ text: cd.title });
  const countEl = ch.createSpan({ cls: "lin-kb-count", text: "0" });

  const cardsWrap = colEl.createDiv({ cls: "lin-kb-cards-wrap" });
  cardsWrap.style.display = "flex";
  cardsWrap.style.flexDirection = "column";
  cardsWrap.style.gap = "8px";

  const addWrap = colEl.createDiv({ cls: "lin-kb-add-wrap" });
  const addInput = addWrap.createEl("input", {
    cls: "lin-qn-input",
    type: "text",
    placeholder: "+ Add a card...",
  });
  const addRow = addWrap.createDiv({ cls: "lin-kb-add-row" });
  const sel = addRow.createEl("select", { cls: "lin-kb-select" });
  for (const b of boards) {
    sel.createEl("option", { value: b.path, text: b.name });
  }
  const addBtn = addRow.createEl("button", { cls: "lin-btn primary", text: "Add" });

  const doAdd = async () => {
    const val = addInput.value.trim();
    if (!val) return;
    addInput.value = "";
    try {
      await addCardToBoard(sel.value, cd.key, val);
    } catch (err) {
      addInput.value = val;
      console.error("Kanban Dashboard addCard error:", err);
    }
  };
  addBtn.addEventListener("click", (e) => {
    e.preventDefault();
    void doAdd();
  });
  addInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void doAdd();
    }
  });

  colRefs.set(cd.key, { colEl, countEl, cardsWrap, addInput, sel });
}

function findAdjacentBucket(c, bIdx, dir) {
  const bDef = boards.find((b) => b.path === c.path);
  const curHeading = bDef?.sections?.[c.bucket];
  for (let i = bIdx + dir; i >= 0 && i < bucketOrder.length; i += dir) {
    const candidate = bucketOrder[i];
    const candHeading = bDef?.sections?.[candidate];
    if (!curHeading || candHeading !== curHeading) {
      return { bucket: candidate, colIndex: i };
    }
  }
  return null;
}

function buildCardElement(c, bIdx) {
  const card = document.createElement("div");
  card.className = "lin-kb-card";
  card.setAttribute("draggable", "true");
  card.addEventListener("dragstart", () => {
    draggedCard = c;
    isDraggingCard = true;
    card.classList.add("is-dragging");
  });
  card.addEventListener("dragend", () => {
    isDraggingCard = false;
    card.classList.remove("is-dragging");
    for (const ref of colRefs.values()) ref.colEl.classList.remove("is-drop-over");
  });

  const top = card.createDiv({ cls: "lin-kb-card-top" });
  const cb = top.createEl("input", { type: "checkbox" });
  cb.checked = c.completed;
  cb.addEventListener("change", (e) => {
    e.stopPropagation();
    void toggleCardInFile(c);
  });

  const txt = top.createSpan({ cls: c.completed ? "lin-kb-card-text is-done" : "lin-kb-card-text", text: c.text });
  txt.addEventListener("click", (e) => {
    e.preventDefault();
    app.workspace.openLinkText(c.path, "", false);
  });

  const meta = card.createDiv({ cls: "lin-kb-card-meta" });
  const bTag = meta.createSpan({ cls: `lin-tag ${c.tone}`, text: c.board });
  bTag.style.cursor = "pointer";
  bTag.addEventListener("click", () => app.workspace.openLinkText(c.path, "", false));

  const act = meta.createDiv({ cls: "lin-kb-actions" });
  const prevTarget = findAdjacentBucket(c, bIdx, -1);
  if (prevTarget) {
    const prevB = act.createEl("button", { cls: "lin-kb-move", text: "←" });
    prevB.title = `Move to ${colDefs[prevTarget.colIndex].title}`;
    prevB.addEventListener("click", (e) => {
      e.stopPropagation();
      void moveCardInFile(c, prevTarget.bucket);
    });
  }
  const nextTarget = findAdjacentBucket(c, bIdx, 1);
  if (nextTarget) {
    const nextB = act.createEl("button", { cls: "lin-kb-move", text: "→" });
    nextB.title = `Move to ${colDefs[nextTarget.colIndex].title}`;
    nextB.addEventListener("click", (e) => {
      e.stopPropagation();
      void moveCardInFile(c, nextTarget.bucket);
    });
  }

  return card;
}

function updateFilterButtonsUI() {
  for (const [name, btn] of filterBtns.entries()) {
    btn.classList.toggle("primary", activeFilter === name);
  }
  hideDoneBtn.classList.toggle("primary", !showCompleted);
  hideDoneBtn.textContent = showCompleted ? "Hide Done" : "Show Done";
}

function renderBoardData() {
  const { cols, totalCards, totalDone, boardStats } = parseBoardsFromCache();
  const pct = totalCards ? Math.round((totalDone / totalCards) * 100) : 0;

  preserveScroll(() => {
    kpiRefs.total.valEl.textContent = String(totalCards);
    kpiRefs.completion.valEl.textContent = `${pct}%`;
    kpiRefs.completion.subEl.textContent = `${totalDone} done · ${totalCards - totalDone} active`;
    if (kpiRefs.completion.ringFg) {
      const offset = kpiRefs.completion.circumference - (pct / 100) * kpiRefs.completion.circumference;
      kpiRefs.completion.ringFg.setAttribute("stroke-dashoffset", offset.toFixed(1));
    }
    kpiRefs.active.valEl.textContent = String(cols.active.length);
    kpiRefs.review.valEl.textContent = String(cols.review.length);

    progSummaryEl.textContent = `${totalDone} / ${totalCards} shipped`;
    for (const s of boardStats) {
      const rowRef = progRows.get(s.path);
      if (!rowRef) continue;
      const p = s.total ? Math.round((s.done / s.total) * 100) : 0;
      rowRef.fl.style.width = `${Math.max(4, p)}%`;
      rowRef.valEl.textContent = `${s.done}/${s.total} (${p}%)`;
    }

    colDefs.forEach((cd, bIdx) => {
      const ref = colRefs.get(cd.key);
      if (!ref) return;
      const list = cols[cd.key];
      ref.countEl.textContent = String(list.length);

      const frag = document.createDocumentFragment();
      for (const c of list) {
        frag.appendChild(buildCardElement(c, bIdx));
      }
      ref.cardsWrap.replaceChildren(frag);
    });
  });
}

// Wire Static Filter & Search Controls (Zero DOM Rebuild)
allBtn.addEventListener("click", () => {
  activeFilter = "ALL";
  updateFilterButtonsUI();
  renderBoardData();
});

for (const b of boards) {
  const btn = filterBtns.get(b.name);
  if (!btn) continue;
  btn.addEventListener("click", () => {
    activeFilter = b.name;
    updateFilterButtonsUI();
    for (const ref of colRefs.values()) {
      ref.sel.value = b.path;
    }
    renderBoardData();
  });
}

hideDoneBtn.addEventListener("click", () => {
  showCompleted = !showCompleted;
  updateFilterButtonsUI();
  renderBoardData();
});

searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  renderBoardData();
});

let syncInFlight = false;
let syncQueued = false;

async function syncBoardsFromVault(targetPaths = null) {
  if (syncInFlight) {
    syncQueued = true;
    return;
  }
  syncInFlight = true;
  try {
    let changed = false;
    const targets = targetPaths
      ? boards.filter((b) => targetPaths.has(b.path))
      : boards;

    await Promise.all(
      targets.map(async (b) => {
        const tFile = app.vault.getAbstractFileByPath(b.path);
        const raw = tFile ? await app.vault.read(tFile) : "";
        if (boardRawCache.get(b.path) !== raw) {
          boardRawCache.set(b.path, raw);
          changed = true;
        }
      })
    );

    if (changed) {
      renderBoardData();
    }
  } finally {
    syncInFlight = false;
    if (syncQueued) {
      syncQueued = false;
      void syncBoardsFromVault();
    }
  }
}

// Intercept Dataview auto-refresh (dataview:refresh-views / onNodeInserted) so it NEVER wipes & reloads the page
if (comp && typeof comp.render === "function") {
  const origRender = comp.render.bind(comp);
  comp.render = async () => {
    if (!root.isConnected || !root.contains(shell)) {
      return origRender();
    }
    if (!isDraggingCard) {
      await syncBoardsFromVault();
    }
  };
}

// Live background sync when any sub-board changes externally (e.g., edited in obsidian-kanban)
if (comp && typeof comp.registerEvent === "function") {
  let debounceTimer = null;
  const pendingPaths = new Set();

  const scheduleBoardSync = (filePath) => {
    if (!boardPathSet.has(filePath) || isDraggingCard) return;
    pendingPaths.add(filePath);
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const batch = new Set(pendingPaths);
      pendingPaths.clear();
      void syncBoardsFromVault(batch);
    }, 120);
  };

  comp.registerEvent(app.vault.on("modify", (file) => file && scheduleBoardSync(file.path)));
  comp.registerEvent(app.vault.on("create", (file) => file && scheduleBoardSync(file.path)));
  comp.registerEvent(app.vault.on("delete", (file) => file && scheduleBoardSync(file.path)));
  comp.registerEvent(app.vault.on("rename", (file, oldPath) => {
    if (file) scheduleBoardSync(file.path);
    if (oldPath) scheduleBoardSync(oldPath);
  }));
  comp.register(() => clearTimeout(debounceTimer));
}

await syncBoardsFromVault();
