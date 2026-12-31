import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { checkGlobal, checkProject } from '../../scripts/repo-check.mjs';

async function withTemp(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'uilo-repo-check-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const plusJson = (value) => `${JSON.stringify(value, null, 2)}\n`;

async function writeLibrary(root, rel, overrides = {}) {
  const dir = join(root, rel);
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, 'package.json'),
    plusJson({
      name: '@uilo/demo',
      description: 'demo',
      engines: { node: '>=24' },
      packageManager: 'pnpm@9.15.0',
      repository: { type: 'git', url: 'https://github.com/UiloOrg/demo.git' },
      publishConfig: { registry: 'http://localhost:4873', access: 'restricted' },
      scripts: {
        build: 'tsup',
        typecheck: 'tsc --noEmit',
        test: 'vitest run',
        lint: 'eslint .',
      },
      ...overrides,
    }),
  );
  await writeFile(
    join(dir, 'README.md'),
    '# demo\n\n## 安装\n\n```bash\npnpm add @uilo/demo\n```\n',
  );
  await writeFile(
    join(dir, 'AGENTS.md'),
    '# demo\n\n规则见 `docs/agents/AGENTS.md`，命令 `pnpm test`。\n',
  );
  await writeFile(join(dir, '.gitignore'), 'node_modules/\n');
  await writeFile(join(dir, 'tsconfig.json'), '{}\n');
  return { label: rel, dir, type: 'library', repo: true };
}

test('完整的库项目无问题', async () => {
  await withTemp(async (root) => {
    const project = await writeLibrary(root, 'packages/demo');
    assert.deepEqual(checkProject(project, root), []);
  });
});

test('AGENTS.project.md 与公共规则明显重复行报错', async () => {
  await withTemp(async (root) => {
    await mkdir(join(root, 'docs/agents/core'), { recursive: true });
    await writeFile(
      join(root, 'docs/agents/core/规则.md'),
      '# 规则\n\n- 所有自动化测试必须使用隔离数据目录与独立实例。\n',
    );
    await writeFile(
      join(root, 'AGENTS.project.md'),
      '# 项目规则\n\n- 所有自动化测试必须使用隔离数据目录与独立实例。\n',
    );
    const issues = checkGlobal(root, []);
    assert.ok(issues.some((item) => item.code === 'project-rules-duplicate'));
  });
});

test('缺少 README、AGENTS 与命令时报错', async () => {
  await withTemp(async (root) => {
    const project = await writeLibrary(root, 'packages/demo', {
      scripts: { test: 'vitest run' },
    });
    await rm(join(project.dir, 'README.md'));
    await rm(join(project.dir, 'AGENTS.md'));
    const issues = checkProject(project, root);
    assert.ok(issues.some((item) => item.level === 'error' && item.message.includes('README')));
    assert.ok(issues.some((item) => item.level === 'error' && item.message.includes('AGENTS')));
    assert.ok(issues.some((item) => item.level === 'error' && item.message.includes('typecheck')));
  });
});

test('README 缺少面向用户章节时给警告', async () => {
  await withTemp(async (root) => {
    const project = await writeLibrary(root, 'packages/demo');
    await writeFile(join(project.dir, 'README.md'), '# demo\n\n## 命令\n\npnpm test\n');
    const issues = checkProject(project, root);
    assert.ok(issues.some((item) => item.code === 'readme-user' && item.level === 'warn'));
  });
});

test('发布包缺少 repository 与 publishConfig 时给警告', async () => {
  await withTemp(async (root) => {
    const project = await writeLibrary(root, 'packages/demo', {
      repository: undefined,
      publishConfig: undefined,
    });
    const issues = checkProject(project, root);
    assert.ok(issues.some((item) => item.code === 'pkg-repository'));
    assert.ok(issues.some((item) => item.code === 'pkg-publish'));
  });
});

test('规则主题缺少文件头字段时报错', async () => {
  await withTemp(async (root) => {
    const dir = join(root, 'docs/agents/core');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'README.md'), '# core\n');
    await writeFile(join(dir, '规则.md'), '# 规则\n\n正文\n');
    const issues = checkProject(
      { label: 'docs/agents/core', dir, type: 'rules-topic', repo: false },
      root,
    );
    assert.ok(issues.some((item) => item.level === 'error' && item.message.includes('适用')));
  });
});

test('组件缺少 E2E 与元数据时报错', async () => {
  await withTemp(async (root) => {
    const dir = join(root, 'packages/kit/packages/basic/demo');
    await mkdir(join(dir, 'src'), { recursive: true });
    await mkdir(join(dir, 'examples'), { recursive: true });
    await mkdir(join(dir, 'tests'), { recursive: true });
    await writeFile(
      join(dir, 'package.json'),
      plusJson({
        name: '@uilo/kit-demo',
        version: '0.1.0',
        files: ['dist'],
        exports: { '.': {}, './style.css': './dist/index.css' },
        peerDependencies: { vue: '^3.5.0' },
        scripts: {
          build: 'vite build',
          typecheck: 'vue-tsc --noEmit',
          test: 'vitest run',
          lint: 'eslint .',
          'test:rules': 'uilo-agents-md check',
          'test:e2e': 'playwright test',
          'docs:gen': 'uilo-press --root . --standalone',
          ci: 'uilo-ci',
        },
      }),
    );
    await writeFile(join(dir, 'README.md'), '# demo\n\n## 安装\n');
    await writeFile(join(dir, 'README.zh-CN.md'), '# demo\n');
    await writeFile(join(dir, 'AGENTS.md'), '# demo\n');
    await writeFile(join(dir, '.gitignore'), 'dist/\n');
    await writeFile(join(dir, 'tests/demo.test.ts'), 'test\n');
    const issues = checkProject(
      { label: 'packages/kit/packages/basic/demo', dir, type: 'component', repo: true },
      root,
    );
    assert.ok(issues.some((item) => item.message.includes('tests/e2e')));
    assert.ok(issues.some((item) => item.message.includes('src/meta.ts')));
    assert.ok(issues.some((item) => item.message.includes('src/U*.vue')));
  });
});

test('类型写在 .vue 的 script 块时不再报缺少类型', async () => {
  await withTemp(async (root) => {
    const dir = join(root, 'packages/kit/packages/basic/demo');
    await mkdir(join(dir, 'src'), { recursive: true });
    await mkdir(join(dir, 'examples'), { recursive: true });
    await mkdir(join(dir, 'tests/e2e'), { recursive: true });
    await writeFile(
      join(dir, 'package.json'),
      plusJson({
        name: '@uilo/kit-demo',
        version: '0.1.0',
        files: ['dist'],
        exports: { '.': {}, './style.css': './dist/index.css' },
        peerDependencies: { vue: '^3.5.0' },
        scripts: {
          build: 'vite build',
          typecheck: 'vue-tsc --noEmit',
          test: 'vitest run',
          lint: 'eslint .',
          'test:rules': 'uilo-agents-md check',
          'test:e2e': 'playwright test',
          'docs:gen': 'uilo-press --root . --standalone',
          ci: 'uilo-ci',
        },
      }),
    );
    await writeFile(join(dir, 'README.md'), '# demo\n\n## 安装\n');
    await writeFile(join(dir, 'README.zh-CN.md'), '# demo\n');
    await writeFile(join(dir, 'AGENTS.md'), '# demo\n');
    await writeFile(join(dir, '.gitignore'), 'dist/\n');
    await writeFile(join(dir, 'src/meta.ts'), 'export const meta = {};\n');
    await writeFile(
      join(dir, 'src/UDemo.vue'),
      '<script lang="ts">\nexport interface Props {\n  disabled?: boolean;\n}\n</script>\n\n<template><div /></template>\n',
    );
    await writeFile(join(dir, 'tests/demo.test.ts'), 'test\n');
    await writeFile(join(dir, 'tests/e2e/demo.spec.ts'), 'test\n');

    const issues = checkProject(
      { label: 'packages/kit/packages/basic/demo', dir, type: 'component', repo: true },
      root,
    );
    assert.ok(!issues.some((item) => item.code === 'component-types'));
  });
});

test('连续两次检查结果一致', async () => {
  await withTemp(async (root) => {
    const project = await writeLibrary(root, 'packages/demo');
    assert.deepEqual(checkProject(project, root), checkProject(project, root));
  });
});

test('无 tsconfig 的源码包不要求 build 与 typecheck', async () => {
  await withTemp(async (root) => {
    const project = await writeLibrary(root, 'packages/demo', {
      scripts: { test: 'node --test', lint: 'eslint .' },
    });
    await rm(join(project.dir, 'tsconfig.json'));
    const issues = checkProject(project, root);
    assert.ok(!issues.some((item) => item.message.includes('build')));
    assert.ok(!issues.some((item) => item.message.includes('typecheck')));
  });
});

test('规则 submodule 声明不要求 docs/agents/AGENTS.md', async () => {
  await withTemp(async (root) => {
    const dir = join(root, 'packages/demo');
    const ruleDir = join(root, 'docs/agents/core');
    const customDir = join(root, 'docs/agents.custom/core');
    const privateDir = join(root, 'docs/agents.custom/private');
    await mkdir(dir, { recursive: true });
    await mkdir(ruleDir, { recursive: true });
    await mkdir(customDir, { recursive: true });
    await mkdir(privateDir, { recursive: true });
    await writeFile(join(ruleDir, '规则.md'), '# 规则\n');
    await writeFile(join(customDir, '差异.md'), '# 差异\n');
    await writeFile(join(privateDir, '私有.md'), '# 私有\n');
    await writeFile(
      join(dir, '.gitmodules'),
      [
        '[submodule "docs/agents/core"]',
        '\tpath = docs/agents/core',
        '\turl = git@github.com:UiloOrg/agent-rules-core.git',
        '[submodule "docs/agents.custom/core"]',
        '\tpath = docs/agents.custom/core',
        '\turl = git@github.com:UiloOrg/agent-rules-core-custom.git',
        '\tupdate = none',
        '[submodule "docs/agents.custom/private"]',
        '\tpath = docs/agents.custom/private',
        '\turl = git@github.com:UiloOrg/agent-rules-private.git',
        '\tupdate = none',
        '',
      ].join('\n'),
    );
    const project = { label: 'packages/demo', dir, type: 'library', repo: true };
    assert.deepEqual(checkGlobal(root, [project]), []);
  });
});

test('规则 submodule 缺少对应定制/私有注册时报错', async () => {
  await withTemp(async (root) => {
    const dir = join(root, 'packages/demo');
    const ruleDir = join(root, 'docs/agents/core');
    await mkdir(dir, { recursive: true });
    await mkdir(ruleDir, { recursive: true });
    await writeFile(join(ruleDir, '规则.md'), '# 规则\n');
    await writeFile(
      join(dir, '.gitmodules'),
      '[submodule "docs/agents/core"]\n\tpath = docs/agents/core\n\turl = git@github.com:UiloOrg/agent-rules-core.git\n',
    );
    const project = { label: 'packages/demo', dir, type: 'library', repo: true };
    const issues = checkGlobal(root, [project]);
    assert.ok(
      issues.some((item) => item.message.includes('缺少对应定制规则注册 docs/agents.custom/core')),
    );
    assert.ok(
      issues.some((item) => item.message.includes('缺少私有规则注册 docs/agents.custom/private')),
    );
  });
});
