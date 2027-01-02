---
name: runbook-release-gate
description: 手册：执行发布前门禁、隔离测试与证据归档时使用（非规则）。
metadata:
  relatedRules: 'testing/pre-release'
---

# 发布前门禁操作手册

> 非规则操作手册；场景要求与红线见 `docs/agents.custom/testing/pre-release.md`。

1. 先读 `docs/agents/testing/pre-release.md` 与定制规则，确认本次版本要验证的场景。
2. 在隔离环境启动所需服务与临时 `DATA_DIR`/`userData`，不得操作正式客户端与用户数据。
3. 执行对应包/应用自身的 CI 与发布前门禁：根仓只运行 `pnpm run ci`；Launcher 用 `pnpm --filter @uilo/launcher test:e2e`（过滤用 `-- --grep <case>`），Hub Server 用 `pnpm --filter @uilo/hub-server test`，kit 用 `pnpm --filter @uilo/kit test:docs` / `test:report`；发布由各包 `release.yml` 在 `release-confirm` 环境审批后执行，Pages 由 `pages.yml` 在 `github-pages` 环境审批后执行。
4. 自动门禁未覆盖的场景按人工清单执行并留证（截图、日志、测试报告、哈希等），结论为未通过或证据缺失时不得发布。
5. 失败保留现场；全部通过后归档证据到 `docs/reports/e2e/<version>/`（或在子仓约定目录），再清理测试现场。
