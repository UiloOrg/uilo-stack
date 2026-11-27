import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  collectRules,
  ensureRules,
  markRules,
  planRules,
} from '../../packages/cli/packages/rules/src/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const cli = path.join(root, 'packages/cli/packages/rules/src/cli.mjs');

const front = ({ name, description, ...metadata }) =>
  `---\nname: ${name}\ndescription: ${description}\nmetadata:\n${Object.entries(metadata)
    .map(([key, value]) => `  ${key}: ${value}`)
    .join('\n')}\n---\n\n`;

const rule = (fields) => front(fields) + '# 规则\n';

const write = (dir, rel, content) => {
  const file = path.join(dir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

const makeProject = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uilo-rules-repo-'));
  write(dir, 'AGENTS.md', '# 项目规则\n');
  const fields = (title, read = 'required', applies = '["**"]') => ({
    name: `"rule-${title.toLowerCase()}"`,
    title: `"${title}"`,
    description: '"测试规则"',
    category: 'core',
    tags: '"core"',
    scope: 'public',
    read,
    applies,
    verify: '"pnpm test"',
    updated: '2026-11-27',
  });
  write(dir, 'docs/agents/core/a.md', rule(fields('A')));
  write(dir, 'docs/agents/core/b.md', rule(fields('B')));
  write(dir, 'docs/agents/core/c.md', rule(fields('C')));
  return dir;
};

test('仓库规则元数据校验通过', () => {
  const result = spawnSync(process.execPath, [cli, 'index', '--check', '--root', root], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
});

test('仓库规则索引稳定且不含绝对路径', () => {
  const result = spawnSync(process.execPath, [cli, 'index', '--json', '--root', root], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.ok(payload.rules.length >= 20);
  assert.ok(payload.rules.every((item) => !path.isAbsolute(item.path)));
  const second = spawnSync(process.execPath, [cli, 'index', '--json', '--root', root], {
    encoding: 'utf8',
  });
  assert.equal(second.stdout, result.stdout);
});

test('压缩恢复：只补未读规则', () => {
  const dir = makeProject();
  const stateDir = path.join(dir, '.state');
  try {
    markRules(dir, ['core/a', 'core/b'], { stateDir });
    const before = ensureRules(dir, { stateDir });
    assert.equal(before.ok, false);
    assert.deepEqual(before.missing, ['core/c']);

    const delta = planRules(dir, { stateDir, delta: true });
    assert.deepEqual(
      delta.mustRead.map((item) => item.id),
      ['core/c'],
    );
    assert.equal(delta.alreadyRead.length, 2);

    markRules(dir, ['core/c'], { stateDir });
    assert.equal(ensureRules(dir, { stateDir }).ok, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('规则变更后只列 changed，状态删除后要求全量', () => {
  const dir = makeProject();
  const stateDir = path.join(dir, '.state');
  try {
    markRules(dir, ['core/a', 'core/b', 'core/c'], { stateDir });
    fs.appendFileSync(path.join(dir, 'docs/agents/core/b.md'), '\n变更\n');

    const changed = ensureRules(dir, { stateDir });
    assert.deepEqual(changed.changed, ['core/b']);
    const delta = planRules(dir, { stateDir, delta: true });
    assert.deepEqual(
      delta.changed.map((item) => item.id),
      ['core/b'],
    );
    assert.equal(delta.mustRead.length, 0);

    fs.rmSync(stateDir, { recursive: true, force: true });
    const lost = ensureRules(dir, { stateDir });
    assert.equal(lost.missing.length, 3);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('缓存只解析变化文件', () => {
  const dir = makeProject();
  const stateDir = path.join(dir, '.state');
  try {
    assert.equal(collectRules(dir, { stateDir }).stats.parsedFiles, 3);
    assert.equal(collectRules(dir, { stateDir }).stats.parsedFiles, 0);
    fs.appendFileSync(path.join(dir, 'docs/agents/core/a.md'), '\n更新\n');
    assert.equal(collectRules(dir, { stateDir }).stats.parsedFiles, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('仓库级 ensure 耗时可控', () => {
  const dir = makeProject();
  const stateDir = path.join(dir, '.state');
  try {
    markRules(dir, ['core/a', 'core/b', 'core/c'], { stateDir });
    const started = Date.now();
    ensureRules(dir, { stateDir });
    assert.ok(Date.now() - started < 500);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
