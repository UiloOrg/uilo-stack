import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { runRootCheck } from '../../scripts/repo-check.mjs';

const FILES = [
  'AGENTS.md',
  'BOOTSTRAP.md',
  'AGENTS.project.md',
  'README.md',
  'README.zh-CN.md',
  'site/index.md',
  'site/zh-CN/index.md',
  'pnpm-workspace.yaml',
  'pnpm-lock.yaml',
  'turbo.json',
  'tsconfig.base.json',
  '.nvmrc',
  '.npmrc',
  '.gitmodules',
  '.github/workflows/ci.yml',
];

const DEFAULT_GITMODULES = [
  '[submodule "docs/agents"]',
  '\tpath = docs/agents',
  '\turl = https://github.com/UiloOrg/agent-rules-zh.git',
  '[submodule "docs/agents.custom"]',
  '\tpath = docs/agents.custom',
  '\turl = https://github.com/UiloOrg/agent-rules-custom.git',
  '\tupdate = none',
  '',
].join('\n');

const DEFAULT_FILES = {
  'README.md': '# Demo\n\n## 安装\n\n```bash\npnpm install\n```\n\n[中文](README.zh-CN.md)\n',
  'AGENTS.md': '# Agent\n\n规则见 `docs/agents/AGENTS.md`。\n',
  'AGENTS.project.md': '# 项目规则\n',
  '.gitmodules': DEFAULT_GITMODULES,
  '.github/workflows/ci.yml': 'jobs:\n  root:\n    steps:\n      - run: pnpm run ci\n',
};

async function createRoot(t, overrides = {}) {
  const root = await mkdtemp(join(tmpdir(), 'uilo-root-check-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const file of FILES) {
    const content = overrides[file] ?? DEFAULT_FILES[file] ?? 'ok\n';
    const target = join(root, file);
    await mkdir(join(target, '..'), { recursive: true });
    await writeFile(target, content);
  }
  await mkdir(join(root, 'docs/agents'), { recursive: true });
  await mkdir(join(root, 'docs/agents.custom'), { recursive: true });
  return root;
}

test('根仓完整时无错误', async (t) => {
  const root = await createRoot(t);
  const result = runRootCheck(root);
  assert.deepEqual(result.errors, []);
});

test('缺少根文档与 CI 入口时报告问题', async (t) => {
  const root = await createRoot(t, {
    'README.md': '# Demo\n\n内容\n',
    '.github/workflows/ci.yml': 'jobs:\n  root:\n    steps:\n      - run: echo ok\n',
  });
  await rm(join(root, 'site/zh-CN/index.md'));
  const result = runRootCheck(root);
  assert.ok(result.errors.some((item) => item.message.includes('site/zh-CN/index.md')));
  assert.ok(result.issues.some((item) => item.code === 'ci-root'));
});

test('根规则挂载缺失或含凭据时报错', async (t) => {
  const root = await createRoot(t, {
    '.gitmodules':
      '[submodule "docs/agents"]\n\tpath = docs/agents\n\turl = https://user:pass@example.com/rules.git\n',
  });
  const result = runRootCheck(root);
  assert.ok(result.errors.some((item) => item.message.includes('URL 含凭据')));
  assert.ok(result.errors.some((item) => item.message.includes('docs/agents.custom')));
});

test('AGENTS.project.md 与公共规则重复行报错', async (t) => {
  const root = await createRoot(t, {
    'AGENTS.project.md': '# 项目规则\n\n- 所有自动化测试必须使用隔离数据目录与独立实例。\n',
  });
  await writeFile(
    join(root, 'docs/agents/core.md'),
    '# 规则\n\n- 所有自动化测试必须使用隔离数据目录与独立实例。\n',
  );
  const result = runRootCheck(root);
  assert.ok(result.errors.some((item) => item.code === 'project-rules-duplicate'));
});
