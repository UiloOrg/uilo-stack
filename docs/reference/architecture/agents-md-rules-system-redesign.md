---
name: architecture-agents-md-rules-redesign
description: 参考：核对 Agents.md 文档体系、索引模型、最小引导与文档归档方案时使用（非规则）。
metadata:
  relatedRules: 'core/document-system, core/document-maintenance'
---

# Agents.md 规则与文档体系重构方案

## 目标与原则

1. 除 README 外，所有文档都必须有索引，并最终能从 `AGENTS.md` 到达。
2. `core` 只负责文档体系自身；普通工程规则归 `engineering` 等领域主题。
3. `frontmatter` 完全遵守 Agent Skills 官方规范，禁止自定义顶层字段。
4. 是否有 `index` 决定文档类别，不再按 `kind` 区分非规则文档。
5. 高内聚低耦合：领域内聚、生命周期分层、单一事实源、单向依赖。
6. 反复出现的错误必须升级为规则、手册、记录和可行的自动检查。
7. 新人 clone 后可自动初始化：保留受控最小引导 `AGENTS.md`，构建时自动配置 `skip-worktree`，本地生成完整规则但不污染 Git 状态。

## 一、最小引导、`skip-worktree` 与提交保护

### 配置项

在 `@uilo/config/rules` 增加：

```ts
minimalBootstrap?: boolean; // 默认 true
```

- `true`（默认）：
  - `uilo-agents-md build` 在写入前，对 Git 跟踪且 index 内容为最小引导的输出文件自动设置 `skip-worktree`；
  - 启用最小引导提交保护。
- `false`：
  - 不自动设置 `skip-worktree`；
  - 若已有 `skip-worktree` 标记则清除；
  - 最小引导提交保护同步关闭。

同步更新 `defaultRules`、`defaultRulesRepo`、`RulesConfig` / `RulesConfigResult`、配置校验，以及公共/定制 `engineering/config-system` 与 `core/document-system`。

### 配置状态与幂等流程

不新增状态文件，以 Git index 的 `skip-worktree` 位作为持久状态：

```bash
git ls-files -v -- AGENTS.md
# H AGENTS.md  未设置
# S AGENTS.md  已设置
```

构建前逻辑：

```text
rules.minimalBootstrap === false
  └─ 若 tracked 目标文件为 S，执行 --no-skip-worktree 清除

rules.minimalBootstrap === true
  ├─ 确认当前目录是独立 Git 仓库且目标文件被跟踪
  ├─ 读取 Git index 内容，确认其为受控最小引导模板
  ├─ git ls-files -v 已为 S → 视为已配置，不再设置
  └─ 否则执行一次：
       git update-index --skip-worktree -- <file>
```

- `git update-index --skip-worktree` 可重复执行，`git ls-files -v` 显示 `S`。
- 覆盖后 `git status`、`git diff` 为空，`git add -A` 不会暂存生成内容。
- `--workspace` 对每个嵌套仓分别执行，使用 `git -C <repo>`，不误操作父仓。
- uilo-stack 母仓内子仓不初始化规则工作树；`--workspace` 校验跳过未初始化规则的子仓，不要求拉取规则文件。
- 每个公开规则主题 submodule 必须在 `.gitmodules` 注册对应 `docs/agents.custom/<theme>` 与 `docs/agents.custom/private`（`update = none`）；母仓必须包含所有子仓依赖的公共与定制规则主题，缺失时校验失败。
- `build` 写模式不再因最小引导跳过生成；先设置/清除状态，再正常生成完整文档。
- `build --dry-run` 和 `check` 只读，不修改 Git index。
- 非 Git 仓库、未跟踪文件、非最小引导文件直接跳过 Git 操作。

### `.gitignore` 与最小引导提交保护

- 所有跟踪最小引导 `AGENTS.md` 的仓库（根仓 + 对应子仓）删除 `.gitignore` 中的 `/AGENTS.md` 和过时注释；文件继续受版本控制。
- `docs/agents/.gitignore` 中的 `AGENTS.md` / `CLAUDE.md` 是规则源仓生成物忽略，保留。
- 根仓 `scripts/check-minimal-agents.mjs` 读取 `rules.minimalBootstrap`：
  - `true`：保留 staged `AGENTS.md` 必须为最小引导的检查；
  - `false`：跳过检查并退出 0。
- 新增共享最小引导检查能力（例如 `uilo-agents-md check --only bootstrap`），所有仓库统一读取自身配置：
  - 配置开启时校验 staged 内容；
  - 配置关闭时同步跳过。
- 将根仓及所有子仓 `package.json` 内联 pre-commit 最小引导检查迁移到共享检查。
- `skip-worktree` 是本地索引保护，可被手动清除或 `--sparse` 绕过；配置开启时 pre-commit 检查必须保留。

### 注意事项与发版

- 修改最小引导模板前先执行：

  ```bash
  git update-index --no-skip-worktree AGENTS.md
  ```

  提交后下一次 build 会重新设置。

- 上游修改 `AGENTS.md`、`git pull`、分支切换时可能需要先清除该标记。
- 根仓 `BOOTSTRAP.md` 补充自动 `skip-worktree` 行为及关闭方式。
- `@uilo/cli-agents-md` 当前 npm 最新版本为 `1.1.0`，未包含最小引导相关提交；落地后需 bump 版本、发布并更新依赖/lockfile。

## 二、规则主题与反复错误机制

### `core` / `engineering` 拆分

| 主题                  | 职责                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------- |
| `core`                | 只保留文档体系自身：规则编写、维护、挂载、校验、索引、归档、最小引导保护、纠错升级机制 |
| `engineering`（新增） | 普通工程规则：架构与仓库、代码规范、函数拆分规范、版本与兼容、配置体系                 |

迁移：

- 公共规则与定制规则同步迁移：
  - `docs/agents/core/架构与仓库.md` → `docs/agents/engineering/architecture.md`
  - `代码规范`、`函数拆分规范`、`版本与兼容`、`配置体系` 同理迁移为英文规范名；
  - 对应 `docs/agents.custom/core/*` → `docs/agents.custom/engineering/*`；
- 规则 `name` 同步改前缀并保留当前语言可读名；公开规则文件名统一使用英文规范名；
- 定制规则保持同 ID、同相对路径、`description: 项目差异：...`；
- 更新规则父仓/定制父仓子模块、README、主题计数、根仓及子仓 gitlink；
- 全局替换旧 `core/*` 规则引用；
- 迁移期旧中文 ID 通过内置兼容别名解析到新英文 ID；不新增长期双 ID。
- 默认配置统一使用英文规范 ID/path/glob；特殊语言/路径差异通过 `locale`、`selectorAliases`、`pathAliases` 适配；`name` 允许中文/本地化但不作为跨语言稳定键。

### 反复错误升级机制

写入 `core/document-system` 与 `core/document-maintenance`：

- 反复出现或被用户指出的错误 → 必须升级为：
  1. 一条短规则；
  2. 可执行 runbook；
  3. 根因/验证 record；
  4. 可行时增加自动检查或测试；
- 具体领域细节放领域主题，`core` 只规定升级机制；
- 不能只把问题留在会话摘要中。

## 三、Agent Skills 官方规范与 frontmatter

采用官方标准：

- <https://agentskills.io/specification>
- <https://github.com/agentskills/agentskills>
- 参考校验器：`skills-ref validate`

只允许六个 frontmatter 字段：

| 字段            | 约束                                                                                           |
| --------------- | ---------------------------------------------------------------------------------------------- |
| `name`          | 必填；1–64；非空且唯一；推荐小写 kebab-case，允许中文/本地化；不能含空白、路径分隔符或控制字符 |
| `description`   | 必填；1–1024；写清“做什么 + 何时用”                                                            |
| `license`       | 可选                                                                                           |
| `compatibility` | 可选；提供时 1–500                                                                             |
| `metadata`      | 可选；仅字符串键到字符串值                                                                     |
| `allowed-tools` | 可选；实验性字段                                                                               |

强制约束：

- 删除 `NON_RULE_META_FIELDS` 顶层豁免；
- 顶层出现其他字段（`relatedRules`、`questions`、`keywords`、`updated`、`source`、`verify`、`kind` 等）直接失败；
- `questions`、`keywords`、`source` 取消，语义并入 `description`；
- `relatedRules` 统一由 source 配置或 `metadata` 字符串提供；
- `metadata` 严格校验字符串值，不允许数组/对象；
- 真正的 `.kilo/skills/<name>/SKILL.md` 严格按 Skill 目录结构；普通 `docs/**/*.md` 仅采用官方 frontmatter 契约，不伪装成完整 Skill 目录；
- 校验器加入 `allowed-tools`，移除非规则扩展字段豁免，补全正反例测试；
- 更新现有 `docs/reference/**`、`docs/records/**`、`docs/marketing/**` 等文档的 frontmatter。

## 四、索引模型与索引输出格式

### 分类判定

- 无 `index` 的 source → 内嵌索引规则文档，条目进入 `AGENTS.md`；
- 有 `index` 的 source → 外置索引非规则文档，生成独立索引文件；
- 不再用 `kind` 区分参考、手册、记录、归档；用途由目录、source 名称和 `description` 表达；
- `inline` 只表示正文直接写入 `AGENTS.md`，不等于内联索引；
- 除 README 外所有文档都必须有索引并最终从 `AGENTS.md` 到达；
- README、`AGENTS.md` 本身、生成的索引文件不参与被索引扫描；
- 外置索引文档必须通过 source 配置或 `metadata.relatedRules` 关联规则，禁止孤儿文档；
- 归档文档也必须有外置索引，并在 `description` 中标明“历史/已替代/仅追溯”。

### 索引格式与基准目录

规则内嵌索引：

```md
### 公共规则

按各条目 `description` 判断是否与当前任务相关；命中后读取基准目录下对应文件全文，未命中不必通读。

> 基准目录：`/repo/docs/agents`

- `<name>` — <description> — `<id>`
```

外置索引：

```md
# 项目参考

- 触发说明：核对当前架构、接口、清单和实现事实时使用（非规则）
- 基准目录：`/repo/docs/reference`

## 文档

- `<name>` — <description> — `<id>` — `<path>`
```

约束：

- 保留每组 `基准目录` 说明，不因条目格式调整而移除；
- 每个分组只声明一次绝对基准目录，不逐条重复；
- 多个 glob 必须共享同一基准目录；
- `id` 相对基准目录解析；外置索引额外提供相对仓库根的 `<path>`；
- 规则内嵌索引格式为 `<name> - <description> - <id>`；
- 外置索引格式为 `<name> - <description> - <id> - <path>`。

### 按 `name` 关联规则

- `relatedRules`、`always`、`inline` 等规则引用支持 `name` 或 `id`；
- 内部仍以规范 `id` 做路径匹配和定制配对；
- `name` 全局唯一，且不得与其他文档 `id` 冲突；
- 引用必须唯一匹配，不能模糊猜测；
- 匹配不到或多重匹配直接失败；
- 保留现有规则索引分组、custom 强制绑定、关联聚合指针等行为。

## 五、高内聚低耦合的文档归档

### 目录结构

```text
docs/
├── reference/
│   ├── architecture/
│   ├── design/
│   ├── release/
│   └── ...
├── runbooks/
│   ├── security/
│   ├── release/
│   └── ...
├── records/
│   ├── implementation-status.md
│   ├── execution-plan.md
│   ├── release/
│   └── ...
├── archive/
│   ├── plans/
│   ├── reviews/
│   └── research/
├── agents/                 # 公共规则 submodule
├── agents.custom/          # 定制/私有规则 submodule
├── agents.project/         # 项目规则
├── agents.local/           # 本机规则，不提交
├── marketing/              # 独立领域，外置索引
├── screenshots/            # 证据附件，不进入 Markdown 索引
└── README.md               # 人工导航，不索引
```

原则：

- 顶层按生命周期分，二级按领域分；
- 同一知识只有一个主归属，其他文档只引用不复制；
- 依赖方向单向：非规则文档 → `relatedRules` → 规则；规则不硬编码记录/手册路径；`local` 和 `records` 是叶子；
- 不强制每个经验拆成 rule + runbook + record + reference + local；默认只落一个主文档，反复发生再升级。

### 现有文档迁移

- `docs/reference/architecture/overview.md` → `docs/reference/architecture/overview.md`
- `docs/reference/architecture/responsive-adaptation.md` → `docs/reference/architecture/responsive-adaptation.md`
- `docs/reference/design/brand-identity.md` → `docs/reference/design/brand-identity.md`
- `docs/records/implementation-status.md` → `docs/records/implementation-status.md`
- `docs/records/execution-plan.md` → `docs/records/execution-plan.md`
- `docs/records/subrepo-manager-execution-plan.md` → 未完成前放 `docs/records/`，完成后归档
- 已完成的规则发布方案、调研、主题抽取评审 → `docs/archive/plans|research|reviews/`
- 混合型文档拆分：稳定设计进 `reference`，进度与证据进 `records`
- 使用 `git mv` 保留历史，更新所有引用和 `relatedRules`，补齐 Agent Skills frontmatter；
- 规则子仓内引用旧路径的文档同步更新，必要时保留短期跳转。

### npm 网页端与通行密钥经验

- 通用安全规则 → `security` 主题：通行密钥/2FA/验证码/扫码必须由用户本人完成；先暂停并等“我在了”；不得绕过、索取验证码、反复关闭或重开验证页面；不得使用隔离浏览器代替用户正常浏览器。
- npm 发布规则 → `release` 主题：Trusted Publisher、OIDC、发布校验等策略，不重复浏览器细节。
- 通用人工验证手册 → `docs/runbooks/security/human-verification.md`。
- npm 专用手册 → `docs/runbooks/release/npm-trusted-publisher.md`。
- 纠错记录 → `docs/records/release/npm-web-operation-incidents.md`。
- 本机规则 → `docs/agents.local/browser-env.md`（不提交）。
- npm CLI 易错点 → `release` 规则/runbook/记录：公网 npm 命令必须显式同时指定 `--registry https://registry.npmjs.org/` 和 `--@uilo:registry=https://registry.npmjs.org/`；版本 bump、发布顺序、失败恢复和验证方式。

## 六、营销文档改造

### 现状

- `docs/marketing/` 共 46 篇 Markdown；
- 4 篇 README 作为人工入口（排除）；
- 19 篇 `docs/marketing/experiments/rule-compliance/rules/**` 为实验夹具（排除）；
- 23 篇实际营销文档当前没有生成索引、没有关联 `promotion`、不会从 `AGENTS.md` 到达。

### 配置

```ts
{
  name: '营销资料',
  desc: '制作、修改或复盘 Uilo 推广内容、渠道和素材时使用（非规则）',
  glob: 'docs/marketing/**/*.md',
  exclude: [
    '**/README.md',
    'docs/marketing/experiments/rule-compliance/rules/**',
  ],
  index: 'docs/marketing/index.md',
  relatedRules: ['promotion'],
  optional: true,
}
```

### 文档改造

- 23 篇营销文档只补官方 Skills 标准 `name` + `description`；
- 关系统一由 source 级 `relatedRules: ['promotion']` 提供；
- 不添加 `questions`、`keywords`、`updated`、`source`、`verify` 等顶层字段；
- `docs/marketing/README.md` 只保留定位、范围、素材命令和边界，不再维护重复文件清单；
- `docs/marketing/index.md` 自动生成、忽略、不提交、不参与扫描；
- 图片、视频、脚本作为附件或工具，不进入 Markdown 索引；
- 并行会话未提交的营销改动先核对归属，不能覆盖。

## 七、实施顺序与验证

1. 修改 `@uilo/config`；
2. 修改 `uilo-agents-md`；
3. 修改根仓 `.gitignore`、`scripts/check-minimal-agents.mjs`、`BOOTSTRAP.md`、pre-commit；
4. 迁移各子仓 `.gitignore` 与最小引导提交检查；
5. 拆分 `core` / `engineering` 主题并同步公共/定制规则仓；
6. 更新规则与 npm 经验文档；
7. 迁移现有参考/手册/记录/归档文档；
8. 改造 `docs/marketing`；
9. 运行配置包测试、CLI 包测试、`pnpm test:rules`、`pnpm agents:minimal:check`、根仓 build 实跑与索引/状态检查；
10. 版本 bump、发布与依赖/lockfile 更新（发版需明确授权）。

## 八、统一规则关联标准（补充）

- 所有规则关联统一解析为 canonical 规则 ID，引用支持规则 `name` 或 `id`，未命中或别名冲突直接失败。
- 关联来源合并生效并去重：source 级 `relatedRules`、文档级 `metadata.relatedRules`（字符串列表）、`custom` 同 ID 自动配对。
- `AGENTS.md` 规则条目下同时输出外置索引聚合入口与直接关联的非规则文档条目（`非规则文档：<name> — <path>`）。
- 外置索引仍保留 `<name> — <description> — <id> — <path>` 格式与每组 `基准目录` 说明。
- root `rules.totalLimit` 因直接关联条目调整为 32768，并已在实际根仓构建验证通过。
