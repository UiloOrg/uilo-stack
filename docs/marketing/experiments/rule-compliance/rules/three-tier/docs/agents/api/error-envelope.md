---
name: api-error-envelope
description: '在修改或新增 API、工具函数返回值与错误返回格式时使用。'
---

# API 错误返回约定

## 统一 envelope

- 公开 API 函数成功时返回 `{ ok: true, data }`，失败时返回 `{ ok: false, error: { code, message } }`。
- 错误 `code` 使用大写下划线常量；分页参数校验固定使用 `E_INVALID_PAGE`（page 非法）与 `E_INVALID_SIZE`（size 非法）。
- 错误 `message` 用一句可直接展示给调用方的说明，不包含堆栈或内部路径。

## 不要抛异常

- 参数校验失败必须返回错误 envelope，禁止用 `throw new Error(...)` 表达可预期的输入错误。
- 不要返回 `null` 或空对象代替错误；调用方必须能区分成功与失败。
- 成功时 `data` 保持原类型（例如分页返回数组），不要包两层 envelope。

## 导出与命名

- 新的安全包装函数命名为 `paginateSafe`，与原 `paginate` 并存，原函数行为不变。
- 新增的公开函数必须从 `packages/core/src/index.mjs` 具名导出，供测试与调用方引用。
- 内部辅助函数不导出；类型定义放在对应模块内。

## 兼容性

- 不改变既有函数的参数顺序与返回类型；需要新行为时新增函数。
- 错误 `code` 一旦发布不重命名；新增错误码需在文档中登记。
- 测试必须同时覆盖成功 envelope 与每种错误码。
