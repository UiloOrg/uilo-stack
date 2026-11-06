import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { checkRepo, EXEMPT } from '../../scripts/repo-check.mjs';

async function withTemp(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'uilo-repo-check-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function writeRepo(root, rel, scripts, readme = true) {
  const dir = join(root, rel);
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, 'package.json'),
    `${JSON.stringify({ name: rel, scripts }, null, 2)}\n`,
  );
  if (readme) await writeFile(join(dir, 'README.md'), '# repo\n');
  return { label: rel, dir };
}

const fullScripts = {
  build: 'tsup',
  typecheck: 'tsc --noEmit',
  lint: 'eslint .',
  test: 'vitest run',
};

test('齐全的仓库无失败项', async () => {
  await withTemp(async (root) => {
    const repo = await writeRepo(root, 'packages/demo', fullScripts);
    assert.deepEqual(checkRepo(repo, root), []);
  });
});

test('缺少 README 与命令时报错', async () => {
  await withTemp(async (root) => {
    const repo = await writeRepo(root, 'packages/demo', { test: 'vitest run' }, false);
    const failures = checkRepo(repo, root);
    assert.ok(failures.some((f) => f.includes('README')));
    assert.ok(failures.some((f) => f.includes('typecheck')));
    assert.ok(failures.some((f) => f.includes('lint')));
    assert.ok(failures.some((f) => f.includes('build')));
  });
});

test('有 dev 无 build 可通过', async () => {
  await withTemp(async (root) => {
    const repo = await writeRepo(root, 'packages/app', {
      ...fullScripts,
      build: undefined,
      dev: 'vite',
    });
    assert.deepEqual(checkRepo(repo, root), []);
  });
});

test('配置包豁免 build/typecheck', async () => {
  await withTemp(async (root) => {
    const [rel] = Object.keys(EXEMPT);
    const repo = await writeRepo(root, rel, { test: 'node --test', format: 'prettier' });
    assert.deepEqual(checkRepo(repo, root), []);
  });
});

test('没有 package.json 的目录被跳过', async () => {
  await withTemp(async (root) => {
    const dir = join(root, 'empty');
    await mkdir(dir, { recursive: true });
    assert.equal(existsSync(join(dir, 'package.json')), false);
    assert.deepEqual(checkRepo({ label: 'empty', dir }, root), []);
  });
});
