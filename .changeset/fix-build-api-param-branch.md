---
'@uilo/shared': patch
---

修复 `buildApi` 在参数段同时存在叶子与子路径时丢失嵌套节点的问题，例如 `/v1/market/apps/{appId}` 与 `/v1/market/apps/{appId}/releases/latest` 并存时无法调用 `byAppId(id).releases.latest`。
