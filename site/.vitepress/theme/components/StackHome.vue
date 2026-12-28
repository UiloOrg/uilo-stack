<script setup lang="ts">
import { docsSiteBrand } from '@uilo/docs-theme/brand';
import { useData } from 'vitepress';
import { computed } from 'vue';

const { lang } = useData();
const isZh = computed(() => lang.value.startsWith('zh'));

const { logo } = docsSiteBrand('root');
const markLight = logo.light;
const markDark = logo.dark;

const architectureHref = 'https://github.com/UiloOrg/uilo-stack/blob/main/docs/architecture.md';
const githubHref = 'https://github.com/UiloOrg';

const homeCopy = {
  zh: {
    eyebrow: 'UILO STACK · 开源桌面应用平台',
    title: 'Electron 只装一份，\n每个子应用独立生长。',
    lead: 'Uilo 把运行时、安装更新、账号会话与平台能力收进一个 Launcher。子应用只带原生引导壳和资源包，安装更轻、更新更快、边界更清晰。',
    actions: {
      primary: { label: '探索 UI Kit', href: 'https://uiloorg.github.io/kit/zh-CN/' },
      secondary: { label: 'CLI 文档', href: 'https://uiloorg.github.io/cli/zh-CN/' },
      architecture: { label: '架构设计', href: architectureHref },
      github: { label: 'GitHub', href: githubHref },
    },
    meta: ['单一 Electron 运行时', '按 appId 隔离', '内容指纹更新', 'TypeScript + Zod'],
    runtime: {
      title: 'Launcher · 运行时基座',
      badge: '单运行时',
      launcher: 'Electron、安装更新、本地注册表与隔离调度',
      status: '运行中',
      isolation: 'isolated 进程 · 按 appId 独立调度',
      apps: [
        { mark: 'H', name: 'Uilo Hub', status: '已安装' },
        { mark: 'M', name: 'Market', status: '运行中' },
        { mark: 'N', name: 'Notes', status: '已安装' },
      ],
      footer: 'refreshToken 仅存 Launcher safeStorage，不下发渲染端',
    },
    architecture: {
      eyebrow: 'ARCHITECTURE',
      title: '一套运行时，三层清晰边界',
      body: 'Launcher 是唯一携带 Electron 运行时的程序；Hub 负责元数据、分发与账号；子应用保持原生入口，只关心业务与资源。',
      layers: [
        {
          index: '01',
          name: 'Hub',
          body: '应用元数据、资源与安装包分发、账号会话、遥测汇聚；角色权限与审计内建。',
          points: ['应用与版本发布', '分发与配额', '账号与遥测'],
        },
        {
          index: '02',
          name: 'Launcher',
          body: '唯一 Electron 运行时，负责安装卸载、更新回滚、本地注册表与 isolated 进程调度。',
          points: ['增量更新与回滚', '单实例 / 单窗口', '能力白名单与 bridge'],
        },
        {
          index: '03',
          name: 'Child app',
          body: '独立原生壳 + resources 目录，只唤起 Launcher；业务能力从 SDK 与 bridge 获取。',
          points: ['原生壳轻量启动', 'resources 资源包', 'appId + scope 权限'],
        },
      ],
    },
    features: {
      eyebrow: 'WHY UILO',
      title: '为长期运行的桌面应用而设计',
      body: '不是再包一层 Electron，而是把安装、更新、隔离与能力边界做成平台基础设施。',
      items: [
        {
          title: '一份运行时，零重复打包',
          body: 'Launcher 是唯一 Electron 程序；子应用只带原生壳与 resources，显著减少安装体积与升级碎片。',
        },
        {
          title: '默认隔离的进程模型',
          body: '每个子应用按 appId 单实例、默认单窗口；独立进程调度，单个应用异常不拖垮整个桌面。',
        },
        {
          title: '可回滚的内容更新',
          body: 'asar 增量补丁 + resources 整包，发布后锁定并校验内容指纹；同版本重发也能被客户端识别。',
        },
        {
          title: '白名单能力边界',
          body: '平台能力只经 Launcher 封装暴露，Hub 与 bridge 按 appId + scope 收紧权限，不暴露内部模块。',
        },
        {
          title: '会话唯一源在 Launcher',
          body: 'refreshToken 只保存在 Launcher safeStorage，不下发子应用、不写日志、不进入渲染端。',
        },
        {
          title: '端到端类型与验证',
          body: 'TypeScript + Zod 覆盖边界契约，Vitest / Playwright 覆盖组件与桌面链路，公共包可独立安装。',
        },
      ],
    },
    ecosystem: {
      eyebrow: 'ECOSYSTEM',
      title: '开箱即用的配套能力',
      body: '从界面组件到命令行工具，从规则文档到 Agent 协作，每一层都可以独立采用。',
      cards: [
        {
          eyebrow: 'UI KIT',
          title: '可组合的前端能力套件',
          body: '可访问、响应式的 Vue 3 组件与 hooks，独立 npm 包交付，内置设计令牌、深色模式与全局默认配置。',
          points: ['组件 / hooks / 工具函数', 'Design tokens 与主题定制', 'Agent Skill 与测试报告'],
          link: { label: '打开组件库', href: 'https://uiloorg.github.io/kit/zh-CN/' },
        },
        {
          eyebrow: 'CLI',
          title: '面向规则与文档的工具链',
          body: 'AGENTS.md Builder、Uilo Press 文档站生成、i18n 与 CI 工具，把工程约定变成可执行、可校验的基础设施。',
          points: ['AGENTS.md Builder', 'Uilo Press 文档站', '发布与 CI 工具'],
          link: { label: '打开 CLI 文档', href: 'https://uiloorg.github.io/cli/zh-CN/' },
        },
        {
          eyebrow: 'OPEN SOURCE',
          title: '透明、可追溯、可扩展',
          body: '根仓与公开子仓同步维护，架构设计、规则文档与发布记录都在 GitHub 上，欢迎从 Issue 与 PR 开始。',
          points: ['公开架构与规则', '独立 npm 包', 'MIT 许可'],
          link: { label: '浏览 GitHub 组织', href: githubHref },
        },
      ],
    },
    quick: {
      eyebrow: 'QUICK START',
      title: '从一条命令开始',
      body: '克隆主仓、安装依赖，然后启动根文档站或进入组件库与 CLI 文档。',
      steps: [
        {
          index: '01',
          title: '克隆主仓',
          body: '获取 Uilo Stack 与全部公开子仓入口。',
          code: 'git clone https://github.com/UiloOrg/uilo-stack.git',
        },
        {
          index: '02',
          title: '安装依赖',
          body: '在根目录安装工作区依赖。',
          code: 'pnpm install',
        },
        {
          index: '03',
          title: '启动根文档站',
          body: '本地预览当前文档矩阵首页。',
          code: 'pnpm site:dev',
        },
      ],
      note: '组件库与 CLI 文档分别位于 @uilo/kit 与 @uilo/cli，可单独进入各自仓库开发。',
    },
    cta: {
      title: '把桌面应用做成可维护的平台。',
      body: '从 UI Kit 开始熟悉界面能力，或直接阅读架构设计，开始搭建你自己的 Launcher 与子应用。',
      primary: { label: '查看 UI Kit', href: 'https://uiloorg.github.io/kit/zh-CN/' },
      secondary: { label: '阅读架构设计', href: architectureHref },
    },
  },
  en: {
    eyebrow: 'UILO STACK · OPEN-SOURCE DESKTOP PLATFORM',
    title: 'One Electron runtime.\nEvery child app, isolated.',
    lead: 'Uilo puts the runtime, installs, updates, account sessions and platform capabilities into one Launcher. Child apps ship only a native shell and resources — lighter installs, faster updates, clearer boundaries.',
    actions: {
      primary: { label: 'Explore UI Kit', href: 'https://uiloorg.github.io/kit/' },
      secondary: { label: 'CLI docs', href: 'https://uiloorg.github.io/cli/' },
      architecture: { label: 'Architecture', href: architectureHref },
      github: { label: 'GitHub', href: githubHref },
    },
    meta: [
      'Single Electron runtime',
      'Per-app isolation',
      'Content-fingerprinted updates',
      'TypeScript + Zod',
    ],
    runtime: {
      title: 'Launcher · Runtime host',
      badge: 'Single runtime',
      launcher: 'Electron, installs, updates, local registry and isolated scheduling',
      status: 'Running',
      isolation: 'Isolated processes · scheduled per appId',
      apps: [
        { mark: 'H', name: 'Uilo Hub', status: 'Installed' },
        { mark: 'M', name: 'Market', status: 'Running' },
        { mark: 'N', name: 'Notes', status: 'Installed' },
      ],
      footer: 'refreshToken stays in Launcher safeStorage, never sent to renderers',
    },
    architecture: {
      eyebrow: 'ARCHITECTURE',
      title: 'One runtime. Three clear boundaries.',
      body: 'Launcher is the only program that carries the Electron runtime. Hub owns metadata, distribution and accounts. Child apps keep a native entry point and focus on their own business and resources.',
      layers: [
        {
          index: '01',
          name: 'Hub',
          body: 'App metadata, resources and installer distribution, account sessions and telemetry aggregation, with roles and audit built in.',
          points: [
            'App and version publishing',
            'Distribution and quotas',
            'Accounts and telemetry',
          ],
        },
        {
          index: '02',
          name: 'Launcher',
          body: 'The single Electron runtime: install and uninstall, updates and rollback, local registry and isolated process scheduling.',
          points: [
            'Delta updates and rollback',
            'Single instance / single window',
            'Capability allowlist and bridge',
          ],
        },
        {
          index: '03',
          name: 'Child app',
          body: 'A native shell plus a resources directory that only starts Launcher; business capabilities come from the SDK and bridge.',
          points: ['Light native shell startup', 'Resources package', 'appId + scope permissions'],
        },
      ],
    },
    features: {
      eyebrow: 'WHY UILO',
      title: 'Built for desktop apps that live for years',
      body: 'Not another wrapper around Electron — install, updates, isolation and capability boundaries become platform infrastructure.',
      items: [
        {
          title: 'One runtime, zero duplication',
          body: 'Launcher is the only Electron program; child apps ship a native shell and resources, cutting install size and upgrade sprawl.',
        },
        {
          title: 'Isolated by default',
          body: 'Each child app is single-instance per appId and single-window by default, scheduled in its own isolated process so one failure does not take down the desktop.',
        },
        {
          title: 'Updates you can roll back',
          body: 'Content-addressed asar patches plus resources bundles, locked after release and verified by content fingerprint — even same-version republishes are detected.',
        },
        {
          title: 'A capability allowlist',
          body: 'Platform capabilities are exposed only through Launcher encapsulation; Hub and bridge restrict them by appId and scope without leaking internal modules.',
        },
        {
          title: 'One session owned by Launcher',
          body: 'refreshToken lives only in Launcher safeStorage — never handed to child apps, never written to logs, never exposed to renderers.',
        },
        {
          title: 'Typed end to end, verified in practice',
          body: 'TypeScript and Zod cover boundary contracts; Vitest and Playwright cover components and desktop flows; every public package installs on its own.',
        },
      ],
    },
    ecosystem: {
      eyebrow: 'ECOSYSTEM',
      title: 'Batteries included',
      body: 'From UI components to command-line tools, from rule documents to agent collaboration — every layer can be adopted on its own.',
      cards: [
        {
          eyebrow: 'UI KIT',
          title: 'A composable frontend capability suite',
          body: 'Accessible, responsive Vue 3 components and hooks shipped as independent npm packages, with design tokens, dark mode and global defaults built in.',
          points: [
            'Components / hooks / utilities',
            'Design tokens and theming',
            'Agent Skills and test reports',
          ],
          link: { label: 'Open UI Kit', href: 'https://uiloorg.github.io/kit/' },
        },
        {
          eyebrow: 'CLI',
          title: 'Tooling for rules and documentation',
          body: 'AGENTS.md Builder, the Uilo Press docs generator, i18n and CI tools turn engineering conventions into executable, verifiable infrastructure.',
          points: ['AGENTS.md Builder', 'Uilo Press docs', 'Release and CI tools'],
          link: { label: 'Open CLI docs', href: 'https://uiloorg.github.io/cli/' },
        },
        {
          eyebrow: 'OPEN SOURCE',
          title: 'Transparent, traceable, extensible',
          body: 'The root repository and public subpackages are maintained together, with architecture, rules and release history on GitHub. Start with an issue or a PR.',
          points: ['Open architecture and rules', 'Independent npm packages', 'MIT license'],
          link: { label: 'Browse GitHub', href: githubHref },
        },
      ],
    },
    quick: {
      eyebrow: 'QUICK START',
      title: 'Start from one command',
      body: 'Clone the root repository, install dependencies, then start the root docs site or jump into the UI Kit and CLI docs.',
      steps: [
        {
          index: '01',
          title: 'Clone the repository',
          body: 'Get Uilo Stack and every public subpackage entry point.',
          code: 'git clone https://github.com/UiloOrg/uilo-stack.git',
        },
        {
          index: '02',
          title: 'Install dependencies',
          body: 'Install workspace dependencies from the root.',
          code: 'pnpm install',
        },
        {
          index: '03',
          title: 'Start the root docs site',
          body: 'Preview this documentation matrix locally.',
          code: 'pnpm site:dev',
        },
      ],
      note: 'UI Kit and CLI docs live in @uilo/kit and @uilo/cli and can be developed independently.',
    },
    cta: {
      title: 'Turn desktop apps into a maintainable platform.',
      body: 'Start with UI Kit to explore the interface capabilities, or read the architecture design and build your own Launcher and child apps.',
      primary: { label: 'Explore UI Kit', href: 'https://uiloorg.github.io/kit/' },
      secondary: { label: 'Read architecture', href: architectureHref },
    },
  },
} as const;

const copy = computed(() => (isZh.value ? homeCopy.zh : homeCopy.en));
</script>

<template>
  <div class="page-stack">
    <section class="page-stack__hero">
      <div class="page-stack__hero-copy">
        <div class="page-stack__eyebrow-row">
          <img
            class="page-stack__mark page-stack__mark--light"
            :src="markLight"
            alt=""
            aria-hidden="true"
            width="24"
            height="24"
          />
          <img
            class="page-stack__mark page-stack__mark--dark"
            :src="markDark"
            alt=""
            aria-hidden="true"
            width="24"
            height="24"
          />
          <p class="page-stack__eyebrow">{{ copy.eyebrow }}</p>
        </div>
        <h1 class="page-stack__title">{{ copy.title }}</h1>
        <p class="page-stack__lead">{{ copy.lead }}</p>
        <div class="page-stack__actions">
          <a
            class="page-stack__action page-stack__action--primary"
            :href="copy.actions.primary.href"
          >
            {{ copy.actions.primary.label }}
          </a>
          <a class="page-stack__action" :href="copy.actions.secondary.href">
            {{ copy.actions.secondary.label }}
          </a>
          <a class="page-stack__link" :href="copy.actions.architecture.href">
            {{ copy.actions.architecture.label }} →
          </a>
          <a
            class="page-stack__link"
            :href="copy.actions.github.href"
            target="_blank"
            rel="noreferrer"
          >
            {{ copy.actions.github.label }} ↗
          </a>
        </div>
        <ul class="page-stack__meta">
          <li v-for="item in copy.meta" :key="item" class="page-stack__meta-item">{{ item }}</li>
        </ul>
      </div>

      <aside class="page-stack__runtime" :aria-label="copy.runtime.title">
        <header class="page-stack__runtime-head">
          <div class="page-stack__window-dots" aria-hidden="true">
            <span class="page-stack__window-dot"></span>
            <span class="page-stack__window-dot"></span>
            <span class="page-stack__window-dot"></span>
          </div>
          <span class="page-stack__runtime-title">{{ copy.runtime.title }}</span>
          <span class="page-stack__runtime-badge">{{ copy.runtime.badge }}</span>
        </header>
        <div class="page-stack__runtime-body">
          <div class="page-stack__runtime-row">
            <span class="page-stack__runtime-mark">L</span>
            <div class="page-stack__runtime-copy">
              <p class="page-stack__runtime-name">Launcher</p>
              <p class="page-stack__runtime-desc">{{ copy.runtime.launcher }}</p>
            </div>
            <span class="page-stack__status page-stack__status--active">{{
              copy.runtime.status
            }}</span>
          </div>
          <div class="page-stack__isolation">
            <span class="page-stack__isolation-line"></span>
            <span class="page-stack__isolation-label">{{ copy.runtime.isolation }}</span>
            <span class="page-stack__isolation-line"></span>
          </div>
          <div class="page-stack__apps">
            <div v-for="app in copy.runtime.apps" :key="app.name" class="page-stack__app">
              <span class="page-stack__app-mark">{{ app.mark }}</span>
              <span class="page-stack__app-name">{{ app.name }}</span>
              <span class="page-stack__app-status">{{ app.status }}</span>
            </div>
          </div>
          <p class="page-stack__runtime-foot">{{ copy.runtime.footer }}</p>
        </div>
      </aside>
    </section>

    <section class="page-stack__section">
      <header class="page-stack__section-head">
        <p class="page-stack__eyebrow">{{ copy.architecture.eyebrow }}</p>
        <h2 class="page-stack__section-title">{{ copy.architecture.title }}</h2>
        <p class="page-stack__section-body">{{ copy.architecture.body }}</p>
      </header>
      <div class="page-stack__layers">
        <article
          v-for="layer in copy.architecture.layers"
          :key="layer.name"
          class="page-stack__layer"
        >
          <div class="page-stack__layer-head">
            <span class="page-stack__layer-index">{{ layer.index }}</span>
            <h3 class="page-stack__layer-name">{{ layer.name }}</h3>
          </div>
          <p class="page-stack__layer-body">{{ layer.body }}</p>
          <ul class="page-stack__points">
            <li v-for="point in layer.points" :key="point" class="page-stack__point">
              {{ point }}
            </li>
          </ul>
        </article>
      </div>
    </section>

    <section class="page-stack__section">
      <header class="page-stack__section-head">
        <p class="page-stack__eyebrow">{{ copy.features.eyebrow }}</p>
        <h2 class="page-stack__section-title">{{ copy.features.title }}</h2>
        <p class="page-stack__section-body">{{ copy.features.body }}</p>
      </header>
      <div class="page-stack__features">
        <article v-for="item in copy.features.items" :key="item.title" class="page-stack__feature">
          <h3 class="page-stack__feature-title">{{ item.title }}</h3>
          <p class="page-stack__feature-body">{{ item.body }}</p>
        </article>
      </div>
    </section>

    <section class="page-stack__section">
      <header class="page-stack__section-head">
        <p class="page-stack__eyebrow">{{ copy.ecosystem.eyebrow }}</p>
        <h2 class="page-stack__section-title">{{ copy.ecosystem.title }}</h2>
        <p class="page-stack__section-body">{{ copy.ecosystem.body }}</p>
      </header>
      <div class="page-stack__ecosystem">
        <article
          v-for="card in copy.ecosystem.cards"
          :key="card.title"
          class="page-stack__ecosystem-card"
        >
          <p class="page-stack__card-eyebrow">{{ card.eyebrow }}</p>
          <h3 class="page-stack__card-title">{{ card.title }}</h3>
          <p class="page-stack__card-body">{{ card.body }}</p>
          <ul class="page-stack__points">
            <li v-for="point in card.points" :key="point" class="page-stack__point">{{ point }}</li>
          </ul>
          <a class="page-stack__card-link" :href="card.link.href">{{ card.link.label }} →</a>
        </article>
      </div>
    </section>

    <section class="page-stack__section">
      <header class="page-stack__section-head">
        <p class="page-stack__eyebrow">{{ copy.quick.eyebrow }}</p>
        <h2 class="page-stack__section-title">{{ copy.quick.title }}</h2>
        <p class="page-stack__section-body">{{ copy.quick.body }}</p>
      </header>
      <div class="page-stack__quick">
        <article v-for="step in copy.quick.steps" :key="step.index" class="page-stack__step">
          <div class="page-stack__step-head">
            <span class="page-stack__step-index">{{ step.index }}</span>
            <h3 class="page-stack__step-title">{{ step.title }}</h3>
          </div>
          <p class="page-stack__step-body">{{ step.body }}</p>
          <pre class="page-stack__command"><code>{{ step.code }}</code></pre>
        </article>
      </div>
      <p class="page-stack__quick-note">{{ copy.quick.note }}</p>
    </section>

    <section class="page-stack__cta">
      <div class="page-stack__cta-copy">
        <h2 class="page-stack__cta-title">{{ copy.cta.title }}</h2>
        <p class="page-stack__cta-body">{{ copy.cta.body }}</p>
      </div>
      <div class="page-stack__cta-actions">
        <a class="page-stack__action page-stack__action--primary" :href="copy.cta.primary.href">
          {{ copy.cta.primary.label }}
        </a>
        <a class="page-stack__action" :href="copy.cta.secondary.href">
          {{ copy.cta.secondary.label }}
        </a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.page-stack {
  max-width: calc(1152 * var(--uilo-unit));
  margin: 0 auto;
  padding: 0 var(--uilo-space-4) var(--uilo-space-16);
  color: var(--uilo-color-text-primary);
  font-family: var(--uilo-font-sans);
}

.page-stack__hero {
  display: grid;
  gap: var(--uilo-space-8);
  align-items: center;
  padding: var(--uilo-space-12) 0 var(--uilo-space-10);
  border-bottom: var(--uilo-border-width-hairline) solid var(--uilo-color-border-subtle);
}

.page-stack__hero-copy {
  min-width: 0;
}

.page-stack__eyebrow-row {
  display: flex;
  align-items: center;
  gap: var(--uilo-space-2);
  margin-bottom: var(--uilo-space-4);
}

.page-stack__mark {
  flex: none;
  width: var(--uilo-icon-size-24);
  height: var(--uilo-icon-size-24);
}

.page-stack__mark--dark {
  display: none;
}

:global(html.dark) .page-stack__mark--light {
  display: none;
}

:global(html.dark) .page-stack__mark--dark {
  display: inline-block;
}

.page-stack__eyebrow {
  margin: 0;
  color: var(--uilo-color-action-primary);
  font-size: var(--uilo-font-size-12);
  font-weight: var(--uilo-font-weight-semibold);
  letter-spacing: 0.12em;
}

.page-stack__title {
  margin: 0;
  color: var(--uilo-color-text-primary);
  font-size: var(--uilo-font-size-32);
  font-weight: var(--uilo-font-weight-semibold);
  line-height: 1.12;
  white-space: pre-line;
}

.page-stack__lead {
  max-width: 580px;
  margin: var(--uilo-space-4) 0 0;
  color: var(--uilo-color-text-secondary);
  font-size: var(--uilo-font-size-16);
  line-height: var(--uilo-line-height-relaxed);
}

.page-stack__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--uilo-space-3);
  margin-top: var(--uilo-space-6);
}

.page-stack__action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: var(--uilo-control-height-lg);
  padding: 0 var(--uilo-space-4);
  border: var(--uilo-border-width-hairline) solid var(--uilo-color-border-default);
  border-radius: var(--uilo-radius-md);
  background: var(--uilo-color-bg-surface);
  color: var(--uilo-color-text-primary);
  font-size: var(--uilo-font-size-13);
  font-weight: var(--uilo-font-weight-medium);
  text-decoration: none;
  transition: border-color var(--uilo-duration-normal) var(--uilo-ease-out);
}

.page-stack__action--primary {
  border-color: var(--uilo-color-action-primary);
  background: var(--uilo-color-action-primary);
  color: var(--uilo-color-action-primary-fg);
}

.page-stack__link {
  color: var(--uilo-color-action-primary);
  font-size: var(--uilo-font-size-13);
  text-decoration: none;
}

.page-stack__link:hover {
  text-decoration: underline;
}

.page-stack__action:hover {
  border-color: var(--uilo-color-border-strong);
}

.page-stack__action--primary:hover {
  border-color: var(--uilo-color-action-primary-hover);
  background: var(--uilo-color-action-primary-hover);
}

.page-stack__action:focus-visible,
.page-stack__link:focus-visible,
.page-stack__card-link:focus-visible {
  outline: var(--uilo-border-width-strong) solid var(--uilo-color-focus-ring);
  outline-offset: var(--uilo-focus-ring-offset);
}

.page-stack__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--uilo-space-2);
  margin: var(--uilo-space-6) 0 0;
  padding: 0;
  list-style: none;
}

.page-stack__meta-item {
  padding: var(--uilo-space-1) var(--uilo-space-3);
  border: var(--uilo-border-width-hairline) solid var(--uilo-color-border-subtle);
  border-radius: var(--uilo-radius-full);
  background: var(--uilo-color-bg-subtle);
  color: var(--uilo-color-text-secondary);
  font-size: var(--uilo-font-size-12);
  line-height: var(--uilo-line-height-normal);
}

.page-stack__runtime {
  min-width: 0;
  overflow: hidden;
  border: var(--uilo-border-width-hairline) solid var(--uilo-color-border-default);
  border-radius: var(--uilo-radius-xl);
  background: var(--uilo-color-bg-surface);
}

.page-stack__runtime-head {
  display: flex;
  align-items: center;
  gap: var(--uilo-space-3);
  padding: var(--uilo-space-3) var(--uilo-space-4);
  border-bottom: var(--uilo-border-width-hairline) solid var(--uilo-color-border-subtle);
  background: var(--uilo-color-bg-subtle);
}

.page-stack__window-dots {
  display: flex;
  gap: var(--uilo-space-1);
}

.page-stack__window-dot {
  width: var(--uilo-space-2);
  height: var(--uilo-space-2);
  border-radius: var(--uilo-radius-full);
  background: var(--uilo-color-border-strong);
}

.page-stack__runtime-title {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  color: var(--uilo-color-text-secondary);
  font-size: var(--uilo-font-size-12);
  font-weight: var(--uilo-font-weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-stack__runtime-badge {
  flex: none;
  padding: var(--uilo-space-1) var(--uilo-space-2);
  border-radius: var(--uilo-radius-sm);
  background: var(--uilo-color-action-subtle);
  color: var(--uilo-color-action-subtle-fg);
  font-size: var(--uilo-font-size-12);
  font-weight: var(--uilo-font-weight-medium);
}

.page-stack__runtime-body {
  padding: var(--uilo-space-4);
}

.page-stack__runtime-row {
  display: flex;
  align-items: center;
  gap: var(--uilo-space-3);
}

.page-stack__runtime-mark,
.page-stack__app-mark {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: var(--uilo-size-32);
  height: var(--uilo-size-32);
  border-radius: var(--uilo-radius-md);
  background: var(--uilo-color-action-primary);
  color: var(--uilo-color-action-primary-fg);
  font-size: var(--uilo-font-size-13);
  font-weight: var(--uilo-font-weight-semibold);
}

.page-stack__app-mark {
  width: var(--uilo-icon-size-24);
  height: var(--uilo-icon-size-24);
  border-radius: var(--uilo-radius-sm);
  background: var(--uilo-color-bg-subtle);
  color: var(--uilo-color-text-secondary);
  font-size: var(--uilo-font-size-12);
}

.page-stack__runtime-copy {
  min-width: 0;
  flex: 1;
}

.page-stack__runtime-name {
  margin: 0;
  color: var(--uilo-color-text-primary);
  font-size: var(--uilo-font-size-13);
  font-weight: var(--uilo-font-weight-semibold);
}

.page-stack__runtime-desc {
  margin: var(--uilo-space-1) 0 0;
  color: var(--uilo-color-text-muted);
  font-size: var(--uilo-font-size-12);
  line-height: var(--uilo-line-height-normal);
}

.page-stack__status {
  flex: none;
  padding: var(--uilo-space-1) var(--uilo-space-2);
  border-radius: var(--uilo-radius-full);
  background: var(--uilo-color-state-success-bg);
  color: var(--uilo-color-state-success-fg);
  font-size: var(--uilo-font-size-12);
  font-weight: var(--uilo-font-weight-medium);
}

.page-stack__isolation {
  display: flex;
  align-items: center;
  gap: var(--uilo-space-2);
  margin: var(--uilo-space-4) 0 var(--uilo-space-3);
}

.page-stack__isolation-line {
  height: var(--uilo-border-width-hairline);
  flex: 1;
  background: var(--uilo-color-border-subtle);
}

.page-stack__isolation-label {
  color: var(--uilo-color-text-muted);
  font-size: var(--uilo-font-size-12);
  line-height: var(--uilo-line-height-normal);
}

.page-stack__apps {
  display: grid;
  gap: var(--uilo-space-2);
}

.page-stack__app {
  display: flex;
  align-items: center;
  gap: var(--uilo-space-2);
  padding: var(--uilo-space-2) var(--uilo-space-3);
  border: var(--uilo-border-width-hairline) solid var(--uilo-color-border-subtle);
  border-radius: var(--uilo-radius-md);
  background: var(--uilo-color-bg-canvas);
}

.page-stack__app-name {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  color: var(--uilo-color-text-primary);
  font-size: var(--uilo-font-size-13);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-stack__app-status {
  flex: none;
  color: var(--uilo-color-text-muted);
  font-size: var(--uilo-font-size-12);
}

.page-stack__runtime-foot {
  margin: var(--uilo-space-4) 0 0;
  padding-top: var(--uilo-space-3);
  border-top: var(--uilo-border-width-hairline) solid var(--uilo-color-border-subtle);
  color: var(--uilo-color-text-muted);
  font-size: var(--uilo-font-size-12);
  line-height: var(--uilo-line-height-normal);
  overflow-wrap: anywhere;
}

.page-stack__section {
  padding: var(--uilo-space-12) 0 0;
}

.page-stack__section-head {
  max-width: 720px;
}

.page-stack__section-title {
  margin: var(--uilo-space-2) 0 0;
  color: var(--uilo-color-text-primary);
  font-size: var(--uilo-font-size-24);
  font-weight: var(--uilo-font-weight-semibold);
  line-height: var(--uilo-line-height-tight);
}

.page-stack__section-body {
  margin: var(--uilo-space-3) 0 0;
  color: var(--uilo-color-text-secondary);
  font-size: var(--uilo-font-size-14);
  line-height: var(--uilo-line-height-relaxed);
}

.page-stack__layers {
  display: grid;
  gap: var(--uilo-space-4);
  margin-top: var(--uilo-space-6);
}

.page-stack__layer,
.page-stack__ecosystem-card,
.page-stack__step {
  min-width: 0;
  padding: var(--uilo-space-4);
  border: var(--uilo-border-width-hairline) solid var(--uilo-color-border-subtle);
  border-radius: var(--uilo-radius-xl);
  background: var(--uilo-color-bg-surface);
}

.page-stack__layer-head,
.page-stack__step-head {
  display: flex;
  align-items: center;
  gap: var(--uilo-space-2);
}

.page-stack__layer-index,
.page-stack__step-index {
  flex: none;
  color: var(--uilo-color-action-primary);
  font-family: var(--uilo-font-mono);
  font-size: var(--uilo-font-size-12);
  font-weight: var(--uilo-font-weight-semibold);
}

.page-stack__layer-name,
.page-stack__feature-title,
.page-stack__card-title,
.page-stack__step-title {
  margin: 0;
  color: var(--uilo-color-text-primary);
  font-size: var(--uilo-font-size-14);
  font-weight: var(--uilo-font-weight-semibold);
}

.page-stack__layer-body,
.page-stack__feature-body,
.page-stack__card-body,
.page-stack__step-body {
  margin: var(--uilo-space-2) 0 0;
  color: var(--uilo-color-text-secondary);
  font-size: var(--uilo-font-size-13);
  line-height: var(--uilo-line-height-relaxed);
}

.page-stack__points {
  display: grid;
  gap: var(--uilo-space-1);
  margin: var(--uilo-space-4) 0 0;
  padding: 0;
  list-style: none;
}

.page-stack__point {
  position: relative;
  padding-left: var(--uilo-space-4);
  color: var(--uilo-color-text-secondary);
  font-size: var(--uilo-font-size-12);
  line-height: var(--uilo-line-height-relaxed);
}

.page-stack__point::before {
  position: absolute;
  top: calc(var(--uilo-space-2) - var(--uilo-border-width-hairline));
  left: 0;
  width: var(--uilo-space-1);
  height: var(--uilo-space-1);
  border-radius: var(--uilo-radius-full);
  background: var(--uilo-color-action-primary);
  content: '';
}

.page-stack__features {
  display: grid;
  gap: var(--uilo-space-4);
  margin-top: var(--uilo-space-6);
}

.page-stack__feature {
  min-width: 0;
  padding: var(--uilo-space-4);
  border: var(--uilo-border-width-hairline) solid var(--uilo-color-border-subtle);
  border-radius: var(--uilo-radius-lg);
  background: var(--uilo-color-bg-subtle);
}

.page-stack__ecosystem {
  display: grid;
  gap: var(--uilo-space-4);
  margin-top: var(--uilo-space-6);
}

.page-stack__ecosystem-card {
  display: flex;
  flex-direction: column;
}

.page-stack__card-eyebrow {
  margin: 0 0 var(--uilo-space-2);
  color: var(--uilo-color-action-primary);
  font-size: var(--uilo-font-size-12);
  font-weight: var(--uilo-font-weight-semibold);
  letter-spacing: 0.12em;
}

.page-stack__card-title {
  font-size: var(--uilo-font-size-16);
}

.page-stack__card-body {
  flex: 1;
}

.page-stack__card-link {
  align-self: flex-start;
  margin-top: var(--uilo-space-4);
  color: var(--uilo-color-action-primary);
  font-size: var(--uilo-font-size-13);
  font-weight: var(--uilo-font-weight-medium);
  text-decoration: none;
}

.page-stack__card-link:hover {
  text-decoration: underline;
}

.page-stack__quick {
  display: grid;
  gap: var(--uilo-space-4);
  margin-top: var(--uilo-space-6);
}

.page-stack__step {
  display: flex;
  flex-direction: column;
}

.page-stack__step-body {
  flex: 1;
}

.page-stack__command {
  margin: var(--uilo-space-4) 0 0;
  padding: var(--uilo-space-3);
  overflow-x: auto;
  border: var(--uilo-border-width-hairline) solid var(--uilo-color-border-subtle);
  border-radius: var(--uilo-radius-md);
  background: var(--uilo-color-bg-canvas);
  color: var(--uilo-color-text-primary);
  font-family: var(--uilo-font-mono);
  font-size: var(--uilo-font-size-12);
  line-height: var(--uilo-line-height-relaxed);
}

.page-stack__quick-note {
  margin: var(--uilo-space-4) 0 0;
  color: var(--uilo-color-text-muted);
  font-size: var(--uilo-font-size-12);
  line-height: var(--uilo-line-height-normal);
}

.page-stack__cta {
  display: flex;
  flex-direction: column;
  gap: var(--uilo-space-6);
  margin-top: var(--uilo-space-12);
  padding: var(--uilo-space-6);
  border: var(--uilo-border-width-hairline) solid var(--uilo-color-border-default);
  border-radius: var(--uilo-radius-xl);
  background: var(--uilo-color-bg-subtle);
}

.page-stack__cta-title {
  margin: 0;
  color: var(--uilo-color-text-primary);
  font-size: var(--uilo-font-size-20);
  font-weight: var(--uilo-font-weight-semibold);
  line-height: var(--uilo-line-height-tight);
}

.page-stack__cta-body {
  max-width: 640px;
  margin: var(--uilo-space-2) 0 0;
  color: var(--uilo-color-text-secondary);
  font-size: var(--uilo-font-size-13);
  line-height: var(--uilo-line-height-relaxed);
}

.page-stack__cta-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--uilo-space-3);
}

@media (min-width: 768px) {
  .page-stack {
    padding-right: var(--uilo-space-6);
    padding-left: var(--uilo-space-6);
  }

  .page-stack__layers {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .page-stack__features {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .page-stack__ecosystem {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .page-stack__quick {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .page-stack__cta {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: var(--uilo-space-8);
  }
}

@media (min-width: 1024px) {
  .page-stack__hero {
    grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
    gap: var(--uilo-space-12);
    padding-top: var(--uilo-space-16);
    padding-bottom: var(--uilo-space-12);
  }

  .page-stack__features {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .page-stack__ecosystem {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .page-stack__section {
    padding-top: var(--uilo-space-16);
  }
}

@media (prefers-reduced-motion: reduce) {
  .page-stack__action {
    transition: none;
  }
}
</style>
