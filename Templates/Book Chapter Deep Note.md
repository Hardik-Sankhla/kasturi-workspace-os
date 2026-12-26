---
title: {{title}}
date: {{date}}
domain: "ML Systems"
status: active
tags: [chapter, study]
---

# {{title}}

> [!abstract] Chapter Core Idea
> Summarize the chapter's main architectural principle in 2 sentences.

## Key Concepts & Flashcards

<details>
  <summary>Self-Test 1 — What is the primary bottleneck?</summary>
  <p>Explain memory bandwidth vs compute saturation here.</p>
</details>

<details>
  <summary>Self-Test 2 — How does this scale across nodes?</summary>
  <p>Describe collective communication overhead (AllReduce / AllGather).</p>
</details>

## Equations & Laws
$$
T_{\text{step}} = T_{\text{compute}} + T_{\text{comm}} - T_{\text{overlap}}
$$

## Related Notes
```dataview
LIST
FROM ""
WHERE any(file.tags, (t) => contains(this.file.tags, t)) AND file.name != this.file.name
LIMIT 5
```
