import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { runAgents } from '../../packages/cli/packages/rules/src/agents.mjs';

const RULE = `---
name: core-demo
description: "在改演示规则时使用。"
metadata:
  id: "core/演示"
  title: "演示"
  category: core
  tags: "core"
  scope: public
  read: required
  applies: "**"
  verify: "pnpm test"
  updated: 2026-11-27
---

# 演示
`;

const makeRepo = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'uilo-rules-agents-'));
  const repo = path.join(root, 'packages', 'demo');
  fs.mkdirSync(path.join(repo, '.git'), { recursive: true });
  fs.mkdirSync(path.join(repo, 'docs', 'agents', 'core'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'docs', 'agents', 'core', '演示.md'), RULE);
  fs.writeFileSync(path.join(repo, 'AGENTS.project.md'), '# 演示\n');
  fs.writeFileSync(
    path.join(repo, '.gitmodules'),
    '[submodule "docs/agents/core"]\n\tpath = docs/agents/core\n\turl = git@github.com:UiloOrg/agent-rules-core.git\n',
  );
  fs.writeFileSync(path.join(repo, 'pnpm-lock.yaml'), "lockfileVersion: '9.0'\n");
  fs.writeFileSync(
    path.join(repo, 'package.json'),
    JSON.stringify({
      name: '@uilo/demo',
      version: '0.1.0',
      scripts: { 'test:rules': 'uilo-rules index --check' },
      devDependencies: { '@uilo/cli-rules': '^0.1.0' },
    }),
  );
  return { root, repo };
};

test('子库写入 Skill 式索引并可校验', () => {
  const { root, repo } = makeRepo();
  try {
    const write = runAgents({ root });
    assert.deepEqual(write.failures, []);
    assert.equal(write.actions.length, 1);

    const agents = fs.readFileSync(path.join(repo, 'AGENTS.md'), 'utf8');
    assert.match(agents, /RULES-INDEX:BEGIN/);
    assert.match(agents, /uilo-rules index --check/);
    assert.match(agents, /core\/演示 — 在改演示规则时使用。/);
    assert.ok(!agents.includes(root));

    const check = runAgents({ root, mode: 'check' });
    assert.deepEqual(check.failures, []);
    assert.deepEqual(runAgents({ root }).actions, []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('规则变更后子库索引校验失败', () => {
  const { root, repo } = makeRepo();
  try {
    runAgents({ root });
    const file = path.join(repo, 'docs', 'agents', 'core', '演示.md');
    fs.writeFileSync(
      file,
      fs.readFileSync(file, 'utf8').replace('在改演示规则时使用。', '说明已变更。'),
    );
    const check = runAgents({ root, mode: 'check' });
    assert.equal(check.failures.length, 1);
    assert.match(check.failures[0], /产物与规则源不一致/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('子库缺少规则 CLI 依赖时失败', () => {
  const { root, repo } = makeRepo();
  try {
    const pkgFile = path.join(repo, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
    delete pkg.devDependencies;
    fs.writeFileSync(pkgFile, JSON.stringify(pkg));
    const result = runAgents({ root });
    assert.ok(result.failures.some((item) => item.includes('@uilo/cli-rules')));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
