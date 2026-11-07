#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const EXEMPT = {
  'packages/platform/lint-config': ['build', 'dev', 'typecheck', 'lint'],
};

const REQUIRED = ['typecheck', 'lint', 'test'];
const BUILD_OR_DEV = ['build', 'dev'];

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

const SKIP_REPOS = new Set(['docs/uilo-rules']);

export function listRepos(root) {
  const repos = [{ label: 'uilo-stack', dir: root }];
  const gitmodules = path.join(root, '.gitmodules');
  if (!fs.existsSync(gitmodules)) return repos;
  const paths = execFileSync('git', ['config', '--file', gitmodules, '--get-regexp', 'path'], {
    cwd: root,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .map((line) => line.split(' ')[1]);
  for (const sub of paths) {
    if (SKIP_REPOS.has(sub)) continue;
    const dir = path.join(root, sub);
    if (!fs.existsSync(path.join(dir, 'package.json'))) continue;
    repos.push({ label: sub, dir });
    const nested = path.join(dir, '.gitmodules');
    if (!fs.existsSync(nested)) continue;
    const children = execFileSync('git', ['config', '--file', nested, '--get-regexp', 'path'], {
      cwd: dir,
      encoding: 'utf8',
    })
      .trim()
      .split('\n')
      .map((line) => line.split(' ')[1]);
    for (const child of children) {
      const childDir = path.join(dir, child);
      if (fs.existsSync(path.join(childDir, 'package.json'))) {
        repos.push({ label: `${sub}/${child}`, dir: childDir });
      }
    }
  }
  return repos;
}

export function checkRepo({ label, dir }, root) {
  const failures = [];
  const pkgPath = path.join(dir, 'package.json');
  if (!fs.existsSync(pkgPath)) return failures;
  const pkg = readJson(pkgPath);
  const scripts = pkg.scripts || {};
  const isCliTool = Boolean(pkg.bin);
  const exempt = [...(EXEMPT[path.relative(root, dir).split(path.sep).join('/')] || [])];
  if (isCliTool) exempt.push('build', 'dev', 'typecheck');

  if (!fs.existsSync(path.join(dir, 'README.md'))) failures.push(`${label}: 缺少 README.md`);

  for (const name of REQUIRED) {
    if (!scripts[name] && !exempt.includes(name)) failures.push(`${label}: 缺少 ${name} 命令`);
  }
  if (
    !BUILD_OR_DEV.some((name) => scripts[name]) &&
    !exempt.includes('build') &&
    !exempt.includes('dev')
  ) {
    failures.push(`${label}: 缺少 build 或 dev 命令`);
  }
  return failures;
}

export function runRepoCheck(root) {
  const repos = listRepos(root);
  const failures = repos.flatMap((repo) => checkRepo(repo, root));
  return { repos, failures };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const { repos, failures } = runRepoCheck(process.cwd());
  for (const failure of failures) console.error(`- ${failure}`);
  console.log(`\n仓库检查：${repos.length} 个仓库，失败 ${failures.length} 项`);
  if (failures.length) process.exit(1);
}
