import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { checkDir, findLocaleDirs, flatten } from '../../scripts/i18n/keys.mjs';

async function withTemp(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'uilo-i18n-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function writeLocale(root, locale, data) {
  const dir = join(root, 'src', 'locales');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, `${locale}.json`), `${JSON.stringify(data, null, 2)}\n`);
}

test('flatten 展开嵌套 key', () => {
  const keys = flatten({ app: { title: 'Uilo', menu: { home: 'Home' } } });
  assert.deepEqual([...keys.keys()], ['app.title', 'app.menu.home']);
});

test('findLocaleDirs 只收集 src/locales', async () => {
  await withTemp(async (dir) => {
    await writeLocale(dir, 'zh-CN', { a: 'A' });
    await mkdir(join(dir, 'other', 'locales'), { recursive: true });
    await mkdir(join(dir, 'empty', 'src', 'locales'), { recursive: true });
    assert.deepEqual(await findLocaleDirs(dir), [join(dir, 'src', 'locales')]);
  });
});

test('checkDir 通过一致的 key 集合', async () => {
  await withTemp(async (dir) => {
    await writeLocale(dir, 'zh-CN', { app: { title: 'Uilo' } });
    await writeLocale(dir, 'en-US', { app: { title: 'Uilo' } });
    const result = await checkDir(join(dir, 'src', 'locales'));
    assert.deepEqual(result.errors, []);
  });
});

test('checkDir 报告缺失、多余与空值', async () => {
  await withTemp(async (dir) => {
    await writeLocale(dir, 'zh-CN', { app: { title: 'Uilo', desc: '' } });
    await writeLocale(dir, 'en-US', { app: { title: 'Uilo', extra: 'x' } });
    const result = await checkDir(join(dir, 'src', 'locales'));
    assert.ok(result.errors.some((item) => item.includes('缺少 app.desc')));
    assert.ok(result.errors.some((item) => item.includes('多余 app.extra')));
    assert.ok(result.errors.some((item) => item.includes('空值 app.desc')));
  });
});

test('checkDir 要求源语言文件', async () => {
  await withTemp(async (dir) => {
    await writeLocale(dir, 'en-US', { app: { title: 'Uilo' } });
    const result = await checkDir(join(dir, 'src', 'locales'));
    assert.ok(result.errors[0].includes('缺少源语言'));
  });
});
