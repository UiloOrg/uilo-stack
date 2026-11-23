import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  buildManifest,
  planBackup,
  selectExpired,
  timestamp,
} from '../../scripts/ops/backup-lib.mjs';

const withTemp = async (fn) => {
  const dir = await mkdtemp(join(tmpdir(), 'uilo-backup-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
};

test('timestamp 使用 UTC 且补零', () => {
  const value = new Date('2026-01-02T03:04:05Z');
  assert.equal(timestamp(value), '20260102-030405');
});

test('planBackup 生成稳定文件名与 pg_dump 参数', () => {
  const plan = planBackup({
    outDir: '/backups',
    version: '0.1.0',
    now: new Date('2026-01-02T03:04:05Z'),
  });
  assert.equal(plan.file, '/backups/uilo-hub-0.1.0-20260102-030405.dump');
  assert.equal(plan.manifest, `${plan.file}.json`);
  assert.deepEqual(plan.args, ['--format=custom', '--no-owner', '--file', plan.file]);
});

test('selectExpired 按时间倒序保留最新 N 份', () => {
  const files = [
    'uilo-hub-0.1.0-20260101-000000.dump',
    'uilo-hub-0.1.0-20260102-000000.dump',
    'uilo-hub-0.1.0-20260103-000000.dump',
    'uilo-hub-0.1.0-20260101-000000.dump.json',
  ];
  assert.deepEqual(selectExpired(files, 2), ['uilo-hub-0.1.0-20260101-000000.dump']);
  assert.deepEqual(selectExpired(files, 5), []);
});

test('buildManifest 记录大小与 sha256', async () => {
  await withTemp(async (dir) => {
    const file = join(dir, 'a.dump');
    await writeFile(file, 'hello');
    const manifest = await buildManifest(file, '0.1.0');
    assert.equal(manifest.size, 5);
    assert.equal(
      manifest.sha256,
      '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
    );
    assert.equal(manifest.version, '0.1.0');
  });
});
