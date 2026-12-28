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

const fmtDate = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const writeQueues = new Map();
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

function findLineIndex(lines, hintIdx, rawLine) {
  if (rawLine !== undefined && lines[hintIdx] === rawLine) {
    return hintIdx;
  }
  const targetTrim = (rawLine ?? "").trim();
  if (targetTrim) {
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim() === targetTrim) {
        const dist = Math.abs(i - hintIdx);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
    }
    if (bestIdx !== -1) return bestIdx;
  }
  return /^\s*-\s*\[ \]/.test(lines[hintIdx] || "") ? hintIdx : -1;
}

// === Build Persistent Shell Once ===
root.empty();
const shell = root.createDiv({ cls: "lin-dash-root" });

// === 1. Header & Deep-Work Focus Timer (Permanently Stateful) ===
const header = shell.createDiv({ cls: "lin-header" });
const hLeft = header.createDiv();
const statusLine = hLeft.createDiv({ cls: "lin-status-line" });
statusLine.createSpan({ cls: "lin-dot" });
statusLine.createSpan({ text: "WORKSPACE ONLINE" });

const greetEl = hLeft.createDiv({ cls: "lin-greeting" });
const dateEl = hLeft.createDiv({ cls: "lin-date" });

const hRight = header.createDiv({ cls: "lin-clock-wrap" });
const hTopRow = hRight.createDiv({ cls: "lin-header-top-row" });
const clockBox = hTopRow.createDiv({ cls: "lin-clock-box" });
const clockEl = clockBox.createDiv({ cls: "lin-clock" });
clockBox.createDiv({ cls: "lin-clock-sub", text: "LOCAL TIME" });

const focusBar = hRight.createDiv({ cls: "lin-focus-bar" });
const focusInput = focusBar.createEl("input", { cls: "lin-focus-input", type: "text", value: "25:00" });
focusInput.title = "Click to edit minutes (e.g. 45 or 15:00)";
const fStartBtn = focusBar.createEl("button", { cls: "lin-focus-btn start", text: "Focus" });
const fResetBtn = focusBar.createEl("button", { cls: "lin-focus-btn reset", text: "Reset" });

let defaultMins = 25;
let focusSecs = defaultMins * 60;
let focusRunning = false;

function renderFocus() {
  if (document.activeElement !== focusInput) {
    const m = String(Math.floor(focusSecs / 60)).padStart(2, "0");
    const s = String(focusSecs % 60).padStart(2, "0");
    focusInput.value = `${m}:${s}`;
  }
  fStartBtn.textContent = focusRunning ? "Pause" : "Focus";
  fStartBtn.classList.toggle("is-running", focusRunning);
}

function applyCustomTime() {
  const raw = focusInput.value.trim();
  const parts = raw.split(":");
  let total = 0;
  if (parts.length === 2) {
    total = (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
  } else {
    const mins = parseInt(raw, 10);
    if (!isNaN(mins) && mins > 0) {
      defaultMins = mins;
      total = mins * 60;
    }
  }
  if (total > 0) focusSecs = total;
  renderFocus();
}

focusInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    focusRunning = false;
    applyCustomTime();
    focusInput.blur();
  }
});
focusInput.addEventListener("blur", applyCustomTime);
fStartBtn.addEventListener("click", () => {
  focusRunning = !focusRunning;
  renderFocus();
});
fResetBtn.addEventListener("click", () => {
  focusRunning = false;
  focusSecs = defaultMins * 60;
  renderFocus();
});

function tick() {
  const now = new Date();
  const hr = now.getHours();
  let customName = "";
  try {
    customName = window.localStorage?.getItem("kasturi-greeting-name") || "";
  } catch {}
  const suffix = customName ? `, ${customName}` : "";
  greetEl.textContent = (hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening") + suffix;
  dateEl.textContent = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  clockEl.textContent = now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
tick();
const timerId = window.setInterval(() => {
  if (!document.body.contains(clockEl)) {
    window.clearInterval(timerId);
    return;
  }
  tick();
  if (focusRunning && focusSecs > 0) {
    focusSecs--;
    renderFocus();
  }
}, 1000);
if (comp && typeof comp.registerInterval === "function") {
  comp.registerInterval(timerId);
} else if (comp && typeof comp.register === "function") {
  comp.register(() => window.clearInterval(timerId));
}

async function openKasturiShareStudio(mode = "dual") {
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
    new Notice("Shareable Studio script not found.");
  }
}

function buildKasturiShareButton(parent, label = "Share") {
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
  btn.createSpan({ text: label });
  return btn;
}

// Editorial Share button inside top-right header beside clock & timer
const heroShareBtn = buildKasturiShareButton(hTopRow, "Share");
heroShareBtn.addEventListener("click", (e) => {
  e.preventDefault();
  void openKasturiShareStudio("dual");
});

// === 2. Sleek Single-Row Navigation Strip ===
const actions = shell.createDiv({ cls: "lin-actions" });
const btns = [
  { label: "+ Dev Log", primary: true, cmd: "daily-notes" },
  { label: "+ Capture", cmd: "quickadd:choice:quick-capture-inbox" },
  { label: "Search", cmd: "global-search:open" },
  { label: "Library", path: "Library Dashboard.md" },
  { label: "Kanban", path: "Kanban Dashboard.md" },
  { label: "ML Systems", path: "ML Systems Dashboard.md" },
  { label: "Engineering", path: "Engineering Dashboard.md" },
  { label: "Career", path: "Career Dashboard.md" },
  { label: "Showcase", path: "Notebook Showcase.md" },
];
for (const b of btns) {
  const el = actions.createEl("button", { cls: b.primary ? "lin-btn primary" : "lin-btn", text: b.label });
  el.addEventListener("click", (e) => {
    e.preventDefault();
    if (b.cmd) app.commands.executeCommandById(b.cmd);
    else if (b.path) app.workspace.openLinkText(b.path, "", false);
  });
}

// === 3. Sliding Full-Month Horizontal Calendar (Preserves Month, Selection & Scroll) ===
const today = new Date();
const todayStr = fmtDate(today);
let viewYear = today.getFullYear();
let viewMonth = today.getMonth();
let selectedDate = todayStr;
let dateIndex = {};

const calWrap = shell.createDiv({ cls: "lin-cal-wrap" });
const calHead = calWrap.createDiv({ cls: "lin-cal-head" });
const calTitle = calHead.createSpan();

const legend = calHead.createDiv({ cls: "lin-cal-legend" });
for (const [cls, lbl] of [["today", "Today"], ["logged", "Note / Log"], ["deadline", "Deadline"], ["scheduled", "Scheduled"]]) {
  const sp = legend.createSpan();
  sp.createSpan({ cls: `lin-cal-dot ${cls}` });
  sp.createSpan({ text: lbl });
}

const calCtrls = calHead.createDiv({ cls: "lin-cal-controls" });
const prevBtn = calCtrls.createEl("button", { cls: "lin-cal-nav-btn", text: "‹ Prev" });
const todayBtn = calCtrls.createEl("button", { cls: "lin-cal-nav-btn", text: "Today" });
const nextBtn = calCtrls.createEl("button", { cls: "lin-cal-nav-btn", text: "Next ›" });

const calScroll = calWrap.createDiv({ cls: "lin-cal-scroll" });
const calDetail = calWrap.createDiv({ cls: "lin-cal-detail" });

document.querySelectorAll(".lin-cal-tooltip").forEach((el) => el.remove());
const calTooltip = document.body.createDiv({ cls: "lin-cal-tooltip" });
if (comp && typeof comp.register === "function") {
  comp.register(() => calTooltip.remove());
}

function showTooltip(cell, d, dStr, info) {
  calTooltip.empty();
  calTooltip.createDiv({
    cls: "lin-cal-tt-date",
    text: d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }),
  });
  let count = 0;
  for (const dl of info.deadlines.slice(0, 3)) {
    const r = calTooltip.createDiv({ cls: "lin-cal-tt-row" });
    const tag = r.createSpan({ cls: "lin-tag", text: "DUE" });
    tag.style.background = "rgba(239, 68, 68, 0.18)";
    tag.style.color = "#f87171";
    r.createSpan({ cls: "lin-cal-tt-text", text: dl.text });
    count++;
  }
  for (const sc of info.scheduled.slice(0, 2)) {
    const r = calTooltip.createDiv({ cls: "lin-cal-tt-row" });
    r.createSpan({ cls: "lin-tag amber", text: "SCHED" });
    r.createSpan({ cls: "lin-cal-tt-text", text: sc.text });
    count++;
  }
  if (info.dailyLog) {
    const r = calTooltip.createDiv({ cls: "lin-cal-tt-row" });
    r.createSpan({ cls: "lin-tag blue", text: "LOG" });
    r.createSpan({ cls: "lin-cal-tt-text", text: `${dStr} Dev Log` });
    count++;
  }
  for (const n of info.notes.slice(0, 3)) {
    const r = calTooltip.createDiv({ cls: "lin-cal-tt-row" });
    r.createSpan({ cls: "lin-tag green", text: "NOTE" });
    r.createSpan({ cls: "lin-cal-tt-text", text: n.name });
    count++;
  }
  if (count === 0) {
    calTooltip.createDiv({ cls: "lin-cal-tt-empty", text: "No work or deadlines assigned." });
  }
  const rect = cell.getBoundingClientRect();
  calTooltip.style.display = "block";
  const ttRect = calTooltip.getBoundingClientRect();
  const left = Math.min(window.innerWidth - ttRect.width - 12, Math.max(12, rect.left + rect.width / 2 - ttRect.width / 2));
  const top = rect.top - ttRect.height - 8 > 12 ? rect.top - ttRect.height - 8 : rect.bottom + 8;
  calTooltip.style.left = `${left}px`;
  calTooltip.style.top = `${top}px`;
}

function hideTooltip() {
  calTooltip.style.display = "none";
}

function buildDateIndex(allPages, allTasks) {
  const nextIndex = {};
  const ensureDate = (ds) => {
    if (!nextIndex[ds]) nextIndex[ds] = { dailyLog: null, notes: [], deadlines: [], scheduled: [] };
    return nextIndex[ds];
  };

  for (const p of allPages) {
    const mStr = p.file.mtime ? p.file.mtime.toFormat("yyyy-MM-dd") : null;
    if (p.file.folder === "Daily Logs" && /^\d{4}-\d{2}-\d{2}$/.test(p.file.name)) {
      ensureDate(p.file.name).dailyLog = p.file.path;
    }
    const propDate = p.date ? String(p.date).slice(0, 10) : null;
    const dueDate = p.due || p.deadline ? String(p.due || p.deadline).slice(0, 10) : null;
    const schedDate = p.scheduled ? String(p.scheduled).slice(0, 10) : null;
    if (propDate && /^\d{4}-\d{2}-\d{2}$/.test(propDate) && p.file.folder !== "Daily Logs") {
      ensureDate(propDate).notes.push({ name: p.file.name, path: p.file.path });
    } else if (mStr && p.file.name !== "Dashboard" && p.file.folder !== "Daily Logs") {
      ensureDate(mStr).notes.push({ name: p.file.name, path: p.file.path });
    }
    if (dueDate && /^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      ensureDate(dueDate).deadlines.push({ text: p.file.name, path: p.file.path });
    }
    if (schedDate && /^\d{4}-\d{2}-\d{2}$/.test(schedDate)) {
      ensureDate(schedDate).scheduled.push({ text: p.file.name, path: p.file.path });
    }
  }

  for (const t of allTasks) {
    if (t.completed) continue;
    const dueMatch = t.text.match(/📅\s*(\d{4}-\d{2}-\d{2})/);
    const schedMatch = t.text.match(/⏳\s*(\d{4}-\d{2}-\d{2})/);
    if (dueMatch) ensureDate(dueMatch[1]).deadlines.push({ text: t.text.replace(/📅\s*\d{4}-\d{2}-\d{2}/, "").trim(), path: t.path });
    if (schedMatch) ensureDate(schedMatch[1]).scheduled.push({ text: t.text.replace(/⏳\s*\d{4}-\d{2}-\d{2}/, "").trim(), path: t.path });
  }

  dateIndex = nextIndex;
}

function renderDateDetail(ds) {
  const frag = document.createDocumentFragment();
  const info = dateIndex[ds] || { dailyLog: null, notes: [], deadlines: [], scheduled: [] };
  const itemsWrap = document.createElement("div");
  itemsWrap.className = "lin-cal-detail-items";
  itemsWrap.createSpan({ cls: "lin-tag blue", text: ds });

  if (info.deadlines.length) {
    for (const dl of info.deadlines.slice(0, 3)) {
      const a = itemsWrap.createEl("a", { cls: "lin-tag", text: `DUE: ${dl.text.slice(0, 28)}` });
      a.style.background = "rgba(239, 68, 68, 0.16)";
      a.style.color = "#f87171";
      a.href = dl.path;
      a.addEventListener("click", (e) => {
        e.preventDefault();
        app.workspace.openLinkText(dl.path, "", false);
      });
    }
  }
  if (info.scheduled.length) {
    for (const sc of info.scheduled.slice(0, 2)) {
      const a = itemsWrap.createEl("a", { cls: "lin-tag amber", text: `SCHED: ${sc.text.slice(0, 24)}` });
      a.href = sc.path;
      a.addEventListener("click", (e) => {
        e.preventDefault();
        app.workspace.openLinkText(sc.path, "", false);
      });
    }
  }
  if (info.notes.length) {
    for (const n of info.notes.slice(0, 3)) {
      const a = itemsWrap.createEl("a", { cls: "lin-tag green", text: n.name.slice(0, 24) });
      a.href = n.path;
      a.addEventListener("click", (e) => {
        e.preventDefault();
        app.workspace.openLinkText(n.path, "", false);
      });
    }
  }
  if (!info.deadlines.length && !info.scheduled.length && !info.notes.length && !info.dailyLog) {
    itemsWrap.createSpan({ cls: "lin-kpi-sub", text: "No notes or deadlines recorded for this date." });
  }

  frag.appendChild(itemsWrap);

  const openLogBtn = document.createElement("button");
  openLogBtn.className = "lin-btn";
  openLogBtn.textContent = info.dailyLog ? "Open Daily Log" : "+ Create Daily Log";
  openLogBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    const lp = `Daily Logs/${ds}.md`;
    if (!app.vault.getAbstractFileByPath(lp)) {
      await app.vault.create(lp, `---\ndate: ${ds}\ndomain: "Daily Logs"\nstatus: log\ntags: [daily, dev-log]\n---\n\n# ${ds} — Dev Log\n\n## Focus\n- [ ] \n`);
    }
    app.workspace.openLinkText(lp, "", false);
  });
  frag.appendChild(openLogBtn);

  calDetail.replaceChildren(frag);
}

function renderMonth({ scrollToToday = false } = {}) {
  const prevScrollLeft = calScroll.scrollLeft;
  const monthDate = new Date(viewYear, viewMonth, 1);
  calTitle.textContent = `Month Calendar — ${monthDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })}`;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const frag = document.createDocumentFragment();
  let todayCell = null;

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(viewYear, viewMonth, day);
    const dStr = fmtDate(d);
    const info = dateIndex[dStr] || { dailyLog: null, notes: [], deadlines: [], scheduled: [] };
    const isToday = dStr === todayStr;
    const hasLog = !!info.dailyLog || info.notes.length > 0;
    const hasDeadline = info.deadlines.length > 0;
    const hasSched = info.scheduled.length > 0;

    let cls = "lin-cal-day";
    if (isToday) cls += " is-today";
    else if (hasDeadline) cls += " has-deadline";
    else if (hasSched) cls += " has-scheduled";
    else if (hasLog) cls += " is-logged";
    if (dStr === selectedDate) cls += " is-selected";

    const cell = document.createElement("div");
    cell.className = cls;
    cell.createSpan({ cls: "lin-cal-dow", text: d.toLocaleDateString(undefined, { weekday: "short" }) });
    cell.createSpan({ cls: "lin-cal-num", text: String(day) });

    const dots = cell.createDiv({ cls: "lin-cal-dots" });
    if (isToday) dots.createSpan({ cls: "lin-cal-dot today" });
    if (hasLog) dots.createSpan({ cls: "lin-cal-dot logged" });
    if (hasDeadline) dots.createSpan({ cls: "lin-cal-dot deadline" });
    if (hasSched) dots.createSpan({ cls: "lin-cal-dot scheduled" });

    cell.addEventListener("mouseenter", () => showTooltip(cell, d, dStr, info));
    cell.addEventListener("mouseleave", hideTooltip);
    cell.addEventListener("click", (e) => {
      e.preventDefault();
      hideTooltip();
      selectedDate = dStr;
      renderMonth({ scrollToToday: false });
    });

    frag.appendChild(cell);
    if (isToday) todayCell = cell;
  }

  calScroll.replaceChildren(frag);
  renderDateDetail(selectedDate);

  if (scrollToToday && todayCell) {
    setTimeout(() => todayCell.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }), 50);
  } else {
    calScroll.scrollLeft = prevScrollLeft;
  }
}

prevBtn.addEventListener("click", () => {
  viewMonth -= 1;
  if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
  renderMonth({ scrollToToday: false });
});
nextBtn.addEventListener("click", () => {
  viewMonth += 1;
  if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
  renderMonth({ scrollToToday: false });
});
todayBtn.addEventListener("click", () => {
  viewYear = today.getFullYear();
  viewMonth = today.getMonth();
  selectedDate = todayStr;
  renderMonth({ scrollToToday: true });
});

// === 4. Symmetrical 4-Card KPI Row (Updated In-Place) ===
const kpiGrid = shell.createDiv({ cls: "lin-kpi-grid" });

function makeKpiCard(label, withRing = false) {
  const card = kpiGrid.createDiv({ cls: "lin-kpi" });
  card.createDiv({ cls: "lin-kpi-head" }).createSpan({ text: label });
  if (withRing) {
    const row = card.createDiv({ cls: "lin-kpi-ring-row" });
    const leftVal = row.createDiv();
    const valEl = leftVal.createDiv({ cls: "lin-kpi-val", text: "0%" });
    const subEl = leftVal.createDiv({ cls: "lin-kpi-sub", text: "0 done · 0 open" });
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
  notes: makeKpiCard("Total Notes", false),
  progress: makeKpiCard("Task Progress", true),
  ml: makeKpiCard("ML Systems", false),
  proj: makeKpiCard("Projects", false),
};
kpiRefs.ml.subEl.textContent = "Chapters, builds & trackers";
kpiRefs.proj.subEl.textContent = "Kasturi, builds & ideas";

// === 4b. Live Continue Reading Strip Directly Below KPI Row ===
const readCard = shell.createDiv({ cls: "lin-card lib-home-card" });
const readHead = readCard.createDiv({ cls: "lin-card-title" });
readHead.createSpan({ text: "Continue Reading & Research" });
const readActions = readHead.createDiv({ cls: "lib-card-actions" });
const readObsBadge = readActions.createEl("span", { cls: "lin-tag purple", text: "0 observations" });
const readHeadRight = readActions.createEl("button", {
  cls: "lin-btn lib-mini-btn",
  text: "Open Library →",
});
readHeadRight.addEventListener("click", (e) => {
  e.preventDefault();
  app.workspace.openLinkText("Library Dashboard.md", "", false);
});
const readBody = readCard.createDiv({ cls: "lib-home-shelf" });

// === 5. Row 1: Interactive Tasks Window & Quick Notes (Persistent Forms + Atomic List Updates) ===
const workGrid = shell.createDiv({ cls: "lin-grid-2" });

const taskCard = workGrid.createDiv({ cls: "lin-card" });
const taskTitle = taskCard.createDiv({ cls: "lin-card-title" });
taskTitle.createSpan({ text: "Tasks Window" });
const taskOpen = taskTitle.createEl("a", { cls: "lin-tag purple", text: "OPEN TASKS FILE" });
taskOpen.href = "Inbox/Tasks.md";
taskOpen.addEventListener("click", (e) => {
  e.preventDefault();
  app.workspace.openLinkText("Inbox/Tasks.md", "", false);
});

const taskForm = taskCard.createDiv({ cls: "lin-task-form" });
const taskInput = taskForm.createEl("input", { cls: "lin-qn-input", type: "text", placeholder: "Add a task..." });
const taskDateInput = taskForm.createEl("input", { cls: "lin-task-date", type: "date" });
const taskAddBtn = taskForm.createEl("button", { cls: "lin-btn primary", text: "Add" });
const taskList = taskCard.createDiv({ cls: "lin-task-list" });

let liveTasksRaw = null;
let lastRenderedTasksRaw;
let liveNotesRaw = null;
let lastRenderedNotesRaw;

function parseInboxTaskStats(raw) {
  if (typeof raw !== "string") return null;
  let total = 0;
  let done = 0;
  for (const line of raw.split("\n")) {
    const m = line.match(/^\s*-\s*\[([ xX])\]\s+/);
    if (!m) continue;
    total++;
    if (m[1].toLowerCase() === "x") done++;
  }
  return { total, done };
}

function appendInlineMarkdown(container, rawText) {
  const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`|\[\[[^\]]+\]\])/g;
  let last = 0;
  let match;
  while ((match = tokenRe.exec(rawText)) !== null) {
    if (match.index > last) {
      container.appendChild(document.createTextNode(rawText.slice(last, match.index)));
    }
    const tok = match[0];
    if (tok.startsWith("**") && tok.endsWith("**")) {
      const strong = document.createElement("strong");
      strong.textContent = tok.slice(2, -2);
      container.appendChild(strong);
    } else if (tok.startsWith("`") && tok.endsWith("`")) {
      const code = document.createElement("code");
      code.textContent = tok.slice(1, -1);
      container.appendChild(code);
    } else if (tok.startsWith("[[") && tok.endsWith("]]")) {
      const inner = tok.slice(2, -2);
      const [target, alias] = inner.split("|");
      const link = document.createElement("a");
      link.className = "internal-link";
      link.textContent = alias || target;
      link.href = target;
      link.addEventListener("click", (e) => {
        e.preventDefault();
        app.workspace.openLinkText(target, "", false);
      });
      container.appendChild(link);
    }
    last = tokenRe.lastIndex;
  }
  if (last < rawText.length) {
    container.appendChild(document.createTextNode(rawText.slice(last)));
  }
}

function paintTaskWindow(raw) {
  if (raw === lastRenderedTasksRaw) return;
  lastRenderedTasksRaw = raw;

  const tFile = app.vault.getAbstractFileByPath("Inbox/Tasks.md");
  const lines = raw ? raw.split("\n") : [];
  const openLines = [];
  lines.forEach((l, idx) => {
    if (/^\s*-\s*\[ \]\s+/.test(l)) {
      openLines.push({ idx, rawLine: l, text: l.trim().replace(/^-\s*\[ \]\s+/, "") });
    }
  });

  const frag = document.createDocumentFragment();
  if (!openLines.length) {
    const empty = document.createElement("div");
    empty.className = "lin-qn-empty";
    empty.textContent = "All inbox tasks completed.";
    frag.appendChild(empty);
  } else {
    for (const item of openLines.slice(0, 6)) {
      const row = document.createElement("div");
      row.className = "lin-task-row";
      const left = row.createDiv({ cls: "lin-task-left" });
      const cb = left.createEl("input", { type: "checkbox" });
      cb.addEventListener("change", async () => {
        if (!tFile) return;
        await enqueueFileWrite("Inbox/Tasks.md", async () => {
          let nextRaw = liveTasksRaw ?? "";
          await app.vault.process(tFile, (data) => {
            const arr = data.split("\n");
            const idx = findLineIndex(arr, item.idx, item.rawLine);
            if (idx === -1) {
              nextRaw = data;
              return data;
            }
            arr[idx] = arr[idx].replace(/^(\s*-\s*)\[ \]/, "$1[x]");
            nextRaw = arr.join("\n");
            return nextRaw;
          });
          liveTasksRaw = nextRaw;
          preserveScroll(() => {
            paintTaskWindow(nextRaw);
            updateMetricsAndCalendar({ scrollToToday: false });
          });
        });
      });

      const dueM = item.text.match(/📅\s*(\d{4}-\d{2}-\d{2})/);
      const cleanTxt = item.text.replace(/📅\s*\d{4}-\d{2}-\d{2}/, "").trim();
      const txtSpan = left.createSpan({ cls: "lin-task-text" });
      appendInlineMarkdown(txtSpan, cleanTxt);
      txtSpan.addEventListener("click", () => app.workspace.openLinkText("Inbox/Tasks.md", "", false));
      if (dueM) {
        row.createSpan({ cls: "lin-tag amber", text: dueM[1] });
      }
      frag.appendChild(row);
    }
  }

  taskList.replaceChildren(frag);
}

async function renderTaskWindow() {
  const tFile = app.vault.getAbstractFileByPath("Inbox/Tasks.md");
  const raw = tFile ? await app.vault.read(tFile) : "";
  liveTasksRaw = raw;
  paintTaskWindow(raw);
}

async function addTask() {
  const txt = taskInput.value.trim();
  if (!txt) return;
  const due = taskDateInput.value ? ` 📅 ${taskDateInput.value}` : "";
  const newLine = `- [ ] ${txt}${due}`;
  taskInput.value = "";
  taskDateInput.value = "";

  await enqueueFileWrite("Inbox/Tasks.md", async () => {
    const tFile = app.vault.getAbstractFileByPath("Inbox/Tasks.md");
    let nextRaw = "";
    if (!tFile) {
      nextRaw = `# Tasks\n\n${newLine}\n`;
      await app.vault.create("Inbox/Tasks.md", nextRaw);
    } else {
      await app.vault.process(tFile, (data) => {
        nextRaw = data.trimEnd() + "\n" + newLine + "\n";
        return nextRaw;
      });
    }
    liveTasksRaw = nextRaw;
    preserveScroll(() => {
      paintTaskWindow(nextRaw);
      updateMetricsAndCalendar({ scrollToToday: false });
    });
  });
}

taskAddBtn.addEventListener("click", (e) => {
  e.preventDefault();
  void addTask();
});
taskInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    void addTask();
  }
});

// Right: Interactive Quick Notes Widget
const qnCard = workGrid.createDiv({ cls: "lin-card" });
const qnTitle = qnCard.createDiv({ cls: "lin-card-title" });
qnTitle.createSpan({ text: "Quick Notes" });
const qnOpen = qnTitle.createEl("a", { cls: "lin-tag cyan", text: "OPEN FILE" });
qnOpen.href = "Inbox/Quick Notes.md";
qnOpen.addEventListener("click", (e) => {
  e.preventDefault();
  app.workspace.openLinkText("Inbox/Quick Notes.md", "", false);
});

const qnForm = qnCard.createDiv({ cls: "lin-qn-form" });
const qnInput = qnForm.createEl("input", { cls: "lin-qn-input", type: "text", placeholder: "Type a quick note..." });
const qnBtn = qnForm.createEl("button", { cls: "lin-btn primary", text: "Add" });
const qnList = qnCard.createDiv({ cls: "lin-qn-list" });

function paintQuickNotes(raw) {
  if (raw === lastRenderedNotesRaw) return;
  lastRenderedNotesRaw = raw;

  const frag = document.createDocumentFragment();
  if (!raw) {
    const empty = document.createElement("div");
    empty.className = "lin-qn-empty";
    empty.textContent = "Inbox/Quick Notes.md will be created on first note.";
    frag.appendChild(empty);
  } else {
    const bullets = raw
      .split("\n")
      .filter((l) => l.trim().startsWith("- "))
      .map((l) => l.trim().slice(2))
      .reverse()
      .slice(0, 5);
    if (!bullets.length) {
      const empty = document.createElement("div");
      empty.className = "lin-qn-empty";
      empty.textContent = "No quick notes yet.";
      frag.appendChild(empty);
    } else {
      for (const b of bullets) {
        const item = document.createElement("div");
        item.className = "lin-qn-item";
        appendInlineMarkdown(item, b);
        frag.appendChild(item);
      }
    }
  }
  qnList.replaceChildren(frag);
}

async function renderQuickNotes() {
  const qFile = app.vault.getAbstractFileByPath("Inbox/Quick Notes.md");
  const raw = qFile ? await app.vault.read(qFile) : null;
  liveNotesRaw = raw;
  paintQuickNotes(raw);
}

async function addQuickNote() {
  const val = qnInput.value.trim();
  if (!val) return;
  const now = new Date();
  const stamp = `${fmtDate(now)} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const line = `- **${stamp}** — ${val}`;
  qnInput.value = "";

  await enqueueFileWrite("Inbox/Quick Notes.md", async () => {
    const qFile = app.vault.getAbstractFileByPath("Inbox/Quick Notes.md");
    let nextRaw = "";
    if (!qFile) {
      nextRaw = `# Quick Notes\n\n${line}\n`;
      await app.vault.create("Inbox/Quick Notes.md", nextRaw);
    } else {
      await app.vault.process(qFile, (data) => {
        nextRaw = data.trimEnd() + "\n" + line + "\n";
        return nextRaw;
      });
    }
    liveNotesRaw = nextRaw;
    preserveScroll(() => {
      paintQuickNotes(nextRaw);
    });
  });
}

qnBtn.addEventListener("click", (e) => {
  e.preventDefault();
  void addQuickNote();
});
qnInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    void addQuickNote();
  }
});

// === 6. Row 2: Knowledge Distribution & Curriculum Telemetry (6 rows each, In-Place Updates) ===
const grid2 = shell.createDiv({ cls: "lin-grid-2" });

const leftCard = grid2.createDiv({ cls: "lin-card" });
const lcTitle = leftCard.createDiv({ cls: "lin-card-title" });
lcTitle.createSpan({ text: "Knowledge Distribution" });
const lcTotalSpan = lcTitle.createSpan({ text: "0 notes" });
const lcBody = leftCard.createDiv({ cls: "lin-card-body" });

const domains = [
  { name: "ML Systems", folder: "ML Systems", color: "#3b82f6" },
  { name: "Engineering & Study", folder: "Engineering & Study", color: "#10b981" },
  { name: "Career & Jobs", folder: "Career & Jobs", color: "#f59e0b" },
  { name: "Projects", folder: "Projects", color: "#8b5cf6" },
  { name: "Daily Logs", folder: "Daily Logs", color: "#ec4899" },
  { name: "Inbox", folder: "Inbox", color: "#06b6d4" },
];
const domRowRefs = domains.map((d) => {
  const row = lcBody.createDiv({ cls: "lin-bar-row" });
  row.createSpan({ cls: "lin-bar-name", text: d.name });
  const tr = row.createDiv({ cls: "lin-bar-track" });
  const fl = tr.createDiv({ cls: "lin-bar-fill" });
  fl.style.width = "3%";
  fl.style.backgroundColor = d.color;
  const valEl = row.createSpan({ cls: "lin-bar-val", text: "0 (0%)" });
  return { ...d, fl, valEl };
});

const telCard = grid2.createDiv({ cls: "lin-card" });
const telTitle = telCard.createDiv({ cls: "lin-card-title" });
telTitle.createSpan({ text: "Curriculum & Build Telemetry" });
telTitle.createSpan({ text: "Live Counts" });
const telBody = telCard.createDiv({ cls: "lin-card-body" });

const telemetryDefs = [
  { name: "ML Chapters", folder: "ML Systems/Chapters", max: 21, color: "#3b82f6" },
  { name: "ML Builds", folder: "ML Systems/Builds", max: 19, color: "#6366f1" },
  { name: "Kasturi Hub", folder: "Projects/Kasturi", max: 10, color: "#f5e0dc" },
  { name: "Atlas Docs", folder: "Projects/Atlas", max: 60, color: "#8b5cf6" },
  { name: "Rust & AI Notes", folder: "Engineering & Study", max: 25, color: "#10b981" },
  { name: "Career & Prep", folder: "Career & Jobs", max: 15, color: "#f59e0b" },
  { name: "Templates", folder: "Templates", max: 10, color: "#ec4899" },
];
const telRowRefs = telemetryDefs.map((t) => {
  const row = telBody.createDiv({ cls: "lin-bar-row" });
  row.createSpan({ cls: "lin-bar-name", text: t.name });
  const tr = row.createDiv({ cls: "lin-bar-track" });
  const fl = tr.createDiv({ cls: "lin-bar-fill" });
  fl.style.width = "4%";
  fl.style.backgroundColor = t.color;
  const valEl = row.createSpan({ cls: "lin-bar-val", text: `0 / ${t.max}` });
  return { ...t, fl, valEl };
});

// === 7. Row 3: Boards & Databases (Static Cards) ===
const grid2b = shell.createDiv({ cls: "lin-grid-2" });

const dbCard = grid2b.createDiv({ cls: "lin-card" });
const dbTitle = dbCard.createDiv({ cls: "lin-card-title" });
dbTitle.createSpan({ text: "Databases & Canvases" });
dbTitle.createSpan({ text: "1-Click Open" });
const dbBody = dbCard.createDiv({ cls: "lin-card-body" });

const bases = [
  { title: "Personal Library Tracker", path: "Library/Library Tracker.base", tag: "BASE", tone: "amber" },
  { title: "ML Systems Tracker", path: "ML Systems/ML Systems Tracker.base", tag: "BASE", tone: "blue" },
  { title: "Projects & Ideas Tracker", path: "Projects/Projects & Ideas.base", tag: "BASE", tone: "purple" },
  { title: "Career & Jobs Tracker", path: "Career & Jobs/Career & Jobs Tracker.base", tag: "BASE", tone: "amber" },
  { title: "Engineering & Study Tracker", path: "Engineering & Study/Engineering & Study Tracker.base", tag: "BASE", tone: "green" },
  { title: "ML Systems Architecture", path: "ML Systems/ML Systems Architecture.canvas", tag: "CANVAS", tone: "cyan" },
];
for (const b of bases) {
  const row = dbBody.createDiv({ cls: "lin-link-row" });
  row.createSpan({ cls: "lin-link-title", text: b.title });
  row.createSpan({ cls: `lin-tag ${b.tone}`, text: b.tag });
  row.addEventListener("click", (e) => {
    e.preventDefault();
    app.workspace.openLinkText(b.path, "", false);
  });
}

const hubCard = grid2b.createDiv({ cls: "lin-card" });
const hubTitle = hubCard.createDiv({ cls: "lin-card-title" });
hubTitle.createSpan({ text: "Core Study & Reference Hubs" });
hubTitle.createSpan({ text: "Direct Links" });
const hubBody = hubCard.createDiv({ cls: "lin-card-body" });

const hubs = [
  { title: "Kasturi Ecosystem Hub", path: "Projects/Kasturi/00_INDEX.md", tag: "KASTURI", tone: "purple" },
  { title: "Kasturi Roadmap Kanban", path: "Projects/Kasturi/Kasturi Kanban.md", tag: "KANBAN", tone: "amber" },
  { title: "Personal Library & Reading OS", path: "Library Dashboard.md", tag: "LIBRARY", tone: "purple" },
  { title: "ML Systems Master Index", path: "ML Systems/ML Systems Master Index.md", tag: "INDEX", tone: "blue" },
  { title: "Systems Study Guide", path: "ML Systems/Documentation/Systems Study Guide.md", tag: "REPO", tone: "amber" },
  { title: "Rust Roadmap & Checklist", path: "Engineering & Study/Rust/Rust Roadmap.md", tag: "RUST", tone: "green" },
  { title: "Atlas Master Index", path: "Projects/Atlas/00_INDEX.md", tag: "PROJECT", tone: "purple" },
  { title: "Mermaid Architecture Patterns", path: "Engineering & Study/Cheat Sheets/Mermaid Architecture Patterns.md", tag: "DOCS", tone: "cyan" },
];
for (const h of hubs) {
  const row = hubBody.createDiv({ cls: "lin-link-row" });
  row.createSpan({ cls: "lin-link-title", text: h.title });
  row.createSpan({ cls: `lin-tag ${h.tone}`, text: h.tag });
  row.addEventListener("click", (e) => {
    e.preventDefault();
    app.workspace.openLinkText(h.path, "", false);
  });
}

function collectContinueReadingItems() {
  const map = new Map();
  const plugin = app?.plugins?.plugins?.["kasturi-pdf-studio"];
  if (plugin && typeof plugin.getLibrarySummary === "function") {
    for (const item of plugin.getLibrarySummary() || []) {
      if (!item || !item.path) continue;
      const total = Number(item.totalPages) || 0;
      const curr = Number(item.currentPage) || 1;
      const pct = Number.isFinite(Number(item.percentComplete))
        ? Math.max(0, Math.min(100, Math.round(Number(item.percentComplete))))
        : total > 0 ? Math.min(100, Math.round((curr / total) * 100)) : 0;
      map.set(item.path, {
        path: item.path,
        title: item.title || item.path.split("/").pop().replace(/\.pdf$/i, ""),
        author: item.author || "",
        status: String(item.status || (item.lastReadAt ? "reading" : "to-read")).toLowerCase(),
        currentPage: curr,
        totalPages: total,
        percentComplete: pct,
        annotationsCount: Number(item.annotationsCount) || 0,
        lastReadAt: Number(item.lastReadAt) || 0,
        notePath: item.notePath || "",
        coverColor: item.coverColor || "#f5e0dc",
      });
    }
  }
  for (const p of dv.pages('""')) {
    const rawTarget = p["library-target"];
    if (!rawTarget) continue;
    const rawStr = typeof rawTarget === "object" && rawTarget.path ? rawTarget.path : String(rawTarget);
    const wiki = rawStr.match(/^\[\[([^\]|#]+)/);
    const targetPath = (wiki ? wiki[1] : rawStr.replace(/^['"]|['"]$/g, "")).trim();
    const key = targetPath || p.file.path;
    const prev = map.get(key);
    const st = String(p.status || prev?.status || "reading").toLowerCase();
    const curr = Number(p["current-page"]) || prev?.currentPage || 1;
    const tot = Number(p["total-pages"]) || prev?.totalPages || 0;
    const rawPct = String(p.progress || "").replace("%", "").trim();
    const pct = tot > 0 ? Math.min(100, Math.round((curr / tot) * 100)) : (Number.isFinite(Number(rawPct)) && rawPct !== "" ? Math.round(Number(rawPct)) : (prev?.percentComplete || 0));
    const ts = p["last-read"] ? Date.parse(String(p["last-read"])) : (p.file?.mtime?.toMillis?.() || 0);
    map.set(key, {
      path: key,
      title: String(p.title || prev?.title || p.file.name.replace(/ - Notes$/i, "")),
      author: String(p.author || prev?.author || ""),
      status: st,
      currentPage: curr,
      totalPages: tot,
      percentComplete: pct,
      annotationsCount: Math.max(Number(p["highlights-count"]) || 0, prev?.annotationsCount || 0),
      lastReadAt: Math.max(Number.isFinite(ts) ? ts : 0, prev?.lastReadAt || 0),
      notePath: p.file.path,
      coverColor: prev?.coverColor || "#f5e0dc",
    });
  }
  const all = Array.from(map.values());
  const active = all
    .filter((i) => i.status === "reading" || (i.lastReadAt > 0 && i.status !== "archived" && i.status !== "completed"))
    .sort((a, b) => (b.lastReadAt || 0) - (a.lastReadAt || 0))
    .slice(0, 3);
  if (active.length) return { mode: "active", items: active };

  // Fallback: surface queued or vault PDFs dynamically instead of an empty placeholder box
  const vaultPdfs = (app.vault.getFiles?.() || [])
    .filter((f) => String(f.extension || "").toLowerCase() === "pdf")
    .sort((a, b) => {
      const aPri = a.path.startsWith("Library/") || a.path.startsWith("ML Systems/") ? 0 : 1;
      const bPri = b.path.startsWith("Library/") || b.path.startsWith("ML Systems/") ? 0 : 1;
      return aPri - bPri || a.path.localeCompare(b.path);
    });
  for (const f of vaultPdfs) {
    if (!map.has(f.path)) {
      map.set(f.path, {
        path: f.path,
        title: f.basename || f.name.replace(/\.pdf$/i, ""),
        author: f.parent?.path && f.parent.path !== "/" ? f.parent.path : "PDF / Paper",
        status: "unread",
        currentPage: 1,
        totalPages: 0,
        percentComplete: 0,
        annotationsCount: 0,
        lastReadAt: 0,
        notePath: "",
        coverColor: "#f5e0dc",
      });
    }
  }
  const ready = Array.from(map.values())
    .filter((i) => i.status !== "archived")
    .slice(0, 3);
  return { mode: "ready", items: ready };
}

function renderContinueReading() {
  readBody.empty();
  const plugin = app?.plugins?.plugins?.["kasturi-pdf-studio"];
  const { mode, items } = collectContinueReadingItems();
  if (!items.length) {
    readCard.style.display = "none";
    return;
  }
  readCard.style.display = "";
  const titleSpan = readHead.querySelector("span");
  if (titleSpan) titleSpan.textContent = mode === "ready" ? "Ready to Read & Research" : "Continue Reading & Research";
  if (plugin && typeof plugin.getLibrarySummary === "function") {
    const summary = plugin.getLibrarySummary() || [];
    const totalObs = summary.reduce((s, it) => s + (it.annotationsCount || 0), 0);
    readObsBadge.textContent =
      totalObs > 0 ? `${totalObs} highlight${totalObs === 1 ? "" : "s"}` : `${items.length} queued`;
  } else {
    readObsBadge.textContent = `${items.length} queued`;
  }
  for (const item of items) {
    const card = readBody.createDiv({ cls: "lib-continue-card" });
    const spine = card.createDiv({ cls: "lib-book-spine" });
    spine.style.backgroundColor = item.coverColor || "#f5e0dc";
    const body = card.createDiv({ cls: "lib-continue-body" });
    body.createEl("div", { cls: "lib-book-title", text: item.title });
    const subParts = [item.author || "PDF / Book", item.annotationsCount + " marks"];
    body.createEl("div", { cls: "lib-book-sub", text: subParts.join(" · ") });
    const progRow = body.createDiv({ cls: "lib-progress-row" });
    const track = progRow.createDiv({ cls: "lib-progress-track" });
    const fill = track.createDiv({ cls: "lib-progress-fill" });
    fill.style.width = item.percentComplete + "%";
    progRow.createEl("span", {
      cls: "lib-progress-label",
      text: item.totalPages > 0 ? "p." + item.currentPage + "/" + item.totalPages + " (" + item.percentComplete + "%)" : item.percentComplete + "%",
    });
    const actRow = body.createDiv({ cls: "lib-card-actions" });
    const resumeBtn = actRow.createEl("button", {
      cls: "lin-btn primary lib-mini-btn",
      text: item.currentPage > 1 ? "Resume p." + item.currentPage : "Open",
    });
    resumeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const plugin = app?.plugins?.plugins?.["kasturi-pdf-studio"];
      if (item.path.toLowerCase().endsWith(".pdf") && plugin && typeof plugin.openPdfAtPage === "function") {
        plugin.openPdfAtPage(item.path, item.currentPage || 1);
      } else {
        const tgt = item.path.toLowerCase().endsWith(".pdf") && item.currentPage > 1 ? item.path + "#page=" + item.currentPage : (item.path || item.notePath);
        app.workspace.openLinkText(tgt, "", false);
      }
    });
    if (item.notePath) {
      const noteBtn = actRow.createEl("button", { cls: "lin-btn lib-mini-btn", text: "Notes" });
      noteBtn.addEventListener("click", (e) => {
        e.preventDefault();
        app.workspace.openLinkText(item.notePath, "", false);
      });
    }
  }
}

// === 7c. 12-Week Vault Activity Heatmap (Updated In-Place) ===
const hmWrap = shell.createDiv({ cls: "lin-heatmap-wrap" });
const hmTitle = hmWrap.createDiv({ cls: "lin-card-title" });
hmTitle.createSpan({ text: "12-Week Vault Activity Heatmap" });
hmTitle.createSpan({ text: "Notes & Daily Logs" });

const hmGrid = hmWrap.createDiv({ cls: "lin-heatmap-grid" });
const hmCells = [];
for (let w = 0; w < 12; w++) {
  const col = hmGrid.createDiv({ cls: "lin-heatmap-col" });
  for (let d = 0; d < 7; d++) {
    const cell = col.createDiv({ cls: "lin-hm-cell" });
    hmCells.push({ cell, dayOffset: w * 7 + d });
  }
}

function updateMetricsAndCalendar({ scrollToToday = false } = {}) {
  const allPages = dv.pages();
  const allTasks = allPages.file.tasks;

  // Date index & Calendar
  buildDateIndex(allPages, allTasks);
  renderMonth({ scrollToToday });

  // Live Task Progress combining Dataview index + instant Inbox/Tasks.md count
  let totalTasksCount = allTasks.length;
  let doneTasksCount = allTasks.where((t) => t.completed).length;
  const inboxLiveStats = parseInboxTaskStats(liveTasksRaw);
  if (inboxLiveStats) {
    const indexedInboxTasks = allTasks.where((t) => t.path === "Inbox/Tasks.md");
    const indexedInboxTotal = indexedInboxTasks.length;
    const indexedInboxDone = indexedInboxTasks.where((t) => t.completed).length;
    totalTasksCount = Math.max(0, totalTasksCount - indexedInboxTotal + inboxLiveStats.total);
    doneTasksCount = Math.max(0, doneTasksCount - indexedInboxDone + inboxLiveStats.done);
  }
  const openTasksCount = Math.max(0, totalTasksCount - doneTasksCount);
  const pct = totalTasksCount ? Math.round((doneTasksCount / totalTasksCount) * 100) : 0;

  const mlCount = dv.pages('"ML Systems"').length;
  const projCount = dv.pages('"Projects"').length;
  const inboxCount = dv.pages('"Inbox"').length;

  kpiRefs.notes.valEl.textContent = String(allPages.length);
  kpiRefs.notes.subEl.textContent = `${inboxCount} in Inbox`;
  kpiRefs.progress.valEl.textContent = `${pct}%`;
  kpiRefs.progress.subEl.textContent = `${doneTasksCount} done · ${openTasksCount} open`;
  if (kpiRefs.progress.ringFg) {
    const offset = kpiRefs.progress.circumference - (pct / 100) * kpiRefs.progress.circumference;
    kpiRefs.progress.ringFg.setAttribute("stroke-dashoffset", offset.toFixed(1));
  }
  kpiRefs.ml.valEl.textContent = String(mlCount);
  kpiRefs.proj.valEl.textContent = String(projCount);

  // Knowledge Distribution
  lcTotalSpan.textContent = `${allPages.length} notes`;
  const domCounts = domRowRefs.map((d) => ({ ref: d, count: dv.pages(`"${d.folder}"`).length }));
  const maxD = Math.max(1, ...domCounts.map((x) => x.count));
  for (const x of domCounts) {
    x.ref.fl.style.width = `${Math.max(3, Math.round((x.count / maxD) * 100))}%`;
    const share = allPages.length ? Math.round((x.count / allPages.length) * 100) : 0;
    x.ref.valEl.textContent = `${x.count} (${share}%)`;
  }

  // Curriculum Telemetry
  for (const ref of telRowRefs) {
    const count = dv.pages(`"${ref.folder}"`).length;
    ref.fl.style.width = `${Math.min(100, Math.max(4, Math.round((count / ref.max) * 100)))}%`;
    ref.valEl.textContent = `${count} / ${ref.max}`;
  }

  // 12-Week Activity Heatmap
  const activityCounts = {};
  for (const p of allPages) {
    const ds = p.file.mtime ? p.file.mtime.toFormat("yyyy-MM-dd") : null;
    if (ds) activityCounts[ds] = (activityCounts[ds] || 0) + 1;
    if (p.file.folder === "Daily Logs" && /^\d{4}-\d{2}-\d{2}$/.test(p.file.name)) {
      activityCounts[p.file.name] = (activityCounts[p.file.name] || 0) + 2;
    }
  }
  const startDay = new Date(today);
  startDay.setDate(today.getDate() - 83);
  for (const item of hmCells) {
    const cur = new Date(startDay);
    cur.setDate(startDay.getDate() + item.dayOffset);
    const ds = fmtDate(cur);
    const cnt = activityCounts[ds] || 0;
    const lvl = cnt >= 6 ? "l4" : cnt >= 4 ? "l3" : cnt >= 2 ? "l2" : cnt >= 1 ? "l1" : "";
    item.cell.className = `lin-hm-cell ${lvl}`.trim();
    item.cell.title = `${ds}: ${cnt} updates`;
  }

  return { noteCount: allPages.length, openTasksCount };
}

// Initial inbox load + metrics render BEFORE mounting stateful terminals
await Promise.all([renderTaskWindow(), renderQuickNotes()]);
renderContinueReading();
const initialSummary = updateMetricsAndCalendar({ scrollToToday: true });

// === 8. Multi-Tab Interactive Terminals (Mounted Once — Never Wiped by Refresh) ===
const fs = require("fs");
const os = require("os");
const pathMod = require("path");
const { exec } = require("child_process");

const HOME_DIR = os.homedir();
const VAULT_ROOT = app.vault.adapter?.getBasePath?.() || process.cwd();

function shortCwd(p) {
  return p.replace(HOME_DIR, "~");
}

function createMultiTabTerminal({ label, cls, defaultCwd, welcomeText, placeholder, quickCmds, helpPath, restricted = false }) {
  if (helpPath) {
    const lblRow = shell.createDiv({ cls: "terminal-label-row" });
    lblRow.createDiv({ cls: "terminal-section-label", text: label });
    const helpLink = lblRow.createEl("a", { cls: "terminal-help-link", text: "help" });
    helpLink.title = `Open ${pathMod.basename(helpPath, ".md")} in side pane`;
    helpLink.addEventListener("click", (e) => {
      e.preventDefault();
      app.workspace.openLinkText(helpPath, "", "split");
    });
  } else {
    shell.createDiv({ cls: "terminal-section-label", text: label });
  }

  const box = shell.createDiv({ cls: `terminal-box ${cls}` });
  const head = box.createDiv({ cls: "terminal-head" });
  const dots = head.createDiv({ cls: "terminal-dots" });
  dots.createSpan();
  dots.createSpan();
  dots.createSpan();

  const quickBar = head.createDiv({ cls: "terminal-quick" });
  const titleSpan = quickBar.createSpan({ text: shortCwd(defaultCwd) });

  const tabBar = box.createDiv({ cls: "terminal-tabs" });
  const outEl = box.createDiv({ cls: "terminal-output" });

  const inputRow = box.createDiv({ cls: "terminal-input-row" });
  const cwdSpan = inputRow.createSpan({ cls: "terminal-cwd" });
  const cmdInput = inputRow.createEl("input", { cls: "terminal-input", type: "text", placeholder });

  let tabCounter = 0;
  const tabs = [];
  let activeTabId = null;

  function getActiveTab() {
    return tabs.find((t) => t.id === activeTabId) || tabs[0];
  }

  function renderTabs() {
    tabBar.empty();
    for (const t of tabs) {
      const tabEl = tabBar.createDiv({ cls: t.id === activeTabId ? "terminal-tab is-active" : "terminal-tab" });
      tabEl.createSpan({ text: `${t.name} (${pathMod.basename(t.cwd) || "/"})` });
      if (tabs.length > 1) {
        const closeEl = tabEl.createSpan({ cls: "terminal-tab-close", text: "×" });
        closeEl.addEventListener("click", (e) => {
          e.stopPropagation();
          const i = tabs.findIndex((x) => x.id === t.id);
          if (i !== -1) tabs.splice(i, 1);
          if (activeTabId === t.id) activeTabId = tabs[Math.max(0, i - 1)].id;
          syncView();
        });
      }
      tabEl.addEventListener("click", () => {
        activeTabId = t.id;
        syncView();
        cmdInput.focus();
      });
    }
    const addBtn = tabBar.createEl("button", { cls: "terminal-tab-add", text: "+" });
    addBtn.title = "New terminal tab";
    addBtn.addEventListener("click", (e) => {
      e.preventDefault();
      newTab();
      cmdInput.focus();
    });
  }

  function renderOutput() {
    const t = getActiveTab();
    outEl.empty();
    for (const item of t.logs) {
      outEl.createDiv({ cls: item.cls || "", text: item.text });
    }
    outEl.scrollTop = outEl.scrollHeight;
  }

  function syncView() {
    const t = getActiveTab();
    titleSpan.textContent = shortCwd(t.cwd);
    cwdSpan.textContent = `${pathMod.basename(t.cwd) || "/"} $`;
    renderTabs();
    renderOutput();
  }

  function newTab(initMsg) {
    tabCounter++;
    const t = {
      id: `tab-${tabCounter}`,
      name: `tab ${tabCounter}`,
      cwd: defaultCwd,
      logs: [{ text: initMsg || `Session tab ${tabCounter} ready (${shortCwd(defaultCwd)}).`, cls: "" }],
      history: [],
      histIdx: -1,
    };
    tabs.push(t);
    activeTabId = t.id;
    syncView();
  }

  function appendLog(tab, text, cls = "") {
    tab.logs.push({ text, cls });
    if (tab.id === activeTabId && outEl.isConnected) {
      outEl.createDiv({ cls, text });
      outEl.scrollTop = outEl.scrollHeight;
    }
  }

  function runShell(raw) {
    const t = getActiveTab();
    const cmd = raw.trim();
    if (!cmd) return;
    t.history.unshift(cmd);
    t.histIdx = -1;

    if (cmd === "clear") {
      t.logs = [];
      if (t.id === activeTabId) outEl.empty();
      return;
    }

    appendLog(t, `${shortCwd(t.cwd)} $ ${cmd}`, "terminal-cmd-echo");

    const allowedRoots = [VAULT_ROOT];
    const isAllowedPath = (p) => allowedRoots.some((r) => p === r || p.startsWith(r + pathMod.sep));

    if (/^cd(\s+.*)?$/.test(cmd)) {
      const rawArg = cmd.slice(2).trim();
      const arg = rawArg.replace(/^~/, HOME_DIR);
      const target = arg ? pathMod.resolve(t.cwd, arg) : defaultCwd;
      try {
        if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
          const real = fs.realpathSync(target);
          if (restricted && !isAllowedPath(real)) {
            appendLog(t, "restricted: Obsidian Terminal is scoped to the active vault. Use System Terminal.", "terminal-err");
            return;
          }
          t.cwd = real;
          syncView();
        } else {
          appendLog(t, `cd: no such directory: ${rawArg}`, "terminal-err");
        }
      } catch (e) {
        appendLog(t, `cd: ${e.message}`, "terminal-err");
      }
      return;
    }

    const privRe = /\b(sudo|su|pkexec|doas|shutdown|reboot|poweroff)\b/;
    if (privRe.test(cmd)) {
      appendLog(t, "blocked: privilege escalation and power commands are disabled in embedded terminals.", "terminal-err");
      return;
    }

    if (restricted) {
      const blockedRe = /\b(systemctl|apt|apt-get|dpkg|snap|ufw|chown|chmod|kill|pkill)\b/;
      if (blockedRe.test(cmd)) {
        appendLog(t, "restricted: system-wide management is disabled in Obsidian Terminal. Use Diagnostics Terminal.", "terminal-err");
        return;
      }
    }

    const tuiApps = ["htop", "btop", "top", "vim", "nvim", "nano", "nmtui", "mc", "tmux", "less", "man"];
    const firstWord = cmd.split(/\s+/)[0];
    if (tuiApps.includes(firstWord)) {
      appendLog(t, `interactive TUI '${firstWord}' requires an external TTY session.`, "terminal-err");
      return;
    }

    const baseEnv = typeof process !== "undefined" && process.env ? process.env : {};
    const env = {
      ...baseEnv,
      TERM: "xterm-256color",
      COLORTERM: "truecolor",
    };
    const stripAnsi = (s) => s.replace(/\x1B\[[0-9;]*[a-zA-Z]/g, "");

    exec(cmd, { cwd: t.cwd, env, timeout: 30000, maxBuffer: 2 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (stdout && stdout.trimEnd()) appendLog(t, stripAnsi(stdout.trimEnd()));
      if (stderr && stderr.trimEnd()) appendLog(t, stripAnsi(stderr.trimEnd()), "terminal-err");
      if (err && !stderr) appendLog(t, err.message, "terminal-err");
    });
  }

  for (const [lbl, c] of quickCmds) {
    const b = quickBar.createEl("button", { cls: "lin-focus-btn", text: lbl });
    b.addEventListener("click", (e) => {
      e.preventDefault();
      runShell(c);
      cmdInput.focus();
    });
  }

  cmdInput.addEventListener("keydown", (e) => {
    const t = getActiveTab();
    if (e.key === "Enter") {
      e.preventDefault();
      const val = cmdInput.value;
      cmdInput.value = "";
      runShell(val);
    } else if (e.key === "ArrowUp") {
      if (t.histIdx + 1 < t.history.length) {
        t.histIdx++;
        cmdInput.value = t.history[t.histIdx];
      }
      e.preventDefault();
    } else if (e.key === "ArrowDown") {
      if (t.histIdx > 0) {
        t.histIdx--;
        cmdInput.value = t.history[t.histIdx];
      } else {
        t.histIdx = -1;
        cmdInput.value = "";
      }
      e.preventDefault();
    }
  });

  newTab(welcomeText);
}

createMultiTabTerminal({
  label: "Obsidian Terminal",
  cls: "obs-term",
  restricted: true,
  defaultCwd: VAULT_ROOT,
  welcomeText: `vault: ${shortCwd(VAULT_ROOT)} (${initialSummary.noteCount} notes · ${initialSummary.openTasksCount} open tasks)`,
  placeholder: "Run any shell command inside your vault (e.g. git status, ls, rg)...",
  quickCmds: [
    ["sync & push", "bash .obsidian/scripts/sync-vault.sh"],
    ["git status", "git status -s"],
    ["git log", "git log -n 5 --oneline"],
    ["vault", `cd ${JSON.stringify(VAULT_ROOT)}`],
    ["clear", "clear"],
  ],
  helpPath: "Engineering & Study/Cheat Sheets/Obsidian Terminal Cheat Sheet.md",
});

createMultiTabTerminal({
  label: "Diagnostics Terminal",
  cls: "sys-term",
  defaultCwd: HOME_DIR,
  welcomeText: "Diagnostics Terminal ready (~). Inspect disk, memory, uptime & sockets.",
  placeholder: "Run any non-privileged diagnostic command (e.g. df -h, free -h, ps aux)...",
  quickCmds: [
    ["sys info", "uname -srm && uptime -p"],
    ["disk", "df -h /"],
    ["memory", "free -h"],
    ["ports", "ss -tuln | head -n 12"],
    ["clear", "clear"],
  ],
  helpPath: "Engineering & Study/Cheat Sheets/Linux & System Management Cheat Sheet.md",
});

// === 9. Intercept Dataview Auto-Refresh & Sync In-Place (Zero Reload / Zero Wipe) ===
let refreshInFlight = false;
let refreshQueued = false;

async function softRefresh() {
  if (refreshInFlight) {
    refreshQueued = true;
    return;
  }
  refreshInFlight = true;
  try {
    const scroller = getScroller();
    const prevTop = scroller ? scroller.scrollTop : null;
    await Promise.all([renderTaskWindow(), renderQuickNotes()]);
    renderContinueReading();
    updateMetricsAndCalendar({ scrollToToday: false });
    if (scroller && prevTop !== null) {
      scroller.scrollTop = prevTop;
    }
  } finally {
    refreshInFlight = false;
    if (refreshQueued) {
      refreshQueued = false;
      void softRefresh();
    }
  }
}

if (comp && typeof comp.render === "function") {
  const origRender = comp.render.bind(comp);
  comp.render = async () => {
    if (!root.isConnected || !root.contains(shell)) {
      return origRender();
    }
    await softRefresh();
  };
}

if (comp && typeof comp.registerEvent === "function") {
  const watchedPaths = new Set(["Inbox/Tasks.md", "Inbox/Quick Notes.md"]);
  let inboxSyncTimer = null;

  const scheduleInboxSync = (filePath) => {
    const isLibrary = filePath && (filePath.startsWith("Library/") || filePath.toLowerCase().endsWith(".pdf"));
    if (!watchedPaths.has(filePath) && !isLibrary) return;
    window.clearTimeout(inboxSyncTimer);
    inboxSyncTimer = window.setTimeout(() => {
      void softRefresh();
    }, 120);
  };

  comp.registerEvent(app.vault.on("modify", (file) => file && scheduleInboxSync(file.path)));
  comp.registerEvent(app.vault.on("create", (file) => file && scheduleInboxSync(file.path)));
  comp.registerEvent(app.vault.on("delete", (file) => file && scheduleInboxSync(file.path)));
  comp.registerEvent(app.vault.on("rename", (file, oldPath) => {
    if (file) scheduleInboxSync(file.path);
    if (oldPath) scheduleInboxSync(oldPath);
  }));
  comp.register(() => window.clearTimeout(inboxSyncTimer));
}
