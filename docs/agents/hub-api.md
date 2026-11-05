# Hub API 客户端

> 适用：前端、子应用、工具库接入 Hub API，或调整 OpenAPI 生成流程时先读。
> 必读级别：必读（未读视为未完成）。
> 关键结论：后端已提供 `/openapi.json`；客户端在工具库构建期生成并随包发布；调用 `api.market.apps.get()`；不在 `postinstall` 拉取。
> 当前状态：方案已定，生成器与客户端工具库尚未实施。
> 验证：`pnpm generate:api`；`pnpm --filter @uilo/shared test`；生成物 `git diff --exit-code`。
> 最后更新：2026-11-04

## 结论

不引入 orval、Hey API、Kiota 等生成器。链路只有三段：

```text
Nest Swagger → /openapi.json → 生成脚本 → fetch 封装实例
```

生成物只做两件事：把 `paths` 变成嵌套对象；每个叶子挂 HTTP 方法函数。运行时只有一个 `request()`。

## OpenAPI JSON 从哪来

Hub Server 已在 `packages/hub/server/src/main.ts` 配置：

```ts
SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: 'openapi.json' });
```

因此后端已经提供接口，不需要再单独托管静态文件：

```text
GET {baseUrl}/openapi.json
```

- 本地开发直接访问 `http://127.0.0.1:3000/openapi.json`。
- 生产环境是否暴露由环境开关控制；工具库构建时从目标环境拉取，或使用仓库内的契约快照。
- 不要把包含内部描述、示例和未公开接口的完整文档发布到公开 CDN。

## 为什么不在 postinstall 获取

`postinstall` 阶段没有业务项目的运行时配置，拿不到“项目配置的后端 baseUrl”；同时会引入不可复现和供应链风险。

| 问题         | 说明                                                                  |
| ------------ | --------------------------------------------------------------------- |
| 配置缺失     | `postinstall` 执行时没有项目自己的 `baseUrl` 配置，只有包管理器环境。 |
| 网络不可用   | CI、离线安装、内网环境可能无法访问 Hub。                              |
| 结果不可复现 | 同一 `lockfile` 在不同时间安装会生成不同客户端。                      |
| 缓存与审计   | `postinstall` 发网络请求难以审计，容易成为供应链入口。                |
| 版本偏斜     | 安装时拉最新文档，会绕过工具库版本与后端版本的对应关系。              |

推荐做法：

1. **工具库发布流水线生成**：发布前从目标环境拉 `/openapi.json`，生成客户端，随工具库版本一起发布。
2. **业务项目只依赖版本**：业务项目安装工具库即可，不在安装阶段生成代码。
3. **需要跟随特定环境时显式生成**：在 CI 里执行 `pnpm generate:api`，生成物入库并用 `git diff --exit-code` 校验漂移。
4. **运行时只传 `baseUrl`**：客户端实例在应用启动时创建，不依赖构建期地址。

## 调用形态

```ts
const api = createApi({
  baseUrl: 'http://127.0.0.1:3000',
  getToken: () => session.token,
});

await api.health.get();

await api.market.apps.get({
  query: { country: 'CN', page: 1 },
});

await api.market.apps.byId(appId).get();

await api.market.apps.post({
  body: { appId: 'demo' },
});
```

| OpenAPI                | 生成                            |
| ---------------------- | ------------------------------- |
| `/market/apps`         | `api.market.apps`               |
| `GET /market/apps`     | `api.market.apps.get(options)`  |
| `POST /market/apps`    | `api.market.apps.post(options)` |
| `/market/apps/{appId}` | `api.market.apps.byId(appId)`   |
| `/a/{x}/b/{y}`         | `api.a.byX(x).b.byY(y)`         |

规则：

- 静态路径段转 camelCase，作为对象属性。
- 参数段用 `by<Param>(value)`，返回下一层对象。
- 同一路径的多个 HTTP 方法挂在同一个对象上。
- 不用 Proxy、不生成 hooks、不生成类继承。

## 生成规则

生成器读取 `openapi.json` 的 `paths`：

1. 按 `/` 拆分路径段，构建嵌套树。
2. 静态段生成对象属性；`{param}` 生成 `by<Param>` 函数。
3. 每个 `get/post/put/patch/delete/head/options` 生成一个方法。
4. 路径模板保留原始段，参数用模板字符串插值。
5. 输出带文件头的 TypeScript，禁止手改。

生成物位置：

```text
packages/platform/shared/src/generated/api-client.ts
```

## 运行时职责

`createApi(options)` 内部只保留一个 `request()`：

| 能力      | 行为                                                                            |
| --------- | ------------------------------------------------------------------------------- |
| `baseUrl` | 去尾斜杠后与 `path` 拼接，保留 base 路径前缀。                                  |
| query     | 数组 `append`，`null/undefined` 跳过，其余 `set`。                              |
| body      | 普通对象 JSON 序列化并设 `content-type`；`Blob/FormData/ArrayBuffer` 原样传递。 |
| 认证      | `getToken()` 返回 token 时注入 `Authorization: Bearer`，已有 header 不覆盖。    |
| 超时      | `AbortController`，默认 15 秒。                                                 |
| 错误      | 非 2xx 抛 `ApiClientError`，带 `status`、`body`、`message`。                    |
| 空响应    | 返回 `undefined`，兼容 204。                                                    |

命名用 `ApiClientError`，避免与 `@uilo/shared` 已有的 `ApiError` 响应接口冲突。

## 类型策略

一期：

```ts
get(options?: ApiRequestOptions): Promise<unknown>
```

二期再从 `components.schemas` 和 `responses` 生成每个 operation 的请求/响应类型，调用形态不变。

## 版本与偏斜

- 工具库版本绑定一份 OpenAPI 快照；后端新增接口按向后兼容处理。
- 破坏性接口变更时，工具库升 major，并保留旧 major 的生成物。
- 业务项目升级工具库即升级契约，不依赖安装时拉取。
- 后端接口变更后必须重新生成并提交，否则 CI 的 diff 校验失败。

## 实施清单（待执行）

1. 新增 `packages/hub/server/src/export-openapi.ts`：启动 Nest 但不 `listen`，导出 `openapi.json`。
2. 新增 `scripts/generate-api-client.mjs`：读取 JSON，生成嵌套对象源码。
3. 新增 `scripts/templates/api-client-runtime.ts`：fetch 运行时模板。
4. 生成 `packages/platform/shared/src/generated/api-client.ts` 并从 `src/index.ts` 导出。
5. 新增 `packages/platform/shared/src/generated/api-client.test.ts`：mock fetch 验证 URL、query、token、错误。
6. 根 `package.json` 增加 `generate:api`。
7. CI 增加生成物漂移校验。

## 决策记录

- 调用风格：`api.market.apps.get()`，不使用叶子直接可调用。
- 生成物入库，随工具库版本发布。
- 不引入第三方 OpenAPI 客户端生成器。
- 不在 `postinstall` 拉取 JSON。
