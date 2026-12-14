# Uilo Stack

[English](https://github.com/UiloOrg/uilo-stack/blob/main/README.md) | 简体中文

> 自动生成，请修改包内 `content/zh-CN.md` 后运行 `pnpm docs:gen`。

Electron 运行时只装一份，子应用拥有独立原生入口的桌面应用平台。

- 分类：方案
- 起始版本：0.1.0
- 仓库：[UiloOrg/uilo-stack](https://github.com/UiloOrg/uilo-stack)
- 文档：[uiloorg.github.io/uilo-stack/zh-CN/](https://uiloorg.github.io/uilo-stack/zh-CN/)

- **Launcher**：唯一携带 Electron 运行时的基座，负责安装/卸载/更新、本地注册表与 isolated 进程调度；UI 是轻量小弹窗启动器，应用市场与管理默认降权且可隐藏。
- **Hub**：应用元数据、resources 资源包分发、Launcher 安装包分发、账号会话、遥测汇聚。
- **子应用**：独立原生引导壳（`.exe` / `.app`）+ `resources/` 资源目录，壳只负责唤起 Launcher。
- **配套**：`@uilo/sdk`、`@uilo/bridge`、`@uilo/tracker`、`@uilo/shared`、`@uilo/kit`、`@uilo/cli`、`@uilo/config`。

完整设计见 [docs/architecture.md](docs/architecture.md)，规则源见 [AGENTS.project.md](AGENTS.project.md)；`pnpm install` 自动生成 `AGENTS.md`。

## 仓库结构

```text
packages/
├── runtime/launcher/          # @uilo/launcher（private）
├── runtime/shell/             # @uilo/shell 子应用原生壳
├── platform/
│   ├── sdk/                   # @uilo/sdk
│   ├── bridge/                # @uilo/bridge
│   ├── tracker/               # @uilo/tracker
│   ├── shared/                # @uilo/shared
│   ├── i18n/                  # @uilo/i18n
│   └── test-utils/            # @uilo/test-utils
├── hub/
│   ├── server/                # @uilo/hub-server（private）
│   └── admin/                 # @uilo/hub-admin（private）
├── kit/                       # @uilo/kit 聚合导出 + 文档站
└── cli/                       # @uilo/cli 聚合
```

## 技术栈

pnpm + Turborepo + Changesets；TypeScript 5；Electron + Vue3；NestJS + Fastify + PostgreSQL + Prisma + Redis/BullMQ；Vite；Vitest + Jest + Playwright；Zod；ESLint + Stylelint + Prettier。

## 文档站

- 站点总览：https://uiloorg.github.io/uilo-stack/
- 组件库：https://uiloorg.github.io/kit/
- 命令行：https://uiloorg.github.io/cli/
- 桌面运行时：https://uiloorg.github.io/runtime/
- 平台能力：https://uiloorg.github.io/platform/
