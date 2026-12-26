---
title: {{title}}
created: {{date}}
domain: "Engineering & Study"
status: active
tags: [roadmap, study]
---

# {{title}}

```dataviewjs
const tasks = dv.current().file.tasks;
const done = tasks.where(t => t.completed).length;
const total = tasks.length;
const pct = total ? Math.round((done / total) * 100) : 0;
dv.paragraph(`**Completion:** ${done} / ${total} (${pct}%)`);
```

## Timeline
```mermaid
gantt
  title Learning Roadmap
  dateFormat  YYYY-MM-DD
  section Foundations
  Core Concepts      :a1, {{date}}, 7d
  section Implementation
  Hands-on Build     :a2, after a1, 10d
  section Review
  Benchmarks & Notes :a3, after a2, 5d
```

## Milestones
- [ ] Phase 1 — Read & summarize core chapters
- [ ] Phase 2 — Implement from scratch
- [ ] Phase 3 — Profile & benchmark
