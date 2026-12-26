---
cssclasses: [erp-dashboard]
obsidianUIMode: preview
tags: [dashboard, home]
---

```dataviewjs
await dv.view("Templates/Scripts/dashboard");
```

### Recently Updated
```dataview
TABLE file.folder AS "Area", dateformat(file.mtime, "yyyy-MM-dd HH:mm") AS "Updated"
FROM ""
WHERE file.name != "Dashboard"
SORT file.mtime DESC
LIMIT 8
```
