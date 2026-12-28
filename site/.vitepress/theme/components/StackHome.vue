<script setup lang="ts">
import { docsSiteBrand } from '@uilo/docs-theme/brand';
import { useData } from 'vitepress';
import { computed } from 'vue';

const { lang } = useData();
const isZh = computed(() => lang.value.startsWith('zh'));

const { logo } = docsSiteBrand('root');
const markLight = logo.light;
const markDark = logo.dark;

const agentsRepoHref = 'https://github.com/UiloOrg/cli-agents-md';
const agentsGuideZh = 'https://uiloorg.github.io/cli/zh-CN/guide/agents-md/';
const agentsGuideEn = 'https://uiloorg.github.io/cli/guide/agents-md/';
const agentsRefZh = 'https://uiloorg.github.io/cli/zh-CN/cli/cli-agents-md';
const agentsRefEn = 'https://uiloorg.github.io/cli/cli/cli-agents-md';
const cliDocsZh = 'https://uiloorg.github.io/cli/zh-CN/';
const cliDocsEn = 'https://uiloorg.github.io/cli/';
const kitDocsZh = 'https://uiloorg.github.io/kit/zh-CN/';
const kitDocsEn = 'https://uiloorg.github.io/kit/';
const configDocsZh = 'https://uiloorg.github.io/cli/zh-CN/packages/config';
const configDocsEn = 'https://uiloorg.github.io/cli/packages/config';

const homeCopy = {
  zh: {
    eyebrow: 'UILO CLI · AGENTS.md BUILDER',
    title: '把越写越长的 AGENTS.md，\n收进 16KB 的三层入口。',
    lead: '用 @uilo/cli-agents-md 把仓库规则拆成常驻正文、必读门禁与按需索引：入口更短、红线更清楚，Claude Code、Codex、Cursor 等编码智能体更愿意按规则执行。',
    actions: {
      primary: { label: '开始使用 AGENTS.md Builder', href: agentsGuideZh },
      secondary: { label: '查看命令参考', href: agentsRefZh },
      uiKit: { label: '组件库', href: kitDocsZh },
      github: { label: 'GitHub', href: agentsRepoHref },
    },
    meta: ['AGENTS.md / CLAUDE.md', '正文预算 16KB', '只读校验可进 CI', 'MIT 开源'],
    published: {
      title: 'uilo-agents-md · 规则构建器',
      badge: '命令行工具',
      orgName: '@uilo/cli-agents-md',
      summary: '把仓库文档整理为三层读取入口，并生成 AGENTS.md 与 CLAUDE.md',
      status: 'MIT 开源',
      groupLabel: '三层读取模型',
      packages: [
        { mark: '1', name: 'L1 常驻正文', status: '直接加载' },
        { mark: '2', name: 'L2 必读门禁', status: '操作前读取' },
        { mark: '3', name: 'L3 按需索引', status: '命中才读' },
      ],
      footer: 'uilo-agents-md build → AGENTS.md / CLAUDE.md',
    },
    architecture: {
      eyebrow: '三层读取模型',
      title: '不再把所有规则塞进入口',
      body: '低频规则移出常驻上下文，靠清晰的分组索引仍可被发现；每次任务只在需要时读取对应文档。',
      layers: [
        {
          index: 'L1',
          name: '常驻正文',
          body: '短规则、项目说明与关键红线直接写入 AGENTS.md / CLAUDE.md 正文。',
          points: ['最高优先级', '普通上下文压缩不会移除', '严格计入正文预算'],
        },
        {
          index: 'L2',
          name: '必读门禁',
          body: '必读门禁列出绝对路径，要求智能体在行动前用文件工具完整读取。',
          points: ['按路径完整读取', '适合较长的检查清单', '与常驻正文分层管理'],
        },
        {
          index: 'L3',
          name: '按需索引',
          body: '每份文档以 id + 描述进入分组索引，智能体判断相关后才打开。',
          points: ['命中才读', '分组与基准目录', '不占正文预算'],
        },
      ],
    },
    features: {
      eyebrow: '为什么选择 AGENTS.md Builder',
      title: '把规则入口做成可构建、可校验的产物',
      body: '不是再写一份更长的提示词，而是用一套轻量命令行工具管住规则来源、入口预算与文档可发现性。',
      items: [
        {
          title: '入口预算可控',
          body: 'rules.limit 控制常驻正文体积，默认 16KB；红线与项目说明留在入口，长文自动下沉。',
        },
        {
          title: '下沉后仍可发现',
          body: '按需索引保留分组、基准目录与描述，大块规则只在任务命中时读取，不再拖累每次请求。',
        },
        {
          title: '同源生成多入口',
          body: '一份文档源同时生成 AGENTS.md 与 CLAUDE.md，生成的规则文档保持一致，避免手写漂移。',
        },
        {
          title: '只读校验可进 CI',
          body: 'uilo-agents-md check 只读校验产物与来源一致，支持嵌套仓库与 CI 场景。',
        },
        {
          title: '适配主流编码工具',
          body: '生成标准 AGENTS.md 与 CLAUDE.md，可直接配合 Claude Code、Codex、Cursor 等工具使用。',
        },
        {
          title: '轻量、开源、可组合',
          body: '独立 npm 包 @uilo/cli-agents-md 与 @uilo/config 配合使用，MIT 开源，默认约定开箱可用。',
        },
      ],
    },
    ecosystem: {
      eyebrow: '配套生态',
      title: '与 AGENTS.md Builder 一起使用',
      body: '围绕 AGENTS.md Builder，Uilo 还提供文档生成、界面组件与工程配置能力，可按需组合。',
      cards: [
        {
          eyebrow: 'UILO PRESS',
          title: '文档站与 README 生成',
          body: '@uilo/cli-press 从源码、TSDoc 与 Markdown 生成 README、API 文档站、更新日志与 llms.txt。',
          points: ['README / API / 文档站', '共享主题与插件', '多语言支持'],
          link: { label: '打开命令行文档', href: cliDocsZh },
        },
        {
          eyebrow: 'UILO KIT',
          title: '可组合的界面组件套件',
          body: '可访问、响应式的 Vue 3 组件与组合式函数，独立 npm 包交付，适合搭建文档站与桌面界面。',
          points: ['组件与组合式函数', '设计令牌与主题', '测试报告与演练场'],
          link: { label: '打开组件库', href: kitDocsZh },
        },
        {
          eyebrow: 'UILO CONFIG',
          title: '统一工程配置入口',
          body: '@uilo/config 统一构建、测试、lint、规则域与 composeConfig，与 AGENTS.md Builder 配合管理文档源。',
          points: ['构建与测试配置', '规则域与 composeConfig', '仓库与 CI 复用'],
          link: { label: '查看配置说明', href: configDocsZh },
        },
      ],
    },
    quick: {
      eyebrow: '快速开始',
      title: '三步把规则收进入口',
      body: '安装后直接生成并校验，完整配置与命令选项见指南。',
      steps: [
        {
          index: '01',
          title: '安装工具',
          body: '添加 AGENTS.md Builder 与配置辅助包。',
          code: 'pnpm add -D @uilo/cli-agents-md @uilo/config',
        },
        {
          index: '02',
          title: '生成规则文档',
          body: '从文档源生成 AGENTS.md 与 CLAUDE.md。',
          code: 'pnpm exec uilo-agents-md build',
        },
        {
          index: '03',
          title: '只读校验',
          body: '在本地或 CI 校验规则文档与来源一致。',
          code: 'pnpm exec uilo-agents-md check',
        },
      ],
      note: '完整配置、命令参考与已有项目接入示例见 AGENTS.md Builder 指南。',
    },
    cta: {
      title: '别让 AGENTS.md 越写越长。',
      body: '用三层读取模型整理规则，让编码智能体更快找到真正重要的约束。',
      primary: { label: '开始使用 AGENTS.md Builder', href: agentsGuideZh },
      secondary: { label: '查看命令行文档', href: cliDocsZh },
    },
  },
  en: {
    eyebrow: 'UILO CLI · AGENTS.md BUILDER',
    title: 'Shrink a growing AGENTS.md\ninto a 16KB three-tier entry.',
    lead: 'Use @uilo/cli-agents-md to split repository rules into always-on inline content, a required-reading gate and an on-demand index — a shorter entry, clearer red lines, and coding agents like Claude Code, Codex and Cursor are more likely to follow the rules.',
    actions: {
      primary: { label: 'Start with AGENTS.md Builder', href: agentsGuideEn },
      secondary: { label: 'Command reference', href: agentsRefEn },
      uiKit: { label: 'UI Kit', href: kitDocsEn },
      github: { label: 'GitHub', href: agentsRepoHref },
    },
    meta: [
      'AGENTS.md / CLAUDE.md',
      '16KB entry budget',
      'Read-only checks in CI',
      'MIT open source',
    ],
    published: {
      title: 'uilo-agents-md · Rule builder',
      badge: 'CLI tool',
      orgName: '@uilo/cli-agents-md',
      summary: 'Organize repository docs into a three-tier entry and build AGENTS.md / CLAUDE.md',
      status: 'MIT licensed',
      groupLabel: 'Three-tier reading model',
      packages: [
        { mark: '1', name: 'L1 Inline', status: 'Always loaded' },
        { mark: '2', name: 'L2 Required', status: 'Read before action' },
        { mark: '3', name: 'L3 On demand', status: 'Read on match' },
      ],
      footer: 'uilo-agents-md build → AGENTS.md / CLAUDE.md',
    },
    architecture: {
      eyebrow: 'THREE-TIER MODEL',
      title: 'Stop stuffing every rule into the entry',
      body: 'Low-frequency rules leave the always-on context but stay discoverable through a grouped index; each task reads only the documents it needs.',
      layers: [
        {
          index: 'L1',
          name: 'Inline',
          body: 'Short rules, project notes and critical red lines are written directly into AGENTS.md / CLAUDE.md.',
          points: [
            'Highest priority',
            'Resists normal context compression',
            'Counts toward the body budget',
          ],
        },
        {
          index: 'L2',
          name: 'Required',
          body: 'The required-reading gate lists absolute paths and tells the agent to read each document in full before acting.',
          points: [
            'Read in full by path',
            'Suits longer checklists',
            'Managed separately from inline rules',
          ],
        },
        {
          index: 'L3',
          name: 'On demand',
          body: 'Each document appears in a grouped index as id + description; agents open it only when the task matches.',
          points: [
            'Loaded only on a match',
            'Groups and base directories',
            'Excluded from the body budget',
          ],
        },
      ],
    },
    features: {
      eyebrow: 'WHY AGENTS.MD BUILDER',
      title: 'Turn the rule entry into a buildable, checkable artifact',
      body: 'Instead of writing one more long prompt, use a small CLI to control rule sources, entry budget and document discoverability.',
      items: [
        {
          title: 'A predictable entry budget',
          body: 'rules.limit controls the always-on body size, 16KB by default; red lines and project notes stay in the entry while long docs move out.',
        },
        {
          title: 'Still discoverable after moving',
          body: 'The on-demand index keeps groups, base directories and descriptions, so large documents are read only when a task matches.',
        },
        {
          title: 'One source, multiple entries',
          body: 'Generate AGENTS.md and CLAUDE.md from the same document sources so both stay in sync without hand edits.',
        },
        {
          title: 'Read-only checks in CI',
          body: 'uilo-agents-md check verifies outputs against their sources without modifying files, including nested workspaces and CI.',
        },
        {
          title: 'Works with coding agents',
          body: 'Produces standard AGENTS.md and CLAUDE.md files that work with Claude Code, Codex, Cursor and other coding tools.',
        },
        {
          title: 'Lightweight, open source, composable',
          body: 'Pairs the independent @uilo/cli-agents-md package with @uilo/config; MIT licensed and usable with sensible defaults.',
        },
      ],
    },
    ecosystem: {
      eyebrow: 'ECOSYSTEM',
      title: 'Use it with AGENTS.md Builder',
      body: 'Alongside AGENTS.md Builder, Uilo offers documentation generation, UI components and project config that compose on demand.',
      cards: [
        {
          eyebrow: 'UILO PRESS',
          title: 'Docs sites and READMEs',
          body: '@uilo/cli-press generates READMEs, API docs sites, changelogs and llms.txt from sources, TSDoc and Markdown.',
          points: ['README / API / docs site', 'Shared theme and plugins', 'Multilingual support'],
          link: { label: 'Open CLI docs', href: cliDocsEn },
        },
        {
          eyebrow: 'UILO KIT',
          title: 'A composable UI component suite',
          body: 'Accessible, responsive Vue 3 components and composables shipped as independent npm packages for docs sites and desktop interfaces.',
          points: [
            'Components and composables',
            'Design tokens and theming',
            'Test reports and playground',
          ],
          link: { label: 'Open UI Kit', href: kitDocsEn },
        },
        {
          eyebrow: 'UILO CONFIG',
          title: 'A unified project configuration entry',
          body: '@uilo/config unifies build, test, lint, rule domains and composeConfig, pairing with AGENTS.md Builder to manage document sources.',
          points: [
            'Build and test config',
            'Rule domains and composeConfig',
            'Reusable across repos and CI',
          ],
          link: { label: 'View config docs', href: configDocsEn },
        },
      ],
    },
    quick: {
      eyebrow: 'QUICK START',
      title: 'Three steps to a compact rule entry',
      body: 'Install, build and verify; full configuration and command options live in the guide.',
      steps: [
        {
          index: '01',
          title: 'Install the tools',
          body: 'Add AGENTS.md Builder and the config helper.',
          code: 'pnpm add -D @uilo/cli-agents-md @uilo/config',
        },
        {
          index: '02',
          title: 'Build rule documents',
          body: 'Generate AGENTS.md and CLAUDE.md from your document sources.',
          code: 'pnpm exec uilo-agents-md build',
        },
        {
          index: '03',
          title: 'Run read-only checks',
          body: 'Verify rule documents against their sources locally or in CI.',
          code: 'pnpm exec uilo-agents-md check',
        },
      ],
      note: 'Full configuration, command reference and existing-project onboarding live in the AGENTS.md Builder guide.',
    },
    cta: {
      title: "Don't let AGENTS.md keep growing.",
      body: 'Organize rules with the three-tier reading model so coding agents find the constraints that matter faster.',
      primary: { label: 'Start with AGENTS.md Builder', href: agentsGuideEn },
      secondary: { label: 'Read CLI docs', href: cliDocsEn },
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
          <a class="page-stack__link" :href="copy.actions.uiKit.href">
            {{ copy.actions.uiKit.label }} →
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
            <span class="page-stack__published-mark">A</span>
            <div class="page-stack__published-copy">
              <p class="page-stack__published-name">{{ copy.published.orgName }}</p>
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
