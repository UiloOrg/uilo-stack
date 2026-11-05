import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { buildManifest } from '../../scripts/deploy/lib/manifest.mjs';
import { formatPlan, planSync } from '../../scripts/deploy/lib/plan.mjs';

async function withTemp(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'uilo-deploy-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const file = (size, sha256) => ({ size, sha256 });

test('buildManifest 生成稳定排序与 sha256，并忽略依赖目录', async () => {
  await withTemp(async (dir) => {
    await writeFile(join(dir, 'b.txt'), 'world');
    await writeFile(join(dir, 'a.txt'), 'hello');
    await mkdir(join(dir, 'node_modules'));
    await writeFile(join(dir, 'node_modules', 'x.js'), 'ignored');
    await mkdir(join(dir, '.git'));
    await writeFile(join(dir, '.git', 'config'), 'ignored');

    const manifest = await buildManifest(dir, { version: '1.0.0' });
    assert.equal(manifest.version, '1.0.0');
    assert.deepEqual(Object.keys(manifest.files), ['a.txt', 'b.txt']);
    assert.equal(
      manifest.files['a.txt'].sha256,
      '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
    );
    assert.equal(manifest.files['b.txt'].sha256.length, 64);
  });
});

test('planSync 首次部署全部上传', () => {
  const local = { files: { 'a.txt': file(5, 'x'), 'b.txt': file(6, 'y') } };
  const plan = planSync(local, { files: {} });
  assert.deepEqual(
    plan.upload.map((item) => item.path),
    ['a.txt', 'b.txt'],
  );
  assert.equal(plan.bytes, 11);
  assert.equal(plan.savedRatio, 0);
});

test('planSync 相同内容只跳过，不上传', () => {
  const files = { 'a.txt': file(5, 'x'), 'b.txt': file(6, 'y') };
  const plan = planSync({ files }, { files: { ...files } });
  assert.equal(plan.upload.length, 0);
  assert.equal(plan.skip.length, 2);
  assert.equal(plan.bytes, 0);
  assert.equal(plan.savedRatio, 1);
});

test('planSync 只上传变化文件并记录删除项', () => {
  const local = { files: { 'a.txt': file(5, 'x'), 'b.txt': file(7, 'z') } };
  const remote = { files: { 'a.txt': file(5, 'x'), 'old.txt': file(3, 'o') } };
  const plan = planSync(local, remote);
  assert.deepEqual(
    plan.upload.map((item) => item.path),
    ['b.txt'],
  );
  assert.deepEqual(plan.skip, ['a.txt']);
  assert.deepEqual(plan.remove, ['old.txt']);
  assert.equal(plan.bytes, 7);
  assert.equal(plan.totalBytes, 12);
  assert.match(formatPlan(plan), /上传 1 个/);
});

test('planSync 同大小不同 sha 视为变化', () => {
  const local = { files: { 'a.txt': file(5, 'new') } };
  const remote = { files: { 'a.txt': file(5, 'old') } };
  assert.equal(planSync(local, remote).upload.length, 1);
});
