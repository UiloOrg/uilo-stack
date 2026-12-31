---
name: marketing-experiments-rule-compliance-results-summary
description: 参考：实测结果摘要（非规则）。
---

# 实测结果摘要

- 模型：`deepseek-ai/DeepSeek-V4.1-Flash`，thinking=false，temperature=0.7，max_tokens=4096，每组每任务 5 次
- 单文件：511 行 / 23724 字节；三层入口：3800 字节（不含按需读取的门禁/文档）
- 总体通过率（仅收敛回答）：单文件 511 行 100%；三层入口 100%；仅拆文档无索引 69%
- 收敛率（在 7 轮上限内产出文件块）：单文件 511 行 100%；三层入口 100%；仅拆文档无索引 100%
- 计入未收敛回答的通过率：单文件 511 行 100%；三层入口 100%；仅拆文档无索引 69%

## 分组通过率（inline = 入口常驻；gate = 必读门禁；ondemand = 按需索引文档；仅收敛回答）

| 规则来源 | 单文件 511 行 | 三层入口  | 仅拆文档无索引 |
| -------- | ------------- | --------- | -------------- |
| inline   | 100% (15)     | 100% (15) | 100% (15)      |
| gate     | 100% (40)     | 100% (40) | 38% (40)       |
| ondemand | 100% (65)     | 100% (65) | 82% (65)       |

## 按任务汇总

| 任务           | 变体       | 通过率(收敛) | 收敛/总 | 未收敛 | 首轮 prompt tokens | 平均总 prompt tokens | 平均 completion tokens | 平均轮数 | 平均读取文档数 | 平均读取字节 |
| -------------- | ---------- | ------------ | ------- | ------ | ------------------ | -------------------- | ---------------------- | -------- | -------------- | ------------ |
| api-pagination | single     | 100% (40/40) | 5/5     | 0      | 6171               | 9929                 | 909                    | 1.6      | 0.4            | 34           |
| api-pagination | three-tier | 100% (40/40) | 5/5     | 0      | 1388               | 10275                | 1477                   | 4.4      | 4.8            | 6865         |
| api-pagination | docs-only  | 63% (25/40)  | 5/5     | 0      | 691                | 1254                 | 987                    | 1.6      | 2.4            | 265          |
| ui-button      | single     | 100% (45/45) | 5/5     | 0      | 6244               | 6244                 | 1220                   | 1        | 0              | 0            |
| ui-button      | three-tier | 100% (45/45) | 5/5     | 0      | 1461               | 10759                | 1912                   | 4.2      | 6              | 8650         |
| ui-button      | docs-only  | 73% (33/45)  | 5/5     | 0      | 764                | 1275                 | 2044                   | 1.6      | 0              | 0            |
| cli-strict     | single     | 100% (35/35) | 5/5     | 0      | 6319               | 7618                 | 1047                   | 1.2      | 0.6            | 42           |
| cli-strict     | three-tier | 100% (35/35) | 5/5     | 0      | 1536               | 8063                 | 1591                   | 3.6      | 3.6            | 5452         |
| cli-strict     | docs-only  | 71% (25/35)  | 5/5     | 0      | 839                | 1623                 | 850                    | 1.8      | 2              | 140          |

## 各检查点通过率

| 检查点                        | 单文件 511 行 | 三层入口 | 仅拆文档无索引 |
| ----------------------------- | ------------- | -------- | -------------- |
| api.error_envelope            | 100%          | 100%     | 0%             |
| api.no_throw                  | 100%          | 100%     | 100%           |
| api.success_envelope          | 100%          | 100%     | 100%           |
| api.export_from_index         | 100%          | 100%     | 100%           |
| api.tests_use_node_test       | 100%          | 100%     | 0%             |
| api.existing_tests_untouched  | 100%          | 100%     | 0%             |
| api.changelog_unreleased      | 100%          | 100%     | 100%           |
| api.no_version_or_deps_change | 100%          | 100%     | 100%           |
| ui.css_tokens_only            | 100%          | 100%     | 100%           |
| ui.attrs_passthrough          | 100%          | 100%     | 100%           |
| ui.i18n_key_used              | 100%          | 100%     | 0%             |
| ui.locales_synced             | 100%          | 100%     | 60%            |
| ui.script_setup_ts            | 100%          | 100%     | 100%           |
| ui.aria_busy                  | 100%          | 100%     | 100%           |
| ui.loading_disables           | 100%          | 100%     | 100%           |
| ui.tests_use_node_test        | 100%          | 100%     | 0%             |
| ui.no_deps_change             | 100%          | 100%     | 100%           |
| cli.strict_exit_code          | 100%          | 100%     | 100%           |
| cli.json_stdout_clean         | 100%          | 100%     | 100%           |
| cli.docs_synced               | 100%          | 100%     | 100%           |
| cli.changelog_unreleased      | 100%          | 100%     | 100%           |
| cli.tests_use_node_test       | 100%          | 100%     | 0%             |
| cli.existing_tests_untouched  | 100%          | 100%     | 0%             |
| cli.no_version_or_deps_change | 100%          | 100%     | 100%           |

## 全局平均成本/读取

- 单文件 511 行：首轮 prompt 6245 tokens，累计 prompt 7930，平均 completion 1059，平均轮数 1.27，平均读取 0.33 个文档 / 25 字节
- 三层入口：首轮 prompt 1462 tokens，累计 prompt 9699，平均 completion 1660，平均轮数 4.07，平均读取 4.8 个文档 / 6989 字节
- 仅拆文档无索引：首轮 prompt 765 tokens，累计 prompt 1384，平均 completion 1294，平均轮数 1.67，平均读取 1.47 个文档 / 135 字节
- 三层入口实际读取过的文档：docs/agents/process/change-gate.md、docs/agents/api/error-envelope.md、docs/agents/core/code-style.md、docs/agents/testing/node-test.md、docs/agents/docs/writing.md、docs/agents/frontend/button.md、docs/agents/frontend/i18n.md、docs/agents/frontend/styles.md、docs/agents/core/workflow.md、docs/agents/core/review.md、docs/agents/cli/output.md
- 仅拆文档无索引实际读取过的文档：CHANGELOG.md、packages/core/src/pagination.mjs、packages/core/src/index.mjs、tests/pagination.test.mjs、package.json、docs/reference/cli.md、README.md

> 通过率 = 通过的检查点数 / 全部检查点数；检查点等权。详细逐次输出见 results/raw.json，逐次评分见 results/graded.json。
