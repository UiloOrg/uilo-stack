---
name: cli-output
description: '在修改命令行工具的输出、退出码、--json 或 --strict 选项时使用。'
---

# 命令行输出约定

## --json 模式

- 使用 `--json` 时，stdout 只能输出一个合法 JSON 对象，不得混入进度、警告或调试文字。
- 任何面向人的提示（包括 warning）必须写到 stderr，不能写到 stdout。
- JSON 输出必须包含 `ok`（布尔）与 `warnings`（字符串数组）两个字段；有 errors 时同时保留 `errors`。
- 不要在 JSON 输出前后打印空行或彩色控制字符。
- 退出码与 JSON 的 `ok` 含义保持一致，便于 CI 判断。

## 人类可读模式

- 非 JSON 模式下，面向用户的提示与错误使用中文，语气简洁，直接说明操作与结果。
- 警告与错误要带上下文（文件、选项或命令），不要只输出“出错了”。
- 进度信息只在非 JSON 模式下输出；诊断细节放进 stderr。

## --strict 选项

- 为 `check` 命令提供 `--strict`：存在警告（warnings）时退出码为 1；默认（不带 --strict）存在警告时退出码仍为 0，只有 errors 才为 1。
- `--strict` 不得改变 JSON 结构；只影响退出码。
- 新增选项必须在帮助文本、README 与参考文档中同步说明。

## 测试

- 为 `--strict` 添加独立测试：覆盖无警告、仅有警告（默认 0、strict 1）与有错误（1）三类场景。
- 为 `--json` 添加测试断言 stdout 可被 `JSON.parse`，且包含 `ok` 与 `warnings`。
- 使用 `node:test`，不依赖外部 CLI 测试框架。
