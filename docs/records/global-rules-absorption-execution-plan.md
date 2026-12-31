---
name: record-global-rules-absorption-execution
description: '记录：查看吸取全局规则、知识沉淀规则与公共规则内联模型实施进度和验收状态时使用（非规则，执行前核实）。'
metadata:
  relatedRules: 'core/document-system, core/document-maintenance, core/knowledge-capture'
  updated: '2026-12-31'
  verify: 'pnpm test:rules && pnpm repo-check'
---

# 吸取全局规则与知识沉淀执行文档

完整方案见 `docs/reference/architecture/global-rules-absorption-and-knowledge-capture.md`。本文件记录任务清单、顺序与验收标准。

## 执行约束

- 不修改全局规则源 `~/.config/kilo`；不覆盖 `docs/marketing/**` 并行未提交改动。
- 不提交、不推送、不发布；公共规则父仓/主题仓正式注册与公开多语言 PR 需另行授权。
- 生成物不提交：完整 `AGENTS.md`、规则按需索引、外置索引与状态缓存。
- 所有规则/文档改动遵守当前 Agent Skills frontmatter 模型与实际构建器校验；不引入旧 `kind` 顶层模型。

## 阶段 0：方案与执行文档

- [x] 写入完整方案 `docs/reference/architecture/global-rules-absorption-and-knowledge-capture.md`
- [x] 写入执行文档 `docs/records/global-rules-absorption-execution-plan.md`
- [x] 记录当前规则模型、inline/custom 行为与验证基线

## 阶段 1：配置与构建器能力

- [x] `defaultRules` 删除独立常驻公共规则源，`公共规则` 使用 inline 选择器并自动排除，不手写 exclude
- [x] `项目定制` 保持 `custom: true`，custom target 允许带 inline 选择器的规则源，同 ID 定制自动同步 inline
- [x] custom 自身仍禁止 inline；整组 inline 源不作为 custom target
- [x] `optional` 源内联选择器未命中不报错；非 optional 源未命中报错
- [x] `always` 与 `inline` 命中冲突规则、索引自动排除测试保持不变
- [x] 默认增加 `docs/archive` 外置索引源并加入 `.gitignore`
- [x] 更新类型声明、`@uilo/config` 测试、`@uilo/cli-agents-md` 测试与根校验集成测试

## 阶段 2：知识沉淀与模型文档

- [x] 新增 `docs/agents/core/knowledge-capture.md`，完整覆盖触发、证据、准入、查重、归类、分层、落位、编写、收尾、验证、归档与升级
- [x] 更新 `docs/agents/core/task-execution.md` 合并协作执行约束
- [x] 校正 `docs/agents/core/document-system.md`、`document-maintenance.md`、`engineering/config-system.md` 及 custom 对应文档的旧 `kind`/旧 frontmatter/默认源/计数描述
- [x] 更新 `docs/agents/README.md`、`docs/agents/core/README.md`、`packages/cli/packages/config/AGENTS.project.md`

## 阶段 3：吸收全局规则

- [x] 新增 `engineering/code-comments.md`
- [x] 新增 `engineering/cli-script-execution.md`
- [x] 新增 `engineering/review-evidence.md`
- [x] 新增 `engineering/version-control-rollback.md`
- [x] 新增 `engineering/user-facing-copy-log.md`
- [x] 新增 `testing/browser-automation.md` 并去重现有测试文档中的浏览器条款
- [x] 合并全局安全/加密规则到 `security/credentials.md`、`baseline.md`、`signing.md`、`privacy.md`
- [x] 合并全局前端/UI 缺失条款到 `frontend/*`
- [x] 合并容器/反向代理与上传超时规则到 `release/ops.md`
- [x] 合并相对软链规则到 `engineering/architecture.md`
- [x] 合并全局测试纪律到 `testing/discipline.md`、`framework.md`
- [x] 合并规则治理/协作执行到 `core/*`
- [x] 同步项目根 `AGENTS.project.md`：只保留项目差异与单一事实源说明，不重复公共/全局规则正文
- [x] 同步公共/定制关键差异

## 阶段 4：构建与验证

- [x] 运行 `pnpm --filter @uilo/config test`、`pnpm --filter @uilo/config typecheck`
- [x] 运行 `pnpm --filter @uilo/cli-agents-md test`
- [x] 运行 `pnpm rules:agents` 生成根规则与索引；确认两个 core 内联规则、定制同步、自动排除、预算通过
- [x] 运行 `pnpm test:rules`
- [x] 运行 `pnpm repo-check`
- [x] 运行 `pnpm agents:minimal:check`
- [x] 隔离临时目录真实 CLI 验证：双 inline、定制同步 inline、custom 单独 inline 报错、旧规则仓缺知识沉淀、自定义无 inline 行为不变
- [x] 记录未完成的外部阻塞项（engineering 公共主题仓库注册/公开多语言配对 PR/提交发布）

## 验收记录

- 已执行：`pnpm --filter @uilo/config test`（51 passed）、`pnpm --filter @uilo/config typecheck`、`pnpm --filter @uilo/cli-agents-md test`（91 passed）、根 `uilo-agents-md build`、`pnpm test:rules`、`pnpm repo-check`（0 errors / 220 warnings）、`tests/scripts/repo-check.test.mjs`（12 passed）、`node scripts/check-minimal-agents.mjs`，以及隔离临时目录真实 CLI 验证（双 inline、定制同步 inline、自动排除、旧规则仓缺知识沉淀均通过）。
- 根 `AGENTS.md` 实测：正文 12,679 / 16,384 字节，总大小 39,312 / 49,152 字节，按需索引 72 / 80 条；`core-task-execution` 与 `core-knowledge-capture` 均已内联且不出现在按需索引。
- 默认源已改为单 `公共规则` source inline 选择器，custom target 同步 inline 并自动排除；新增 `docs/archive/index.md` 生成索引（gitignored）。
- `AGENTS.project.md` 既有重复已清理（仓库层级/独立安装/规则挂载/子仓独立 clone/package.json/响应式/GUI E2E/测试基础设施/专题描述/提交指令等重复公共规则条款改为项目差异或删除）；`repo-check` 新增 `project-rules-duplicate` 明显重复行校验。
- 未完成的外部阻塞项（需另行授权/远端仓库操作）：公共规则父仓 `engineering` 主题独立仓库注册与公开多语言配对 PR；本任务未提交、未推送、未发布，未修改全局规则源。
