import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  dependencyOrder,
  discoverPackages,
  integrityOf,
  npmrcFor,
  parseArgs,
  selectPackages,
} from '../../scripts/publish-internal.mjs';

const entry = (name, deps = {}) => ({
  name,
  version: '0.1.0',
  dir: `/tmp/${name}`,
  pkg: { name, version: '0.1.0', dependencies: deps },
});

test('parseArgs 默认预览，--apply 才发布', () => {
  assert.equal(parseArgs([]).apply, false);
  assert.equal(parseArgs(['--apply']).apply, true);
  assert.equal(parseArgs(['--apply', '--dry-run']).apply, false);
  const parsed = parseArgs(['--registry', 'http://reg:5000', '--tag', 'next', '--filter', 'kit']);
  assert.equal(parsed.registry, 'http://reg:5000');
  assert.equal(parsed.tag, 'next');
  assert.deepEqual(parsed.filters, ['kit']);
  assert.throws(() => parseArgs(['--unknown']), /未知参数/);
});

test('依赖先于依赖者排序', () => {
  const ordered = dependencyOrder([
    entry('@uilo/kit', { '@uilo/kit-button': '^0.1.0' }),
    entry('@uilo/kit-button', { '@uilo/kit-config': '^0.1.0' }),
    entry('@uilo/kit-config', { '@uilo/kit-overlay': '^0.1.0' }),
    entry('@uilo/kit-overlay'),
  ]);
  const names = ordered.map((item) => item.name);
  assert.ok(names.indexOf('@uilo/kit-overlay') < names.indexOf('@uilo/kit-config'));
  assert.ok(names.indexOf('@uilo/kit-config') < names.indexOf('@uilo/kit-button'));
  assert.ok(names.indexOf('@uilo/kit-button') < names.indexOf('@uilo/kit'));
});

test('循环依赖直接报错而不是死循环', () => {
  assert.throws(
    () =>
      dependencyOrder([
        entry('@uilo/a', { '@uilo/b': '^0.1.0' }),
        entry('@uilo/b', { '@uilo/a': '^0.1.0' }),
      ]),
    /循环依赖/,
  );
});

test('--filter 自动带上内部依赖', () => {
  const packages = [entry('@uilo/a'), entry('@uilo/b', { '@uilo/a': '^0.1.0' })];
  const selected = selectPackages(packages, ['@uilo/b']);
  assert.deepEqual(selected.map((item) => item.name).sort(), ['@uilo/a', '@uilo/b']);
  assert.equal(selectPackages(packages, []).length, 2);
});

test('integrity 与 npm SRI 格式一致且稳定', () => {
  const first = integrityOf(Buffer.from('uilo'));
  assert.match(first, /^sha512-[A-Za-z0-9+/]+=*$/);
  assert.equal(first, integrityOf(Buffer.from('uilo')));
  assert.notEqual(first, integrityOf(Buffer.from('uilo2')));
});

test('npmrc 同时覆盖 localhost 与 127.0.0.1 的 token', () => {
  const content = npmrcFor('http://localhost:4873', 'secret-token');
  assert.match(content, /^registry=http:\/\/localhost:4873$/m);
  assert.match(content, /^\/\/localhost:4873\/:_authToken=secret-token$/m);
  assert.match(content, /^\/\/127\.0\.0\.1:4873\/:_authToken=secret-token$/m);
});

test('discoverPackages 只收非 private 的 @uilo 包', async () => {
  const root = await mkdtemp(join(tmpdir(), 'uilo-publish-'));
  try {
    const write = async (rel, pkg) => {
      await mkdir(join(root, rel), { recursive: true });
      await writeFile(join(root, rel, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
    };
    await write('packages/a', { name: '@uilo/a', version: '0.1.0' });
    await write('packages/b', { name: '@uilo/b', version: '0.1.0', private: true });
    await write('packages/c', { name: '@other/c', version: '0.1.0' });
    await write('packages/a/node_modules/ignored', { name: '@uilo/ignored', version: '0.1.0' });
    const found = await discoverPackages(root);
    assert.deepEqual(
      found.map((item) => item.name),
      ['@uilo/a'],
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('真实仓库按 tokens/overlay/config → 组件 → kit 顺序', async () => {
  const ordered = dependencyOrder(await discoverPackages());
  const index = (name) => ordered.findIndex((item) => item.name === name);
  assert.ok(index('@uilo/kit-tokens') < index('@uilo/kit'));
  assert.ok(index('@uilo/kit-overlay') < index('@uilo/kit-config'));
  assert.ok(index('@uilo/kit-config') < index('@uilo/kit-dialog'));
  assert.ok(index('@uilo/kit-dialog') < index('@uilo/kit'));
});
