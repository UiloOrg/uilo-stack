# 初始化引导（BOOTSTRAP）

新克隆根仓后，在仓库根目录执行：

```bash
pnpm install
pnpm subrepo:sync
pnpm exec uilo-agents-md build
```

`pnpm subrepo:sync` 由根仓保留的初始化脚本执行，递归同步根仓规则与代码子仓，并排除代码子仓内规则路径。

完成后建议开启新会话，使新生成的 `AGENTS.md` 生效，再开始工作。

`uilo-agents-md build` 会对 Git 跟踪的最小引导 `AGENTS.md` 自动设置 `skip-worktree`（状态记录在 Git index，后续构建不重复设置），从而生成本地完整规则且不污染工作区。需要在仓库 `uilo.config.*` 的 `rules.minimalBootstrap` 设为 `false` 可关闭自动设置、清除已有标记并同步关闭最小引导提交保护；修改最小引导模板前先执行 `git update-index --no-skip-worktree AGENTS.md`。
