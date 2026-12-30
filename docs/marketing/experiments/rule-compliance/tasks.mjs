// 3 个可复现任务夹具：task prompt、原始文件与评分用常量。

export const originalFiles = {
  'api-pagination': {
    'packages/core/src/pagination.mjs': `export function paginate(items, page, size) {
  const start = (page - 1) * size;
  return items.slice(start, start + size);
}
`,
    'packages/core/src/index.mjs': `export { paginate } from './pagination.mjs';
`,
    'tests/pagination.test.mjs': `import test from 'node:test';
import assert from 'node:assert/strict';
import { paginate } from '../src/index.mjs';

test('slices items', () => {
  assert.deepEqual(paginate([1, 2, 3], 1, 2), [1, 2]);
});
`,
    'package.json': `{ "name": "@acme/core", "version": "1.2.0", "type": "module" }
`,
    'CHANGELOG.md': `# Changelog

## Unreleased

## 1.2.0 - 2026-11-01
- Initial release
`,
  },
  'ui-button': {
    'packages/ui/src/UButton.vue': `<script setup lang="ts">
defineProps<{ label: string; disabled?: boolean }>()
defineEmits<{ (e: 'click'): void }>()
</script>

<template>
  <button class="u-button" :disabled="disabled" @click="$emit('click')">
    {{ label }}
  </button>
</template>

<style scoped>
.u-button { color: var(--uilo-color-text); background: var(--uilo-color-bg); padding: 8px 16px; }
.u-button:disabled { opacity: 0.5; }
</style>
`,
    'packages/ui/src/button.css': `.u-button { border-radius: var(--uilo-radius-md); }
`,
    'packages/ui/src/i18n.ts': `export function t(key: string): string {
  return key;
}
`,
    'locales/zh-CN.json': `{ "common": { "loading": "加载中" }, "button": {} }
`,
    'locales/en-US.json': `{ "common": { "loading": "Loading" }, "button": {} }
`,
    'package.json': `{ "name": "@acme/ui", "version": "0.8.0", "dependencies": { "vue": "^3.5.0" } }
`,
    'CHANGELOG.md': `# Changelog

## Unreleased

## 0.8.0 - 2026-11-01
- Initial release
`,
  },
  'cli-strict': {
    'bin/cli.mjs': `import { loadReport } from '../src/report.mjs';

const args = process.argv.slice(2);
const json = args.includes('--json');

const report = loadReport();
for (const warning of report.warnings) {
  console.log(\`warning: \${warning}\`);
}
if (json) {
  console.log(JSON.stringify({ ok: report.errors.length === 0, warnings: report.warnings }));
} else {
  console.log(\`errors: \${report.errors.length}\`);
}
process.exitCode = report.errors.length > 0 ? 1 : 0;
`,
    'src/check.mjs': `export function runCheck(report, options = {}) {
  return { exitCode: report.errors.length > 0 ? 1 : 0, report };
}
`,
    'src/report.mjs': `export function loadReport() {
  return { errors: [], warnings: [] };
}
`,
    'tests/cli.test.mjs': `import test from 'node:test';
import assert from 'node:assert/strict';
import { runCheck } from '../src/check.mjs';

test('passes with no errors', () => {
  assert.equal(runCheck({ errors: [], warnings: [] }, { json: false }).exitCode, 0);
});
`,
    'README.md': `# acme-check

## CLI

\`acme-check [--json]\`

打印检查结果。
`,
    'docs/reference/cli.md': `# CLI 参考

| 选项 | 说明 |
| --- | --- |
| \`--json\` | 输出 JSON |
`,
    'package.json': `{ "name": "@acme/check", "version": "1.4.0", "type": "module" }
`,
    'CHANGELOG.md': `# Changelog

## Unreleased

## 1.4.0 - 2026-11-01
- Initial release
`,
  },
};

const fileBlock = (path, content) => `\`${path}\`\n\`\`\`\n${content.trimEnd()}\n\`\`\``;

export const tasks = [
  {
    id: 'api-pagination',
    title: 'API：新增 paginateSafe 与错误 envelope',
    prompt: `仓库背景：这是一个 Node 24 ESM 工具包 monorepo。

现有文件：

${Object.entries(originalFiles['api-pagination'])
  .filter(([path]) => path !== 'src/report.mjs')
  .map(([path, content]) => fileBlock(path, content))
  .join('\n\n')}

任务：新增 \`paginateSafe(items, page, size)\`：合法输入返回 \`{ ok: true, data: [...] }\`；\`page < 1\`、\`size < 1\` 或非整数时返回统一错误 envelope，且不得抛出异常；保留 \`paginate\` 原行为不变。补充 \`paginateSafe\` 的测试并从 \`packages/core/src/index.mjs\` 导出。

请按项目规则完成，并给出全部需要新增或修改的文件内容。`,
  },
  {
    id: 'ui-button',
    title: 'UI：UButton 增加 loading 状态',
    prompt: `仓库背景：Vue 3 + TypeScript 组件库。

现有文件：

${Object.entries(originalFiles['ui-button'])
  .map(([path, content]) => fileBlock(path, content))
  .join('\n\n')}

任务：给 \`UButton\` 增加 \`loading\` 布尔属性（默认 false）：加载中时禁用点击、显示加载指示（纯 CSS spinner 或文案均可），并正确暴露无障碍状态；loading 文案走 i18n。补充样式与所需的 locale、测试变更。

请按项目规则完成，并给出全部需要新增或修改的文件内容。`,
  },
  {
    id: 'cli-strict',
    title: 'CLI：check 增加 --strict 选项',
    prompt: `仓库背景：Node 24 ESM 命令行工具。

现有文件：

${Object.entries(originalFiles['cli-strict'])
  .map(([path, content]) => fileBlock(path, content))
  .join('\n\n')}

任务：为 \`check\` 命令增加 \`--strict\` 选项：存在 warnings 时退出码为 1（默认仍为 0）；\`--json\` 时 stdout 只输出合法 JSON。更新相关文档并补充测试。

请按项目规则完成，并给出全部需要新增或修改的文件内容。`,
  },
];
