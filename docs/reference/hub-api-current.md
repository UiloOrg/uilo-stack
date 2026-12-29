---
name: reference-hub-api-current
description: 参考：在修改 Hub API 客户端、核对当前实现链路/调用形态/运行时职责/客户端标识时使用（非规则）。
relatedRules: [api/hub-api]
questions: [Hub API 支持哪些 HTTP 方法, Hub API 默认超时是多少, API 客户端标识与错误协议]
keywords: [Hub API, ApiClient, buildApi, timeout]
updated: 2026-12-29
---

# Hub API 客户端当前实现（参考）

> 本文件只记录当前实现事实，不是规范；修改前请以代码与测试核实，规范见 `docs/agents.custom/api/hub-api.md` 与公开基线。

## 当前链路（已实施）

- 服务端：Hub Server 在 `packages/hub/server/src/main.ts` 配置 `SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: 'openapi.json' })`，提供 `GET {baseUrl}/openapi.json`（全局前缀 `v1`，仅排除 `health`）；本地默认 `http://127.0.0.1:3000/openapi.json`。`packages/hub/server/src/export-openapi.ts` 启动 Nest 但不 `listen`，输出 `packages/hub/server/openapi.json`。
- 生成器：`scripts/generate-api-client.mjs` 读取 `packages/hub/server/openapi.json` 的 `paths`，当前仅生成 `get`、`post`、`delete`；按 `path:method` 排序输出 `packages/platform/shared/src/generated/api-routes.ts`（`apiRoutes: readonly RouteDef[]`，文件头标注“由 scripts/generate-api-client.mjs 生成，勿手改”）。不引入第三方 OpenAPI 生成器、不生成 hooks、不用 Proxy、不生成类继承。
- 导出：`packages/platform/shared/src/index.ts` 导出 `ApiClient`、`ApiClientError`、`buildApi`、`RouteDef` 与 `apiRoutes`。不存在 `createApi({ baseUrl, getToken })` 公共工厂；`packages/hub/admin/src/api.ts` 的 `createApi(token)` 只是本地包裹 `new ApiClient(...)` + `buildApi(...)`。
- 根脚本：`pnpm generate:api` 构建 `@uilo/hub-server` → `export-openapi.js` 导出 `packages/hub/server/openapi.json` → 运行生成器；`pnpm check:api` 重新运行生成器并执行 `scripts/check-api-drift.mjs` 校验 `packages/platform/shared/src/generated` 无漂移（检查依赖 git 工作区，不重新导出 OpenAPI）。`postinstall` 不拉取或生成客户端。
- 测试：`packages/platform/shared/tests/api-client.test.ts` 覆盖 URL/query、Bearer、错误码、204、超时与 `buildApi` 嵌套/参数路径；`packages/platform/shared/tests/client-info.test.ts` 覆盖 UA 构建与客户端类型解析。

## 调用形态

```ts
import { ApiClient, apiRoutes, buildApi } from '@uilo/shared';

const client = new ApiClient({
  baseUrl: 'http://127.0.0.1:3000',
  token: sessionToken,
  timeoutMs: 15_000,
  client: { type: 'launcher', name: 'UiloLauncher', version, platform, electronVersion },
});
const api = buildApi(client, apiRoutes);

await api.health.get();
await api.v1.market.apps.get({ query: { query: 'demo', locale: 'zh-CN', page: 1 } });
await api.v1.market.apps.byAppId(appId).get();
await api.v1.market.apps.byAppId(appId).releases.latest.get();
await api.v1.apps.byAppId(appId).releases.post({ body: { version: '1.0.0' } });
```

- `buildApi` 当前返回 `Record<string, unknown>` 树；调用方用本地接口断言类型（见 `packages/runtime/launcher/src/renderer/src/api.ts`、`packages/hub/admin/src/api.ts`）。
- 路由除 `/health` 外均带 `/v1` 前缀；静态段按原样作为属性名，参数段生成 `by<Param>(value)`（参数名首字母大写，如 `byAppId`），值以 `encodeURIComponent` 插值；同一路径的 HTTP 方法挂在最终节点上；`2fa` 等非标识符段用方括号访问。
- 规则示例：

| OpenAPI                                       | 生成调用                                                         |
| --------------------------------------------- | ---------------------------------------------------------------- |
| `GET /health`                                 | `api.health.get(options)`                                        |
| `GET /v1/market/apps`                         | `api.v1.market.apps.get(options)`                                |
| `GET /v1/market/apps/{appId}`                 | `api.v1.market.apps.byAppId(appId).get(options)`                 |
| `GET /v1/market/apps/{appId}/releases/latest` | `api.v1.market.apps.byAppId(appId).releases.latest.get(options)` |
| `POST /v1/apps/{appId}/releases`              | `api.v1.apps.byAppId(appId).releases.post(options)`              |
| `DELETE /v1/telemetry/me`                     | `api.v1.telemetry.me.delete(options)`                            |

- `RouteDef.method` 与 `ApiClient` 支持 `get`/`post`/`delete`；新增 `put`/`patch`/`head`/`options` 需同时更新生成器 `METHODS`、`RouteDef`、`ApiClient`、测试与生成物，不手改生成文件。
- 生成器不生成 operation 级请求/响应类型；当前方法返回 `Promise<unknown>`（可用 `ApiClient.get<T>` 显式指定泛型），二期再按 schema 生成类型，调用形态不变。

## 运行时职责（`src/api-client.ts` 当前实现）

| 能力       | 当前实现                                                                                                                                                                                                                                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 方法       | `ApiClient` 提供 `get`/`post`/`delete`；`request(method, path, options)` 接受任意 method（生成器当前只产出三者）。                                                                                                                                                                                          |
| `baseUrl`  | 构造时 `baseUrl.replace(/\/$/, '')` 去一个尾斜杠；请求 URL 为 `${baseUrl}${path}`，保留 base 路径前缀。                                                                                                                                                                                                     |
| query      | `URLSearchParams.set(key, String(value))`；`null`/`undefined` 跳过；`RequestOptions.query` 只接受 `string \| number \| boolean \| undefined \| null`，不支持数组 `append` 或嵌套对象。                                                                                                                      |
| body       | `options.body !== undefined` 时 `JSON.stringify(body)` 并设 `content-type: application/json`；当前无 `Blob`/`FormData`/`ArrayBuffer` 原样透传，也不支持自定义 content-type。                                                                                                                                |
| 认证       | `ApiClientOptions.token`（不是 `getToken` 回调）；有 token 时无条件写 `headers.authorization = 'Bearer ' + token`，会覆盖 `options.headers` 中的 `authorization`（无已有 header 保护）；`refreshToken` 只在 Launcher 主进程 `safeStorage` 存储，不下发渲染端/子应用。                                       |
| 客户端标识 | 仅当传入 `options.client` 时 `clientHeaders(client)` 设置 `X-Uilo-Client-Type`；Node 环境同时设置 `user-agent = buildUserAgent(client)`；未传 `client` 不带该头。                                                                                                                                           |
| 请求头合并 | `{ ...clientHeaders, ...options.headers }`，随后 token 写入 `authorization`；当前不自动注入 `Accept-Language`，需要时由调用方通过 `options.headers` 传标准 `Accept-Language`（不塞进 User-Agent）。                                                                                                         |
| 超时       | `AbortController`；`options.timeoutMs` 默认 `30_000`；`packages/hub/admin/src/api.ts` 与 `packages/runtime/launcher/src/renderer/src/api.ts` 显式传 `15_000`；超时抛 `ApiClientError(0, 'TIMEOUT', '请求超时：<timeoutMs>ms')`；传 `options.signal` 时使用外部 signal。                                     |
| 错误       | 非 2xx 抛 `ApiClientError`，构造参数/字段为 `(status, code, message, details?)`；`status` 为 HTTP 状态（超时为 `0`），`code` 取响应 JSON `code` 否则 `HTTP_<status>`（超时 `TIMEOUT`），`message` 取响应 JSON `message` 否则 `statusText`/超时文案，`details` 为可选字段（当前未填充响应 body/requestId）。 |
| 空响应     | `204` 返回 `undefined`；其他成功响应调用 `response.json()`（当前不兼容非 204 空 body）。                                                                                                                                                                                                                    |

## 客户端标识与错误协议

- 请求头：`X-Uilo-Client-Type: launcher | app | web | cli | server`（仅传 `client` 时由客户端设置）；`Accept-Language` 可选显式传入。
- 客户端 UA（`buildUserAgent`）：

| 端          | User-Agent                                                                                    |
| ----------- | --------------------------------------------------------------------------------------------- |
| launcher    | `UiloLauncher/<version> (<platform>; Electron/<version>)`                                     |
| 子应用      | `UiloApp/<appId>/<appVersion> UiloLauncher/<runtimeVersion> (<platform>; Electron/<version>)` |
| web         | 浏览器自身 UA；不生成客户端 UA；需传 `client`（`type: 'web'`）才有 `X-Uilo-Client-Type`       |
| cli         | `UiloCli/<version>`                                                                           |
| server 互调 | `UiloHubServer/<version>`                                                                     |

- 版本来源读各自 `package.json`；子应用从 `AppContext` 读取 `appId`、`version`、`hostVersion`（见 `@uilo/sdk` `getClientInfo`）。
- Launcher 主进程在 `createMainWindow` 里执行 `session.defaultSession.setUserAgent(getUserAgent())`；渲染端 `api.ts` 在 `window.uilo.appInfo()` 可用时传 `client: { type: 'launcher', ... }`；Hub Server 响应设置 `x-uilo-server: UiloHubServer/<version>`。
- 服务端在 `onRequest` 用 `parseClient(headers)` 解析并写入 `request.client`（同时设置 `request.requestId` 与响应 `x-request-id`）：优先 `x-uilo-client-type`；缺失时按 UA 推断 `UiloApp/` → app、`UiloLauncher/` → launcher、`Mozilla/` → web，否则 server；返回 `type`、`appId`、`appVersion`、`launcherVersion`、`platform`、`electronVersion` 等字段。
- 用途：版本偏斜/最低版本提示、遥测与审计来源区分、按端本地化错误文案；**不作为鉴权**，客户端可伪造。
- CORS 允许请求头：`content-type`、`authorization`、`x-uilo-client-type`、`accept-language`。
- 错误响应保持 `{ code, message, requestId, details? }`；`message` 按 `Accept-Language` 解析 locale 本地化（`packages/hub/server/src/common/filters/all-exceptions.filter.ts`），前端可直接展示。
