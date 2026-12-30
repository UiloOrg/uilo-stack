# 初始化引导（BOOTSTRAP）

新克隆根仓后，在仓库根目录执行：

```bash
pnpm install
pnpm subrepo:sync
pnpm exec uilo-agents-md build
```

`pnpm subrepo:sync` 由根仓保留的初始化脚本执行，递归同步根仓规则与代码子仓，并排除代码子仓内规则路径。

完成后建议开启新会话，使新生成的 `AGENTS.md` 生效，再开始工作。
