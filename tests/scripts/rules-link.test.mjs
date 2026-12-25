import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { existsSync, lstatSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { createRulesLinker, RULE_LINKS } from '../../scripts/rules-link.mjs';

async function withTemp(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'uilo-agents-md-link-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function writeRules(root, themes) {
  await mkdir(join(root, 'docs', 'agents'), { recursive: true });
  for (const theme of themes) {
    const dir = join(root, 'docs', 'agents', theme);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, '规则.md'), '# 规则\n');
  }
}

async function writeCustomRules(root, themes) {
  await mkdir(join(root, 'docs', 'agents.custom'), { recursive: true });
  for (const theme of themes) {
    const dir = join(root, 'docs', 'agents.custom', theme);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, '规则.md'), '# 定制规则\n');
  }
  const privateDir = join(root, 'docs', 'agents.custom', 'private');
  await mkdir(privateDir, { recursive: true });
  await writeFile(join(privateDir, '私有.md'), '# 私有规则\n');
}

async function writeSubRepo(root, subPath) {
  const dir = join(root, subPath);
  await mkdir(dir, { recursive: true });
  execFileSync('git', ['init', '-q'], { cwd: dir });
}

test('规则仓未接入时非 strict 跳过，strict 失败', async () => {
  await withTemp(async (root) => {
    const lenient = createRulesLinker({ root }).run();
    assert.equal(lenient.failures.length, 0);
    assert.match(lenient.skipped[0], /未接入规则仓/);

    const strict = createRulesLinker({ root, strict: true }).run();
    assert.equal(strict.failures.length, 1);
  });
});

test('未初始化的子仓被跳过', async () => {
  await withTemp(async (root) => {
    await writeRules(root, ['core']);
    const result = createRulesLinker({ root }).run();
    assert.equal(result.failures.length, 0);
    assert.equal(result.skipped.length, Object.keys(RULE_LINKS).length);
  });
});

test('创建相对软链并指向根仓规则', async () => {
  await withTemp(async (root) => {
    await writeRules(root, ['core']);
    await writeSubRepo(root, 'packages/runtime/shell');

    const result = createRulesLinker({ root }).run();
    assert.equal(result.failures.length, 0);
    assert.ok(result.actions.some((action) => action.includes('创建软链')));

    const linkPath = join(root, 'packages/runtime/shell/docs/agents/core');
    assert.equal(lstatSync(linkPath).isSymbolicLink(), true);
    assert.equal(realpathSync(linkPath), realpathSync(join(root, 'docs/agents/core')));
  });
});

test('创建定制主题与私有规则本地软链并加入 info/exclude', async () => {
  await withTemp(async (root) => {
    await writeRules(root, ['core']);
    await writeCustomRules(root, ['core']);
    await writeSubRepo(root, 'packages/runtime/shell');

    const result = createRulesLinker({ root }).run();
    assert.equal(result.failures.length, 0);
    const shell = join(root, 'packages/runtime/shell');
    const customLink = join(shell, 'docs/agents.custom/core');
    const privateLink = join(shell, 'docs/agents.custom/private');
    assert.equal(realpathSync(customLink), realpathSync(join(root, 'docs/agents.custom/core')));
    assert.equal(realpathSync(privateLink), realpathSync(join(root, 'docs/agents.custom/private')));
    const { readFile } = await import('node:fs/promises');
    const modules = await readFile(join(shell, '.gitmodules'), 'utf8');
    assert.doesNotMatch(modules, /docs\/agents\.custom/);
    assert.match(
      modules,
      /path = docs\/agents\/core\n\turl = https:\/\/github\.com\/UiloOrg\/agent-rules-core-zh\.git/,
    );
    const exclude = await readFile(join(shell, '.git/info/exclude'), 'utf8');
    assert.match(exclude, /^\/docs\/agents\.custom\/core$/m);
    assert.match(exclude, /^\/docs\/agents\.custom\/private$/m);

    const again = createRulesLinker({ root }).run();
    assert.equal(again.actions.length, 0);
    const checked = createRulesLinker({ root, mode: 'check' }).run();
    assert.equal(checked.failures.length, 0);
  });
});

test('重复执行不产生新动作且校验通过', async () => {
  await withTemp(async (root) => {
    await writeRules(root, ['core']);
    await writeSubRepo(root, 'packages/runtime/shell');
    createRulesLinker({ root }).run();

    const again = createRulesLinker({ root }).run();
    assert.equal(again.actions.length, 0);
    assert.equal(again.failures.length, 0);

    const checked = createRulesLinker({ root, mode: 'check' }).run();
    assert.equal(checked.failures.length, 0);
  });
});

test('校验能发现错误指向与悬空软链', async () => {
  await withTemp(async (root) => {
    await writeRules(root, ['core']);
    await writeSubRepo(root, 'packages/runtime/shell');
    await writeRules(root, ['wrong-target']);
    const linkPath = join(root, 'packages/runtime/shell/docs/agents/core');
    await mkdir(join(root, 'packages/runtime/shell/docs/agents'), { recursive: true });
    await symlink(join(root, 'docs/agents/wrong-target'), linkPath);

    const wrong = createRulesLinker({ root, mode: 'check' }).run();
    assert.equal(wrong.failures.length, 1);
    assert.match(wrong.failures[0], /指向错误/);

    await rm(linkPath, { force: true });
    await symlink(join(root, 'docs/agents/missing'), linkPath);
    const dangling = createRulesLinker({ root, mode: 'check' }).run();
    assert.equal(dangling.failures.length, 1);
    assert.match(dangling.failures[0], /指向不存在/);
  });
});

test('非软链的真实目录不会被覆盖', async () => {
  await withTemp(async (root) => {
    await writeRules(root, ['core']);
    await writeSubRepo(root, 'packages/runtime/shell');
    const realDir = join(root, 'packages/runtime/shell/docs/agents/core');
    await mkdir(realDir, { recursive: true });
    await writeFile(join(realDir, '手写.md'), '# 手写\n');

    const result = createRulesLinker({ root }).run();
    assert.equal(result.failures.length, 1);
    assert.match(result.failures[0], /有未提交改动|不是规则 submodule/);
    assert.equal(existsSync(join(realDir, '手写.md')), true);
  });
});

test('独立 clone 真 submodule 通过校验', async () => {
  await withTemp(async (root) => {
    await writeRules(root, ['core']);
    const source = join(root, 'agent-rules-core');
    await mkdir(source, { recursive: true });
    execFileSync('git', ['init', '-q'], { cwd: source });
    await writeFile(join(source, 'README.md'), '# core\n');
    await writeFile(join(source, '规则.md'), '# 规则\n');
    execFileSync('git', ['add', '.'], { cwd: source });
    execFileSync(
      'git',
      ['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'init'],
      { cwd: source },
    );

    const repo = join(root, 'packages/runtime/shell');
    await mkdir(repo, { recursive: true });
    execFileSync('git', ['init', '-q'], { cwd: repo });
    execFileSync(
      'git',
      ['-c', 'protocol.file.allow=always', 'submodule', 'add', source, 'docs/agents/core'],
      { cwd: repo, stdio: 'ignore' },
    );

    const result = createRulesLinker({ root, mode: 'check' }).run();
    assert.equal(result.failures.length, 0);
  });
});

test('dry-run 不写入磁盘', async () => {
  await withTemp(async (root) => {
    await writeRules(root, ['core']);
    await writeSubRepo(root, 'packages/runtime/shell');

    const result = createRulesLinker({ root, dryRun: true }).run();
    assert.ok(result.actions.length > 0);
    assert.equal(existsSync(join(root, 'packages/runtime/shell/docs/agents/core')), false);
  });
});
