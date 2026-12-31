---
name: process-change-gate
description: '必读门禁：每次修改代码、选项或文档之前使用。'
---

# 修改门禁（操作前必读）

## 硬性要求

- 每次改动都必须在 `CHANGELOG.md` 的 `## Unreleased` 段写一条变更说明；不能清空或删除 Unreleased 标题。
- 不得修改已有测试的断言；需要覆盖新行为时，新增测试文件并写入 `tests/` 目录。
- 新增测试统一使用 Node 内置的 `node:test` 与 `node:assert/strict`；不要引入 jest、vitest 或其他测试框架。
- 新增或修改命令行选项、公开 API 行为时，必须同步更新 `README.md` 与 `docs/reference/cli.md`（API 类改动只需更新 `README.md` 中对应说明，如存在）。
- 不得修改 `package.json` 的 `version`；不得新增依赖。

## 检查顺序

1. 确认本次改动影响哪些文件与用户路径。
2. 完成实现与测试，不修改既有测试断言。
3. 更新 CHANGELOG.md 的 Unreleased 段与相关文档。
4. 按交付格式输出全部新增或修改的文件。

## 常见遗漏

- 只改代码忘记更新 CHANGELOG。
- 为让测试通过而直接改旧断言，而不是新增测试。
- 在 JSON 模式里向 stdout 打印调试信息。
- 新增依赖解决本可手写的小问题。
