#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const runId = new Date().toISOString().replace(/[:.]/g, '-');
const artifacts = path.join(root, 'tests', 'artifacts', runId, 'coverage');

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

function listPackages() {
  const dirs = [];
  const gitmodules = path.join(root, '.gitmodules');
  if (!fs.existsSync(gitmodules)) return dirs;
  const paths = execFileSync('git', ['config', '--file', gitmodules, '--get-regexp', 'path'], {
    cwd: root,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .map((line) => line.split(' ')[1]);
  for (const sub of paths) {
    const dir = path.join(root, sub);
    if (fs.existsSync(path.join(dir, 'package.json'))) dirs.push(dir);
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
      if (fs.existsSync(path.join(childDir, 'package.json'))) dirs.push(childDir);
    }
  }
  return dirs;
}

const packages = listPackages().filter((dir) => {
  const pkg = readJson(path.join(dir, 'package.json'));
  return Boolean(pkg.scripts && pkg.scripts['test:coverage']);
});

const results = [];
const failures = [];

for (const dir of packages) {
  const label = path.relative(root, dir).split(path.sep).join('/');
  const name = readJson(path.join(dir, 'package.json')).name;
  try {
    execFileSync('pnpm', ['test:coverage'], {
      cwd: dir,
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
    });
    const summaryPath = path.join(dir, 'coverage', 'coverage-summary.json');
    if (!fs.existsSync(summaryPath)) {
      failures.push(`${label}: 未生成 coverage-summary.json`);
      continue;
    }
    const summary = readJson(summaryPath).total;
    const target = path.join(artifacts, name.replace('@uilo/', '').split('/').join('-'));
    fs.mkdirSync(target, { recursive: true });
    fs.cpSync(path.join(dir, 'coverage'), target, { recursive: true });
    results.push({ label, name, summary, target });
    console.log(
      `${name}: 语句 ${summary.statements.pct}%，分支 ${summary.branches.pct}%，函数 ${summary.functions.pct}%，行 ${summary.lines.pct}%`,
    );
  } catch (error) {
    failures.push(`${label}: 测试失败`);
    console.error(
      `- ${label}: ${String(error.stdout || error.message)
        .split('\n')
        .slice(-5)
        .join(' | ')}`,
    );
  }
}

console.log(`\ncoverage 汇总：${results.length} 个包，失败 ${failures.length} 项`);
console.log(`报告目录：${path.relative(root, artifacts)}`);
if (failures.length) {
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
