# Uilo Stack

English | [简体中文](https://github.com/UiloOrg/uilo-stack/blob/main/README.zh-CN.md)

> Auto-generated. Edit `content/zh-CN.md` in this package, then run `pnpm docs:gen`.

A desktop application platform where the Electron runtime is installed once and child apps ship their own native entry shells.

- Category: Stack
- Since: 0.1.0
- Repository: [UiloOrg/uilo-stack](https://github.com/UiloOrg/uilo-stack)
- Documentation: [uiloorg.github.io/uilo-stack/](https://uiloorg.github.io/uilo-stack/)

- **Launcher**: the only base that bundles Electron, responsible for install/uninstall/update, the local registry and isolated process scheduling; its UI is a lightweight popup launcher with marketplace and management downscoped by default.
- **Hub**: app metadata, resources distribution, Launcher installer distribution, account sessions and telemetry aggregation.
- **Child apps**: an independent native shell (`.exe` / `.app`) plus a `resources/` directory; the shell only starts the Launcher.
- **Libraries**: `@uilo/sdk`, `@uilo/bridge`, `@uilo/tracker`, `@uilo/shared`, `@uilo/kit`, `@uilo/cli` and `@uilo/config`.

Full design: [docs/architecture.md](docs/architecture.md); rules: [AGENTS.project.md](AGENTS.project.md); `pnpm install` generates `AGENTS.md`.

## Repository layout

```text
packages/
├── runtime/launcher/          # @uilo/launcher (private)
├── runtime/shell/             # @uilo/shell native shell
├── platform/                  # sdk, bridge, tracker, shared, i18n
├── hub/                       # hub-server, hub-admin (private)
├── kit/                       # @uilo/kit aggregate + docs site
└── cli/                       # @uilo/cli aggregate
```

## Stack

pnpm + Turborepo + Changesets; TypeScript 5; Electron + Vue 3; NestJS + Fastify + PostgreSQL + Prisma + Redis/BullMQ; Vite; Vitest + Jest + Playwright; Zod; ESLint + Stylelint + Prettier.

## Documentation sites

- Documentation matrix: https://uiloorg.github.io/uilo-stack/
- UI Kit: https://uiloorg.github.io/kit/
- CLI: https://uiloorg.github.io/cli/
- Runtime: https://uiloorg.github.io/runtime/
- Platform: https://uiloorg.github.io/platform/
