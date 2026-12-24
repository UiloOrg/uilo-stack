# 开源发布范围与准备清单（2026-12-24）

> 状态：范围已确认，公开发布尚未执行
> 关联：`docs/architecture/rules-publication-plan.md`、`docs/architecture/docs-site-matrix-plan.md`

## 1. 公共规则

- 仅公开发布 kit / cli 开发过程中实际验证过的 5 个主题、24 篇规则：
  - `core` 7 篇
  - `frontend` 10 篇
  - `testing` 4 篇
  - `workspace` 1 篇
  - `release` 2 篇
- 暂不公开：`security` 4 篇、`identity` 2 篇、`desktop` 1 篇、`api` 1 篇；`docs/agents.custom` 与 `docs/agents.custom/private` 始终不公开。
- 英文规范名仓当前仍是未验证占位内容，暂不公开；后续完成真实翻译、配对评审与脱敏后再按多语言流程开放。
- 公开前须完成：许可证与治理文件、HTTPS `.gitmodules`、移除私有 `custom` / `private` 子模块引用、历史与全分支敏感信息扫描、GitHub Pages 启用与链接校验。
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

暂不纳入公开包发布：

- `@uilo/cli-publish`（用户确认暂时不需要）
- `@uilo/docs-theme`（仍作为内部文档站共享主题使用，公开包发布暂时不需要）
- `@uilo/cli` 聚合包、`@uilo/cli-create` / `cli-dev` / `cli-build` / `cli-validate`、`@uilo/cli-docs-plugins` 及未经 kit / cli 使用验证的子包
- `runtime/*`、`platform/*`（除 `@uilo/i18n`）、`hub/*` 等非本期重点包

## 3. 文档站生态入口

- 当前只公开展示 `root` / `kit` / `cli` 三个站点；`runtime` / `platform` 对应项目暂时未完成、不开源，在 `docsSites` 中标记 `listed: false`，不进入生态系统站点切换器，也不出现在根站首页与 `llms*.txt` 链接中。
- `docsSiteLink` / `DEV_SITE_PORTS` 仍保留全部站点定义，待对应项目达到公开条件后再将 `listed` 改为 `true` 并补充公开链接验收。

## 4. 发布前通用门禁

- 许可证与版权主体/联系邮箱确认后，统一补齐 `license`、`publishConfig.access`、README 与治理文件；不把未确认的许可证方案写入正式发布配置。
- npm 公开 registry 与本地 Verdaccio 配置隔离，禁止把 `@uilo:registry` 指向本地源时误发布公开包；敏感 token 不入库、不写入日志。
- 每个公开包先满足独立 clone、`pnpm install --frozen-lockfile`、构建、测试、类型检查、lint 与文档生成；同版本覆盖重发以内容指纹判定。
- 文档站部署后再验证 npm / GitHub README 中的文档链接返回 200，避免公开 404 链接。

## 5. 待执行项

- [ ] 按第 1 节范围收口公开规则仓与父仓 README / `.gitmodules`，并校验公开仓库独立 clone。
- [ ] 完成公共规则多语言翻译与配对评审后再决定英文仓公开。
- [ ] 为第 2 节各包补齐许可证、`publishConfig`、锁文件与发布门禁检查。
- [ ] 清理 `@uilo/cli-publish`、`@uilo/docs-theme` 的公开包准备项（保留内部使用）。
- [ ] 完成 npm 公开源发布演练与公开 npm 包验收。
