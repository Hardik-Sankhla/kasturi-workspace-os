---
cssclasses: [kasturi-grid]
tags: [cheat-sheet, mermaid]
---

# Mermaid Architecture Patterns

```mermaid
flowchart LR
  Client["Client / UI"] --> Gateway["API Gateway"]
  Gateway --> Worker["Async Worker"]
  Worker --> Store["Storage Engine"]
```
