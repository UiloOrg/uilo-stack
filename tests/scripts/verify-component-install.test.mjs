import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  discoverComponents,
  npmrcFor,
  parseArgs,
} from '../../scripts/verify-component-install.mjs';

test('parseArgs 支持过滤与只生成 lockfile', () => {
  assert.deepEqual(parseArgs([]), { filters: [], lockfileOnly: false });
  assert.equal(parseArgs(['--lockfile-only']).lockfileOnly, true);
  assert.deepEqual(parseArgs(['--filter', 'button']).filters, ['button']);
  assert.throws(() => parseArgs(['--nope']), /未知参数/);
});

test('发现组件时跳过非目录与无 package.json 的目录', async () => {
  const root = await mkdtemp(join(tmpdir(), 'uilo-components-'));
  try {
    await mkdir(join(root, 'basic/button'), { recursive: true });
    await writeFile(join(root, 'basic/button/package.json'), '{}\n');
    await writeFile(join(root, 'basic/button/.git'), 'gitdir: /tmp/x\n');
    await mkdir(join(root, 'basic/local-only'), { recursive: true });
    await writeFile(join(root, 'basic/local-only/package.json'), '{}\n');
    await mkdir(join(root, 'basic/empty'), { recursive: true });
    await writeFile(join(root, 'README.md'), 'x\n');
    const found = await discoverComponents(root);
    assert.deepEqual(
      found.map((item) => item.name),
      ['button'],
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('真实仓库组件可被发现且按名称排序', async () => {
  const found = await discoverComponents();
  assert.ok(found.length >= 40);
  const names = found.map((item) => item.name);
  assert.deepEqual([...names].sort(), names);
  assert.ok(names.includes('button'));
  assert.ok(!names.includes('tokens'));
  assert.ok(!names.includes('config'));
});

test('npmrc 覆盖 localhost 与 127.0.0.1', () => {
  const content = npmrcFor('http://localhost:4873', 'token-1');
  assert.match(content, /^\/\/localhost:4873\/:_authToken=token-1$/m);
  assert.match(content, /^\/\/127\.0\.0\.1:4873\/:_authToken=token-1$/m);
});
