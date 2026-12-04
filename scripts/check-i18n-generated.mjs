#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const cli = join(root, 'packages/platform/i18n/src/cli.mjs');

const targets = [
  {
    name: 'launcher',
    source: join(root, 'packages/runtime/launcher/src/renderer/src/locales/zh-CN.json'),
    locales: join(root, 'packages/runtime/launcher/src/renderer/src/locales'),
    output: join(root, 'packages/runtime/launcher/src/renderer/src/generated/messages.d.ts'),
  },
  {
    name: 'hub-admin',
    source: join(root, 'packages/hub/admin/src/locales/zh-CN.json'),
    locales: join(root, 'packages/hub/admin/src/locales'),
    output: join(root, 'packages/hub/admin/src/generated/messages.d.ts'),
  },
];

const relative = (file) => file.slice(root.length + 1);
const failures = [];

for (const target of targets) {
  const tempDir = mkdtempSync(join(tmpdir(), 'uilo-i18n-'));
  const tempOut = join(tempDir, 'messages.d.ts');
  try {
    execFileSync(
      process.execPath,
      [cli, 'generate', '--source', target.source, '--locales', target.locales, '--out', tempOut],
      { cwd: root, stdio: 'pipe', timeout: 60_000 },
    );
    if (!existsSync(target.output)) {
      failures.push(`${relative(target.output)}（产物缺失）`);
      continue;
    }
    const actual = readFileSync(target.output, 'utf8');
    const expected = readFileSync(tempOut, 'utf8');
    if (actual !== expected) failures.push(`${relative(target.output)}（内容不一致）`);
  } catch {
    failures.push(`${relative(target.output)}（生成失败）`);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

const passed = targets.length - failures.length;
console.log(`i18n 生成物校验：通过 ${passed}，失败 ${failures.length}`);
for (const failure of failures) console.log(`- 失败：${failure}`);
process.exit(failures.length === 0 ? 0 : 1);
