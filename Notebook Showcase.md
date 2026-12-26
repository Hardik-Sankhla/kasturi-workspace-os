---
title: Notebook Showcase
domain: "Engineering & Study"
status: active
tags: [showcase, template, creative]
---

# Gradient H1 — System Architecture & Visual Showcase

> [!info] Purpose of This Example Notebook
> This note demonstrates **every visual, interactive, and creative component** configured in your vault so you can preview them all in one place (Reading View, Live Preview, and `Ctrl+P` → **Mind Map**).

---

## Multi-Column Bento Cards

> [!multi-column]
>
> >> [!tip] Left Column — Design Principles
> >> - Use ==highlighted terms== for key takeaways
> >> - Use `inline code` for identifiers and flags
> >> - Use <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>T</kbd> to insert templates
> >> - Link notes with [[Dashboard]] and [[Kanban Dashboard]]
>
> >> [!example] Right Column — Foldable & Semantic Callouts
> >> > [!warning]- Click to Expand Bottleneck Note
> >> > Memory bandwidth limits throughput before peak FLOPs on small-batch inference.
> >>
> >> > [!danger] Critical Constraint
> >> > Never exceed the device's SRAM budget on edge deployments.

---

## Blockquote Alignment Test

> **Source:** *Introduction to Machine Learning Systems* — 21 chapters, 6 parts across single-machine, scaling, agentic, and physical AI.
> **Tracker:** [[ML Systems/ML Systems Master Index|ML Systems Master Index]] and [[ML Systems/Documentation/Systems Study Guide|Systems Study Guide]] — testing multi-line wrapping alignment against the vertical border.

---

## Custom Checkboxes & Timeline Steps

### Kasturi 🌸 Custom Checkboxes
- [ ] Open task (`[ ]`)
- [x] Completed task (`[x]`)
- [!] High-priority / important (`[!]`)
- [?] Question / needs research (`[?]`)
- [>] Deferred / scheduled (`[>]`)
- [*] Key insight / starred (`[*]`)
- [i] Reference info (`[i]`)
- [-] Cancelled (`[-]`)

### Step-by-Step Timeline List
1. Define system constraints (latency, memory, power)[^1]
2. Profile baseline execution on target hardware
3. Apply quantization or kernel fusion
4. Verify accuracy and throughput regression

---

## Code Blocks & Tables

```python
def arithmetic_intensity(flops: float, bytes_moved: float) -> float:
    """Compute FLOPs-per-byte for roofline analysis."""
    return flops / bytes_moved
```

```rust
pub fn clamp_budget(used: usize, limit: usize) -> bool {
    used <= limit
}
```

| Layer | Purpose | Status | Target |
| :--- | :--- | :--- | :--- |
| `Dashboard.md` | Live ERP control center | Active | `Reading View` |
| `Kanban Dashboard.md` | Interactive 5-board master Kanban | Active | `Reading View` |
| `ml-systems-lab` | Autodiff, kernels, profiling labs | Synced | `main` |

---

## Native Mermaid Diagrams & Math

```mermaid
flowchart LR
  Notes[Markdown Notes] --> Cards[Bento Cards]
  Cards --> Mermaid[Mermaid Diagrams]
  Mermaid --> Mindmap[Interactive Mind Map]
```

```mermaid
mindmap
  root((Obsidian Showcase))
    Visuals
      Hero Banner
      Bento Cards
      Gradient Headings
    Interactive
      Custom Checkboxes
      Foldable Callouts
      Dataview Queries
    Diagrams
      Mermaid
      Mind Map View
```

$$
\text{Roofline Peak} = \min\left(\text{Peak FLOPs},\ \text{Bandwidth} \times \text{Arithmetic Intensity}\right)
$$

---

---

## Request Sequence & Sprint Gantt

```mermaid
sequenceDiagram
  participant U as User
  participant A as API Gateway
  participant W as Inference Worker
  U->>A: POST /v1/generate
  A->>W: Enqueue Request
  W-->>A: Stream Tokens
  A-->>U: SSE Response
```

```mermaid
gantt
  title Study & Build Sprint
  dateFormat  YYYY-MM-DD
  section ML Systems
  Core Modules        :active, m1, 2026-12-26, 14d
  Benchmark Suite     :m2, after m1, 10d
  section Projects
  Atlas Core          :p1, 2026-12-26, 12d
```

> [!question]- Open Design Question (Foldable)
> How does KV-cache paging affect tail latency under bursty multi-tenant traffic?

> [!todo] Next Action Items
> - [ ] Run Module 01 (`01_tensor`) bench
> - [ ] Open `ML Systems Dashboard` and review Build B01

---

---

## 3-Column Bento Grid, Progress Bars & Status Badges

> [!multi-column]
>
> >> [!info] Track A — ML Systems
> >> <span class="badge blue">ACTIVE</span>
> >>
> >> <progress value="65" max="100"></progress>
> >>
> >> Vol I & Core Labs (`65%`)
>
> >> [!tip] Track B — Rust Mastery
> >> <span class="badge green">ON TRACK</span>
> >>
> >> <progress value="80" max="100"></progress>
> >>
> >> Ownership & Async (`80%`)
>
> >> [!warning] Track C — Atlas Core
> >> <span class="badge amber">IN DESIGN</span>
> >>
> >> <progress value="45" max="100"></progress>
> >>
> >> Core & Database (`45%`)

---

---

## Pipeline Flow Steps, Terminal Window & Pros/Cons

<div class="flow-steps">
  <div class="flow-step"><div class="flow-num">Stage 01</div><div class="flow-title">Tokenize</div><div class="flow-desc">BPE encoding</div></div>
  <div class="flow-step"><div class="flow-num">Stage 02</div><div class="flow-title">Prefill</div><div class="flow-desc">Compute-bound</div></div>
  <div class="flow-step"><div class="flow-num">Stage 03</div><div class="flow-title">Decode</div><div class="flow-desc">Bandwidth-bound</div></div>
  <div class="flow-step"><div class="flow-num">Stage 04</div><div class="flow-title">Stream</div><div class="flow-desc">SSE tokens</div></div>
</div>

<div class="terminal-box">
  <div class="terminal-head"><div class="terminal-dots"><span></span><span></span><span></span></div><span>ml-systems-lab — tensor</span></div>
  <div class="terminal-body">$ cd ~/projects/ml-systems-lab
$ pytest tests/01_tensor -q
12 passed in 0.18s</div>
</div>

> [!multi-column]
>
> >> [!pros] Pros — Quantized INT4 KV Cache
> >> - 4x lower HBM footprint per token
> >> - Higher concurrent batch size
>
> >> [!cons] Cons — Quantized INT4 KV Cache
> >> - Slight perplexity degradation on long context
> >> - Extra dequantization kernel overhead

---

## Live Dataview Block (Related Notes)

```dataview
TABLE file.folder AS "Folder", status AS "Status"
FROM #showcase OR #cheat-sheet
SORT file.name ASC
```

[^1]: Footnotes automatically render inside a clean, subtle footer card at the bottom of the note.
