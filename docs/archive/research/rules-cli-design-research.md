---
name: archive-rules-cli-research
description: 参考：追溯规则 CLI 设计调研与历史命令方案时使用（历史归档，非现行依据）。
metadata:
  relatedRules: 'core/document-maintenance'
---

# AGENTS.md Builder（`uilo-agents-md`）命令设计调研与优化方案

> 日期：2026-12-21（2026-12-30 注：规则挂载已由软链改为原生 `.gitmodules` + `update = none` + 通用 `uilo-subrepo`，软链与 `rules:link` 仅作为历史记录）
> 范围：`@uilo/cli-agents-md` 的命令结构、选项、别名、输出格式、退出码、帮助与迁移路径；含最终实施记录。
> 方法：核对当前源码与仓库内调用面，调研 CLI 设计指南、同类检查工具和 Node CLI 框架官方文档；调用面统计使用 `rg` 扫描仓库内 `package.json`。
> 状态：已实施（2026-12-21）；第 9 节为定位修订（AGENTS.md Builder，默认 `build`），第 12 节为旧命令兼容移除（仅保留 `build` / `check`）；与旧 `check` 默认 / `fix` / 旧命令兼容表述冲突处以第 9、12 节为准。

## 1. 结论

**有更优方式，且不需要更换 Commander。**

当前主要问题不是参数解析库能力不足，而是命令契约不统一：

- 7 个平级命令中，`check` / `validate` / `check-rules` / `index` / `agents` 语义重叠，`index` 和 `agents` 又靠 `--write` / `--check` 在读写模式间切换；`check-i18n` 的别名 `ci` 容易被理解为 CI，而不是“检查 i18n”。
- 短别名与短选项冲突：`index` 的 `-c` 是布尔 `--check`，`check-i18n` 的 `-c` 却是带值的 `--component`；`-s` 在 `validate` 是 `--state`，在 `agents` 是 `--strict`。`src/cli-args.mjs` 不得不用手写扫描来判断命令位置，新增命令或选项时容易出错。
- 只读与写没有分离：114 个 `package.json` 声明 `test:rules`，其中 110 个串联 `index --write && validate && check-rules && index --check && check`。`index --write` 后紧跟 `index --check`，后者恒过，且违反 `docs/agents/core/document-system.md` 中“`test:rules` 只校验不写”的约定。
- 命令承诺与行为不一致：`--json` 被所有命令声明，但多数命令没有结构化输出；大量失败信息硬编码中文，`--lang` 只覆盖部分摘要；退出码只有 `0/1`，用法或配置异常没有独立码 `2`。
- `index` 检查模式下 `AGENTS.md` 缺失只提示并返回 `0`，CI 可能在产物缺失时仍然通过；`index --check` 与不带选项的 `index` 行为相同，而 `--write` 与 `--check` 同时出现时静默按写入处理。

推荐采用静态检查工具的 **`check` / `fix` 模型 + facet 选择**：

- `uilo-agents-md` 无子命令等价于 `uilo-agents-md check`：只读、聚合当前目标适用的所有检查，默认适合本地和 CI。
- `uilo-agents-md fix`：显式执行安全修复（首版生成 `AGENTS.md`、同步子仓规则索引），支持 `--dry-run`，幂等；之后再跑检查报告剩余问题。
- 全局选项收敛到根命令（`--root` / `--lang` / `--json` 等），具体检查通过 `--only` / `--skip` 选择；不再保留每个命令重复选项和各短别名。
- 用 Commander 自带的 `isDefault`、`optsWithGlobals`、`Option.conflicts`、`exitOverride` 等能力取代手写 argv 重排；定义统一的诊断模型，让所有命令共享人类/JSON 输出和退出码。
- 旧命令作为隐藏的兼容适配器保留一个弃用周期，逐步把仓库内脚本迁移到 `uilo-agents-md check` / `fix`。

## 2. 现状代码事实

| 问题                                                                                                                        | 证据                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 7 个平级命令、选项逐命令重复                                                                                                | `packages/cli/packages/agents-md/src/cli.mjs:123-290`                                                             |
| 命令短别名包含 `ci`、`cr`、`cs`、`c` 等易混名称                                                                             | `packages/cli/packages/agents-md/src/cli-args.mjs:1-16`                                                           |
| `-c` 同时作为 `index --check` 布尔值和 `check-i18n --component` 带值参数；`-s` 同时为 `--state` / `--strict`                | `src/cli.mjs:159,238,143,161,183`；`src/cli-args.mjs:18-31`                                                       |
| 手写 `normalizeCliArgv` 扫描并重排命令位置，依赖全局 `VALUE_OPTIONS` 猜测哪个选项带值                                       | `src/cli-args.mjs:35-66`                                                                                          |
| `index` 不带 `--write` 落入 `cmdCheck`；`--check` 没有独立分支，`--write` 优先；`--no-local` / `--state` 在检查分支未被使用 | `src/commands.mjs:16-41,57-70,72-92`                                                                              |
| `AGENTS.md` 缺失时 `cmdCheck` 只打印提示并返回 `0`                                                                          | `src/commands.mjs:29-32`                                                                                          |
| `agents` 的 `--write` 优先于 `--check`                                                                                      | `src/cli.mjs:188-195`                                                                                             |
| `--json` 无结构化输出、失败信息大量硬编码中文                                                                               | `src/cli.mjs:35-112`；`src/commands.mjs:43-55,86-88`                                                              |
| `test:rules` 链式调用 `index --write`；仓库内 114 个 `package.json` 声明 `test:rules`，110 个使用该链式形态                 | 根 `package.json:61`；`packages/cli/packages/agents-md/package.json:24`；其余 `packages/**/package.json` 统计结果 |
| `lint-staged` 在同一个钩子里先 `index --write` 再 `index --check`                                                           | `packages/cli/packages/config/src/lint-staged/lint-staged.config.mjs:14-19`                                       |
| 文档约定 `test:rules` 只校验不写，与实际脚本不一致                                                                          | `docs/agents/core/document-system.md`“生成逻辑放 postinstall…”节                                                  |

## 3. 公开资料调研摘要

调研范围包括行业 CLI 指南、同类检查/格式化工具、CLI 框架官方文档与设计规范。

| 来源                                                                                                                   | 关键结论                                                                                                                                                                                                                                                       | 对本项目的启发                                                                                                           |
| ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| [Command Line Interface Guidelines](https://clig.dev/) / [中文版](https://sunbk201.github.io/cli-guidelines-zh/)       | 子命令保持一致；多级子命令用“名词 + 动词”且避免两层以上；不要有歧义或相似名称；优先 flags、提供完整长选项、少用单字母短选项；参数/选项/子命令尽量与顺序无关；`--json`、`-n/--dry-run` 等遵循通用名称；stdout 输出数据、stderr 输出消息；退出码映射主要失败类型 | 当前 7 个命令的名称、`ci` 别名和冲突短选项违背一致性；应使用长选项和少量命令；把 `--json`、退出码、help 示例作为契约实现 |
| [Heroku CLI Style Guide](https://devcenter.heroku.com/articles/cli-style-guide)                                        | topic 用复数名词、command 用动词；优先 flags 而非位置参数；`--json` / `--terse` 提供稳定机器输出；action 输出走 stderr；输出格式一旦发布应避免破坏脚本                                                                                                         | 命令名称应表达资源或动作且可预测；机器输出要稳定；人类进度与诊断不要污染 JSON                                            |
| [ESLint CLI Reference](https://eslint.org/docs/latest/use/command-line-interface)                                      | 单一主入口，默认检查；`--fix` / `--fix-dry-run` 显式写文件；`--format` / `--quiet` / `--max-warnings` / `--no-color` 等选项处理模式；配置文件优先于大量命令行参数                                                                                              | 不需要为每个检查阶段增加一个子命令；默认只读 + 显式修复更符合检查工具习惯；低频实现参数不占主帮助                        |
| [Prettier CLI](https://prettier.io/docs/cli)                                                                           | 单一入口；默认只读检查，`--check` 返回 `1`，`--write` 显式改写；退出码 `0/1/2`；`-l` 用于列出差异文件                                                                                                                                                          | `check` 与 `fix` 分离，`fix` 作为唯一常规写入入口；`0/1/2` 退出码应成为基础契约                                          |
| [Ruff Linter](https://docs.astral.sh/ruff/linter/)                                                                     | `ruff check` 是主入口，`--fix` 可选；退出码 `0` 正常/已修复，`1` 发现违规，`2` 配置、CLI 参数或内部错误；明确说明该约定与 ESLint、Prettier、RuboCop 一致                                                                                                       | 采用 `check` + `fix`；不要把用法错误与校验失败混为 `1`；`--exit-zero` 等可作为后续高级选项                               |
| [Biome CLI](https://biomejs.dev/reference/cli/)                                                                        | `check` / `lint` / `format` 分域命令 + `ci`；`check --write/--fix`；共享全局 flags；`--reporter=json/github/gitlab/junit/sarif`；`--staged` / `--changed` / `--since`；`--config-path`                                                                         | 最接近本项目的蓝图：默认 `check` 只读、`fix` 显式写、全局选项共享、统一 reporter；分域与按文件范围选择可在后续扩展       |
| [oclif Topics](https://oclif.io/docs/topics) / [Commands](https://oclif.io/docs/commands)                              | 子命令可嵌套进 topic，但即便大型 CLI 也通常不建议超过 1–2 层；命令可声明 JSON flag 并自动抑制普通日志                                                                                                                                                          | 两级 topic 适合资源很多时，但本项目当前规模用 `check/fix` + facets 更轻；JSON 模式必须自动抑制人类日志                   |
| [Commander.js Readme](https://github.com/tj/commander.js)                                                              | 选项默认可在子命令前后识别；支持 `isDefault: true`、`optsWithGlobals()`、`hidden`、`Option.conflicts()` / `.env()` / `.choices()`、`showGlobalOptions`、`exitOverride`、`program.error(..., { exitCode: 2 })`                                                  | 当前手写 argv 归一化可用框架能力取代；保留 Commander，不引入更重框架                                                     |
| [Microsoft System.CommandLine 设计指导](https://learn.microsoft.com/en-us/dotnet/standard/commandline/design-guidance) | 有子命令的父命令应作为分组而非动作；动作命令用动词、选项用名词；尽量少定义短别名，避免与其他工具常用短选项含义冲突；统一小写 kebab-case 与复数形式                                                                                                             | 不要用 `index` / `agents` 这类名词承担读写动作；移除 `-c` / `-s` / `-v` 等冲突短别名；命令名统一小写 kebab-case          |

### 3.1 方案候选对比

| 方案                                       | 形态                                                                                                                                     | 优点                                                                                                                | 代价                                                                          | 结论                           |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------ |
| A. 保留 7 命令只清理选项                   | `check` / `validate` / `check-rules` / `index` / `agents` / `check-i18n` / `check-sub-components`                                        | 迁移成本最低                                                                                                        | 语义重叠、文档难解释、脚本仍要多次调用、别名与模式开关问题仍在                | 不推荐                         |
| B. 静态检查工具式 `check` / `fix` + facets | `uilo-agents-md check`（默认）、`uilo-agents-md fix`；`--only` / `--skip` 选择 `rules`、`agents`、`components`、`i18n`、`sub-components` | 命令面最小；默认只读，CI 安全；单进程聚合 5 步；与 ESLint/Ruff/Prettier/Biome 习惯一致；可统一 JSON/退出码/诊断模型 | 需要兼容适配层；团队要学习 facet 名称                                         | **推荐**                       |
| C. 名词 topic + 动词命令                   | `rules check`、`agents sync`、`components check`                                                                                         | 概念分组清晰，适合检查域很多且各自需要独立选项时                                                                    | 需要两层命令；当前只有 5 类检查，增加命令数和帮助复杂度；仍要处理预置聚合问题 | 后续扩展时再考虑               |
| D. 拆分两个 CLI                            | `uilo-agents-md` 只做规则/AGENTS，组件 i18n/subComponents 独立包                                                                         | 产品边界最干净，包职责单一                                                                                          | 新增二进制与安装依赖；114 个脚本与文档需同步；当前组件检查规模不足以抵消成本  | 暂缓，观察组件检查增长后再评估 |

## 4. 推荐目标命令面

### 4.1 顶层命令

```bash
uilo-agents-md                 # 等价于 uilo-agents-md check
uilo-agents-md check [options] # 只读：运行当前目标适用的全部检查
uilo-agents-md fix [options]   # 显式执行安全修复，可 --dry-run
```

- `check` 永不改写 `AGENTS.md` 或其他受版本控制的生成物；缓存等内部状态可使用独立 state 目录。
- `fix` 只做安全、幂等的确定性修复；首版负责重新生成根 `AGENTS.md` 与同步子仓规则索引。修复后重新校验并报告剩余问题。
- `fix --dry-run` 只列出将发生的变化；真正需要 CI 判断是否有问题时使用 `check`，不使用 `fix`。
- 暂不新增 `explain` / `init` 等命令；后续确需规则详情或迁移入口时再增加。

### 4.2 检查 facet

`check` / `fix` 用 `--only <list>` 和 `--skip <list>` 选择检查域；未指定时按目标自动启用适用 facet。

| facet            | 对应旧命令                | 检查内容                                                                                                                                         | `fix` 是否可修复              |
| ---------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| `rules`          | `validate`、`check-rules` | frontmatter / 配置 / 重复 id 与 name / `AGENTS.md` 体积；链接、主题目录、submodule 挂载、明文令牌、`AGENTS.project` 头部、kit `.gitmodules` 形态 | 否                            |
| `agents`         | `index`、`agents`         | 根 `AGENTS.md` 与规则源一致性；加 `--workspace` 后纳入嵌套规则仓 `AGENTS.md` 同步、规则脚本 / 依赖、规则 submodule 注册、project 模板行检查      | 是（生成 / 同步 `AGENTS.md`） |
| `components`     | `check` 的组件结构部分    | 组件目录的 `AGENTS.md` / `tests` / 示例及英文示例配套等                                                                                          | 否                            |
| `i18n`           | `check-i18n`              | 组件 i18n 语言包与示例文案                                                                                                                       | 否                            |
| `sub-components` | `check-sub-components`    | 复合组件 `subComponents` 清单与实现约定                                                                                                          | 否                            |

设计约束：

- `check` 在根仓运行 `rules` + `agents`；在组件目标自动启用适用检查。`agents` 默认只检查当前仓库；`--workspace` 显式把 `packages/**` 下的嵌套规则仓纳入检查与修复，避免普通检查隐式深扫整个工作区。
- `--only` / `--skip` 同时出现同一 facet 时直接报用法错误（退出码 `2`），不做静默覆盖。
- `fix` 默认执行可修复项，完成后重新检查并报告剩余问题；若选中的 facet 没有可修复项则仅做只读检查，不静默忽略。

### 4.3 全局选项与命令选项

全局选项只定义一次，放在根命令，子命令帮助通过 Commander `showGlobalOptions` 展示：

| 选项                           | 作用                                                                                                            |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `--root <dir>`                 | 目标仓库或组件目录，默认当前目录；统一替代旧 `--component`，组件模式通过 `package.json` 的 `uilo.name` 自动识别 |
| `--lang <locale>`              | 人类可读文案语言；JSON 结构不随语言改变                                                                         |
| `--json`                       | stdout 输出单个 JSON 文档；日志、告警、弃用提示写 stderr                                                        |
| `--no-color`                   | 禁用 ANSI 颜色（若启用颜色输出），同时遵循 `NO_COLOR` 与非 TTY 规则                                             |
| `-h, --help` / `-V, --version` | 保持标准含义                                                                                                    |

命令选项：

| 命令                 | 选项                                             | 说明                                                               |
| -------------------- | ------------------------------------------------ | ------------------------------------------------------------------ |
| `check`              | `--only <facets>` / `--skip <facets>`            | 选择或排除检查域，值为逗号分隔 facet 列表                          |
| `check`              | `--categories <list>`                            | 组件分类目录列表，替代旧 `check --components`，避免与 facet 名混淆 |
| `check`              | `--strict`                                       | 将 warning 提升为失败（退出码 `1`）；默认 warning 不失败           |
| `check`              | `--workspace`                                    | 把嵌套规则仓纳入 `agents` 检查                                     |
| `--no-local`（全局） | 规则收集时排除本地规则；低频但有语义，保留长选项 |
| `fix`                | `--dry-run`                                      | 只输出计划，不写文件；有待修复项时仍返回 `1`，CI 应使用 `check`    |
| `fix`                | `--only <facets>`                                | 限定可修复的 facet，默认全部可修复项                               |
| `fix`                | `--workspace`                                    | 同步嵌套规则仓的 `AGENTS.md`                                       |

简化与移除：

- 删除 7 个命令短别名（`c` / `v` / `i` / `a` / `cr` / `cs` / `ci`）与所有冲突短选项（`-c` / `-C` / `-s` / `-S` / `-f` / `-l` / `-j` / `-e` / `-N` 等），只保留标准短选项（`-h` / `-V`，以及可选的 `-n` / `-q`）。
- 删除 `--write`、`--check` 模式开关；读写由命令区分。
- 移除 `--component`，统一走 `--root`；`--lenient` 不进入主帮助，仅作为 `fix` / 旧 `agents` 的隐藏兼容选项供工作区初始化使用。
- `--state`、`--file`、`--components` 属于低频或兼容选项，通过隐藏高级选项保留，不进入主帮助与自动生成文档。
- 旧命令保留为隐藏兼容命令（不出现在主帮助，可输出 stderr 弃用提示），映射关系见下表；完成迁移后按弃用周期删除。

### 4.4 旧命令到新命令的映射

| 旧命令                                                    | 新命令                                                    |
| --------------------------------------------------------- | --------------------------------------------------------- |
| `uilo-agents-md` / `uilo-agents-md check`                 | `uilo-agents-md check`                                    |
| `uilo-agents-md validate`                                 | `uilo-agents-md check --only rules`                       |
| `uilo-agents-md check-rules`                              | `uilo-agents-md check --only rules`                       |
| `uilo-agents-md index` / `uilo-agents-md index --check`   | `uilo-agents-md check --only agents`                      |
| `uilo-agents-md index --write`                            | `uilo-agents-md fix --only agents`                        |
| `uilo-agents-md agents` / `uilo-agents-md agents --check` | `uilo-agents-md check --only agents --workspace`          |
| `uilo-agents-md agents --write`                           | `uilo-agents-md fix --only agents --workspace`            |
| `uilo-agents-md agents --dry-run ...`                     | `uilo-agents-md fix --only agents --workspace --dry-run`  |
| `uilo-agents-md check-i18n [--component dir]`             | `uilo-agents-md check --only i18n [--root dir]`           |
| `uilo-agents-md check-sub-components [--component dir]`   | `uilo-agents-md check --only sub-components [--root dir]` |

兼容适配器必须通过新的统一运行器调用对应 facet，但保留旧语义直到弃用周期结束；避免在适配器里复制一套校验逻辑。旧 `check` 原本仅执行结构检查，迁移期可按 facet 组合精确复现，主版本切换后默认 `check` 执行全部适用检查。

### 4.5 帮助与示例

建议主帮助只列出两个正式命令，先给示例，再列全局选项；子命令帮助显示全局选项与适用 facet：

```text
Usage: uilo-agents-md [options] [command]

Uilo rules and component checks

Options:
  --root <dir>       Target repository or component directory (default: cwd)
  --lang <locale>    Human-readable output language (default: en-US)
  --json             Output machine-readable diagnostics to stdout
  --no-color         Disable ANSI colors
  -h, --help         display help for command
  -V, --version      output the version number

Commands:
  check [options]    Run all applicable checks without writing files (default)
  fix [options]      Apply safe fixes such as regenerating AGENTS.md
  help [command]     display help for command

Examples:
  $ uilo-agents-md check
  $ uilo-agents-md check --only rules,agents --json
  $ uilo-agents-md fix --root . --dry-run
```

### 4.6 输出与退出码契约

统一诊断模型建议包含：`code`（稳定机器码，例如 `rules/frontmatter-missing-name`、`agents/outdated`）、`severity`（`error` / `warning`）、`path`、可选 `line`、`message`（面向人，可按 `--lang` 本地化）与可选 `fixable`。人类与 JSON reporter 共用该模型，禁止在命令处理器里直接拼装输出。

- stdout：人类模式的成功摘要，或 `--json` 时的单个 JSON 文档；JSON 模式必须抑制人类日志，保证 stdout 可直接 `jq` 解析。
- stderr：错误、warning、进度/动作信息、弃用提示；`--json` 时同样不得混入 stdout。
- JSON 文档建议保持稳定结构：

```json
{
  "schemaVersion": 1,
  "ok": false,
  "summary": { "errors": 1, "warnings": 0, "fixed": 0 },
  "diagnostics": [
    {
      "code": "agents/outdated",
      "severity": "error",
      "path": "AGENTS.md",
      "message": "AGENTS.md 与规则源不一致",
      "fixable": true
    }
  ]
}
```

- 退出码：`0` 成功或修复后无剩余问题；`1` 存在校验失败或修复后仍有未解决问题；`2` 用法错误、参数冲突、参数解析失败、配置无法读取或内部异常。由 Commander `exitOverride` / `program.error(..., { exitCode: 2 })` 统一映射。

## 5. 实现建议与迁移路径

### 5.1 内部结构

1. 定义 facet/check runner 与诊断模型：每个 facet 返回诊断列表，可选提供 `fix` 回调；`check` 聚合执行，`fix` 执行修复后重新检查。
2. 抽离命令处理器中的输出、退出和 i18n 逻辑到统一 reporter；删除 `cli.mjs`、`commands.mjs`、`agents.mjs`、`rules-check.mjs` 中分散的 `console` 格式化与硬编码错误文本。
3. 用 Commander 根命令注册全局选项，子命令通过 `optsWithGlobals()` 读取；使用 `Option.conflicts()` 处理互斥参数、`isDefault: true` 实现默认 `check`、`showGlobalOptions` 展示全局选项、`showSuggestionAfterError` 提升可发现性。删除 `cli-args.mjs` 中手写命令位置扫描与 `normalizeCliArgv` / `normalizeI18nArgv`（`--lang` 由根选项解析；解析器自身错误文案可保持 Commander 默认）。
4. 补齐测试：默认命令、全局选项前后位置无关、未知选项与参数冲突退出 `2`、`check` 不写文件、`fix` 幂等、`fix --dry-run` 不落盘、`--json` 仅输出合法 JSON 且 `--lang` 不影响机器字段、旧命令映射与弃用提示。

### 5.2 仓库内迁移顺序

1. **先落新运行器与隐藏旧命令适配器**：新 `check` / `fix` 可用，旧命令继续工作并输出弃用提示；不一次性改 114 个脚本。
2. **更新入口脚本**：根 `postinstall`（`scripts/init-workspace.mjs`）执行 `fix --only agents --workspace --lenient`；`test:rules` 改为只读的 `uilo-agents-md check`（根仓按旧范围使用 `check --only rules,agents --workspace`，kit 父仓使用 `check --only rules,agents,components --categories ...`）；`rules:agents` / `rules:sync` 写操作用 `fix --only agents --workspace`，检查用 `check --only agents --workspace`；`lint-staged` 规则块改为一次 `check`（需要修复时显式 `fix`），不再在同一钩子里先写后查。
3. **批量收敛 `package.json`**：将现有 5 段链替换为单条 `uilo-agents-md check`；仓库内 113 个相关脚本已收敛，生成产物由 postinstall/显式 `fix` 负责。同步更新规则文档、`content/zh-CN.md`、`content/en-US.md`、README 生成物及 docs 工具对隐藏命令的过滤。
4. **移除旧接口**：当前短别名已移除，旧命令保留为隐藏兼容适配器并输出弃用提示；完成弃用周期并确认仓库内外无调用后再删除旧命令。后续发布说明需明确破坏性变化与替换命令，按项目版本策略处理版本号与锁文件/依赖。

### 5.3 验收标准

- `uilo-agents-md --help` 仅展示 `check` / `fix`（及 `help`），主帮助有常用示例；子命令帮助展示全局选项。
- `uilo-agents-md check` 在根仓、组件仓、含嵌套规则仓的父仓均不修改受版本控制的文件；`--workspace` 决定是否纳入嵌套规则仓。
- `uilo-agents-md fix` 连续执行两次，第二次无变更且退出 `0`；`fix` / `fix --dry-run` 在 `--workspace` 下同步或预览嵌套规则仓。
- `--json` 在所有正式命令和失败场景均输出单个合法 JSON 文档；stderr 不污染 stdout；退出码严格为 `0/1/2`。
- 旧命令兼容适配器覆盖映射表且测试通过；仓库内 `test:rules` 脚本不再包含 `index --write` / `index --check` 链式组合。
- `pnpm test`（agents-md 包）、根仓规则相关测试与 `pnpm test:rules` 通过。

## 6. 暂缓与后续选项

- `--changed` / `--staged`（类似 Biome）：当前规则与组件检查依赖整仓关系，先保证语义清晰，后续有大型仓库增量检查需求再加。
- `--format=github|sarif` 等 CI reporter：先兑现现有 `--json` 契约，后续按 CI 集成需求扩展 `--reporter`。
- `uilo-agents-md explain <id>`、`--config <path>`、`--quiet` / `--verbose`：不是当前痛点，不进入首轮改造。
- 组件检查独立成 `uilo-kit` 或 oclif 插件体系：待组件检查规模、发布节奏或复用方明显增长后再评估，避免现在增加包和迁移成本。

## 7. 参考来源

- CLI Guidelines（clig.dev）：https://clig.dev/ ；中文译版：https://sunbk201.github.io/cli-guidelines-zh/
- Heroku CLI Style Guide：https://devcenter.heroku.com/articles/cli-style-guide
- ESLint CLI Reference：https://eslint.org/docs/latest/use/command-line-interface
- Prettier CLI：https://prettier.io/docs/cli
- Ruff Linter（含退出码）：https://docs.astral.sh/ruff/linter/
- Biome CLI Reference：https://biomejs.dev/reference/cli/
- oclif Topics：https://oclif.io/docs/topics ；Commands：https://oclif.io/docs/commands
- Commander.js Readme：https://github.com/tj/commander.js
- Microsoft System.CommandLine Design Guidance：https://learn.microsoft.com/en-us/dotnet/standard/commandline/design-guidance

## 8. 实施记录

- Rules 包：新增 `src/check-runner.mjs`（诊断/facet/只读 check 与幂等 fix 运行器）、`src/report.mjs`（人类 + JSON reporter）；重写 `src/cli.mjs` 使用 Commander 根级全局选项、默认 `check`、隐藏旧命令适配器与 `0/1/2` 退出码；删除 `cli-args.mjs`、`commands.mjs` 与旧 `cli-args` 测试。
- 输出契约：`--json` 输出单个 `{ schemaVersion: 1, command, ok, facets, summary, diagnostics, fixes?, dryRun? }` 文档到 stdout；日志、警告、弃用提示走 stderr；默认英文，`--lang zh-CN` 覆盖人类文案。
- 工作区语义：`--workspace` 显式控制嵌套规则仓的检查与修复；根 init-workspace 使用 `fix --only agents --workspace --lenient`，组件/kit 检查不受嵌套子仓既有问题干扰。
- 仓库迁移：113 个 `package.json` 的 `test:rules` 收敛为 `uilo-agents-md check`（kit 父仓保留 `--only rules,agents,components --categories ...` 范围）；根脚本、`rules` 脚本、lint-staged 与 `init-workspace` 改用 `check` / `fix`；旧命令继续作为隐藏兼容适配器输出弃用提示。
- 文档与工具：更新 agents-md 包双语内容与自动生成 README；更新规则父仓/核心规则与架构文档中的命令示例、统一 `uilo.config.*` 的 `rules` 段说明与 docs 架构方案的 CLI/API/插件协议章节；Uilo Press CLI 静态解析器跳过 `{ hidden: true }` / `{ noHelp: true }` 命令并补充测试，使自动生成的命令文档不包含旧命令；审查报告标注为历史基线。
- 验证：agents-md 包 41 项测试、lint、format 通过；press 包 71 项测试与新增隐藏命令解析测试通过；config 包 44 项测试通过；根仓 38 项规则脚本测试通过；根仓 `pnpm test:rules` 全链路通过（`check --only rules,agents --workspace`、软链校验、config/agents-md 包测试、根脚本测试、kit 组件与伪元素校验）；kit 父仓、badge 组件与 agents-md 包自身 `test:rules` 通过；`@uilo/cli` 父仓 `test:rules` 通过。
- 已知问题收尾：修复 7 个子仓（`packages/cli` 的 release/testing 与 5 个 kit 组件）的规则软链挂载并重新生成 AGENTS 索引；为 `src/index.d.mts` 的类型与成员补齐 `@en` 文案后，`uilo-press check --root packages/agents-md --standalone --readmes` 通过。修复 `discoverRuleRoots` 跳过名为 `docs` 的包的问题并补回归测试，使 `packages/cli/packages/press` 纳入工作区校验与索引更新。旧命令的隐藏兼容适配器仍覆盖 `validate`、`index --write/--check`、`check-i18n`、`check-sub-components`。
- 全量同步收尾：113 份 `rules.config.*` 迁移为 `uilo.config.*` 的 `rules` 段并删除旧文件；`@uilo/cli-agents-md` 改由 `@uilo/config/docs` 的 `loadUiloConfig` 读取（保留 legacy 兜底），`scripts/init-workspace.mjs` 不再生成 `rules.config.mjs`，删除废弃的 `scripts/migrate-rules-config.mjs`。规则父文档副本、规则/架构文档与配置示例同步更新；`@uilo/cli` 的 release/testing 与 108 个包内 `docs/agents/AGENTS.md` 副本同步。
- docs 调用方收尾：76 个 kit 组件包的 `docs:gen` 改为 `uilo-press readme --root .`，升级 `@uilo/cli-press ^0.5.0` / `@uilo/config ^0.2.19` 并更新各自独立锁文件；`packages/kit/scripts/sync-readmes.mjs` 改用显式 `readme` 命令；kit 父仓锁文件同步；`@uilo/docs` 静态解析隐藏命令行为已写入文档并重新生成 README 与 CLI 文档站点。
- 验证补充：agents-md 包 42 项测试、press 包 71 项测试、config 包 44 项测试、根仓规则脚本 39 项测试、kit 脚本 59 项测试、根仓 `pnpm test:rules` 全链路通过；`pnpm --filter @uilo/cli test:rules`、`packages/kit`、badge 组件与 agents-md 包自身 `test:rules`/`docs:gen` 通过；rules 与 press 包 standalone 文档校验通过。
- 发布与依赖同步：`@uilo/config@0.2.20`（lint-staged 新命令）、`@uilo/cli-agents-md@0.3.0`（`check`/`fix` 新契约）、`@uilo/cli-press@0.5.1`（隐藏命令文档过滤）已发布到本地 Verdaccio；内置调用方依赖范围统一升级为 `@uilo/config ^0.2.20` / `@uilo/cli-press ^0.5.1` / `@uilo/cli-agents-md ^0.3.0`，各包独立锁文件与工作区锁文件同步解析到新版本。

## 9. 定位修订：AGENTS.md Builder（2026-12-21）

`@uilo/cli-agents-md` 的核心职责是**按配置构建规则文档**，不是规则校验器；因此包名与 `uilo-agents-md` 命令保持不变，文档定位改为“AGENTS.md Builder”，主命令与默认命令调整为构建。

- **配置**：`uilo.config.*` 的 `rules.outputs` 声明输出文件，仅允许 `AGENTS.md` / `CLAUDE.md`，省略默认 `['AGENTS.md']`；`always` 生成必读门禁，`resident` 内联正文，三层规则源与 `AGENTS.project.md` / `AGENTS.local.md` 组装同一份规则文档。非法、空数组或重复 outputs 作为配置校验错误。
- **默认命令**：`uilo-agents-md` / `uilo-agents-md build` 默认构建配置的全部输出（原子写入、幂等、`--dry-run` 不落盘；`--workspace` 同步嵌套规则仓）；`--json` 输出 `command: "build"`，`facets: []`，附 `fixes`。build 不执行规则结构 / 组件 / i18n 校验。
- **显式校验**：`uilo-agents-md check` 保留为只读校验与 CI 门禁，聚合 `rules` / `agents` / `components` / `i18n` / `sub-components` facets；`agents` 与 `rules` 校验配置的全部规则文档（缺失或不一致按错误报出）。
- **兼容（已由第 12 节移除）**：`fix` 曾降为隐藏兼容命令（映射 `build`，输出弃用提示）；旧 `validate` / `index` / `agents` / `check-i18n` / `check-sub-components` 适配器曾保留；`test:rules` 等 CI 脚本继续显式调用 `uilo-agents-md check`，不依赖默认命令。
- **调用方**：根 `scripts/init-workspace.mjs`、`rules:agents` / `rules:sync` 改用 `build`；`docs/agents/core`、规则父仓、`docs/reference/architecture/overview.md`、Rules 包中英文文档与类型声明同步。

## 10. 附加扩展：自定义 Skills 目录索引（已实现）

定位：Skill 接入是**非核心附加能力**；核心仍是规则文档构建、上下文分层与索引。面向已有统一 `skills/` 存储、但各 Agent 原生 Skill 目录约定不同的项目，不搬迁、不复制、不安装、不分发 Skill，只把已有 Skill 的元数据编入规则文档的独立索引。

- **配置**：`rules.skills` 为分组列表，每项 `{ name, glob, exclude? }`（一个 glob 一个组；也允许字符串简写，组名取 glob、基准取静态前缀）；glob 为根相对模式，支持 `*` / `**` / `?` / `{a,b}` 等与 `exclude` 排除模式；例如 `skills: [{ name: '项目 Skill', glob: 'skills/*' }, { name: 'Kit Skill', glob: 'packages/kit/skills/*' }]`。禁止绝对路径、`..` 越界与软链逃逸仓库。
- **匹配语义**：glob 命中 `SKILL.md` 直接收录；命中目录时只读取该目录根 `SKILL.md`（不递归扫资源目录；深层 Skill 用 `skills/**/SKILL.md` 显式匹配）。先应用正向模式再去重，`!` 排除优先；按 `name`、路径稳定排序。正向模式未命中任何 `SKILL.md` 或同一 `name` 重复时校验失败；纯排除模式未命中不报错。
- **输出**：与规则索引分开生成 `## Skill 索引（按需）`，每个 glob 分组独立子段并只声明一次绝对基准目录；只列 `name — description` 与相对分组基准目录的 `SKILL.md` 入口，不内联正文、不复制 `resources/`、不写入各 Agent 原生 skills 目录；Skill 索引不计入规则文档 16KB 正文上限。未配置 `rules.skills` 时不生成该段。
- **校验**：`rules` facet 校验 glob 形态、匹配结果、`SKILL.md` frontmatter 与 `name` / `description`（沿用 Skill 规范：kebab-case、长度限制、唯一 `name`）；`agents` facet 比较索引产物与当前 Skill 元数据，变化后 `build` 更新、`check` 报过期。
- **边界**：这是规则文档驱动的按需发现，不保证 Agent 原生 Skill 自动注册/自动调用；需要各 Agent 原生 skills 目录同步时另设分发适配器，不与核心定位混合。

## 11. 索引目录基准（已实现）

为支持全局与项目规则/Skill 同时接入时仍能被 Agent 正确解析，每个索引段使用**一个统一基准目录**，而不是逐条重复绝对路径。

- **规则索引段**：每个 glob 来源分组形成独立子段；子段顶部声明一个绝对基准目录（如项目根的 `docs/agents` 或规则仓根），条目继续只写相对 ID / 相对路径；`docs/agents.project` 等不同来源根使用独立分组或独立基准声明。
- **Skill 索引段**：每个 glob 分组形成独立子段并显示组名；子段顶部声明一个绝对基准目录（如项目 `skills/`）；Skill 条目只写 `name — description` 与相对入口 `SKILL.md`。
- **多 glob 分组**：不同 glob 即使命中同一父目录也不合并为同一池；每个分组单独展示、单独设基准目录，组内按 `name` / 路径稳定排序；跨组重复 `name` 视为校验错误。
- **全局 + 项目混合**：不同来源根不共用约定的相对基准，拆分为各自带绝对基准目录的分组；同一分组内只出现一次绝对目录，避免逐条重复。
- **生成物边界**：绝对基准仅写入本地生成的 `AGENTS.md` / `CLAUDE.md`（gitignored），不写回规则源、配置或提交产物；跨机器由各自 `build` 解析，源内容仍可移植。核心规则中“不写绝对路径”的旧约束已同步修订。
- **实现**：`index.mjs` 新增 `collectSkills` / `ruleOutputFiles` 与分组索引组装；`agents.mjs` 与 `check-runner.mjs` 在 build / check / workspace 链路接入 Skill 预检；配置类型在 `@uilo/config` 声明 `skills` 分组；核心规则、规则父仓 README 与 rules / config 包中英文文档同步；补充 Skill glob 分组、排除、越界、元数据、绝对基准、workspace 与 CLI 回归测试。

## 12. 旧命令兼容移除（2026-12-22）

旧命令迁移兼容层完成回收，`uilo-agents-md` 仅保留 `build` / `check` 两个命令。

- **CLI 清理**：删除隐藏旧命令 `fix`、`validate`、`check-rules`、`index`、`agents`、`check-i18n`、`check-sub-components`、短别名与 `--components` / `--lenient` / `--file` 兼容选项；删除 `warnDeprecated`、旧命令专用报告与语言文案、`agents.mjs` 的旧直连 CLI 入口，以及 `runAgents` 的 `lenient` 降级分支。旧命令或旧选项现在按未知命令/选项返回退出码 `2`。
- **调用方迁移**：`scripts/init-workspace.mjs` 改为 `uilo-agents-md build --workspace`；根仓移除 `rules:index` / `rules:validate` 旧脚本别名，其余脚本统一调用 `build` / `check`；规则包与根仓规则测试迁移到 `build`、`check --only rules|agents|i18n|sub-components`，并补充旧命令/旧选项移除回归测试。
- **文档同步**：agents-md 包中英文内容、README 与 CLI 文档站页面移除旧命令迁移表和隐藏兼容选项，改为说明旧命令已移除；文档体系 / 文档维护 / 规则父仓 README 中的 `validate` 表述统一改为 `check --only rules`；旧命令兼容不再作为契约或优势。

## 13. 统一文档源与生成物定稿（2026-12-22，取代第 10–11 节的分组设计；2026-12-29 扩展见第 14 节）

文档源统一为单一通用模型 `rules.sources`，规则、Skill 与其他 Markdown 共用扫描、元数据、ID、索引与校验流程；使用方式由可选 `desc` 说明，正文是否直接内联由 `inline` 决定。

- **通用文档源**：`sources: [{ name, desc?, glob, exclude?, inline? }]`；`name` 必填唯一，作为分组标题；`desc` 可选，仅在与默认使用方式不同（如 Skill）时覆盖默认说明；`glob` 必填（字符串或非空数组），`exclude` 可选；不区分规则 / Skill / 其他文档。
- **扫描语义**：`glob` / `exclude` 支持仓库根相对或仓库内绝对模式，禁止 `~`、`..` 与越界；非 inline 源必须含通配符且同组多个 glob 共享同一基准目录（第一个通配符前的静态前缀）；显式源未匹配 `.md` 报错，内置默认源允许缺失；跳过 `node_modules`、`.git`、构建/覆盖率目录、`templates` 与所有配置的非规则生成 `index` 路径，跟随规则软链挂载。
- **文档 ID 与路径**：文档 ID = `glob` 中通配符匹配到的路径段按顺序用 `/` 拼接并去掉 `.md`，无论多少通配符均不限制层级，固定字面段不进 ID；配置与规则源写仓库相对路径，本地 gitignored 生成物内全部解析为绝对路径。
- **inline 声明**：`inline: false`/省略全部进入索引，`inline: true` 整组内联，`inline: string[]` 按选择器只内联组内部分文档；选择器支持文档 ID（组内基准目录后的 ID）、仓库内相对/绝对 `.md` 路径与仓库根相对/绝对 glob，空数组与未匹配选择器报错。内联文档不进入索引；有 frontmatter 时同样校验并剥离为引用块说明，无 frontmatter（`AGENTS.project.md` / `AGENTS.local.md`）原文输出；与索引源重叠时 inline 优先，多个 inline 源、多个索引源或与 `always` 冲突报错。
- **`always` 匹配**：支持文档 ID（重复 ID 全部命中）、仓库根相对路径与仓库内绝对路径；命中结果按 `sources` 顺序展开并去重，门禁列出绝对文件路径；`always` 命中文档不进入索引；未命中跳过且不报错。
- **产物结构**：生成说明 → `# 必读门禁` → 各 inline 源正文（`sources` 顺序）→ `## 按需索引`（分组按 `sources` 顺序，组内按 ID / 路径排序）；每组只写一次绝对基准目录，条目只写 `- <文档 ID> — <description>`，不写入口路径；统一索引不计入 16 KB 正文上限。
- **默认源**：省略 `sources` 时使用内置默认源：`AGENTS.project.md`（inline，项目说明）、`docs/agents/**/*.md`（公共规则）、`docs/agents.custom/**/*.md`（项目定制）、`docs/agents.custom/private/**/*.md`（私有规则）、`docs/agents.project/**/*.md`（项目规则）、`docs/agents.project.custom/**/*.md`（项目规则定制）、`AGENTS.local.md`（inline，本地说明）、`docs/agents.local/**/*.md`（本地规则），以及共享/本机非规则源（见第 14 节）；规则仓默认 `**/*.md`（排除 README / AGENTS）。默认源均为可选源，缺失不报错；默认 `defaultRules` 显式携带 `limit: 16384` / `totalLimit: 32768` / `indexLimit: 120` / `purity: false`。
- **调用方与文档**：规则域配置、`rules` 包 tests 与文档全部迁移到 `sources` 模型；`uilo-agents-md` 中英文内容、README、config 中英文内容与 README、`docs/agents` 文档体系 / 文档维护 / 配置体系 / 架构与仓库、规则父仓 AGENTS / README、架构文档同步。
- **命令选项收尾**：移除已无效果的隐藏 `--state` 选项及其转发；清理 locale 中过时的全局 `help.state` / `help.categories` 文案；`--categories` 明确仅 `components` facet 生效。CLI 选项保留 `--root`（可选，默认 cwd）、`--lang`、`--json`、`--no-color`、`build --dry-run|--workspace`、`check --only|--skip|--categories|--strict|--workspace`。
- **文档补充**：rules / config 中英文内容与 README、规则父仓 README 与核心规则文档补充本版核心优势与设计思路（统一模型、内置默认开箱即用与显式全量声明、ID/索引省上下文、路径可移植、三级读取职责、集中预检与幂等）；默认配置修改统一改用 `@uilo/config` 的 `composeConfig` + `@uilo/config/rules` 导出的 `defaultRules` / `defaultRulesRepo` 与 `ops` / `customize`，不再手抄默认列表。

## 14. 文档类型与非规则索引（2026-12-29）

规则源继续以规则索引为主入口；参考、手册、记录作为从属文档，不抢占规则层级。

- **source 类型**：`rules.sources` 增加 `kind: 'rule' | 'reference' | 'runbook' | 'record'`（默认 `rule`）与 `index` 生成索引路径；非规则源必须有 `desc` + 独立 `index`，不支持 `inline` / `custom`，不进入规则索引、不参与 `always`、不能作为 `custom` target。
- **关联与非孤儿**：非规则文档 frontmatter 必须提供 `relatedRules`（指向已存在规则 ID）；可选 `questions` / `keywords` / `updated` / `source` / `verify`，`record` 必须有 `updated` 与 `verify`；缺失或悬空关联使 build/check 失败。
- **索引层级与按需加载**：构建器只在匹配规则索引条目下生成聚合关联指针（`↳ 参考/手册/记录：<index 路径>（相关 N 项）`），不生成独立的顶部文档总入口；每个非规则源生成独立索引（共享 `docs/reference/index.md`、`docs/runbooks/index.md`、`docs/records/index.md`，本机 `docs/reference.local/index.md`、`docs/runbooks.local/index.md`、`docs/records.local/index.md`，含关联规则、问题、关键词、更新时间/来源/核验），由 `build` 写入、`check --only agents` 校验过期/缺失，仍按需读取；生成索引路径自动排除出扫描，不手写、不提交（共享索引入 `.gitignore`，本机目录不入库）。
- **共享与本机**：非规则默认源区分共享（`项目参考` / `操作手册` / `项目记录`）与本机（`本地参考` / `本地手册` / `本地记录`，`docs/*.local/**/*.md`）；设备、账号、环境等本机专属内容放本机目录，共享文档只写跨设备通用事实。
- **规则纯净与预算**：规则文档禁止状态/记录性内容（`rules.purity` 可开启校验）；`rules.totalLimit`（默认 32768）限制生成总大小，`rules.indexLimit`（默认 120）限制规则索引条目；`rules.limit` 仍只计正文。
- **本仓落地**：根 `uilo.config.ts` 直接使用默认源（含 6 个共享/本机非规则源），仅覆盖 `totalLimit: 24576`、`indexLimit: 80`；当前实现/接口事实放参考、步骤放手手册、状态/进度放记录；本机记录放 `docs/records.local/`（本地记录源，含必需元数据，不提交）。
- **文档同步**：公共/定制文档体系与配置体系、架构与实现状态、CLI 与配置中英文内容/README、CLI 指南与 FAQ、`docs/agents*.md` 规则与文档站规则同步更新。
