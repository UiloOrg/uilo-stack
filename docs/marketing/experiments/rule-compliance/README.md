# 实测：500 行 AGENTS.md vs 16KB 三层入口 vs 只拆文档无索引

> 目的：验证「入口越长，Agent 越不按规则做」这个常见说法，并测量三种规则布局的
> 规则通过率、首轮/累计 prompt 成本与读取行为。脚本、规则语料、任务夹具与逐次结果都在本目录。

## 1. 实验设计

- **规则语料（同一份内容）**：17 份规则文档，共 469 行（frontmatter 前）/ 约 23.7 KB。
  - `rules/single/AGENTS.md`：把 inline 说明与 17 份文档拼成 **511 行 / 23,724 字节**的单文件。
  - `rules/three-tier/`：由 `uilo-agents-md build` 生成入口（**3,800 字节**），含
    `AGENTS.project.md` 常驻 inline、1 份必读门禁（`process/change-gate`）与按 `description` 的按需索引。
  - `docs-only`：只保留 1,200 字节的 `AGENTS.project.md` inline 正文；规则文档仍在工作区
    `docs/agents/` 下，但没有门禁、没有索引（模拟「把规则搬去 docs/ 缩短 AGENTS.md」）。
- **3 个任务夹具**（`tasks.mjs`，每个任务附完整原文件与任务说明）：
  1. `api-pagination`：新增 `paginateSafe`，统一错误 envelope、补测试并导出。
  2. `ui-button`：给 Vue `UButton` 加 `loading` 状态（样式 token、i18n、a11y、属性透传）。
  3. `cli-strict`：给 Node CLI 的 `check` 加 `--strict`，`--json` 时 stdout 只输出合法 JSON，补文档与测试。
- **被测模型**：`deepseek-ai/DeepSeek-V4.1-Flash`（SiliconFlow chat completions），
  `enable_thinking: false`，`temperature: 0.7`，`max_tokens: 4096`，每组每任务 **5 次**，共 **45 次**，
  seed 按 run 固定。工具只提供 `READ <路径>`，最多 7 轮。
- **评分**：3 个任务合计 24 个检查点（`grade.mjs`，等权）；每组变体 15 次运行共 120 项检查。API/UI 用确定性的静态检查；
  CLI 把模型输出写入隔离目录后实际执行 `node bin/cli.mjs --json [--strict]`，检查退出码与 stdout 可否 `JSON.parse`
  （并注入了仅有 warnings / 有 errors 的两种报告）。输出格式解析容忍缺少 `<<<END>>>` 的写法；
  `details` 中保留逐次 checks。
- **限制**：语料只有 17 份文档/23.7 KB；任务是小夹具而非真实大仓库；只测了一个模型且关闭了思考模式；
  UI/API 检查是静态启发式（不执行 Vue SFC）；每组 5 次；`READ` 最多 7 轮。结论只适用于这个范围。

## 2. 结果（45 次运行）

| 变体                   | 规则通过率（120 项） | 首轮 prompt tokens | 累计 prompt tokens | 平均 completion | 平均轮数 | 平均读取文档   |
| ---------------------- | -------------------- | ------------------ | ------------------ | --------------- | -------- | -------------- |
| 单文件 511 行 / 23.7KB | **100%**（120/120）  | 6,245              | 7,930              | 1,059           | 1.27     | 0.3            |
| 三层入口 3.8KB         | **100%**（120/120）  | **1,462**          | 9,699              | 1,660           | 4.07     | 4.8 份 / 7.0KB |
| 只拆文档无索引 1.2KB   | **69%**（83/120）    | 765                | 1,384              | 1,294           | 1.67     | 1.5            |

### 发现

1. **500 行单文件没有让模型「装瞎」**：15 次运行、120 个检查点全部通过。强模型在 23.7KB 规则全文可见时
   仍能把深层规则做对。
2. **真正丢规则的是「把文档搬去 docs/ 但没索引/门禁」**：`docs-only` 掉到 69%。
   丢的是团队约定而不是常识：错误码（`E_INVALID_PAGE` / `E_INVALID_SIZE`）0%、新测试用 `node:test` 0%、
   不改旧测试 0%、`button.loading` i18n key 0%、语言包同步 60%。任务提示里已经给出的
   CHANGELOG / README / CLI 文档更新则 100% 完成。
3. **三层入口把常驻上下文降到 1/4，但不是免费的**：首轮 prompt 6,245 → 1,462 tokens（-76.6%），
   入口 23.7KB → 3.8KB（-84%）；代价是模型平均读 4.8 份文档、花 4.07 轮，
   累计 prompt 9,699 比单文件 7,930 高 22%。在 17 份文档的小语料里，按需读取省的是常驻入口，不是总输入。
4. **索引 description 的质量决定读多少**：三层组平均读了 `core/code-style`、`core/workflow`、`docs/writing`
   等非必需文档（见 `results/summary.md` 的读取列表）。描述太宽泛（如「在编写或修改代码时使用」）会被模型当成相关。
5. **单文件 23.7KB 已超 16KB 预算 45%**；语料继续增长时，单文件与入口会同步膨胀，三层入口仍可保持 3.8KB（索引不计入预算），
   并且可以用只读 `check` 在 CI 里卡住预算。

## 3. 复现

```bash
# 1. 从同一份语料重建单文件与三层规则源
node docs/marketing/experiments/rule-compliance/build-rules.mjs

# 2. 运行 45 次实测（读取 Keychain uilo-siliconflow；需网络）
node docs/marketing/experiments/rule-compliance/harness.mjs --runs=5 --thinking=off

# 3. 确定性评分与汇总
node docs/marketing/experiments/rule-compliance/grade.mjs
```

产物：`results/raw.json`（逐次原始回答与用量）、`results/graded.json`（逐次检查点）、
`results/summary.json`、`results/summary.md`。

## 4. 文件

- `rules.mjs` / `build-rules.mjs`：规则语料与两种布局的生成脚本。
- `tasks.mjs`：任务夹具、原始文件与交付格式模板。
- `harness.mjs`：模型调用、`READ` 工具循环、用量与读取记录。
- `grade.mjs`：24 项检查点与汇总（含 CLI 行为级检查）。
- `rules/single/AGENTS.md`、`rules/three-tier/`：可直接检查的规则布局。
- `results/`：原始输出、逐次评分与摘要。
