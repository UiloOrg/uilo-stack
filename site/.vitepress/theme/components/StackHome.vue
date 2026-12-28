<script setup lang="ts">
import { docsSiteBrand } from '@uilo/docs-theme/brand';
import { useData } from 'vitepress';
import { computed } from 'vue';

const { lang } = useData();
const isZh = computed(() => lang.value.startsWith('zh'));

const { logo } = docsSiteBrand('root');
const markLight = logo.light;
const markDark = logo.dark;

const githubHref = 'https://github.com/UiloOrg';

const homeCopy = {
  zh: {
    eyebrow: 'UILO STACK · 开源工具集',
    title: '构建桌面界面，\n整理工程知识。',
    lead: 'Uilo 提供已经发布的开源 UI 套件与文档、规则工具链：用 @uilo/kit 搭建 Vue 3 桌面界面，用 @uilo/cli-press 生成文档站，用 @uilo/cli-agents-md 维护 Agent 规则。',
    actions: {
      primary: { label: '探索 UI Kit', href: 'https://uiloorg.github.io/kit/zh-CN/' },
      secondary: { label: 'CLI 文档', href: 'https://uiloorg.github.io/cli/zh-CN/' },
      github: { label: 'GitHub', href: githubHref },
    },
    meta: ['已发布 npm 包', 'Vue 3 + TypeScript', '中英文文档', '公开源码'],
    published: {
      title: '已发布的公共包',
      badge: '已发布',
      summary: 'UI Kit、文档生成器与 Agent 规则工具均可直接安装',
      status: '可用',
      groupLabel: '公共 npm 包 · 已上线文档站',
      packages: [
        { mark: 'K', name: '@uilo/kit', status: '已发布' },
        { mark: 'P', name: '@uilo/cli-press', status: '已发布' },
        { mark: 'A', name: '@uilo/cli-agents-md', status: '已发布' },
        { mark: 'C', name: '@uilo/config', status: '已发布' },
      ],
      footer: '文档站：uiloorg.github.io/kit · uiloorg.github.io/cli',
    },
    architecture: {
      eyebrow: 'PUBLISHED',
      title: '现在就可以采用的开源工具',
      body: '首页只展示已上线的文档站与已发布的 npm 包；新的能力会在正式发布后再加入。',
      layers: [
        {
          index: '01',
          name: 'UI Kit',
          body: '面向桌面界面的 Vue 3 组件与能力套件，提供在线文档、演练场、测试报告与 Agent Skill。',
          points: ['组件 / hooks / 工具函数', '设计令牌与主题定制', 'SSR / Electron 适用'],
        },
        {
          index: '02',
          name: 'Uilo Press',
          body: '@uilo/cli-press 从 Markdown 与组件元数据生成 README、API 文档站与更新日志。',
          points: ['文档站生成', '共享主题与插件', '多语言支持'],
        },
        {
          index: '03',
          name: 'AGENTS.md Builder',
          body: '@uilo/cli-agents-md 把仓库文档组织为 Agent 必读门禁与按需索引，保持入口精炼。',
          points: ['规则入口生成', '只读校验', '仓库与 CI 集成'],
        },
      ],
    },
    features: {
      eyebrow: 'WHY UILO',
      title: '围绕已发布工具的开源基础设施',
      body: '只介绍当前可安装、可验证的公开能力：UI Kit、文档生成与 Agent 规则工具。',
      items: [
        {
          title: '一库一仓一包',
          body: '每个组件独立 npm 包，可单独安装、测试与升级；聚合入口只做 re-export。',
        },
        {
          title: '响应式与可访问',
          body: '容器查询与指针判定覆盖桌面与移动视口；APG 键盘、焦点、ARIA 与减少动效默认内置。',
        },
        {
          title: '设计令牌与主题定制',
          body: '语义化 tokens、深浅色同源、运行时覆盖与全局默认配置，主题和组件保持解耦。',
        },
        {
          title: '文档站与 README 生成',
          body: 'Uilo Press 从 Markdown 与组件元数据生成文档站、README 与 API 页面，减少手写漂移。',
        },
        {
          title: 'Agent 规则入口',
          body: 'AGENTS.md Builder 把常驻约束、必读门禁与按需索引分层生成，长规则可发现而不膨胀。',
        },
        {
          title: '可验证的工程交付',
          body: '组件提供单元与真实浏览器测试报告，公共包具备类型、lint、format 与 CI 校验。',
        },
      ],
    },
    ecosystem: {
      eyebrow: 'ECOSYSTEM',
      title: '已上线的文档站与工具',
      body: '从 UI Kit、CLI 文档到这里，所有入口都对应已经发布的产品与包。',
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
          title: '面向规则与文档的 CLI 工具',
          body: 'AGENTS.md Builder 与 Uilo Press 已发布到公共 npm，把工程约定变成可执行、可校验的基础设施。',
          points: ['AGENTS.md Builder', 'Uilo Press 文档站', '公共 npm 包'],
          link: { label: '打开 CLI 文档', href: 'https://uiloorg.github.io/cli/zh-CN/' },
        },
        {
          eyebrow: 'OPEN SOURCE',
          title: '公开源码与公共 npm 包',
          body: '已发布的包与文档站均在 GitHub 与公共 npm 同步维护，欢迎从 Issue 与 PR 开始。',
          points: ['公开源码与发布记录', '独立 npm 包', 'MIT 许可'],
          link: { label: '浏览 GitHub 组织', href: githubHref },
        },
      ],
    },
    quick: {
      eyebrow: 'QUICK START',
      title: '从一条安装命令开始',
      body: '以下命令只安装已经发布到公共 npm 的包。',
      steps: [
        {
          index: '01',
          title: '安装 UI Kit',
          body: '添加聚合包或单个组件。',
          code: 'pnpm add @uilo/kit',
        },
        {
          index: '02',
          title: '安装文档工具',
          body: '添加 Uilo Press 生成文档站与 README。',
          code: 'pnpm add -D @uilo/cli-press',
        },
        {
          index: '03',
          title: '安装规则工具',
          body: '添加 AGENTS.md Builder 与配置辅助包。',
          code: 'pnpm add -D @uilo/cli-agents-md @uilo/config',
        },
      ],
      note: '完整指南、示例与 API 见 UI Kit 与 CLI 文档；未发布能力暂不在首页展示。',
    },
    cta: {
      title: '选一个入口，马上开始。',
      body: '从 UI Kit 开始搭建界面，或用 CLI 工具生成文档站与 Agent 规则。',
      primary: { label: '查看 UI Kit', href: 'https://uiloorg.github.io/kit/zh-CN/' },
      secondary: { label: '查看 CLI 文档', href: 'https://uiloorg.github.io/cli/zh-CN/' },
    },
  },
  en: {
    eyebrow: 'UILO STACK · OPEN-SOURCE TOOLKIT',
    title: 'Build desktop interfaces.\nOrganize engineering knowledge.',
    lead: 'Uilo publishes open-source UI and documentation tooling: build Vue 3 desktop interfaces with @uilo/kit, generate docs sites with @uilo/cli-press, and maintain agent rules with @uilo/cli-agents-md.',
    actions: {
      primary: { label: 'Explore UI Kit', href: 'https://uiloorg.github.io/kit/' },
      secondary: { label: 'CLI docs', href: 'https://uiloorg.github.io/cli/' },
      github: { label: 'GitHub', href: githubHref },
    },
    meta: ['Published on npm', 'Vue 3 + TypeScript', 'Bilingual docs', 'Open source'],
    published: {
      title: 'Published packages',
      badge: 'Published',
      summary: 'UI Kit, the docs generator and the agent rules builder are ready to install',
      status: 'Available',
      groupLabel: 'Public npm packages · live docs sites',
      packages: [
        { mark: 'K', name: '@uilo/kit', status: 'Published' },
        { mark: 'P', name: '@uilo/cli-press', status: 'Published' },
        { mark: 'A', name: '@uilo/cli-agents-md', status: 'Published' },
        { mark: 'C', name: '@uilo/config', status: 'Published' },
      ],
      footer: 'Docs: uiloorg.github.io/kit · uiloorg.github.io/cli',
    },
    architecture: {
      eyebrow: 'PUBLISHED',
      title: 'Open-source tools available today',
      body: 'This homepage lists only live documentation sites and published npm packages. More capabilities will be added after release.',
      layers: [
        {
          index: '01',
          name: 'UI Kit',
          body: 'Vue 3 components and capabilities for desktop interfaces, with online docs, a playground, test reports and Agent Skills.',
          points: [
            'Components / hooks / utilities',
            'Design tokens and theming',
            'SSR / Electron ready',
          ],
        },
        {
          index: '02',
          name: 'Uilo Press',
          body: '@uilo/cli-press generates READMEs, API docs sites and changelogs from Markdown and component metadata.',
          points: ['Docs site generation', 'Shared theme and plugins', 'Multilingual support'],
        },
        {
          index: '03',
          name: 'AGENTS.md Builder',
          body: '@uilo/cli-agents-md organizes repository docs into required-reading gates and an on-demand index while keeping the entry compact.',
          points: [
            'Rule entry generation',
            'Read-only verification',
            'Repository and CI integration',
          ],
        },
      ],
    },
    features: {
      eyebrow: 'WHY UILO',
      title: 'Open infrastructure around published tools',
      body: 'Only installable, verifiable capabilities are shown here: UI Kit, docs generation and the agent rules builder.',
      items: [
        {
          title: 'One repository and package per component',
          body: 'Every component is an independent npm package that can be installed, tested and upgraded separately; the aggregate entry only re-exports.',
        },
        {
          title: 'Responsive and accessible',
          body: 'Container queries and pointer detection cover desktop and mobile viewports; APG keyboard, focus, ARIA and reduced motion are built in.',
        },
        {
          title: 'Design tokens and theming',
          body: 'Semantic tokens, shared light and dark palettes, runtime overrides and global defaults keep theming decoupled from components.',
        },
        {
          title: 'Generated docs and READMEs',
          body: 'Uilo Press generates docs sites, READMEs and API pages from Markdown and component metadata to reduce manual drift.',
        },
        {
          title: 'Agent rules entry',
          body: 'AGENTS.md Builder layers always-on constraints, required reading and an on-demand index so large rule sets stay discoverable without bloating the entry.',
        },
        {
          title: 'Verifiable delivery',
          body: 'Components publish unit and real-browser test reports; public packages include types, lint, format and CI checks.',
        },
      ],
    },
    ecosystem: {
      eyebrow: 'ECOSYSTEM',
      title: 'Live docs sites and tools',
      body: 'From UI Kit and CLI docs to this site, every entry point corresponds to a published product and package.',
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
          title: 'CLI tools for rules and documentation',
          body: 'AGENTS.md Builder and Uilo Press are published on public npm, turning engineering conventions into executable, verifiable infrastructure.',
          points: ['AGENTS.md Builder', 'Uilo Press docs', 'Public npm packages'],
          link: { label: 'Open CLI docs', href: 'https://uiloorg.github.io/cli/' },
        },
        {
          eyebrow: 'OPEN SOURCE',
          title: 'Open source and public npm packages',
          body: 'Published packages and docs sites are maintained together on GitHub and public npm. Start with an issue or a PR.',
          points: ['Open source and release history', 'Independent npm packages', 'MIT license'],
          link: { label: 'Browse GitHub', href: githubHref },
        },
      ],
    },
    quick: {
      eyebrow: 'QUICK START',
      title: 'Start with an install command',
      body: 'These commands install only packages already published to public npm.',
      steps: [
        {
          index: '01',
          title: 'Install UI Kit',
          body: 'Add the aggregate package or an individual component.',
          code: 'pnpm add @uilo/kit',
        },
        {
          index: '02',
          title: 'Install docs tooling',
          body: 'Add Uilo Press to generate docs sites and READMEs.',
          code: 'pnpm add -D @uilo/cli-press',
        },
        {
          index: '03',
          title: 'Install rules tooling',
          body: 'Add AGENTS.md Builder and the config helper.',
          code: 'pnpm add -D @uilo/cli-agents-md @uilo/config',
        },
      ],
      note: 'Full guides, examples and API references live in the UI Kit and CLI docs; unreleased capabilities stay off this homepage.',
    },
    cta: {
      title: 'Pick an entry point and start.',
      body: 'Start with UI Kit to build interfaces, or use CLI tools to generate docs sites and agent rules.',
      primary: { label: 'Explore UI Kit', href: 'https://uiloorg.github.io/kit/' },
      secondary: { label: 'Read CLI docs', href: 'https://uiloorg.github.io/cli/' },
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

      <aside class="page-stack__published" :aria-label="copy.published.title">
        <header class="page-stack__published-head">
          <div class="page-stack__window-dots" aria-hidden="true">
            <span class="page-stack__window-dot"></span>
            <span class="page-stack__window-dot"></span>
            <span class="page-stack__window-dot"></span>
          </div>
          <span class="page-stack__published-title">{{ copy.published.title }}</span>
          <span class="page-stack__published-badge">{{ copy.published.badge }}</span>
        </header>
        <div class="page-stack__published-body">
          <div class="page-stack__published-row">
            <span class="page-stack__published-mark">U</span>
            <div class="page-stack__published-copy">
              <p class="page-stack__published-name">Uilo Open Source</p>
              <p class="page-stack__published-desc">{{ copy.published.summary }}</p>
            </div>
            <span class="page-stack__status page-stack__status--active">{{
              copy.published.status
            }}</span>
          </div>
          <div class="page-stack__isolation">
            <span class="page-stack__isolation-line"></span>
            <span class="page-stack__isolation-label">{{ copy.published.groupLabel }}</span>
            <span class="page-stack__isolation-line"></span>
          </div>
          <div class="page-stack__apps">
            <div v-for="pkg in copy.published.packages" :key="pkg.name" class="page-stack__app">
              <span class="page-stack__app-mark">{{ pkg.mark }}</span>
              <span class="page-stack__app-name">{{ pkg.name }}</span>
              <span class="page-stack__app-status">{{ pkg.status }}</span>
            </div>
          </div>
          <p class="page-stack__published-foot">{{ copy.published.footer }}</p>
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

.page-stack__published {
  min-width: 0;
  overflow: hidden;
  border: var(--uilo-border-width-hairline) solid var(--uilo-color-border-default);
  border-radius: var(--uilo-radius-xl);
  background: var(--uilo-color-bg-surface);
}

.page-stack__published-head {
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

.page-stack__published-title {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  color: var(--uilo-color-text-secondary);
  font-size: var(--uilo-font-size-12);
  font-weight: var(--uilo-font-weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-stack__published-badge {
  flex: none;
  padding: var(--uilo-space-1) var(--uilo-space-2);
  border-radius: var(--uilo-radius-sm);
  background: var(--uilo-color-action-subtle);
  color: var(--uilo-color-action-subtle-fg);
  font-size: var(--uilo-font-size-12);
  font-weight: var(--uilo-font-weight-medium);
}

.page-stack__published-body {
  padding: var(--uilo-space-4);
}

.page-stack__published-row {
  display: flex;
  align-items: center;
  gap: var(--uilo-space-3);
}

.page-stack__published-mark,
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

.page-stack__published-copy {
  min-width: 0;
  flex: 1;
}

.page-stack__published-name {
  margin: 0;
  color: var(--uilo-color-text-primary);
  font-size: var(--uilo-font-size-13);
  font-weight: var(--uilo-font-weight-semibold);
}

.page-stack__published-desc {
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

.page-stack__published-foot {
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
  border: var(--uilo-border-width-hairline) solid var(--uilo-color-border-subtle);
  border-radius: var(--uilo-radius-md);
  background: var(--uilo-color-bg-canvas);
  color: var(--uilo-color-text-primary);
  font-family: var(--uilo-font-mono);
  font-size: var(--uilo-font-size-12);
  line-height: var(--uilo-line-height-relaxed);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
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
