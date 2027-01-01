---
name: runbook-ci-pr-release
description: 手册：配置与执行统一 CI、PR 通知审批、Auto-merge、发布与 Pages 流程时使用（非规则）。
metadata:
  relatedRules: 'release/ops'
---

# 统一 CI / PR / 发布操作手册

> 非规则操作手册；红线与规范见 `docs/agents/release/ops.md`、`docs/agents.custom/release/ops.md` 与 `docs/agents/engineering/architecture.md`。

## 1. 每仓 CI

- 根仓只跑自身：`pnpm run ci`（`scripts/local-ci.mjs` 串行执行 format/lint/根 docs/rules/repo-check/根测试）；不扫描子包、不构建子仓。
- 子包仓：`.github/workflows/ci.yml` 为薄 caller，固定 `UiloOrg/ci-workflows/.github/workflows/package-ci.yml@<SHA>`；内部执行 `pnpm install --frozen-lockfile --ignore-workspace` 后 `pnpm run ci`（`uilo-ci`，依次版本/浏览器/只读规则/build/format/lint/typecheck/test/docs 等，缺少核心 `test` 或全部跳过即失败）。
- 规则仓：`.github/workflows/ci.yml` 为薄 caller → `rules-ci.yml@<SHA>`，校验规则、DCO 与多语言配对；公开/定制/私有规则仓均只保留薄 caller，不复制脚本。
- gated / 未发布依赖仓：`.github/workflows/ci.yml` 保持 `if: vars.UILO_SUBPACKAGE_CI == true` 跳过 GitHub hosted job；受信任本地 CI runner 在隔离沙箱用同一 `pnpm run ci` 执行，并以 `UILO_LOCAL_CI_APP` 回报 `local-ci` check（App id 写入 org/repo 变量 `UILO_LOCAL_CI_APP_ID`）。
- 本地验证：`node scripts/ci-inventory.mjs`（或 `pnpm run ci:inventory`）输出包、workflow、hook、lockfile 与规则仓盘点快照。

## 2. PR 通知与 Auto-merge

- 每仓 `.github/workflows/pr-notify.yml` 为薄 caller → `notify.yml@<SHA>`，并必须使用 `secrets: inherit` 传递环境 `notify` 的 SMTP secrets；公开仓由 `workflow_run` CI success 触发，gated 仓由 `check_run` completed 且名称为 `local-ci`、App id 匹配触发；只发真实 success，邮件同时发送纯文本 `body` 与 HTML `html_body`（action-send-mail 不支持 `content_type`），链接可点击且含仓库、PR、作者、分支、提交、文件摘要、检查链接与审批后 Auto-merge 提醒；cache key 按 `repo#pr@sha:check` 去重。
- 每仓 `.github/workflows/auto-merge.yml` 在 `Binote` 审批后调用 `auto-merge.yml@<SHA>` 开启 `gh pr merge --auto --squash`；仓库需允许 auto-merge 且仅保留 squash（`allow_auto_merge=true`、`allow_squash_merge=true`、`allow_merge_commit=false`、`allow_rebase_merge=false`）。
- 所有变更（含 gitlink 指针更新）走 PR；不使用纯 gitlink 直推；仅 `OrganizationAdmin` 紧急绕过且留痕审计，自动化不得 `--admin`。
- 私有仓若受套餐限制无法配置 rulesets/branch protection（API 403），不得启用 auto-merge，改走受控人工合并例外并留审计；升级 GitHub Team/Pro 后补齐规则集。

## 3. 环境与 secrets

| 环境              | 保护                                                                     | 用途                                                                                   |
| ----------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `notify`          | main only，无 reviewer                                                   | SMTP_HOST/PORT/SECURE/USER/PASS、SMTP_FROM、REVIEW_EMAIL；PR/release/Pages 通知        |
| `release-plan`    | main only                                                                | RELEASE_APP_ID / RELEASE_APP_PRIVATE_KEY（创建/更新 release PR，仅 contents/PR write） |
| `release-confirm` | main only，reviewer `Binote`，`prevent_self_review=true`，禁止管理员绕过 | 发布确认；OIDC/npm publish/私有 Release 制品；发布 App/签名权限                        |
| `github-pages`    | main only，reviewer `Binote`，`prevent_self_review=true`，禁止管理员绕过 | Pages 部署审批；`UILO_PAGES_TOKEN`（根 Pages 同步）                                    |

- PR CI 只映射最小只读 token：`UILO_SUBMODULE_READ_TOKEN`、`UILO_REGISTRY_READ_TOKEN`、`UILO_RULES_READ_TOKEN`、`UILO_HUB_SERVER_RELEASE_READ_TOKEN`（仅 hub/admin）；`package-ci` 不使用 `secrets: inherit`。
- 规则仓写 token（如 L10N write）仅放 main-only environment，不注入 PR/提交通知 job。
- 凭证与 MCP token 只从 Keychain 或环境注入，禁止写入仓库、日志或邮件；旧 repo-level secrets 迁移到 org/environment 后删除。
- 本地 gated runner 的 `UILO_LOCAL_CI_APP` 私钥只保存在 runner 服务，不注入测试沙箱；Privileged 外网/凭据访问与 PR 测试代码隔离。

## 4. 发布与 Pages

- 公开 npm 包：`.github/workflows/release.yml` 为薄 caller → `package-release.yml@<SHA>`；`plan` 依据 PR labels（`release:major/minor/patch`）→ conventional commits → 默认 patch，docs/test/chore/ci 且无运行包文件变更跳过；minor/major 需 PR body 的 `Reason:`/`非 patch 升版原因`，缺失失败不建 PR；`release/next` 单分支幂等更新唯一 release PR（squash only）。
- Release PR 合并后主 CI success 触发 `publish`：classify 识别 release 标签/分支/标题；校验 `pending_sha` 仍是 main 祖先；仅 npm 版本已存在时跳过（失败重试可复用指向 HEAD 的已有 tag）；先建 tag 并推送（固定提交身份）→ `uilo-release prepublish-guard`（旧锁文件回退等价校验）→ 单次 `pnpm run build` → `npm publish --ignore-scripts --provenance`（Trusted Publishing OIDC，npm ≥11.10，不设 `NODE_AUTH_TOKEN`；公共源仓默认开启 provenance，私有源仓显式 `provenance: false`）→ `uilo-release verify`（旧锁文件回退校验版本与 integrity）→ GitHub Release；失败保留 tag/记录并按回滚流程处理。
- 发布确认邮件使用当前 release workflow run 的审核页链接；caller 需 `secrets: inherit` 才能读取 `notify` 环境 SMTP secrets。
- Trusted Publisher 逐包绑定：GitHub 组织 `UiloOrg`、对应包仓库、薄 caller workflow 文件名 `release.yml`、environment `release-confirm`；先用 `npm trust list <pkg>` 人工 OTP/web 审计并修正旧绑定。
- 受限/私有包默认不启用公开 OIDC 发布；使用 gated/本地或内部 registry，命令在 `@uilo/cli-publish`：`pnpm --filter @uilo/cli-publish publish:internal`（预览）/`publish:internal:apply`，前置最小检查 `uilo-release prepublish-guard`。已公开发布在 npm 的 `@uilo/cli-publish` 仓库需为 public 才能使用 Trusted Publisher provenance 与环境 required reviewers。
- Hub/Launcher：`.github/workflows/release.yml` → `app-release.yml@<SHA>`；hub/server 产出 `uilo-hub-server-<version>.tgz` 与 `openapi.json` 私有 Release 制品，launcher 运行构建与 E2E；生产签名/公证/商店分发与 Hub 生产部署为范围外阻塞项，必须人工补证后才能发布。
- Pages：根/kit/cli/runtime/platform 的 `pages.yml` → `pages-deploy.yml@<SHA>`；根由 CI success 触发并经 `github-pages` 审批，准备任务发 `notify` 邮件；根同步 `UiloOrg/uiloorg.github.io` 根路径站点；本地与 CI 都经各仓 `.github/pages-deps` 安装并构建。
- 发布/部署前审批：`notify` 邮件在 `release-confirm` 审批前发出；无审批不 tag/publish/deploy。

## 5. 规则同步与验收

- 规则变更按主题子仓提交→推送→父仓 PR 更新 gitlink；不直接推送 `main`，不使用 `--admin`。
- 文档源更新后本地运行 `pnpm rules:agents` 重建属主仓本地索引（ignored，不提交）与 `AGENTS.md` 生成态；CI 只运行只读 `uilo-agents-md check`，不执行 `build`。
- 收尾验收：根 `pnpm run ci`、各改动包 `pnpm run ci` / 相关测试、`pnpm --filter @uilo/kit test:docs`、规则仓 `rules-ci` 检查、`node scripts/ci-inventory.mjs` 快照；记录未解决的外部阻塞（npm OTP/EOTP、GitHub 套餐/权限、组织 secrets 配置、无现状脚本的部署）与回滚路径。
