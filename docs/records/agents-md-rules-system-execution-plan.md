---
name: record-agents-md-rules-execution
description: 记录：查看规则与文档体系重构执行进度、待办和验收状态时使用（非规则，执行前核实）。
metadata:
  relatedRules: 'core/document-system, core/document-maintenance'
---

# Agents.md 规则与文档体系重构执行计划

完整设计见 `docs/reference/architecture/agents-md-rules-system-redesign.md`。本文档记录执行任务、顺序与完成标准。

## 执行约束

- 不覆盖 `docs/marketing/**` 的并行未提交改动；修改前核对文件归属。
- 不提交、不推送、不发布；提交与发版需另行明确授权。
- 涉及独立子仓的改动需在对应子仓内完成并保持各自校验通过。
- 构建生成物不提交：完整 `AGENTS.md`、生成索引、状态缓存均不进入版本库。

## 阶段 0：文档与基线

- [x] 写入完整方案文档 `docs/reference/architecture/agents-md-rules-system-redesign.md`
- [x] 写入执行计划文档 `docs/records/agents-md-rules-system-execution-plan.md`
- [x] 记录目标子仓基线：`packages/cli/packages/config`、`packages/cli/packages/agents-md`、规则父仓/主题子仓

## 阶段 1：`minimalBootstrap` 配置与类型

- [x] `@uilo/config/rules` 增加 `minimalBootstrap?: boolean`（默认 `true`）
- [x] 更新 `defaultRules`、`defaultRulesRepo` 与类型声明（`.d.ts` / `.d.mts`）
- [x] 更新配置归一化、校验与测试
- [x] 验证：`pnpm --filter @uilo/config test`

## 阶段 2：`uilo-agents-md` 构建与提交保护能力

- [x] 读取并校验 `rules.minimalBootstrap`
- [x] 构建前检查 Git index 最小引导状态；已设置 `S` 时不再执行 `update-index`
- [x] 最小引导首次构建设置 `skip-worktree`；配置关闭时清除
- [x] 移除写模式对最小引导的直接跳过；`check` / `--dry-run` 只读
- [x] 支持 `--workspace` 各嵌套仓独立处理；非 Git 仓库安全跳过
- [x] 新增最小引导共享检查能力（`check --only bootstrap` 或等价 helper）
- [x] 补测试：真实临时 Git 仓库构建、幂等、关闭清除、非 Git、dry-run、workspace
- [x] 验证：`pnpm --filter @uilo/cli-agents-md test`

## 阶段 3：Agent Skills 与索引模型

- [x] 删除非规则顶层扩展字段豁免；仅允许官方 Skills 六字段
- [x] 校验 `metadata` 字符串值、`allowed-tools`、`compatibility` 500 字符
- [x] source 以是否声明 `index` 判定内嵌/外置索引，移除 `kind` 依赖
- [x] 索引输出 `<name> — <description> — <id>`；外置索引追加 `<path>`
- [x] 保留并验证每组 `基准目录` 说明
- [x] 规则引用支持 `name` 或 `id`，增加唯一性/冲突校验
- [x] 外置索引文档必须有规则关联，禁止孤儿文档
- [x] 更新 `@uilo/config`、`uilo-agents-md` 类型、测试与 README

## 阶段 4：根仓最小引导集成

- [x] 所有跟踪最小引导的仓库删除 `.gitignore` 中 `/AGENTS.md` 与过时注释；保留 `docs/agents/.gitignore`
- [x] 根仓 `scripts/check-minimal-agents.mjs` 读取 `rules.minimalBootstrap`，false 时跳过
- [x] 根仓及子仓 pre-commit 迁移到共享最小引导检查
- [x] 根仓 `BOOTSTRAP.md` 补充自动 `skip-worktree` 与关闭方式
- [x] 根仓执行 `build` 后 `git ls-files -v AGENTS.md` 为 `S` 且工作区干净

## 阶段 5：规则主题与规则内容

- [x] 公共/定制规则仓同步拆分 `core` 与 `engineering`
- [x] 更新规则 ID、`name`、README、父仓子模块、引用和计数
- [x] `core/document-system`、`core/document-maintenance` 增加纠错升级与最小引导保护规则
- [x] 公共/定制 `engineering/config-system` 增加 `minimalBootstrap` 与索引模型说明
- [x] 补充 npm 网页端通行密钥、发布策略、人工验证 runbook 与纠错 record
- [x] 补充 npm CLI registry 双覆盖、版本 bump、发布顺序规则/runbook

## 阶段 6：文档归档迁移

- [x] 迁移 architecture/design/execution/kit-migration 等到 `reference` / `records` / `archive`
- [x] 拆分混合文档：稳定设计进 `reference`，进度证据进 `records`
- [x] 更新引用和 frontmatter，保留 README 例外
- [x] 归档文档补齐外置索引与历史标记

## 阶段 7：营销文档改造

- [x] 增加营销外置索引 source，排除 README 与实验夹具
- [x] 23 篇实际营销文档补 `name` + `description`；source 级关联 `promotion`
- [x] `docs/marketing/README.md` 去除重复文件清单
- [x] 生成 `docs/marketing/index.md` 并忽略
- [x] 核对并保留并行会话未提交改动

## 阶段 8：完整验证

- [x] `pnpm --filter @uilo/config test`
- [x] `pnpm --filter @uilo/cli-agents-md test`
- [x] `pnpm test:rules`
- [x] `pnpm agents:minimal:check`
- [x] `pnpm repo-check` 和相关文档测试
- [x] 根仓 `build` 实跑与 `git status`/`ls-files -v` 检查
- [x] 检查非 README 文档无孤立、无多余顶层 frontmatter、基准目录正确、索引格式正确
- [x] 校验公共规则主题 submodule 对应定制主题与 `private` 注册（`update = none`），母仓覆盖全部子仓依赖主题，workspace 跳过未初始化规则子树的子仓

## 阶段 9：发版（需额外授权）

- [ ] 更新 `@uilo/cli-agents-md` 版本与 lockfile
- [ ] 发布 npm 并更新依赖
