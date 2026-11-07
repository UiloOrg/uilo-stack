#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const RULE_LINKS = {
  'packages/runtime/launcher': ['core', 'testing', 'frontend', 'security', 'release', 'desktop'],
  'packages/runtime/shell': ['core'],
  'packages/hub/server': ['core', 'testing', 'security', 'identity', 'release'],
  'packages/hub/admin': ['core', 'testing', 'frontend', 'identity'],
  'packages/platform/bridge': ['core', 'testing', 'security'],
  'packages/platform/tracker': ['core', 'testing', 'security'],
  'packages/platform/sdk': ['core', 'testing', 'api'],
  'packages/platform/shared': ['core', 'testing'],
  'packages/platform/test-utils': ['core', 'testing'],
  'packages/platform/lint-config': ['core'],
  'packages/kit': ['core', 'testing', 'frontend'],
  'packages/kit/packages/core': ['core', 'testing', 'frontend'],
  'packages/kit/packages/icons': ['core', 'testing', 'frontend'],
  'packages/kit/packages/business': ['core', 'testing', 'frontend'],
  'packages/kit/packages/utils': ['core', 'testing', 'frontend'],
  'packages/cli': ['core', 'testing', 'release'],
  'packages/cli/packages/create': ['core', 'testing', 'release'],
  'packages/cli/packages/dev': ['core', 'testing', 'release'],
  'packages/cli/packages/build': ['core', 'testing', 'release', 'security'],
  'packages/cli/packages/validate': ['core', 'testing', 'release', 'security'],
  'packages/cli/packages/publish': ['core', 'testing', 'release', 'security'],
};

const isSymlink = (target) => {
  try {
    return fs.lstatSync(target).isSymbolicLink();
  } catch {
    return false;
  }
};

const resolvePath = (target) => {
  try {
    return fs.realpathSync(target);
  } catch {
    return null;
  }
};

const exists = (target) => fs.existsSync(target) || isSymlink(target);

export function createRulesLinker({ root, mode = 'link', dryRun = false, strict = false }) {
  const rulesRoot = path.join(root, 'docs', 'uilo-rules');
  const rulesRel = path.relative(root, rulesRoot);
  const failures = [];
  const skipped = [];
  const actions = [];
  const relOf = (target) => path.relative(root, target);

  const fail = (msg) => failures.push(msg);
  const run = (cwd, command, commandArgs) =>
    execFileSync(command, commandArgs, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  const isGitRepo = (dir) => fs.existsSync(path.join(dir, '.git'));

  const isSubmodule = (repo, rel) => {
    try {
      return Boolean(run(repo, 'git', ['submodule', 'status', '--', rel]));
    } catch {
      return false;
    }
  };

  const isClean = (repo, rel) => {
    try {
      return !run(repo, 'git', ['status', '--porcelain', '--', rel]);
    } catch {
      return true;
    }
  };

  const setSkipWorktree = (repo, rel, enabled) => {
    try {
      run(repo, 'git', [
        'update-index',
        enabled ? '--skip-worktree' : '--no-skip-worktree',
        '--',
        rel,
      ]);
    } catch {
      // 路径未纳入索引时无需标记
    }
  };

  const linkTarget = (subRepo, theme) =>
    process.platform === 'win32'
      ? path.join(rulesRoot, theme)
      : path.relative(path.join(subRepo, 'docs', 'agents'), path.join(rulesRoot, theme));

  const createLink = (subRepo, linkPath, theme) => {
    if (dryRun) return;
    fs.mkdirSync(path.dirname(linkPath), { recursive: true });
    fs.symlinkSync(
      linkTarget(subRepo, theme),
      linkPath,
      process.platform === 'win32' ? 'junction' : 'dir',
    );
  };

  const addLink = (subRepo, linkPath, theme) => {
    actions.push(`创建软链 ${relOf(linkPath)}`);
    createLink(subRepo, linkPath, theme);
  };

  const rebuildLink = (subRepo, linkPath, theme) => {
    actions.push(`重建软链 ${relOf(linkPath)}`);
    if (!dryRun) fs.unlinkSync(linkPath);
    createLink(subRepo, linkPath, theme);
  };

  const convertToLink = (subRepo, rel, linkPath, theme) => {
    if (!isClean(subRepo, rel)) {
      fail(`${relOf(linkPath)} 有未提交改动，拒绝替换`);
      return;
    }
    if (!isSubmodule(subRepo, rel)) {
      fail(`${relOf(linkPath)} 不是规则 submodule，拒绝替换`);
      return;
    }
    actions.push(`切换到软链 ${relOf(linkPath)}`);
    if (!dryRun) {
      run(subRepo, 'git', ['submodule', 'deinit', '-f', '--', rel]);
      if (exists(linkPath)) fs.rmSync(linkPath, { recursive: true, force: true });
    }
    createLink(subRepo, linkPath, theme);
    setSkipWorktree(subRepo, rel, true);
  };

  const linkOne = (subRepo, theme) => {
    const rel = path.join('docs', 'agents', theme);
    const linkPath = path.join(subRepo, rel);
    const target = path.join(rulesRoot, theme);
    if (!fs.existsSync(target)) {
      fail(`缺少规则源 ${rulesRel}/${theme}`);
      return;
    }
    if (isSymlink(linkPath) && resolvePath(linkPath) === resolvePath(target)) return;
    if (isSymlink(linkPath)) return rebuildLink(subRepo, linkPath, theme);
    if (!exists(linkPath)) return addLink(subRepo, linkPath, theme);
    return convertToLink(subRepo, rel, linkPath, theme);
  };

  const restoreOne = (subRepo, theme) => {
    const rel = path.join('docs', 'agents', theme);
    const linkPath = path.join(subRepo, rel);
    if (isSymlink(linkPath)) {
      actions.push(`移除软链 ${relOf(linkPath)}`);
      if (!dryRun) fs.unlinkSync(linkPath);
    }
    if (dryRun) return;
    setSkipWorktree(subRepo, rel, false);
    if (isSubmodule(subRepo, rel))
      run(subRepo, 'git', ['submodule', 'update', '--init', '--', rel]);
  };

  const checkOne = (subRepo, theme) => {
    const rel = path.join('docs', 'agents', theme);
    const linkPath = path.join(subRepo, rel);
    const target = path.join(rulesRoot, theme);
    if (!isSymlink(linkPath)) {
      fail(`${relOf(linkPath)} 不是软链`);
      return;
    }
    const actual = resolvePath(linkPath);
    if (!actual) {
      fail(`${relOf(linkPath)} 指向不存在`);
      return;
    }
    if (actual !== resolvePath(target)) fail(`${relOf(linkPath)} 指向错误`);
  };

  const applyTheme = (subRepo, theme) => {
    if (mode === 'restore') return restoreOne(subRepo, theme);
    if (mode === 'check') return checkOne(subRepo, theme);
    return linkOne(subRepo, theme);
  };

  const runAll = () => {
    if (!fs.existsSync(rulesRoot)) {
      const message = `未接入规则仓（${rulesRel} 不存在），跳过`;
      if (strict) fail(message);
      else skipped.push(message);
      return { failures, skipped, actions };
    }
    for (const [subPath, themes] of Object.entries(RULE_LINKS)) {
      const subRepo = path.join(root, subPath);
      if (!isGitRepo(subRepo)) {
        skipped.push(`${subPath} 未初始化，跳过`);
        continue;
      }
      themes.forEach((theme) => applyTheme(subRepo, theme));
    }
    return { failures, skipped, actions };
  };

  return { run: runAll };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const args = new Set(process.argv.slice(2));
  const mode = args.has('--restore') ? 'restore' : args.has('--check') ? 'check' : 'link';
  const dryRun = args.has('--dry-run');
  const strict = args.has('--strict');
  const result = createRulesLinker({ root: process.cwd(), mode, dryRun, strict }).run();

  for (const action of result.actions) console.log(`${dryRun ? '[dry-run] ' : ''}${action}`);
  for (const item of result.skipped) console.log(`skip: ${item}`);

  const label = { link: '软链规则', restore: '恢复 submodule', check: '校验软链' }[mode];
  if (result.failures.length) {
    console.error(`\n${label}：失败 ${result.failures.length} 项`);
    for (const failure of result.failures) console.error(`- ${failure}`);
    process.exit(1);
  }
  console.log(
    `\n${label}：通过${result.actions.length ? `，处理 ${result.actions.length} 项` : ''}`,
  );
}
