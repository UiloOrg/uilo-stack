# 规则元数据与 Agent 加载方案

> 适用：实现/修改规则加载、规则 CLI、规则文件元数据时先读。
> 关键结论：规则 frontmatter 为单一源；CLI 负责索引、计划、已读记录与门禁；压缩后只补差异；关键红线常驻 AGENTS.md。
> 验证：`pnpm test:rules`、`pnpm --filter @uilo/cli-rules test`、`pnpm rules:check`。

## 分层与产物

| 层             | 位置                                       | 提交           |
| -------------- | ------------------------------------------ | -------------- |
| 项目根独立规则 | `AGENTS.project.md`（每仓一个）            | 是             |
| 本机规则       | `AGENTS.local.md`、`docs/agents.local/`    | 否             |
| 公用/项目专题  | `docs/uilo-rules/`、`docs/agents.project/` | 是             |
| 生成产物       | `AGENTS.md`（project + local + 规则索引）  | 否（git 忽略） |

生成关系：`uilo-rules index --write` 读取 `AGENTS.project.md` + `AGENTS.local.md` + `docs/` 规则索引，写出 `AGENTS.md`。`AGENTS.md` 是唯一被 Kilo 常驻加载的文件，但它是本地产物，不提交。

读取顺序：`AGENTS.project.md` 正文 → `AGENTS.local.md` 正文 → 规则索引（按需读专题）。本机规则固定合并进 `AGENTS.md`，因此不需要 Kilo 直接识别 `.local.md`。

## 元数据（Agent Skills）

规则 frontmatter 只写 Skill 规范字段：

```yaml
---
name: core-rules
description: '在新会话开始、规则冲突或修改规则时使用。'
---
```

- `name`：小写 kebab-case、≤64、唯一。
- `description`：写清“做什么 + 何时用”，≤1024，是 agent 决定是否加载的唯一依据。
- 其余字段不写，由 CLI 派生：
  - `id`：路径（`core/规则体系`、`project/…`、`local/…`）。
  - `title`：文件名；`category`：id 首段。
  - `scope`：路径在 `docs/agents.project` 为 `project`，`docs/agents.local` 为 `local`，否则 `public`。
  - `read`：固定参考清单（`core/github-仓库与MCP`、`core/规则维护`、`frontend/复合组件透传规范`、`frontend/统一状态组件`、`testing/覆盖率`）为 `reference`，其余 `required`。
  - `always`：固定 3 条核心规则（`core/规则体系`、`core/架构与仓库`、`core/代码规范`）进入“始终必读”。
- 正文首屏保留 `## 关键结论`，供只读开头时降级；不再使用引用块或自定义元数据。

## CLI

命令：`uilo-rules <index|validate|check-rules|plan|mark|ensure|cache>`；根别名 `pnpm rules:*`。

| 参数                                 | 作用                                        |
| ------------------------------------ | ------------------------------------------- |
| `--json` / `--brief`                 | 稳定 JSON / 只输出摘要                      |
| `--required`                         | 只列必读                                    |
| `--scope/--category/--tag/--applies` | 过滤                                        |
| `--delta`                            | 只输出未读、变更、新增                      |
| `--stage start\|work\|finish`        | 阶段化                                      |
| `--include-local` / `--no-local`     | 是否扫描本机规则                            |
| `validate`                           | 只校验规则元数据（Skill 规范）              |
| `check-rules`                        | 规则文件检查（文件头/大小/链接/明文 token） |
| `index --check`                      | 只校验索引区块与规则源一致                  |
| `--quiet`                            | ensure 通过时无输出                         |
| `--stats`                            | 输出解析数/耗时/字节数                      |
| `--state <dir>`                      | 状态目录（默认 `.kilo/state`，测试隔离用）  |

扫描：`docs/agents`（存在时，跟随规则软链）否则 `docs/uilo-rules`；`AGENTS.md`；`docs/agents.project`；`docs/agents.local`。排除 README、`docs/agents/AGENTS.md`、模板、node_modules、dist。

输出稳定：无绝对路径/时间戳；排序 required 优先，scope `public→project→local`，再按 id。

`index --write` 生成 `AGENTS.md`：`AGENTS.project.md` 正文 + `AGENTS.local.md` 正文 + L0 索引（按“始终必读 / 按改动面必读”分组，行格式 `id — description`，路径由 `id` 推导）；不写绝对路径。

## 状态与缓存

- `.kilo/state/rules-read.json`：已读 id、path、hash、readAt（原子写）
- `.kilo/state/rules-index.json`：frontmatter 解析缓存（size/mtime/hash），只重解析变化文件
- hash 变化/新增规则 → `plan --delta` 只列差异；状态丢失 → 要求全量必读

## 加载链路

1. 新 clone / 新会话：运行 `uilo-rules index --write`（或 `pnpm rules:sync`）生成 `AGENTS.md`
2. `AGENTS.md` 常驻：project 正文 + local 正文 + L0 索引
3. 任务开始：`pnpm rules:plan --brief`（或 `--applies`/`--changed`），只读命中规则
4. 读后 `pnpm rules:mark --read <id,...>`
5. 结束：`pnpm rules:ensure --quiet` + 规则 `verify`

## 子库接入

- `pnpm rules:sync`：`rules-link` 挂载规则 + `uilo-rules agents --write` 为每个子库生成/更新 L0 索引。
- `pnpm rules:sync:check`：校验软链与所有子库索引；`test:rules` 已包含 `validate`、`check-rules` 与 `uilo-rules agents --check`。
- 子库索引命令使用子库自身 CLI（`uilo-rules index --write/--check`）；`@uilo/cli-rules` 自身用 `node src/cli.mjs`；无 Node 的仓保留 `AGENTS.project.md` 与生成的 `AGENTS.md`。
- 每仓 `AGENTS.md` 加入 `.gitignore` 并移出版本控制；`AGENTS.project.md` 才是提交的规则正文。
- 独立 clone 用 `git clone --recurse-submodules`；规则路径固定为 `docs/agents/`，索引不引用父仓路径。

## 压缩恢复

```md
收到摘要/会话恢复/上下文压缩后：

1. pnpm rules:ensure
2. 失败则 pnpm rules:plan --delta --json
3. 只补缺失/变更；改动面变化用 --applies 重算
4. mark 后再次 ensure 通过才继续
```

## 校验（命令分工）

- `validate`：只校验元数据。`name/description` 必填；name 小写 kebab-case、≤64、唯一；顶层只允许 `name/description/license/compatibility/metadata`；若存在 metadata，其值必须是字符串。其余字段由路径派生，不再必填。
- `index --check`：只校验产物。`AGENTS.md` 与 `AGENTS.project.md` + `AGENTS.local.md` + 规则索引不一致即失败，不校验元数据；产物缺失时提示生成。
- `check-rules`：规则文件检查。文件头、单文件大小、链接、明文 token、AGENTS 正文大小（`RULES-INDEX` 剔除后计），根仓额外校验 kit 子模块与 Keychain 条目。
- `uilo-rules agents --check`：子库 `AGENTS.md` 索引缺失/不一致、缺 `@uilo/cli-rules`、缺规则脚本或 `docs/agents/<主题>` 未在 `.gitmodules` 注册时报错；无 lockfile 给警告。
- `pnpm test:rules` 依次执行 `validate` → `index --check` → `check-rules` → `rules-agents --check` → 测试。

## 测试

真实文件系统与真实子进程，不 mock：

- 单元：解析、schema、过滤排序
- CLI：临时项目 + spawn，覆盖 index/plan/delta/mark/ensure/check/cache、幂等、状态丢失、规则变更、新增规则、改动面切换、缓存解析数、性能上限
- 压缩：保留状态只补差异；删除状态要求全量；规则 hash 变化只列 changed
- 仓库 smoke：真实规则 `--check`
- Agent E2E（落地后手动/nightly）：Kilo 会话执行固定任务，断言 plan→读→mark→ensure→verify；压缩后只补差异

## 迁移

1. 实现 CLI 与测试
2. `core`、`release` 试点元数据
3. 更新 `规则体系.md`、根 `AGENTS.md`、子库指路
4. `rules-check` 接入
5. 全量 8 主题
6. 规则仓提交后 bump 子仓指针

## 实施状态（2026-11-27）

- CLI：`uilo-rules index|plan|mark|ensure|cache`，根别名 `pnpm rules:*`
- 元数据：30 条规则只保留 Agent Skills 的 `name` + `description`；id/title/category/read/scope 全部由路径与固定清单派生
- 索引：L0 分组（始终 / 按改动面），路径由 id 推导，`RULES-INDEX` 不计入 AGENTS 16 KB
- 子库：`pnpm rules:sync` 为 90 个子库生成索引；子库 `test:rules` 含 `validate/check-rules/index --check/check`
- 测试：rules 包 34 项、根规则套件 22 项通过
- 真实 Kilo agent：正常任务与压缩恢复均按 plan → 读 → mark → ensure 执行；压缩后只补未读规则
- 子库规则全部以 submodule 注册；父仓内 `rules:link` 转软链节省空间，独立 clone 用 `--recurse-submodules` 获取真实规则。
- 遗留：子仓需按 `rules:link --restore` 恢复 submodule 后再提交 `.gitmodules` 与 gitlink
