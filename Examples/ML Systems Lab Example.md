---
cssclasses: [kasturi-ruled]
tags: [kasturi, ml-systems, lab]
---

# ML Systems Lab Example

> [!info] Ruled Notebook Mode
> This example demonstrates `cssclasses: [kasturi-ruled]` for structured textbook and paper notes.

---

## Key Takeaways

1. **Compute vs. Heuristics**: General methods that scale with compute consistently outperform hand-tuned heuristics.
2. **Latency Budgets**: Profile memory bandwidth and KV-cache footprint before optimizing arithmetic intensity.

```python
def throughput(tokens: int, elapsed_s: float) -> float:
    return tokens / max(elapsed_s, 1e-6)
```
