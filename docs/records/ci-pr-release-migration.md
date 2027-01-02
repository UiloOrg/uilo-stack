---
name: record-ci-pr-release-migration
description: 记录：查看 CI、PR、发布与 Pages 统一改造的实施结果、验证证据与未解除阻塞时使用（非规范）。
metadata:
  relatedRules: 'release/ops, engineering/architecture'
  updated: '2027-01-01'
---

# CI / PR / 发布统一改造实施记录（2027-01-01）

## 范围与完成项

- 根仓只检查自身：`pnpm run ci`（`scripts/local-ci.mjs`）收敛为 8 步根检查，删除根聚合脚本与旧 `ci:public`/`ci:local` 入口；根 CI workflow 移除 `api` job 与 `agents-md build`/`build-workspace`。
- 盘点：新增并完善 `scripts/ci-inventory.mjs` / `pnpm run ci:inventory`；最终快照 119 个包（111 active、8 gated）、24 个缺失 workflow 全部补齐、15 个缺失 pre-push 全部补齐、26 个 `.nvmrc` 补齐、规则仓 23/23 接入共享 CI、`packages/cli/packages/subrepo-manager` 补齐公开 lockfile。
- 只读规则检查：`uilo-agents-md check` 不再要求/写 ignored 辅助索引，内存计算并校验源规则与最小 `AGENTS.md`；新增干净 clone 与 relatedRules 单测。
- `uilo-ci` 统一契约：Node/pnpm/`.nvmrc` 校验、Playwright Chromium 准备、只读规则检查、build 前置、format/lint/lint:style/typecheck/test/docs/i18n/test:api 等可选步骤、核心 `test` 必填或显式 `uilo.ci.allowMissingTest`、失败即停、耗时/跳过汇总与 JSON 输出；`cli-ci` 测试 8/8。
- 归属迁移：kit（docs-coverage/tokens/focus-ring/verify-component-install/脚本测试）、press（`check-language` 共享命令+测试）、publish（published docs 语言、publish-internal、release guard/plan/verify）、i18n（keys CLI/测试、launcher/admin 生成物检查）、agents-md/config（规则测试）、subrepo-manager（structure 检查）、platform/shared（API 快照/生成/漂移）；根旧脚本/测试删除并补根文档检查与 `site-ci`。
- 规则/文档：取消纯 gitlink 直推例外，统一 PR；更新根 `AGENTS.project.md`、公共/定制规则、overview、hub-api-current、release-gate runbook、test-readiness 记录，并新增 `docs/runbooks/ci-pr-release.md`；`pnpm rules:agents` 重建本地忽略索引与生成态（不入库）。
- 共享 workflows：`UiloOrg/ci-workflows` PR #1 合并（main `b9511cf01fb23d75418e6044f36b10940352918a`），包含 `package-ci`、`rules-ci`、`notify`、`auto-merge`、`package-release`、`app-release`、`pages-deploy` 与共享脚本；141 个仓库的 caller 全部 pin 到该提交。
- 仓库侧：118 个包 workflow 补齐并 pin；规则仓 23 个薄 caller + 12 个缺失配置补齐；公开包生成 `release.yml`/`pr-notify.yml`/`auto-merge.yml`；gated 仓生成 `check_run` 通知 caller；Pages 改共享 `pages-deploy`；`packages/runtime/shell` 补 Cargo CI 与 tracked pre-push hook；补齐 21 个包 `CHANGELOG.md`。
- GitHub 远端配置：141 个仓库设置 squash-only，公开仓开启 auto-merge（私有仓按计划不启用）；141 个仓库创建 `notify`/`release-plan`/`release-confirm`/`github-pages` 环境与 main 分支策略，`release-confirm`/`github-pages` 配 Binote reviewer + 禁止自审与管理员绕过；根仓 ruleset 移除 Integration bypass、仅保留 OrganizationAdmin，allowed merge 仅 squash。
- 发布工具：`uilo-release` 新增 `plan`（label→conventional→patch、默认 patch、docs/test/chore/ci 跳过、minor/major reason 必填）、`prepare-pr`（apply 但不 build/tag/publish/commit）、`prepublish-guard`（元数据/files/changelog/clean tree/tag 指向 HEAD）、`verify`；公开包 `prepublishOnly` 改为 `uilo-release prepublish-guard` 并加 `@uilo/cli-publish` devDependency。

## 验证证据

- 根 `pnpm run ci`：8/8 通过，耗时 17.6s（日志 `tests/artifacts/ci/2027-01-01T07-21-33-677Z/ci.log`）；`repo-check` 0 错误 0 警告；根 `test:docs` 通过（site build 2.96s）。
- `uilo-agents-md`：131 tests 全通过；`uilo-ci` 在 agents-md 上 passed（4 executed）。
- `@uilo/cli-press`：90 tests 通过（55 generate + docs-language CLI tests）。
- `@uilo/cli-publish`：lint 0 error（4 warning），22 tests 通过；`uilo-ci` 通过（6 executed）。
- `@uilo/config`：64 tests 通过；`@uilo/i18n`：12 tests 通过；`@uilo/cli-subrepo-manager`：19 tests 通过。
- `@uilo/kit`：脚本测试 77/77 通过，`test:docs`、`test:rules` 通过；`docs-coverage` 输出基线可移出项。
- `@uilo/shared`：`api:check` 无漂移。
- `tests/artifacts/ci-inventory.json`：最终盘点快照（missingWorkflow=0、missingPrePush=0、missingNvmrc=0、missingLockfiles=0、rulesWithout=0、loopback 仅 8 个 gated 仓）。

## 2027-01-01 发布进展（默认 Chrome profile 认证）

- `@uilo/config@1.2.0` 已通过默认 Chrome profile 的 npm 2FA/通行密钥认证发布并回读校验：latest=`1.2.0`，integrity `sha512-wuwf7YxwfqNP4jc175Gb++NZa+z8Eo2na9PI637pOy46sVhViobXms8bx7RvBJPCWX4vA+WzoOLleOgN1Jx6NQ==`，shasum `4781069bd9aced68cdcaa562305a57bc65ce60c5`；release tag `@uilo/config@1.2.0` 已推送到 `UiloOrg/config`（指向 `fbee32f`）。
- 108 个公开 `@uilo/*` 包的 Trusted Publisher 已全部核对/修正：旧根仓 `release-main.yml` 绑定已撤销，统一改为各包仓库的 `release.yml` + `release-confirm` 环境；最终核验 `checked 108 bad 0`。

## 2027-01-01 共享工具 CI 发布与通知修复

- 已全部通过 release workflow（Trusted Publishing OIDC + provenance）发布并校验：`@uilo/config@1.2.0`、`@uilo/cli-agents-md@1.2.0`、`@uilo/cli-ci@1.1.0`、`@uilo/cli-press@1.1.0`、`@uilo/cli-publish@1.1.0`、`@uilo/i18n@1.1.0`、`@uilo/cli-subrepo-manager@0.2.0`；npm 版本均带 SLSA provenance attestation，tag 与 GitHub Release 已生成。
- `@uilo/cli-publish` 仓库原为 private，npm provenance 报 `Unsupported GitHub Actions source repository visibility: private` 且私有仓不能配置 required reviewers；已转为 public 后完成 Trusted Publisher 与 `release-confirm` 审批发布。
- 共享 workflow 修复（`UiloOrg/ci-workflows`）：
  - `notify`/`release`/`pages` caller 需要 `secrets: inherit` 才能把环境 SMTP secrets 传入 reusable workflow；
  - 邮件改用 `body` + `html_body`（action-send-mail 不支持 `content_type`），链接可点击；发布通知链接指向当前 release workflow run 的审核页；
  - PR 通知修复 `GITHUB_OUTPUT` delimiter 前缺少换行导致的 job 失败；
  - 发布 job 打 tag 前设置固定提交身份；旧版 `@uilo/cli-publish` 锁文件提供等价 guard/verify 回退；
  - 发布失败可复用指向 HEAD 的已有 tag，仅 npm 版本已存在时跳过；新增 `provenance` input，私有源仓可显式关闭。
- 6 个工具仓的 `notify` 环境已配置 SMTP 与 `REVIEW_EMAIL`；PR/release 邮件经实际运行验证可发送并显示 HTML 链接。单账号体验期 `release-confirm` 保留 reviewer `Binote`，`prevent_self_review=false` 以允许本人在邮件审核页确认；后续接入第二 reviewer 或 Release App 后恢复 `true`。

## 未解除阻塞

- 其余包（108 个公开包与 8 个 gated 包）的锁文件/Pages `.github/pages-deps` 仍固定旧工具版本，需要逐仓刷新并 PR；`packages/cli` 的 importer specifier drift（本地未发布子包）保留 gated。
- GitHub 远端：`RELEASE_APP_ID/RELEASE_APP_PRIVATE_KEY`、`UILO_REGISTRY/RULES/SUBMODULE/HUB_SERVER_READ`、`UILO_PAGES_TOKEN` 等组织/环境 secrets 尚未迁移；非根仓 rulesets 未创建（私有仓套餐限制/需等首次 CI 实际 check 名称后再设 required checks）；`UILO_LOCAL_CI_APP` 与本地 runner 待创建/配置。
- Hub/Launcher：生产部署、签名/公证/商店分发无现状脚本，仍为范围外；`admin-telemetry` 集成测试向 hub/admin 的工件消费迁移未完成（缺可运行打包与依赖安装方案）。
- 代码提交/推送：根仓、其余 100+ 子仓与 23 个规则仓的本地修改尚未全部提交/推送 PR；本阶段已完成 6 个共享工具仓的发布 PR 与依赖对齐 PR，根 gitlink 指针仍待按 PR 更新。
- GitHub 远端：组织/环境 secrets（SMTP、RELEASE_APP、UILO_REGISTRY/RULES/SUBMODULE/HUB_SERVER_READ、UILO_PAGES_TOKEN）尚未从 root repo-level 迁移/配置；非根仓 rulesets 未创建（私有仓套餐限制/需等首次 CI 实际 check 名称后再设 required checks）；`UILO_LOCAL_CI_APP` 与本地 runner 待创建/配置。
- Hub/Launcher：生产部署、签名/公证/商店分发无现状脚本，仍为范围外；`admin-telemetry` 集成测试向 hub/admin 的工件消费迁移未完成（缺可运行打包与依赖安装方案）。
- 代码提交/推送：本机 Git HTTPS 网络访问超时，141 个仓库的本地修改与 23 个规则仓修改尚未提交/推送 PR；需在可用网络下按仓库提交并由 Binote 审批合并，之后根 gitlink 指针再按 PR 更新。
