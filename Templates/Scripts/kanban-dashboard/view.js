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

const boards = [
  {
    name: "Project Board",
    path: "Projects/Project Board.md",
    tone: "purple",
    sections: { backlog: "## Backlog", active: "## In Progress", review: "## In Progress", done: "## Done" },
  },
  {
    name: "Atlas Kanban",
    path: "Projects/Atlas/Atlas Kanban.md",
    tone: "cyan",
    sections: { backlog: "## Backlog", active: "## In Progress", review: "## In Progress", done: "## Done" },
  },
  {
    name: "Study Kanban",
    path: "ML Systems/Study Kanban.md",
    tone: "blue",
    sections: { backlog: "## Planned", active: "## Studying", review: "## Studying", done: "## Completed" },
  },
  {
    name: "Rust Kanban",
    path: "Engineering & Study/Rust/Rust Kanban.md",
    tone: "green",
    sections: { backlog: "## Backlog", active: "## In Progress", review: "## In Progress", done: "## Done" },
  },
  {
    name: "Career Board",
    path: "Career & Jobs/Application Board.md",
    tone: "amber",
    sections: { backlog: "## To Apply", active: "## To Apply", review: "## Interviewing", done: "## Completed" },
  },
];

let activeFilter = "ALL";
let searchQuery = "";
let showCompleted = true;

function classifySection(secName, completed) {
  if (completed) return "done";
  const s = (secName || "").toLowerCase();
  if (s.includes("done") || s.includes("shipped") || s.includes("mastered") || s.includes("offer") || s.includes("completed")) return "done";
  if (s.includes("review") || s.includes("test") || s.includes("interview") || s.includes("applied") || s.includes("implement")) return "review";
  if (s.includes("progress") || s.includes("active") || s.includes("study") || s.includes("practic") || s.includes("reading") || s.includes("prepar") || s.includes("arch")) return "active";
  return "backlog";
}

async function moveCardInFile(card, targetBucket) {
  const bDef = boards.find(b => b.path === card.path);
  const tFile = app.vault.getAbstractFileByPath(card.path);
  if (!bDef || !tFile) return;

  await app.vault.process(tFile, (data) => {
    const lines = data.split("\n");
    const rawLine = lines[card.line];
    if (rawLine === undefined) return data;

    // Remove from old line
    lines.splice(card.line, 1);

    // Update checkbox state
    const updatedLine = targetBucket === "done"
      ? rawLine.replace(/^(\s*-\s*)\[[ xX]\]/, "$1[x]")
      : rawLine.replace(/^(\s*-\s*)\[[ xX]\]/, "$1[ ]");

    const targetHeading = bDef.sections[targetBucket];
    let hIdx = lines.findIndex(l => l.trim() === targetHeading);
    if (hIdx === -1) {
      // Fallback: insert before %% kanban:settings
      const setIdx = lines.findIndex(l => l.trim().startsWith("%% kanban:settings"));
      const ins = setIdx !== -1 ? setIdx : lines.length;
      lines.splice(ins, 0, targetHeading, "", updatedLine, "");
    } else {
      // Insert right after heading (skip blank line)
      let insertAt = hIdx + 1;
      while (insertAt < lines.length && lines[insertAt].trim() === "") insertAt++;
      lines.splice(insertAt, 0, updatedLine);
    }
    return lines.join("\n");
  });
}

async function toggleCardInFile(card) {
  const tFile = app.vault.getAbstractFileByPath(card.path);
  if (!tFile) return;
  await app.vault.process(tFile, (data) => {
    const lines = data.split("\n");
    if (lines[card.line] === undefined) return data;
    lines[card.line] = card.completed
      ? lines[card.line].replace(/^(\s*-\s*)\[[ xX]\]/, "$1[ ]")
      : lines[card.line].replace(/^(\s*-\s*)\[ \]/, "$1[x]");
    return lines.join("\n");
  });
}

async function addCardToBoard(boardPath, bucket, text) {
  const bDef = boards.find(b => b.path === boardPath);
  const tFile = app.vault.getAbstractFileByPath(boardPath);
  if (!bDef || !tFile || !text.trim()) return;

  const newLine = bucket === "done" ? `- [x] ${text.trim()}` : `- [ ] ${text.trim()}`;
  await app.vault.process(tFile, (data) => {
    const lines = data.split("\n");
    const targetHeading = bDef.sections[bucket];
    let hIdx = lines.findIndex(l => l.trim() === targetHeading);
    if (hIdx === -1) {
      const setIdx = lines.findIndex(l => l.trim().startsWith("%% kanban:settings"));
      const ins = setIdx !== -1 ? setIdx : lines.length;
      lines.splice(ins, 0, targetHeading, "", newLine, "");
    } else {
      let insertAt = hIdx + 1;
      while (insertAt < lines.length && lines[insertAt].trim() === "") insertAt++;
      lines.splice(insertAt, 0, newLine);
    }
    return lines.join("\n");
  });
}

async function renderAll() {
  root.empty();

  // Header
  const header = root.createDiv({ cls: "lin-header" });
  const hLeft = header.createDiv();
  const sl = hLeft.createDiv({ cls: "lin-status-line" });
  sl.createSpan({ cls: "lin-dot" });
  sl.createSpan({ text: "INTERACTIVE MASTER KANBAN" });
  hLeft.createDiv({ cls: "lin-greeting", text: "Kanban Dashboard" });
  hLeft.createDiv({ cls: "lin-date", text: "Drag & drop cards, add tasks to any board, and sync live with all 5 sub-boards" });

  // Action Bar + Filter Pills
  const actions = root.createDiv({ cls: "lin-actions" });
  const allBtn = actions.createEl("button", { cls: activeFilter === "ALL" ? "lin-btn primary" : "lin-btn", text: "All Boards" });
  allBtn.addEventListener("click", () => { activeFilter = "ALL"; renderAll(); });

  for (const b of boards) {
    const btn = actions.createEl("button", { cls: activeFilter === b.name ? "lin-btn primary" : "lin-btn", text: b.name });
    btn.addEventListener("click", () => { activeFilter = b.name; renderAll(); });
  }
  const hideDoneBtn = actions.createEl("button", { cls: showCompleted ? "lin-btn" : "lin-btn primary", text: showCompleted ? "Hide Done" : "Show Done" });
  hideDoneBtn.addEventListener("click", () => { showCompleted = !showCompleted; renderAll(); });

  const homeBtn = actions.createEl("button", { cls: "lin-btn", text: "Main Dashboard" });
  homeBtn.addEventListener("click", () => app.workspace.openLinkText("Dashboard.md", "", false));

  const searchInput = actions.createEl("input", {
    cls: "lin-kb-search",
    type: "text",
    placeholder: "Filter cards...",
    value: searchQuery,
  });
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderAll();
  });
  if (searchQuery) {
    setTimeout(() => {
      searchInput.focus();
      searchInput.setSelectionRange(searchQuery.length, searchQuery.length);
    }, 0);
  }

  // Read live markdown directly from each board so edits reflect immediately
  const cols = { backlog: [], active: [], review: [], done: [] };
  let totalCards = 0;
  let totalDone = 0;
  const boardStats = [];

  for (const b of boards) {
    const tFile = app.vault.getAbstractFileByPath(b.path);
    const content = tFile ? await app.vault.read(tFile) : "";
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
      const matchesSearch = !searchQuery.trim() || displayText.toLowerCase().includes(searchQuery.trim().toLowerCase()) || b.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
      if ((activeFilter === "ALL" || activeFilter === b.name) && matchesSearch && (showCompleted || !completed)) {
        const bucket = classifySection(currentSec, completed);
        cols[bucket].push({
          text: displayText,
          completed,
          board: b.name,
          path: b.path,
          tone: b.tone,
          line: idx,
          bucket,
        });
      }
    });

    totalCards += bTotal;
    totalDone += bDone;
    boardStats.push({ ...b, total: bTotal, done: bDone });
  }

  const pct = totalCards ? Math.round((totalDone / totalCards) * 100) : 0;

  // KPI Row
  const kpiGrid = root.createDiv({ cls: "lin-kpi-grid" });
  for (const k of [
    { label: "Total Cards", val: totalCards, sub: "Across all 5 Kanban boards" },
    { label: "Completion", val: `${pct}%`, sub: `${totalDone} done · ${totalCards - totalDone} active`, progress: pct },
    { label: "Active In-Flight", val: cols.active.length, sub: "In Progress / Implementing" },
    { label: "Review & Pipeline", val: cols.review.length, sub: "Testing / Applied / Interview" },
  ]) {
    const card = kpiGrid.createDiv({ cls: "lin-kpi" });
    card.createDiv({ cls: "lin-kpi-head" }).createSpan({ text: k.label });
    if (typeof k.progress === "number") {
      const row = card.createDiv({ cls: "lin-kpi-ring-row" });
      const lv = row.createDiv();
      lv.createDiv({ cls: "lin-kpi-val", text: String(k.val) });
      lv.createDiv({ cls: "lin-kpi-sub", text: k.sub });
      const r = 17, c = 2 * Math.PI * r;
      const offset = c - (k.progress / 100) * c;
      row.createDiv().innerHTML = `<svg class="lin-ring-svg" viewBox="0 0 44 44"><circle class="lin-ring-bg" cx="22" cy="22" r="${r}"></circle><circle class="lin-ring-fg" cx="22" cy="22" r="${r}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"></circle></svg>`;
    } else {
      card.createDiv({ cls: "lin-kpi-val", text: String(k.val) });
      card.createDiv({ cls: "lin-kpi-sub", text: k.sub });
    }
  }

  // Board Progress Strip
  const progCard = root.createDiv({ cls: "lin-card" });
  progCard.style.marginBottom = "14px";
  const pt = progCard.createDiv({ cls: "lin-card-title" });
  pt.createSpan({ text: "Progress by Board" });
  pt.createSpan({ text: `${totalDone} / ${totalCards} shipped` });
  const pb = progCard.createDiv({ cls: "lin-card-body" });
  for (const s of boardStats) {
    const row = pb.createDiv({ cls: "lin-bar-row" });
    row.createSpan({ cls: "lin-bar-name", text: s.name });
    const tr = row.createDiv({ cls: "lin-bar-track" });
    const fl = tr.createDiv({ cls: "lin-bar-fill" });
    const p = s.total ? Math.round((s.done / s.total) * 100) : 0;
    fl.style.width = `${Math.max(4, p)}%`;
    fl.style.backgroundColor = s.tone === "purple" ? "#8b5cf6" : s.tone === "blue" ? "#3b82f6" : s.tone === "green" ? "#10b981" : s.tone === "cyan" ? "#06b6d4" : "#f59e0b";
    row.createSpan({ cls: "lin-bar-val", text: `${s.done}/${s.total} (${p}%)` });
  }

  // Interactive 4-Column Drag-and-Drop Kanban Grid
  const colDefs = [
    { key: "backlog", title: "Backlog & Queue" },
    { key: "active", title: "Active / In Progress" },
    { key: "review", title: "Review & Pipeline" },
    { key: "done", title: "Shipped & Done" },
  ];
  const bucketOrder = ["backlog", "active", "review", "done"];
  let draggedCard = null;

  const kbGrid = root.createDiv({ cls: "lin-kb-grid" });

  for (const cd of colDefs) {
    const colEl = kbGrid.createDiv({ cls: "lin-kb-col" });

    colEl.addEventListener("dragover", (e) => {
      e.preventDefault();
      colEl.classList.add("is-drop-over");
    });
    colEl.addEventListener("dragleave", () => colEl.classList.remove("is-drop-over"));
    colEl.addEventListener("drop", async (e) => {
      e.preventDefault();
      colEl.classList.remove("is-drop-over");
      if (draggedCard && draggedCard.bucket !== cd.key) {
        const c = draggedCard;
        draggedCard = null;
        await moveCardInFile(c, cd.key);
        await renderAll();
      }
    });

    const ch = colEl.createDiv({ cls: "lin-kb-col-head" });
    ch.createSpan({ text: cd.title });
    ch.createSpan({ cls: "lin-kb-count", text: String(cols[cd.key].length) });

    for (const c of cols[cd.key]) {
      const card = colEl.createDiv({ cls: "lin-kb-card" });
      card.setAttribute("draggable", "true");
      card.addEventListener("dragstart", () => {
        draggedCard = c;
        card.classList.add("is-dragging");
      });
      card.addEventListener("dragend", () => card.classList.remove("is-dragging"));

      const top = card.createDiv({ cls: "lin-kb-card-top" });
      const cb = top.createEl("input", { type: "checkbox" });
      cb.checked = c.completed;
      cb.addEventListener("change", async () => {
        await toggleCardInFile(c);
        await renderAll();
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
      const bIdx = bucketOrder.indexOf(cd.key);
      if (bIdx > 0) {
        const prevB = act.createEl("button", { cls: "lin-kb-move", text: "←" });
        prevB.title = `Move to ${colDefs[bIdx - 1].title}`;
        prevB.addEventListener("click", async (e) => {
          e.stopPropagation();
          await moveCardInFile(c, bucketOrder[bIdx - 1]);
          await renderAll();
        });
      }
      if (bIdx < bucketOrder.length - 1) {
        const nextB = act.createEl("button", { cls: "lin-kb-move", text: "→" });
        nextB.title = `Move to ${colDefs[bIdx + 1].title}`;
        nextB.addEventListener("click", async (e) => {
          e.stopPropagation();
          await moveCardInFile(c, bucketOrder[bIdx + 1]);
          await renderAll();
        });
      }
    }

    // Inline "+ Add a card" form inside each column
    const addWrap = colEl.createDiv({ cls: "lin-kb-add-wrap" });
    const addInput = addWrap.createEl("input", {
      cls: "lin-qn-input",
      type: "text",
      placeholder: "+ Add a card...",
    });
    const addRow = addWrap.createDiv({ cls: "lin-kb-add-row" });
    const sel = addRow.createEl("select", { cls: "lin-kb-select" });
    for (const b of boards) {
      const opt = sel.createEl("option", { value: b.path, text: b.name });
      if (activeFilter === b.name) opt.selected = true;
    }
    const addBtn = addRow.createEl("button", { cls: "lin-btn primary", text: "Add" });
    addBtn.style.padding = "4px 10px";
    addBtn.style.fontSize = "0.78em";

    const doAdd = async () => {
      const val = addInput.value.trim();
      if (!val) return;
      await addCardToBoard(sel.value, cd.key, val);
      addInput.value = "";
      await renderAll();
    };
    addBtn.addEventListener("click", (e) => { e.preventDefault(); doAdd(); });
    addInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); doAdd(); } });
  }
}

await renderAll();
