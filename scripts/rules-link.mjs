#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const RULE_THEMES = [
  'core',
  'testing',
  'frontend',
  'security',
  'identity',
  'release',
  'desktop',
  'api',
  'workspace',
];

export const RULE_LINKS = {
  'packages/runtime/launcher': ['core', 'testing', 'frontend', 'security', 'release', 'desktop'],
  'packages/runtime/shell': ['core'],
  'packages/hub/server': ['core', 'testing', 'security', 'identity', 'release'],
  'packages/hub/admin': ['core', 'testing', 'frontend', 'identity'],
  'packages/platform/bridge': ['core', 'testing', 'security'],
  'packages/platform/tracker': ['core', 'testing', 'security'],
  'packages/platform/sdk': ['core', 'testing', 'api'],
  'packages/platform/shared': ['core', 'testing'],
  'packages/cli/packages/test-utils': ['core', 'testing'],
  'packages/cli': ['core', 'testing', 'release'],
  'packages/cli/packages/create': ['core', 'testing', 'release'],
  'packages/cli/packages/dev': ['core', 'testing', 'release'],
  'packages/cli/packages/build': ['core', 'testing', 'release', 'security'],
  'packages/cli/packages/validate': ['core', 'testing', 'release', 'security'],
  'packages/cli/packages/publish': ['core', 'testing', 'release', 'security'],
  'packages/cli/packages/docs': ['core', 'testing', 'release'],
  'packages/cli/packages/config': ['core', 'testing', 'release'],
  'packages/cli/packages/cli-ci': ['core', 'testing', 'release'],
  'packages/cli/packages/cli-i18n': ['core', 'testing', 'release'],
  'packages/cli/packages/docs-plugins': ['core', 'testing', 'release'],
  'packages/cli/packages/docs-theme': ['core', 'testing', 'release'],
  'packages/kit': ['core', 'testing', 'frontend', 'workspace'],
};

import { discoverRuleRoots } from '../packages/cli/packages/rules/src/agents.mjs';

export { discoverRuleRoots };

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
  const rulesRoot = path.join(root, 'docs', 'agents');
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

  const submoduleName = (subRepo, rel) => {
    const posixRel = rel.split(path.sep).join('/');
    try {
      const output = run(subRepo, 'git', [
        'config',
        '-f',
        '.gitmodules',
        '--get-regexp',
        '^submodule\\..*\\.path$',
      ]);
      for (const line of output.split('\n')) {
        const [key, value] = line.trim().split(/\s+/);
        if (value !== posixRel || !key) continue;
        return key.replace(/^submodule\./, '').replace(/\.path$/, '');
      }
    } catch {
      // 无 .gitmodules 时回退用路径作为名称
    }
    return posixRel;
  };

  const agentRulesUrl = (theme) => `git@github.com:UiloOrg/agent-rules-${theme}.git`;

  const ensureSubmoduleDecl = (subRepo, rel, theme) => {
    const posixRel = rel.split(path.sep).join('/');
    if (hasSubmoduleDecl(subRepo, posixRel)) return;
    actions.push(`注册规则 submodule ${relOf(path.join(subRepo, rel))}`);
    if (dryRun) return;
    const file = path.join(subRepo, '.gitmodules');
    const prefix =
      fs.existsSync(file) && fs.readFileSync(file, 'utf8').trim().length > 0 ? '\n' : '';
    fs.appendFileSync(
      file,
      `${prefix}[submodule "docs/agents/${theme}"]\n\tpath = ${posixRel}\n\turl = ${agentRulesUrl(theme)}\n`,
    );
  };

  const ignoreValue = (subRepo, rel) => {
    try {
      return run(subRepo, 'git', ['config', `submodule.${submoduleName(subRepo, rel)}.ignore`]);
    } catch {
      return '';
    }
  };

  // submodule 路径被软链占用时 git 会报 "not to be a symbolic link"，
  // 设为 ignore=all 让 status 跳过该路径的校验（独立 clone 时软链不存在则无影响）。
  const ensureIgnore = (subRepo, rel) => {
    if (dryRun || ignoreValue(subRepo, rel) === 'all') return;
    const linkPath = path.join(subRepo, rel);
    try {
      run(subRepo, 'git', ['config', `submodule.${submoduleName(subRepo, rel)}.ignore`, 'all']);
      actions.push(`设置 submodule.ignore=all ${relOf(linkPath)}`);
    } catch {
      fail(`设置 submodule.ignore 失败：${relOf(linkPath)}`);
    }
  };

  const clearIgnore = (subRepo, rel) => {
    if (dryRun || !ignoreValue(subRepo, rel)) return;
    try {
      run(subRepo, 'git', ['config', '--unset', `submodule.${submoduleName(subRepo, rel)}.ignore`]);
      actions.push(`清除 submodule.ignore ${relOf(path.join(subRepo, rel))}`);
    } catch {
      // 未设置时忽略
    }
  };

  const hasSubmoduleDecl = (subRepo, rel) => {
    const posixRel = rel.split(path.sep).join('/');
    try {
      const output = run(subRepo, 'git', [
        'config',
        '-f',
        '.gitmodules',
        '--get-regexp',
        '^submodule\\..*\\.path$',
      ]);
      return output.split('\n').some((line) => line.trim().split(/\s+/)[1] === posixRel);
    } catch {
      return false;
    }
  };

  // 旧版本曾把未注册软链写入本地 info/exclude；restore 时清理这些历史条目。
  const excludeFile = (repo) => {
    try {
      const file = run(repo, 'git', ['rev-parse', '--git-path', 'info/exclude']);
      return path.resolve(repo, file);
    } catch {
      const dotGit = path.join(repo, '.git');
      try {
        if (fs.statSync(dotGit).isFile()) {
          const match = /^gitdir:\s*(.+)$/m.exec(fs.readFileSync(dotGit, 'utf8').trim());
          if (match?.[1]) return path.resolve(repo, match[1].trim(), 'info', 'exclude');
        }
      } catch {
        // 无 .git 时回退到目录形态
      }
      return path.join(dotGit, 'info', 'exclude');
    }
  };

  const excludeEntry = (rel) => `/${rel.split(path.sep).join('/')}`;

  const readExclude = (repo) => {
    try {
      return fs.readFileSync(excludeFile(repo), 'utf8');
    } catch {
      return '';
    }
  };

  const clearExclude = (subRepo, rel) => {
    if (dryRun) return;
    const entry = excludeEntry(rel);
    const content = readExclude(subRepo);
    const lines = content.split('\n');
    if (!lines.some((line) => line.trim() === entry)) return;
    fs.writeFileSync(
      excludeFile(subRepo),
      lines.filter((line) => line.trim() !== entry).join('\n'),
    );
    actions.push(`取消排除软链 ${relOf(path.join(subRepo, rel))}`);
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
    clearIgnore(subRepo, rel);
    clearExclude(subRepo, rel);
    if (dryRun) return;
    if (isSubmodule(subRepo, rel))
      run(subRepo, 'git', ['submodule', 'update', '--init', '--', rel]);
  };

  const checkOne = (subRepo, theme) => {
    const rel = path.join('docs', 'agents', theme);
    const linkPath = path.join(subRepo, rel);
    const target = path.join(rulesRoot, theme);
    if (!isSymlink(linkPath)) {
      if (isSubmodule(subRepo, rel) && fs.existsSync(path.join(linkPath, 'README.md'))) return;
      fail(`${relOf(linkPath)} 既不是软链也不是已初始化的规则 submodule`);
      return;
    }
    const actual = resolvePath(linkPath);
    if (!actual) {
      fail(`${relOf(linkPath)} 指向不存在`);
      return;
    }
    if (actual !== resolvePath(target)) {
      fail(`${relOf(linkPath)} 指向错误`);
      return;
    }
    if (!hasSubmoduleDecl(subRepo, rel)) {
      fail(`${relOf(linkPath)} 未在 .gitmodules 注册为规则 submodule`);
      return;
    }
    if (ignoreValue(subRepo, rel) !== 'all') {
      fail(`${relOf(linkPath)} 未设置 submodule.ignore=all`);
    }
  };

  const applyTheme = (subRepo, theme) => {
    if (mode === 'restore') return restoreOne(subRepo, theme);
    if (mode === 'check') return checkOne(subRepo, theme);
    const rel = path.join('docs', 'agents', theme);
    ensureSubmoduleDecl(subRepo, rel, theme);
    linkOne(subRepo, theme);
    if (!isSymlink(path.join(subRepo, rel))) return;
    ensureIgnore(subRepo, rel);
  };

  const discoverRuleRepos = () => {
    const found = new Map();
    const themes = new Set(RULE_THEMES);
    for (const rel of discoverRuleRoots(root)) {
      const agents = path.join(root, rel, 'docs', 'agents');
      const available = fs.readdirSync(agents).filter((name) => themes.has(name));
      if (available.length) found.set(rel, available);
    }
    return found;
  };

  const runAll = () => {
    if (!fs.existsSync(rulesRoot)) {
      const message = `未接入规则仓（${rulesRel} 不存在），跳过`;
      if (strict) fail(message);
      else skipped.push(message);
      return { failures, skipped, actions };
    }
    const targets = new Map(Object.entries(RULE_LINKS));
    for (const [subPath, themes] of discoverRuleRepos()) {
      targets.set(subPath, [...new Set([...(targets.get(subPath) || []), ...themes])]);
    }
    for (const [subPath, themes] of targets) {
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
