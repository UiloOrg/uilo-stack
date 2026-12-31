---
name: record-open-source-publication-plan
description: 记录：查看开源发布计划、已执行步骤和当前验证状态时使用（非规则，执行前核实）。
metadata:
  relatedRules: 'core/document-maintenance, release/publish'
---

# 开源发布范围与准备清单（2026-12-24）

> 状态：100 个公开包 `1.0.0` 与 `@uilo/docs-theme` / `@uilo/cli-ci` / `@uilo/cli-i18n` `1.0.1`、`@uilo/cli-docs-plugins` `1.0.0` 已发布到公共 npm；102 个目标仓与 `docs-theme` / `cli-docs-plugins` 仓已切 public，root/kit/cli GitHub Pages 已启用并通过；公开包独立 clone（badge）安装/构建/类型检查验收通过；新版本发布标签已补齐并复核；待清理旧 npm staged 记录与英文规则仓
> 关联：`docs/archive/plans/rules-publication-plan.md`、`docs/reference/architecture/docs-site-matrix.md`
> 2026-12-30 更新：规则挂载已改为原生 `.gitmodules` + `update = none` 权限同步（私有 URL/gitlink 可入库，凭据禁止入库），软链及“私有不得进入公开 gitmodules”旧限制已废止；以 `docs/reference/architecture/overview.md` §29 与 `docs/records/subrepo-manager-execution-plan.md` 为准。

## 1. 公共规则

- 仅公开发布 kit / cli 开发过程中实际验证过的 5 个主题、24 篇规则：
  - `core` 7 篇
  - `frontend` 10 篇
  - `testing` 4 篇
  - `workspace` 1 篇
  - `release` 2 篇
- 暂不公开：`security` 4 篇、`identity` 2 篇、`desktop` 1 篇、`api` 1 篇；`docs/agents.custom` 与 `docs/agents.custom/private` 始终不公开。
- 英文规范名仓当前仍是未验证占位内容，暂不公开；后续完成真实翻译、配对评审与脱敏后再按多语言流程开放。
- 已公开范围收口：父仓与 5 个已验证主题已补齐许可证/治理文件、中文 README 与 HTTPS `.gitmodules`；未验证 4 个主题仓已设为私有；`docs/agents` 本地保留未公开主题仅用于内部开发，不进入公开仓。
- 仍待完成：历史与全分支敏感信息扫描、GitHub Pages 启用与公开文档链接 200 校验。
- 同一 workspace 只挂载一种语言版本的公开规则，跨语言变更按 `rules-publication-plan.md` 的配对 PR 流程评审。

## 2. Kit 配套发布范围

以下包随 kit 一起纳入公开包准备清单（包版本、lockfile、独立 clone 与文档均由各子仓维护）：

- `@uilo/kit` 聚合包与 91 个 `@uilo/kit-*` 组件/功能子包。
- `@uilo/config`
- `@uilo/i18n`
- `@uilo/cli-i18n`
- `@uilo/cli-agents-md`
- `@uilo/cli-press`
- `@uilo/cli-ci`
- `@uilo/cli-skeleton`
- `@uilo/test-utils`
- 文档站配套：`@uilo/docs-theme`（`1.0.1`）与 `@uilo/cli-docs-plugins`（`1.0.0`）。

暂不纳入公开包发布：

- `@uilo/cli-publish`（用户确认暂时不需要）
- `@uilo/cli` 聚合包、`@uilo/cli-create` / `cli-dev` / `cli-build` / `cli-validate` 及未经 kit / cli 使用验证的子包
- `runtime/*`、`platform/*`（除 `@uilo/i18n`）、`hub/*` 等非本期重点包

## 3. 文档站生态入口

- 当前只公开展示 `root` / `kit` / `cli` 三个站点；`runtime` / `platform` 对应项目暂时未完成、不开源，在 `docsSites` 中标记 `listed: false`，不进入生态系统站点切换器，也不出现在根站首页与 `llms*.txt` 链接中。
- `docsSiteLink` / `DEV_SITE_PORTS` 仍保留全部站点定义，待对应项目达到公开条件后再将 `listed` 改为 `true` 并补充公开链接验收。

## 4. 发布前通用门禁

- 许可证统一为：代码、工具与 Kit 包采用 MIT（版权 `UiloOrg contributors`）；公共规则文档采用 CC BY 4.0，规则仓脚本采用 MIT；安全联系使用 GitHub Security Advisory，不公开个人邮箱。
- npm 公开 registry 与本地 Verdaccio 配置隔离，禁止把 `@uilo:registry` 指向本地源时误发布公开包；敏感 token 不入库、不写入日志。
- 每个公开包先满足独立 clone、`pnpm install --frozen-lockfile`、构建、测试、类型检查、lint 与文档生成；同版本覆盖重发以内容指纹判定。
- 本期 100 个公开候选包版本已统一升级到 `1.0.0`，内部依赖范围统一为 `^1.0.0`，补齐 MIT 许可证、`publishConfig.access=public`、lockfile，并移除文档 `since` 元数据；构建与本地 registry 发布演练通过。
- 文档站部署后再验证 npm / GitHub README 中的文档链接返回 200，避免公开 404 链接。

## 5. 待执行项

- [x] 按第 1 节范围收口公开规则仓与父仓 README / `.gitmodules`；公开父仓与 5 个主题已接入许可证、治理文件与 HTTPS 地址，未验证的 4 个主题仓已设为 private。
- [ ] 完成公共规则多语言翻译与配对评审后再决定英文仓公开（英文仓未创建）。
- [x] 为第 2 节 100 个包补齐 MIT 许可证、`publishConfig.access=public`、`1.0.0` 版本、内部 `^1.0.0` 依赖、lockfile、构建与本地 Verdaccio 发布演练；文档 `since` 元数据已移除。
- [x] 补充文档站配套包：`@uilo/docs-theme` 升级 `1.0.1`（移除导致公共安装失败的 postinstall）并发布 `@uilo/cli-docs-plugins` `1.0.0`；`@uilo/cli-publish` 保留内部使用未发布。
- [x] 完成 npm 公开源正式发布与公开 npm 包验收：100 个公开包 `1.0.0`、`@uilo/docs-theme` / `@uilo/cli-ci` / `@uilo/cli-i18n` `1.0.1` 与 `@uilo/cli-docs-plugins` `1.0.0` 均可在公共 registry 获取；公开锁文件已升级 `cli-ci` / `cli-i18n` `1.0.1`。
- [x] 完成公共仓库敏感历史扫描：108 个仓库全历史/全分支仅命中测试常量 `integration-secret-at-least-32-characters`，确认非真实密钥。
- [x] 清理公开仓私有规则子模块依赖：公开仓 `.gitmodules` 移除 `docs/agents.custom*` 并统一 HTTPS，定制/私有规则改用 `.git/info/exclude` 本地软链；英文文档/元数据清理与 `test:docs` 语言门禁已落地，品牌资源统一到 Pages 路径。
- [x] 102 个目标仓与 `docs-theme` / `cli-docs-plugins` 仓切 public；root/kit/cli GitHub Pages 启用并使用 docs 专用依赖构建，三站及品牌资源 200；公开包锁文件升级到 `cli-ci` / `cli-i18n` 1.0.1，badge 公开 clone 安装/构建/类型检查通过。
- [x] 补齐公开包新版本远程 Git 标签（101 个公开包与 `@uilo/docs-theme`、`@uilo/cli-docs-plugins`）并复核。
- [ ] 清理旧 npm staged 记录（需 npm 网页侧或 OTP）。
