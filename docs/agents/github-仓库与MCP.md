# GitHub 仓库与 MCP

> 适用：创建/关联 UiloOrg 仓库、配置 GitHub MCP、处理 PAT 时先读。
> 必读级别：参考。
> 关键结论：21 个仓库，仅主仓 `uilo-stack` 带前缀；全部 private，创建时为空仓；GitHub noreply 提交身份；PAT 只存 Keychain。
> 验证：GitHub API 仓库列表；Kilo `/mcps` 显示 github 已连接。
> 最后更新：2026-11-05

## 仓库清单（21）

| 层级     | 仓库名                                                                                                                |
| -------- | --------------------------------------------------------------------------------------------------------------------- |
| 主仓     | `uilo-stack`                                                                                                          |
| 二级叶子 | `launcher`、`sdk`、`bridge`、`tracker`、`shared`、`hub-server`、`hub-admin`、`lint-config`、`test-utils`              |
| 二级聚合 | `ui`、`cli`                                                                                                           |
| 三级     | `ui-core`、`ui-icons`、`ui-business`、`ui-utils`、`cli-create`、`cli-dev`、`cli-build`、`cli-validate`、`cli-publish` |

命名规则：仅主仓带 `uilo-` 前缀，其余直接用包名去 scope；组织下避免与其他项目重名。

## 可见性与初始化

- 全部 `private`。
- 创建时 `auto_init: false`（空仓），本地已有基线提交，直接 push，避免首提交冲突。
- 默认分支 `main`。

## 提交身份

- 用户名固定：`UiloAgent DsV4.1`。
- 邮箱固定：`35365908+Binote@users.noreply.github.com`（GitHub noreply）。
- 主仓与 19 个子仓均已设置 local `user.name` / `user.email`。
- 不把公司邮箱写入 UiloOrg 仓库历史；不重写已推送历史。

## PAT

Fine-grained PAT（推荐）：

- Resource owner：`UiloOrg`
- Repository access：All repositories
- Permissions：`Administration: Read and write`、`Contents: Read and write`、`Metadata: Read`

Classic PAT：勾选 `repo`；组织启用 SSO 时需 Authorize。

存储：只放 macOS Keychain，不写 `kilo.jsonc`（该文件在 git 仓库中）。

```bash
security add-generic-password -U -s uilo-github-mcp -a "$USER" -w
```

## 创建与推送流程

1. 验证 PAT：`GET /user`、`GET /orgs/UiloOrg`。
2. 列出现有仓库，避免重名：`GET /orgs/UiloOrg/repos?per_page=100`。
3. 创建：`POST /orgs/UiloOrg/repos`，body `{ "name": "<repo>", "private": true, "auto_init": false }`。
4. 配置 remote：`git@github.com:UiloOrg/<repo>.git`（SSH 已认证）。
5. 推送：`git push -u origin main`。
6. 当前根仓与 `ui`/`cli` 的 submodule 已完成；新增子仓时，先推送子仓，再在父仓执行 `git submodule add git@github.com:UiloOrg/<repo>.git <path>` 并提交指针。

初始化与更新命令见 `docs/agents/架构与仓库.md` 的 submodule 章节。

## GitHub MCP

- 安装：`brew install github-mcp-server`（当前 2.0.3）。
- 包装脚本：`~/.config/kilo/github-mcp.sh`，从 Keychain 读取 PAT 后 `exec github-mcp-server stdio`。
- 全局配置：`~/.config/kilo/kilo.jsonc` 的 `mcp.github`，`command` 指向包装脚本。
- 默认工具集：`context, copilot, issues, pull_requests, repos, users`；需要全部时在脚本加 `--toolsets=all`。
- 工具权限：`github_*` 默认 `ask`；写操作（创建/删除/合并）保持 `ask`，只读可 `allow`。
- 修改配置后需重启 Kilo 才加载 MCP。

## 注意

- `test-utils` 暂不对外发布，仓库保持 private；确认分发方式后再调整可见性与发布流程。

- 不在聊天、日志、配置文件里出现 PAT 明文。
- 创建仓库前先确认组织角色有建仓权限。
- 删除仓库、转移仓库、改可见性属于高影响操作，必须单独确认。
