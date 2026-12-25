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
  'packages/cli/packages/press': ['core', 'testing', 'release'],
  'packages/cli/packages/config': ['core', 'testing', 'release'],
  'packages/cli/packages/cli-ci': ['core', 'testing', 'release'],
  'packages/cli/packages/cli-i18n': ['core', 'testing', 'release'],
  'packages/cli/packages/docs-plugins': ['core', 'testing', 'release'],
  'packages/cli/packages/docs-theme': ['core', 'testing', 'release'],
  'packages/kit': ['core', 'testing', 'frontend', 'workspace'],
};

import { discoverRuleRoots } from '../packages/cli/packages/agents-md/src/agents.mjs';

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
  const customRulesRoot = path.join(root, 'docs', 'agents.custom');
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

  const linkTargetPath = (linkPath, sourceAbs) =>
    process.platform === 'win32' ? sourceAbs : path.relative(path.dirname(linkPath), sourceAbs);

  const createLink = (linkPath, sourceAbs) => {
    if (dryRun) return;
    fs.mkdirSync(path.dirname(linkPath), { recursive: true });
    fs.symlinkSync(
      linkTargetPath(linkPath, sourceAbs),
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

  const agentRulesUrl = (theme) => `https://github.com/UiloOrg/agent-rules-${theme}-zh.git`;

  const ensureSubmoduleDecl = (subRepo, rel, url, name = rel.split(path.sep).join('/')) => {
    const posixRel = rel.split(path.sep).join('/');
    if (hasSubmoduleDecl(subRepo, posixRel)) {
      const subName = submoduleName(subRepo, rel);
      let current = '';
      try {
        current = run(subRepo, 'git', ['config', '-f', '.gitmodules', `submodule.${subName}.url`]);
      } catch {
        // 读取失败时按缺失 URL 处理，由后续写入修正
      }
      if (current === url) return;
      actions.push(`更新规则 submodule URL ${relOf(path.join(subRepo, rel))}`);
      if (!dryRun) {
        run(subRepo, 'git', ['config', '-f', '.gitmodules', `submodule.${subName}.url`, url]);
      }
      return;
    }
    actions.push(`注册规则 submodule ${relOf(path.join(subRepo, rel))}`);
    if (dryRun) return;
    const file = path.join(subRepo, '.gitmodules');
    const prefix =
      fs.existsSync(file) && fs.readFileSync(file, 'utf8').trim().length > 0 ? '\n' : '';
    fs.appendFileSync(
      file,
      `${prefix}[submodule "${name}"]\n\tpath = ${posixRel}\n\turl = ${url}\n`,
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

  const ensureExclude = (subRepo, rel) => {
    if (dryRun) return;
    const entry = excludeEntry(rel);
    const content = readExclude(subRepo);
    const lines = content.split('\n');
    if (lines.some((line) => line.trim() === entry)) return;
    const next = `${content.trimEnd()}${content.trim() ? '\n' : ''}${entry}\n`;
    fs.mkdirSync(path.dirname(excludeFile(subRepo)), { recursive: true });
    fs.writeFileSync(excludeFile(subRepo), next);
    actions.push(`排除本地软链 ${relOf(path.join(subRepo, rel))}`);
  };

  const PUBLIC_PREFIX = path.join('docs', 'agents');
  const CUSTOM_PREFIX = path.join('docs', 'agents.custom');

  const makeEntry = (kind, theme) => {
    if (kind === 'custom') {
      const rel = path.join(CUSTOM_PREFIX, theme);
      return {
        kind,
        theme,
        rel,
        localOnly: true,
        sourceAbs: path.join(customRulesRoot, theme),
        name: rel.split(path.sep).join('/'),
      };
    }
    if (kind === 'private') {
      const rel = path.join(CUSTOM_PREFIX, 'private');
      return {
        kind,
        theme: 'private',
        rel,
        localOnly: true,
        sourceAbs: path.join(customRulesRoot, 'private'),
        name: rel.split(path.sep).join('/'),
      };
    }
    const rel = path.join(PUBLIC_PREFIX, theme);
    return {
      kind: 'public',
      theme,
      rel,
      sourceAbs: path.join(rulesRoot, theme),
      url: agentRulesUrl(theme),
      name: rel.split(path.sep).join('/'),
    };
  };

  const addLink = (linkPath, entry) => {
    actions.push(`创建软链 ${relOf(linkPath)}`);
    createLink(linkPath, entry.sourceAbs);
  };

  const rebuildLink = (linkPath, entry) => {
    actions.push(`重建软链 ${relOf(linkPath)}`);
    if (!dryRun) fs.unlinkSync(linkPath);
    createLink(linkPath, entry.sourceAbs);
  };

  const convertToLink = (subRepo, linkPath, entry) => {
    const rel = entry.rel;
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
    createLink(linkPath, entry.sourceAbs);
  };

  const linkOne = (subRepo, entry) => {
    const linkPath = path.join(subRepo, entry.rel);
    const target = entry.sourceAbs;
    if (!fs.existsSync(target)) {
      fail(`缺少规则源 ${path.relative(root, target).split(path.sep).join('/')}`);
      return;
    }
    if (isSymlink(linkPath) && resolvePath(linkPath) === resolvePath(target)) return;
    if (isSymlink(linkPath)) return rebuildLink(linkPath, entry);
    if (!exists(linkPath)) return addLink(linkPath, entry);
    return convertToLink(subRepo, linkPath, entry);
  };

  const restoreOne = (subRepo, entry) => {
    const rel = entry.rel;
    const linkPath = path.join(subRepo, rel);
    if (isSymlink(linkPath)) {
      actions.push(`移除软链 ${relOf(linkPath)}`);
      if (!dryRun) fs.unlinkSync(linkPath);
    }
    clearIgnore(subRepo, rel);
    clearExclude(subRepo, rel);
    if (dryRun || entry.localOnly) return;
    if (isSubmodule(subRepo, rel))
      run(subRepo, 'git', ['submodule', 'update', '--init', '--', rel]);
  };

  const checkOne = (subRepo, entry) => {
    const rel = entry.rel;
    const linkPath = path.join(subRepo, rel);
    const target = entry.sourceAbs;
    if (!isSymlink(linkPath)) {
      if (
        !entry.localOnly &&
        isSubmodule(subRepo, rel) &&
        fs.existsSync(path.join(linkPath, 'README.md'))
      )
        return;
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
    if (entry.localOnly) {
      const excluded = readExclude(subRepo)
        .split('\n')
        .some((line) =>
          [excludeEntry(rel), '/docs/agents.custom/', '/docs/agents.custom'].includes(line.trim()),
        );
      if (!excluded) fail(`${relOf(linkPath)} 未加入本地 info/exclude`);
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

  const applyEntry = (subRepo, entry) => {
    if (mode === 'restore') return restoreOne(subRepo, entry);
    if (mode === 'check') return checkOne(subRepo, entry);
    if (entry.localOnly) {
      linkOne(subRepo, entry);
      if (isSymlink(path.join(subRepo, entry.rel))) ensureExclude(subRepo, entry.rel);
      return;
    }
    ensureSubmoduleDecl(subRepo, entry.rel, entry.url, entry.name);
    linkOne(subRepo, entry);
    if (!isSymlink(path.join(subRepo, entry.rel))) return;
    ensureIgnore(subRepo, entry.rel);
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

  const collectTargets = () => {
    const targets = new Map(Object.entries(RULE_LINKS));
    for (const [subPath, themes] of discoverRuleRepos()) {
      targets.set(subPath, [...new Set([...(targets.get(subPath) || []), ...themes])]);
    }
    return targets;
  };

  const applyRepo = (subPath, themes, privateEntry) => {
    const subRepo = path.join(root, subPath);
    if (!isGitRepo(subRepo)) {
      skipped.push(`${subPath} 未初始化，跳过`);
      return;
    }
    for (const theme of themes) {
      applyEntry(subRepo, makeEntry('public', theme));
      if (fs.existsSync(path.join(customRulesRoot, theme))) {
        applyEntry(subRepo, makeEntry('custom', theme));
      }
    }
    if (privateEntry) applyEntry(subRepo, privateEntry);
  };

  const runAll = () => {
    if (!fs.existsSync(rulesRoot)) {
      const message = `未接入规则仓（${rulesRel} 不存在），跳过`;
      if (strict) fail(message);
      else skipped.push(message);
      return { failures, skipped, actions };
    }
    const privateEntry = fs.existsSync(path.join(customRulesRoot, 'private'))
      ? makeEntry('private')
      : null;
    for (const [subPath, themes] of collectTargets()) {
      applyRepo(subPath, themes, privateEntry);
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
