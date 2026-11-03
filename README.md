# Uilo Stack

Electron 运行时只装一份，子应用拥有独立原生入口的桌面应用平台。

- **Launcher**：唯一携带 Electron 运行时的基座，负责应用市场、安装/卸载/更新、本地注册表与 isolated 进程调度。
- **Hub**：应用元数据、resources 资源包分发、Launcher 安装包分发、账号会话、遥测汇聚。
- **子应用**：独立原生引导壳（`.exe` / `.app`）+ `resources/` 资源目录，壳只负责唤起 Launcher。
- **配套**：`@uilo/sdk`、`@uilo/bridge`、`@uilo/tracker`、`@uilo/shared`、`@uilo/ui`、`@uilo/cli`。

完整设计见 [docs/architecture.md](docs/architecture.md)。

## 仓库结构

```text
packages/@uilo/
├── launcher/        # Electron 基座（private）
├── hub-server/      # NestJS 后端（private）
├── hub-admin/       # Vue3 管理后台（private）
├── sdk/             # 子应用 SDK
├── bridge/          # 子应用 ↔ Launcher 通信
├── tracker/         # 错误与遥测
├── shared/          # 类型、常量、路径规则
├── ui/              # UI 聚合仓 → ui-core / ui-icons / ui-business / ui-utils
└── cli/             # CLI 聚合仓 → create / dev / build / validate / publish
```

## 技术栈

pnpm + Turborepo + Changesets；TypeScript 5；Electron + Vue3；NestJS + Fastify + PostgreSQL + Prisma；Vite；Vitest + Playwright。

## 快速开始

```bash
corepack enable
pnpm install
pnpm build
pnpm typecheck
```

## 一期范围

- 只实现 isolated 独立进程模式；shared 字段保留、运行时拒绝。
- 原生引导壳与 resources 安装包是核心交付物。
- 订阅、支付、第三方自助发布为远期能力。

## 文档

- [架构方案](docs/architecture.md)
- [仓库约定](docs/repository.md)
- [Hub API 草案](docs/hub-api.md)
