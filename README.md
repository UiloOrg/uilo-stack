# Uilo Stack

Electron 运行时只装一份，子应用拥有独立原生入口的桌面应用平台。

- **Launcher**：唯一携带 Electron 运行时的基座，负责安装/卸载/更新、本地注册表与 isolated 进程调度；UI 是轻量小弹窗启动器，应用市场与管理默认降权且可隐藏。
- **Hub**：应用元数据、resources 资源包分发、Launcher 安装包分发、账号会话、遥测汇聚。
- **子应用**：独立原生引导壳（`.exe` / `.app`）+ `resources/` 资源目录，壳只负责唤起 Launcher。
- **配套**：`@uilo/sdk`、`@uilo/bridge`、`@uilo/tracker`、`@uilo/shared`、`@uilo/kit`、`@uilo/cli`、`@uilo/lint-config`。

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
│   ├── i18n/                  # @uilo/i18n（对象访问 + ICU + 类型生成）
│   ├── test-utils/            # @uilo/test-utils
│   └── lint-config/           # @uilo/lint-config
├── hub/
│   ├── server/                # @uilo/hub-server（private）
│   └── admin/                 # @uilo/hub-admin（private）
├── kit/                       # @uilo/kit 聚合导出 + 文档站
│   ├── packages/<分类>/<名称>/ # @uilo/kit-<名称>：组件/功能子仓（submodule，数量以 .gitmodules 为准）
│   ├── packages/hooks/        # @uilo/kit-use-*
│   └── packages/commons/      # @uilo/kit-tokens / kit-config / kit-overlay
└── cli/                       # @uilo/cli 聚合
    └── packages/              # @uilo/cli-{create,dev,build,validate,publish,config,docs,rules}
```

## 技术栈

pnpm + Turborepo + Changesets；TypeScript 5；Electron + Vue3；NestJS + Fastify + PostgreSQL + Prisma + Redis/BullMQ；Vite；Vitest + Jest + Playwright；Zod；ESLint + Stylelint + Prettier。

## 快速开始

```bash
git clone --recurse-submodules git@github.com:UiloOrg/uilo-stack.git
cd uilo-stack
corepack enable
pnpm install
pnpm build
pnpm typecheck
```

`pnpm install` 会自动生成 AGENTS.md 与 Prisma Client，无需手动生成。

已有仓库补齐子模块：

```bash
git submodule update --init --recursive
```

内部包发布与组件独立验证（需要本地 Verdaccio）：

```bash
pnpm registry:up          # 启动私有 registry（127.0.0.1:4873）
pnpm publish:internal     # 预览发布顺序，不写入
pnpm verify:components    # 全部组件仓空目录安装 + 连续两次 ci（数量以 .gitmodules 为准）
pnpm registry:down
```

## 一期范围

- 只实现 isolated 独立进程模式；shared 字段保留、运行时拒绝。
- 原生引导壳与 resources 安装包是核心交付物。
- 订阅、支付、第三方自助发布为远期能力。

## 文档

- [架构方案](docs/architecture.md)
- [规则源](AGENTS.project.md)；`pnpm install` 自动生成 `AGENTS.md`
- [专题索引](docs/agents/README.md)
- [Hub API 客户端方案](docs/agents/api/hub-api.md)
