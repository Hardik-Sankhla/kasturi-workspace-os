// Kasturi Shareable Card & GitHub Profile README Studio (Clean-room MIT)
// Loaded dynamically by Dashboard, Library Dashboard, and Kanban Dashboard.
const plugin = app?.plugins?.plugins?.["kasturi-pdf-studio"] || null;

const SHARE_THEMES = {
  kasturiDark: {
    id: "kasturiDark",
    label: "Kasturi Night",
    bg1: "#161417",
    bg2: "#221b22",
    cardBg: "rgba(255,255,255,0.045)",
    border: "rgba(245,224,220,0.28)",
    text: "#ede7e4",
    muted: "#a69b9f",
    accent: "#f5e0dc",
    secondary: "#e8b878",
    pillBg: "rgba(245,224,220,0.14)",
    badgeBg: "rgba(232,184,120,0.16)",
  },
  alabasterLight: {
    id: "alabasterLight",
    label: "Alabaster Paper",
    bg1: "#f2efe9",
    bg2: "#e8e2d7",
    cardBg: "rgba(255,255,255,0.74)",
    border: "rgba(180,80,106,0.28)",
    text: "#3d3a36",
    muted: "#6c6f85",
    accent: "#b4506a",
    secondary: "#df8e1d",
    pillBg: "rgba(180,80,106,0.12)",
    badgeBg: "rgba(223,142,29,0.16)",
  },
  midnightOled: {
    id: "midnightOled",
    label: "Midnight OLED",
    bg1: "#09080b",
    bg2: "#141118",
    cardBg: "rgba(255,255,255,0.04)",
    border: "rgba(232,184,120,0.32)",
    text: "#f4efec",
    muted: "#9a8f94",
    accent: "#e8b878",
    secondary: "#f5e0dc",
    pillBg: "rgba(232,184,120,0.14)",
    badgeBg: "rgba(245,224,220,0.14)",
  },
  kyotoMint: {
    id: "kyotoMint",
    label: "Kyoto Sage",
    bg1: "#111817",
    bg2: "#182321",
    cardBg: "rgba(255,255,255,0.045)",
    border: "rgba(130,196,184,0.32)",
    text: "#eaf4f1",
    muted: "#9ab3ad",
    accent: "#82c4b8",
    secondary: "#f5e0dc",
    pillBg: "rgba(130,196,184,0.15)",
    badgeBg: "rgba(245,224,220,0.15)",
  },
};

const SHARE_RATIOS = {
  post: { id: "post", label: "Post 16:9", width: 1200, height: 675 },
  square: { id: "square", label: "Square 1:1", width: 1080, height: 1080 },
  story: { id: "story", label: "Story 9:16", width: 1080, height: 1920 },
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function collectStats(overrides = {}) {
  const libItems = plugin && typeof plugin.getLibrarySummary === "function" ? plugin.getLibrarySummary() || [] : [];
  let totalWorks = libItems.length;
  let activeReading = libItems.filter((i) => i.status === "reading").length;
  let completedBooks = libItems.filter((i) => i.status === "completed").length;
  let totalHighlights = libItems.reduce((s, i) => s + (i.annotationsCount || 0), 0);
  let totalMinutes = libItems.reduce((s, i) => s + (i.readingTimeMinutes || 0), 0);

  const obsCounts = { note: 0, claim: 0, evidence: 0, method: 0, question: 0, limitation: 0 };
  for (const it of libItems) {
    for (const [k, v] of Object.entries(it.observationsBreakdown || {})) {
      obsCounts[k] = (obsCounts[k] || 0) + (v || 0);
    }
  }
  const researchObs = obsCounts.claim + obsCounts.evidence + obsCounts.method + obsCounts.question + obsCounts.limitation;

  const tagCounts = new Map();
  for (const it of libItems) {
    for (const t of it.tags || []) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
  }
  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([t]) => `#${t}`);

  let featuredBook =
    libItems.filter((i) => i.status === "reading").sort((a, b) => (b.lastReadAt || 0) - (a.lastReadAt || 0))[0] ||
    libItems.sort((a, b) => (b.annotationsCount || 0) - (a.annotationsCount || 0))[0] ||
    null;

  let tasksDone = Number(overrides.tasksDone || 0);
  let tasksTotal = Number(overrides.tasksTotal || 0);
  let notesCount = Number(overrides.notesCount || 0);

  try {
    const pages = dv && typeof dv.pages === "function" ? dv.pages('""') : [];
    if (!notesCount) notesCount = pages.length || (app.vault.getMarkdownFiles?.().length || 0);
    if (!tasksTotal && pages.file?.tasks) {
      tasksTotal = pages.file.tasks.length;
      tasksDone = pages.file.tasks.where((t) => t.completed).length;
    }
    if (!totalWorks) {
      for (const p of pages) {
        if (!p["library-target"]) continue;
        totalWorks++;
        const st = String(p.status || "").toLowerCase();
        if (st === "reading") activeReading++;
        if (st === "completed") completedBooks++;
        totalHighlights += Number(p["highlights-count"]) || 0;
        totalMinutes += Number(p["reading-minutes"]) || 0;
        if (!featuredBook && st === "reading") {
          featuredBook = {
            title: String(p.title || p.file.name),
            author: String(p.author || ""),
            currentPage: Number(p["current-page"]) || 1,
            totalPages: Number(p["total-pages"]) || 0,
            percentComplete: parseInt(String(p.progress || "0"), 10) || 0,
            annotationsCount: Number(p["highlights-count"]) || 0,
          };
        }
      }
    }
  } catch (_) {}

  const studyHours = Math.round((totalMinutes / 60) * 10) / 10;
  const milestones = [];
  if (totalHighlights >= 1) milestones.push("First Highlight");
  if (totalHighlights >= 25) milestones.push("Deep Annotator (25+)");
  if (researchObs >= 5) milestones.push("Research Synthesizer");
  if (studyHours >= 1) milestones.push(`${studyHours}h Offline Focus`);
  if (completedBooks >= 1) milestones.push(`${completedBooks} Completed`);
  if (tasksDone >= 10) milestones.push(`${tasksDone}+ Tasks Shipped`);
  if (notesCount >= 25) milestones.push(`${notesCount} Notes Architect`);
  if (!milestones.length) milestones.push("Kasturi Reader Ready");

  return {
    totalWorks,
    activeReading,
    completedBooks,
    totalHighlights,
    researchObs,
    obsCounts,
    studyHours,
    totalMinutes: Math.round(totalMinutes),
    topTags,
    featuredBook,
    notesCount,
    tasksDone,
    tasksTotal,
    milestones: milestones.slice(0, 5),
    date: todayIso(),
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawKasturiBlossom(ctx, cx, cy, scale, rot, fill) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.fillStyle = fill;
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.bezierCurveTo(-9, -15, -15, -28, -8, -36);
    ctx.bezierCurveTo(-3, -39, -1, -33, 0, -30);
    ctx.bezierCurveTo(1, -33, 3, -39, 8, -36);
    ctx.bezierCurveTo(15, -28, 9, -15, 0, -4);
    ctx.fill();
  }
  ctx.restore();
}

function renderCardCanvas(canvas, stats, options) {
  const theme = SHARE_THEMES[options.themeId] || SHARE_THEMES.kasturiDark;
  const ratio = SHARE_RATIOS[options.ratioId] || SHARE_RATIOS.post;
  const mode = options.mode || "reading";
  const handle = String(options.handle || "@kasturi.reader").trim();

  canvas.width = ratio.width;
  canvas.height = ratio.height;
  const ctx = canvas.getContext("2d");
  const W = ratio.width;
  const H = ratio.height;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, theme.bg1);
  grad.addColorStop(1, theme.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.85, H * 0.14, 10, W * 0.85, H * 0.14, W * 0.45);
  glow.addColorStop(0, theme.pillBg);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  drawKasturiBlossom(ctx, W - 95, 92, 1.35, 0.25, theme.pillBg);
  drawKasturiBlossom(ctx, 110, H - 90, 1.05, -0.4, theme.badgeBg);

  const pad = Math.round(W * 0.055);
  const innerW = W - pad * 2;
  const isTall = ratio.id !== "post";

  ctx.font = "700 22px ui-monospace, SFMono-Regular, Menlo, monospace";
  const modeBadge =
    mode === "workspace"
      ? "KASTURI WORKSPACE OS · BUILD WRAPPED"
      : mode === "dual"
        ? "KASTURI OS · READING × BUILD WRAPPED"
        : "KASTURI LIBRARY · READING WRAPPED";
  drawRoundedRect(ctx, pad, pad, Math.min(innerW * 0.72, modeBadge.length * 14.5 + 34), 42, 21);
  ctx.fillStyle = theme.pillBg;
  ctx.fill();
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = theme.accent;
  ctx.fillText(modeBadge, pad + 18, pad + 28);

  ctx.textAlign = "right";
  ctx.fillStyle = theme.muted;
  ctx.font = "600 22px ui-monospace, monospace";
  ctx.fillText(stats.date, W - pad, pad + 28);
  ctx.textAlign = "left";

  const heroY = pad + 106;
  ctx.fillStyle = theme.text;
  ctx.font = `800 ${isTall ? 56 : 48}px Inter, -apple-system, sans-serif`;
  const headline =
    mode === "workspace"
      ? "Shipping Deep Work Offline"
      : mode === "dual"
        ? "Read Deep. Build Fast."
        : "Offline Reading & Research Log";
  ctx.fillText(headline, pad, heroY);

  ctx.fillStyle = theme.muted;
  ctx.font = "500 25px Inter, -apple-system, sans-serif";
  ctx.fillText(`${handle} · Obsidian + Kasturi Theme`, pad, heroY + 40);

  const kpiTop = heroY + 76;
  const kpiCols = isTall ? 2 : 4;
  const gap = 18;
  const cardW = (innerW - gap * (kpiCols - 1)) / kpiCols;
  const cardH = isTall ? 156 : 148;

  const kpis =
    mode === "workspace"
      ? [
          { label: "TASKS SHIPPED", val: String(stats.tasksDone), sub: `of ${stats.tasksTotal} tracked` },
          { label: "NOTES INDEXED", val: String(stats.notesCount), sub: "Local-first vault" },
          { label: "STUDY HOURS", val: `${stats.studyHours}h`, sub: `${stats.activeReading} active works` },
          { label: "OBSERVATIONS", val: String(stats.totalHighlights), sub: `${stats.researchObs} structured` },
        ]
      : mode === "dual"
        ? [
            { label: "HIGHLIGHTS", val: String(stats.totalHighlights), sub: `${stats.researchObs} claims/evidence` },
            { label: "STUDY TIME", val: `${stats.studyHours}h`, sub: `${stats.completedBooks} completed` },
            { label: "TASKS SHIPPED", val: String(stats.tasksDone), sub: `of ${stats.tasksTotal} total` },
            { label: "VAULT GRAPH", val: String(stats.notesCount), sub: "Obsidian notes" },
          ]
        : [
            { label: "LIBRARY WORKS", val: String(stats.totalWorks), sub: `${stats.activeReading} reading now` },
            { label: "HIGHLIGHTS", val: String(stats.totalHighlights), sub: `${stats.researchObs} research obs` },
            { label: "STUDY TIME", val: `${stats.studyHours}h`, sub: `${stats.totalMinutes} mins offline` },
            { label: "COMPLETED", val: String(stats.completedBooks), sub: stats.topTags[0] || "#research" },
          ];

  kpis.forEach((k, i) => {
    const col = i % kpiCols;
    const row = Math.floor(i / kpiCols);
    const x = pad + col * (cardW + gap);
    const y = kpiTop + row * (cardH + gap);

    drawRoundedRect(ctx, x, y, cardW, cardH, 16);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = theme.muted;
    ctx.font = "700 16px ui-monospace, monospace";
    ctx.fillText(k.label, x + 22, y + 36);

    ctx.fillStyle = i === 0 ? theme.accent : theme.text;
    ctx.font = "800 44px ui-monospace, monospace";
    ctx.fillText(k.val, x + 22, y + 92);

    ctx.fillStyle = theme.secondary;
    ctx.font = "600 17px Inter, sans-serif";
    ctx.fillText(k.sub, x + 22, y + 126);
  });

  const kpiRows = Math.ceil(kpis.length / kpiCols);
  const featureTop = kpiTop + kpiRows * (cardH + gap) + 12;
  const featureH = 148;
  drawRoundedRect(ctx, pad, featureTop, innerW, featureH, 18);
  ctx.fillStyle = theme.cardBg;
  ctx.fill();
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawRoundedRect(ctx, pad + 20, featureTop + 22, 8, featureH - 44, 4);
  ctx.fillStyle = theme.accent;
  ctx.fill();

  const fb = stats.featuredBook;
  const featureTitle = fb
    ? fb.title
    : mode === "workspace"
      ? "Kasturi Workspace OS · Zero-Telemetry Deep Work"
      : "Kasturi Personal Library · Ready for Your First Book";
  const featureSub = fb
    ? `${fb.author || "Offline Library"} · Page ${fb.currentPage}/${fb.totalPages || "?"} · ${fb.annotationsCount} highlights`
    : `${stats.notesCount} vault notes · ${stats.tasksDone} completed tasks`;
  const featurePct = fb ? fb.percentComplete || 0 : stats.tasksTotal ? Math.round((stats.tasksDone / stats.tasksTotal) * 100) : 100;

  ctx.fillStyle = theme.muted;
  ctx.font = "700 15px ui-monospace, monospace";
  ctx.fillText("CURRENT SPOTLIGHT", pad + 44, featureTop + 34);

  ctx.fillStyle = theme.text;
  ctx.font = "700 28px Inter, sans-serif";
  ctx.fillText(featureTitle.slice(0, isTall ? 38 : 58), pad + 44, featureTop + 72);

  ctx.fillStyle = theme.muted;
  ctx.font = "500 19px Inter, sans-serif";
  ctx.fillText(featureSub.slice(0, 74), pad + 44, featureTop + 102);

  const barX = pad + 44;
  const barY = featureTop + 118;
  const barW = innerW - 140;
  drawRoundedRect(ctx, barX, barY, barW, 10, 5);
  ctx.fillStyle = "rgba(128,128,128,0.25)";
  ctx.fill();
  const fillW = Math.max(12, Math.round((barW * Math.min(100, Math.max(0, featurePct))) / 100));
  const barGrad = ctx.createLinearGradient(barX, barY, barX + fillW, barY);
  barGrad.addColorStop(0, theme.accent);
  barGrad.addColorStop(1, theme.secondary);
  drawRoundedRect(ctx, barX, barY, fillW, 10, 5);
  ctx.fillStyle = barGrad;
  ctx.fill();

  ctx.fillStyle = theme.accent;
  ctx.font = "700 19px ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.fillText(`${featurePct}%`, W - pad - 22, barY + 10);
  ctx.textAlign = "left";

  let msX = pad;
  const msY = featureTop + featureH + 28;
  if (msY + 60 < H - 40) {
    ctx.font = "700 17px ui-monospace, monospace";
    for (const ms of stats.milestones) {
      const tw = ms.length * 10.5 + 28;
      if (msX + tw > W - pad) break;
      drawRoundedRect(ctx, msX, msY, tw, 36, 18);
      ctx.fillStyle = theme.badgeBg;
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = theme.secondary;
      ctx.fillText(`★ ${ms}`, msX + 14, msY + 23);
      msX += tw + 10;
    }
  }

  ctx.fillStyle = theme.muted;
  ctx.font = "600 18px ui-monospace, monospace";
  ctx.fillText("github.com/Hardik-Sankhla/obsidian-kasturi", pad, H - pad + 10);
  ctx.textAlign = "right";
  ctx.fillStyle = theme.accent;
  ctx.fillText("Kasturi OS", W - pad, H - pad + 10);
  ctx.textAlign = "left";
}

function buildSvgMarkup(stats, opts) {
  const theme = SHARE_THEMES[opts.themeId] || SHARE_THEMES.kasturiDark;
  const mode = opts.mode || "dual";
  const handle = escapeXml(opts.handle || "@kasturi.reader");
  const fb = stats.featuredBook;
  const spotlight = escapeXml((fb ? `${fb.title} (${fb.percentComplete || 0}%)` : "Local-First Research & Build OS").slice(0, 52));
  const msText = escapeXml(stats.milestones.slice(0, 3).join(" · "));

  const colA = mode === "workspace" ? String(stats.tasksDone) : String(stats.totalHighlights);
  const lblA = mode === "workspace" ? "TASKS SHIPPED" : "HIGHLIGHTS";
  const colB = mode === "workspace" ? String(stats.notesCount) : `${stats.studyHours}h`;
  const lblB = mode === "workspace" ? "VAULT NOTES" : "STUDY TIME";
  const colC = String(stats.researchObs);
  const lblC = "OBSERVATIONS";
  const colD = mode === "reading" ? String(stats.completedBooks) : String(stats.totalWorks);
  const lblD = mode === "reading" ? "COMPLETED" : "LIBRARY WORKS";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="230" viewBox="0 0 680 230" role="img" aria-label="Kasturi Workspace &amp; Reading Stats">
  <defs>
    <linearGradient id="kbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${theme.bg1}" />
      <stop offset="100%" stop-color="${theme.bg2}" />
    </linearGradient>
    <linearGradient id="kbar" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${theme.accent}" />
      <stop offset="100%" stop-color="${theme.secondary}" />
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="678" height="228" rx="14" fill="url(#kbg)" stroke="${theme.accent}" stroke-opacity="0.35" stroke-width="1.5"/>
  <text x="26" y="38" fill="${theme.accent}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="13" font-weight="700" letter-spacing="1.2">KASTURI WORKSPACE &amp; READING OS</text>
  <text x="654" y="38" text-anchor="end" fill="${theme.muted}" font-family="ui-monospace,monospace" font-size="12">${handle} · ${escapeXml(stats.date)}</text>
  <rect x="26" y="54" width="148" height="72" rx="10" fill="${theme.accent}" fill-opacity="0.06" stroke="${theme.accent}" stroke-opacity="0.22"/>
  <rect x="186" y="54" width="148" height="72" rx="10" fill="${theme.accent}" fill-opacity="0.06" stroke="${theme.accent}" stroke-opacity="0.22"/>
  <rect x="346" y="54" width="148" height="72" rx="10" fill="${theme.accent}" fill-opacity="0.06" stroke="${theme.accent}" stroke-opacity="0.22"/>
  <rect x="506" y="54" width="148" height="72" rx="10" fill="${theme.accent}" fill-opacity="0.06" stroke="${theme.accent}" stroke-opacity="0.22"/>
  <text x="40" y="76" fill="${theme.muted}" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700">${lblA}</text>
  <text x="40" y="110" fill="${theme.accent}" font-family="ui-monospace,monospace" font-size="26" font-weight="800">${colA}</text>
  <text x="200" y="76" fill="${theme.muted}" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700">${lblB}</text>
  <text x="200" y="110" fill="${theme.text}" font-family="ui-monospace,monospace" font-size="26" font-weight="800">${colB}</text>
  <text x="360" y="76" fill="${theme.muted}" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700">${lblC}</text>
  <text x="360" y="110" fill="${theme.secondary}" font-family="ui-monospace,monospace" font-size="26" font-weight="800">${colC}</text>
  <text x="520" y="76" fill="${theme.muted}" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700">${lblD}</text>
  <text x="520" y="110" fill="${theme.text}" font-family="ui-monospace,monospace" font-size="26" font-weight="800">${colD}</text>
  <rect x="26" y="140" width="628" height="44" rx="10" fill="${theme.accent}" fill-opacity="0.05" stroke="${theme.accent}" stroke-opacity="0.18"/>
  <rect x="36" y="149" width="4" height="26" rx="2" fill="url(#kbar)"/>
  <text x="50" y="166" fill="${theme.text}" font-family="Inter,-apple-system,sans-serif" font-size="13" font-weight="600">${spotlight}</text>
  <text x="26" y="208" fill="${theme.secondary}" font-family="ui-monospace,monospace" font-size="11.5" font-weight="600">Milestones: ${msText}</text>
  <text x="654" y="208" text-anchor="end" fill="${theme.muted}" font-family="ui-monospace,monospace" font-size="11">Obsidian · Kasturi 🌸</text>
</svg>`;
}

function buildGithubMarkdown(stats) {
  const badges = [
    `![Kasturi OS](https://img.shields.io/badge/Kasturi_OS-Obsidian-f5e0dc?style=for-the-badge&logo=obsidian&logoColor=161417&labelColor=161417)`,
    `![Highlights](https://img.shields.io/badge/Highlights-${stats.totalHighlights}-e8b878?style=for-the-badge&labelColor=161417)`,
    `![Tasks](https://img.shields.io/badge/Tasks_Shipped-${stats.tasksDone}-82c4b8?style=for-the-badge&labelColor=161417)`,
  ].join(" ");
  return [
    "### Reading & Workspace OS Stats (Powered by [Kasturi](https://github.com/Hardik-Sankhla/obsidian-kasturi))",
    "",
    badges,
    "",
    `<p align="left">`,
    `  <picture>`,
    `    <source media="(prefers-color-scheme: dark)" srcset="./assets/kasturi-stats.svg" />`,
    `    <img alt="Kasturi Reading & Workspace Stats" src="./assets/kasturi-stats-light.svg" width="680" />`,
    `  </picture>`,
    `</p>`,
    "",
    `| Metric | Value |`,
    `| :--- | :--- |`,
    `| Library Works | ${stats.totalWorks} (${stats.activeReading} active, ${stats.completedBooks} completed) |`,
    `| Highlights & Observations | ${stats.totalHighlights} (${stats.researchObs} claims/evidence/methods) |`,
    `| Offline Study Time | ${stats.studyHours}h (${stats.totalMinutes}m) |`,
    `| Tasks Shipped / Notes | ${stats.tasksDone} done · ${stats.notesCount} notes |`,
    `| Unlocked Milestones | ${stats.milestones.join(", ")} |`,
    "",
  ].join("\n");
}

async function ensureFolderPath(filePath) {
  const parts = String(filePath).split("/").slice(0, -1);
  let cur = "";
  for (const part of parts) {
    if (!part) continue;
    cur = cur ? `${cur}/${part}` : part;
    if (!app.vault.getAbstractFileByPath(cur)) {
      try { await app.vault.createFolder(cur); } catch (_) {}
    }
  }
}

function openStudioModal(opts = {}) {
  const stats = collectStats(opts);
  let mode = opts.mode || "reading";
  let themeId = opts.themeId || "kasturiDark";
  let ratioId = opts.ratioId || "post";
  let storedHandle = "";
  try { storedHandle = (typeof localStorage !== "undefined" && localStorage.getItem("kasturi-share-handle")) || ""; } catch (_) {}
  let handle = opts.handle || storedHandle || "@kasturi.reader";

  document.querySelectorAll(".ksh-overlay").forEach((n) => n.remove());
  const overlay = document.createElement("div");
  overlay.className = "ksh-overlay";

  const modal = document.createElement("div");
  modal.className = "ksh-modal";
  overlay.appendChild(modal);

  const head = document.createElement("div");
  head.className = "ksh-head";
  const hCopy = document.createElement("div");
  const hTitle = document.createElement("h2");
  hTitle.textContent = "Kasturi Shareable & GitHub Profile Studio";
  const hSub = document.createElement("div");
  hSub.className = "ksh-sub";
  hSub.textContent = "Export crisp PNG social flex cards (16:9, 1:1, 9:16) or Dark/Light SVGs + Markdown for your GitHub profile README.md.";
  hCopy.appendChild(hTitle);
  hCopy.appendChild(hSub);

  const headActs = document.createElement("div");
  headActs.className = "ksh-actions";
  const wideBtn = document.createElement("button");
  wideBtn.className = "lin-btn lib-mini-btn";
  wideBtn.textContent = "Wide";
  wideBtn.addEventListener("click", () => {
    const isW = modal.classList.toggle("is-wide");
    wideBtn.textContent = isW ? "Dock" : "Wide";
  });
  const closeBtn = document.createElement("button");
  closeBtn.className = "lin-btn lib-mini-btn ksh-close";
  closeBtn.textContent = "Close";
  closeBtn.addEventListener("click", () => overlay.remove());
  headActs.appendChild(wideBtn);
  headActs.appendChild(closeBtn);
  head.appendChild(hCopy);
  head.appendChild(headActs);
  modal.appendChild(head);

  const controls = document.createElement("div");
  controls.className = "ksh-controls";

  const modeSel = document.createElement("select");
  modeSel.className = "lib-sort-select";
  for (const [k, lbl] of [["reading", "Reading Wrapped"], ["workspace", "Workspace & Code Flex"], ["dual", "Dual Reading × Build"]]) {
    const o = document.createElement("option");
    o.value = k;
    o.textContent = lbl;
    if (k === mode) o.selected = true;
    modeSel.appendChild(o);
  }

  const themeSel = document.createElement("select");
  themeSel.className = "lib-sort-select";
  for (const t of Object.values(SHARE_THEMES)) {
    const o = document.createElement("option");
    o.value = t.id;
    o.textContent = t.label;
    if (t.id === themeId) o.selected = true;
    themeSel.appendChild(o);
  }

  const ratioSel = document.createElement("select");
  ratioSel.className = "lib-sort-select";
  for (const r of Object.values(SHARE_RATIOS)) {
    const o = document.createElement("option");
    o.value = r.id;
    o.textContent = r.label;
    if (r.id === ratioId) o.selected = true;
    ratioSel.appendChild(o);
  }

  const handleIn = document.createElement("input");
  handleIn.type = "text";
  handleIn.className = "lib-input";
  handleIn.value = handle;
  handleIn.placeholder = "@handle";

  controls.appendChild(modeSel);
  controls.appendChild(themeSel);
  controls.appendChild(ratioSel);
  controls.appendChild(handleIn);
  modal.appendChild(controls);

  const tabs = document.createElement("div");
  tabs.className = "ksh-tabs";
  const cardTab = document.createElement("button");
  cardTab.className = "lin-btn primary";
  cardTab.textContent = "Social PNG Card";
  const ghTab = document.createElement("button");
  ghTab.className = "lin-btn";
  ghTab.textContent = "GitHub profile README.md";
  tabs.appendChild(cardTab);
  tabs.appendChild(ghTab);
  modal.appendChild(tabs);

  const cardPane = document.createElement("div");
  cardPane.className = "ksh-pane";
  const canvas = document.createElement("canvas");
  canvas.className = "ksh-canvas";
  const cardBtns = document.createElement("div");
  cardBtns.className = "ksh-actions";
  const savePngBtn = document.createElement("button");
  savePngBtn.className = "lin-btn primary";
  savePngBtn.textContent = "Save PNG & Download";
  const copyPngBtn = document.createElement("button");
  copyPngBtn.className = "lin-btn";
  copyPngBtn.textContent = "Copy PNG Image";
  const copyCapBtn = document.createElement("button");
  copyCapBtn.className = "lin-btn";
  copyCapBtn.textContent = "Copy Social Caption";
  cardBtns.appendChild(savePngBtn);
  cardBtns.appendChild(copyPngBtn);
  cardBtns.appendChild(copyCapBtn);
  cardPane.appendChild(canvas);
  cardPane.appendChild(cardBtns);
  modal.appendChild(cardPane);

  const ghPane = document.createElement("div");
  ghPane.className = "ksh-pane";
  ghPane.style.display = "none";
  const svgPreview = document.createElement("img");
  svgPreview.className = "ksh-svg-preview";
  svgPreview.alt = "GitHub Profile Stats Card SVG";
  const ghText = document.createElement("textarea");
  ghText.className = "ksh-code";
  ghText.rows = 8;
  const ghBtns = document.createElement("div");
  ghBtns.className = "ksh-actions";
  const saveSvgBtn = document.createElement("button");
  saveSvgBtn.className = "lin-btn primary";
  saveSvgBtn.textContent = "Save Dark + Light SVGs to Vault";
  const copyGhBtn = document.createElement("button");
  copyGhBtn.className = "lin-btn";
  copyGhBtn.textContent = "Copy GitHub README Snippet";
  const copySvgBtn = document.createElement("button");
  copySvgBtn.className = "lin-btn";
  copySvgBtn.textContent = "Copy Raw SVG";
  ghBtns.appendChild(saveSvgBtn);
  ghBtns.appendChild(copyGhBtn);
  ghBtns.appendChild(copySvgBtn);
  ghPane.appendChild(svgPreview);
  ghPane.appendChild(ghText);
  ghPane.appendChild(ghBtns);
  modal.appendChild(ghPane);

  const redraw = () => {
    renderCardCanvas(canvas, stats, { themeId, ratioId, mode, handle });
    const svg = buildSvgMarkup(stats, { themeId, mode, handle });
    svgPreview.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    ghText.value = buildGithubMarkdown(stats);
  };

  cardTab.addEventListener("click", () => {
    cardPane.style.display = "flex";
    ghPane.style.display = "none";
    cardTab.classList.add("primary");
    ghTab.classList.remove("primary");
  });
  ghTab.addEventListener("click", () => {
    cardPane.style.display = "none";
    ghPane.style.display = "flex";
    cardTab.classList.remove("primary");
    ghTab.classList.add("primary");
  });

  modeSel.addEventListener("change", () => { mode = modeSel.value; redraw(); });
  themeSel.addEventListener("change", () => { themeId = themeSel.value; redraw(); });
  ratioSel.addEventListener("change", () => { ratioId = ratioSel.value; redraw(); });
  handleIn.addEventListener("input", () => {
    handle = handleIn.value;
    try { localStorage.setItem("kasturi-share-handle", handle); } catch (_) {}
    redraw();
  });

  savePngBtn.addEventListener("click", () => {
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const folder = (plugin && plugin.settings?.shareablesFolder) || "Attachments/Shareables";
      const filePath = `${folder}/kasturi-${mode}-${stats.date}.png`;
      if (app.vault.createBinary) {
        await ensureFolderPath(filePath);
        const buf = await blob.arrayBuffer();
        const ex = app.vault.getAbstractFileByPath(filePath);
        if (ex && app.vault.modifyBinary) await app.vault.modifyBinary(ex, buf);
        else await app.vault.createBinary(filePath, buf);
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kasturi-${mode}-${stats.date}.png`;
      a.click();
      URL.revokeObjectURL(url);
      new Notice(`Saved PNG to ${filePath}`);
    }, "image/png");
  });

  copyPngBtn.addEventListener("click", () => {
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        if (typeof ClipboardItem !== "undefined" && navigator.clipboard && navigator.clipboard.write) {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          new Notice("Copied PNG image to clipboard");
          return;
        }
      } catch (_) {}
      new Notice("Use Save PNG & Download in this environment");
    }, "image/png");
  });

  copyCapBtn.addEventListener("click", async () => {
    const fb = stats.featuredBook ? `Currently reading "${stats.featuredBook.title}" (${stats.featuredBook.percentComplete || 0}%). ` : "";
    const txt = `${fb}${stats.totalHighlights} highlights, ${stats.studyHours}h deep study & ${stats.tasksDone} tasks shipped in Obsidian + Kasturi 🌸 #obsidian #kasturi #pkm`;
    try { await navigator.clipboard.writeText(txt); } catch (_) {}
    new Notice("Copied social caption");
  });

  saveSvgBtn.addEventListener("click", async () => {
    const folder = (plugin && plugin.settings?.shareablesFolder) || "Attachments/Shareables";
    const darkSvg = buildSvgMarkup(stats, { themeId: "kasturiDark", mode, handle });
    const lightSvg = buildSvgMarkup(stats, { themeId: "alabasterLight", mode, handle });
    await ensureFolderPath(`${folder}/kasturi-stats.svg`);
    for (const [fn, content] of [["kasturi-stats.svg", darkSvg], ["kasturi-stats-light.svg", lightSvg]]) {
      const p = `${folder}/${fn}`;
      const ex = app.vault.getAbstractFileByPath(p);
      if (ex) await app.vault.modify(ex, content);
      else await app.vault.create(p, content);
    }
    new Notice(`Saved Dark & Light SVGs to ${folder}/`);
  });

  copyGhBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(ghText.value); } catch (_) {}
    new Notice("Copied GitHub profile README.md snippet");
  });

  copySvgBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(buildSvgMarkup(stats, { themeId, mode, handle })); } catch (_) {}
    new Notice("Copied raw SVG");
  });

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  document.body.appendChild(overlay);
  redraw();
}

return openStudioModal;
