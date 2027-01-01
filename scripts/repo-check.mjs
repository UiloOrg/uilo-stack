#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const REQUIRED_ROOT = [
  'AGENTS.md',
  'BOOTSTRAP.md',
  'AGENTS.project.md',
  'README.md',
  'README.zh-CN.md',
  'site/index.md',
  'site/zh-CN/index.md',
  'pnpm-workspace.yaml',
  'pnpm-lock.yaml',
  'turbo.json',
  'tsconfig.base.json',
  '.nvmrc',
  '.npmrc',
  '.gitmodules',
  '.github/workflows/ci.yml',
];
const REQUIRED_RULE_MOUNTS = ['docs/agents', 'docs/agents.custom'];
const USER_README_PATTERN =
  /^#{1,3} .*(安装|使用|快速开始|接入|usage|install|getting started|quick start)/im;

const issue = (level, code, message, file) => ({
  level,
  code,
  message,
  ...(file ? { file } : {}),
});

const exists = (dir, name) => fs.existsSync(path.join(dir, name));
const isSymlink = (value) => {
  try {
    return fs.lstatSync(value).isSymbolicLink();
  } catch {
    return false;
  }
};

const hasCredentialUrl = (url) => {
  const schemeMatch = String(url).match(/^([a-z][a-z0-9+.-]*):\/\/([^/]*)/i);
  if (schemeMatch) {
    const [, scheme, authority] = schemeMatch;
    const at = authority.lastIndexOf('@');
    if (at !== -1) {
      const userinfo = authority.slice(0, at);
      if (userinfo.includes(':') || (/^https?$/i.test(scheme) && userinfo.length > 0)) return true;
    }
  }
  return /^[^/@\s]+:[^/@\s]+@[^:]+:/.test(String(url));
};

const parseGitmodules = (root) => {
  const file = path.join(root, '.gitmodules');
  if (!fs.existsSync(file)) return [];
  let output = '';
  try {
    output = execFileSync('git', ['config', '--file', file, '--list', '--null'], {
      cwd: root,
      encoding: 'utf8',
    });
  } catch {
    return null;
  }
  const config = new Map();
  for (const token of output.split('\0')) {
    if (!token) continue;
    const index = token.indexOf('\n');
    const key = index === -1 ? token : token.slice(0, index);
    const value = index === -1 ? '' : token.slice(index + 1);
    config.set(key, value);
  }
  const entries = new Map();
  for (const [key, value] of config) {
    const match = key.match(/^submodule\.(.+)\.(path|url|update)$/);
    if (!match) continue;
    const entry = entries.get(match[1]) ?? { name: match[1] };
    entry[match[2]] = value;
    entries.set(match[1], entry);
  }
  return [...entries.values()];
};

const gitlinkPaths = (root) => {
  try {
    const output = execFileSync('git', ['ls-files', '--stage'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return new Set(
      output
        .split('\n')
        .map((line) => /^160000 [0-9a-f]+ \d+\t(.+)$/.exec(line)?.[1])
        .filter(Boolean),
    );
  } catch {
    return new Set();
  }
};

const validateGitmoduleEntry = (root, entry, links, seen) => {
  const issues = [];
  const label = entry.path || entry.name || '<unnamed>';
  if (!entry.path || !entry.url) {
    return [issue('error', 'gitmodules', `子模块 ${label} 缺少 path 或 url`, '.gitmodules')];
  }
  const normalized = path.posix.normalize(entry.path.replaceAll('\\', '/'));
  if (path.posix.isAbsolute(normalized) || normalized === '..' || normalized.startsWith('../')) {
    issues.push(issue('error', 'gitmodules', `子模块路径越界：${label}`, '.gitmodules'));
  }
  if (normalized !== entry.path.replaceAll('\\', '/')) {
    issues.push(issue('error', 'gitmodules', `子模块路径未规范化：${label}`, '.gitmodules'));
  }
  if (seen.has(normalized)) {
    issues.push(issue('error', 'gitmodules', `子模块路径重复：${normalized}`, '.gitmodules'));
  }
  seen.add(normalized);
  if (hasCredentialUrl(entry.url)) {
    issues.push(issue('error', 'gitmodules', `子模块 URL 含凭据：${label}`, '.gitmodules'));
  }
  if (isSymlink(path.join(root, entry.path))) {
    issues.push(issue('error', 'gitmodules', `子模块路径不得为软链：${label}`, '.gitmodules'));
  }
  if (links.size > 0 && !links.has(entry.path)) {
    issues.push(issue('error', 'gitmodules', `缺少 gitlink：${entry.path}`, '.gitmodules'));
  }
  return issues;
};

const checkGitmodules = (root) => {
  const entries = parseGitmodules(root);
  if (entries === null) {
    return [issue('error', 'gitmodules', '.gitmodules 无法解析', '.gitmodules')];
  }
  const links = gitlinkPaths(root);
  const seen = new Set();
  const issues = entries.flatMap((entry) => validateGitmoduleEntry(root, entry, links, seen));
  for (const mount of REQUIRED_RULE_MOUNTS) {
    const entry = entries.find((item) => item.path === mount);
    if (!entry) {
      issues.push(issue('error', 'rules-mount', `根仓缺少规则挂载：${mount}`, '.gitmodules'));
    } else if (isSymlink(path.join(root, mount))) {
      issues.push(issue('error', 'rules-mount', `规则挂载不得为软链：${mount}`, 'docs'));
    }
  }
  return issues;
};

const normalizeProjectRuleLine = (line) =>
  line
    .replace(/`[^`]*`/g, '')
    .replace(/[\s#>*_~\-—–:：;；。，,./\\|()[\]{}'"“”‘’、]/g, '')
    .toLowerCase();

const collectRuleMarkdown = (dir) => {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (
        entry.name.endsWith('.md') &&
        ![
          'README.md',
          'AGENTS.md',
          'CONTRIBUTING.md',
          'SECURITY.md',
          'CODE_OF_CONDUCT.md',
        ].includes(entry.name)
      ) {
        files.push(full);
      }
    }
  };
  walk(dir);
  return files;
};

const checkProjectRuleDuplication = (root) => {
  const projectFile = path.join(root, 'AGENTS.project.md');
  if (!fs.existsSync(projectFile)) return [];
  const publicTexts = [
    ...collectRuleMarkdown(path.join(root, 'docs/agents')),
    ...collectRuleMarkdown(path.join(root, 'docs/agents.custom')),
  ].map((file) => normalizeProjectRuleLine(fs.readFileSync(file, 'utf8')));
  const issues = [];
  for (const [index, raw] of fs.readFileSync(projectFile, 'utf8').split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('>')) continue;
    const content = line.replace(/^([-*]|\d+\.)\s+/, '').replaceAll('**', '');
    const normalized = normalizeProjectRuleLine(content);
    if (normalized.length < 18) continue;
    if (publicTexts.some((text) => text.includes(normalized))) {
      issues.push(
        issue(
          'error',
          'project-rules-duplicate',
          `AGENTS.project.md:${index + 1} 与公共/定制规则重复，请改为差异说明或只保留索引指路`,
          'AGENTS.project.md',
        ),
      );
    }
  }
  return issues;
};

const checkRootFiles = (root) => {
  const issues = [];
  for (const file of REQUIRED_ROOT) {
    if (!exists(root, file)) {
      issues.push(issue('error', 'root-file', `根仓缺少 ${file}`, file));
    }
  }
  const readmePath = path.join(root, 'README.md');
  if (fs.existsSync(readmePath)) {
    const readme = fs.readFileSync(readmePath, 'utf8');
    if (!USER_README_PATTERN.test(readme)) {
      issues.push(
        issue('warn', 'readme-user', '根 README 缺少面向用户的使用/安装章节', 'README.md'),
      );
    }
    if (/\/Users\/|\/home\/|[A-Za-z]:\\Users\\/.test(readme)) {
      issues.push(issue('warn', 'readme-local-path', '根 README 含本机绝对路径', 'README.md'));
    }
  }
  const agentsPath = path.join(root, 'AGENTS.md');
  if (fs.existsSync(agentsPath)) {
    const content = fs.readFileSync(agentsPath, 'utf8');
    if (!/docs\/agents/.test(content)) {
      issues.push(issue('warn', 'agents-rules', '根 AGENTS.md 未指向共用规则仓', 'AGENTS.md'));
    }
  }
  return issues;
};

const checkCi = (root) => {
  const file = path.join(root, '.github/workflows/ci.yml');
  if (!fs.existsSync(file)) return [];
  const content = fs.readFileSync(file, 'utf8');
  if (/pnpm (?:run )?ci(?:\s|$)|\bscripts\/local-ci\.mjs\b/.test(content)) return [];
  return [issue('warn', 'ci-root', '根仓 CI 未执行根仓 ci 入口检查', '.github/workflows/ci.yml')];
};

export function runRootCheck(root) {
  const issues = [
    ...checkRootFiles(root),
    ...checkGitmodules(root),
    ...checkProjectRuleDuplication(root),
    ...checkCi(root),
  ];
  return {
    projects: [{ label: 'uilo-stack', type: 'root' }],
    issues,
    errors: issues.filter((item) => item.level === 'error'),
    warnings: issues.filter((item) => item.level === 'warn'),
  };
}

async function writeReport(root, result) {
  const dir = path.join(root, 'tests/artifacts/repo-check');
  await mkdir(dir, { recursive: true });
  await writeFile(
    path.join(dir, 'report.json'),
    `${JSON.stringify(
      {
        basis: {
          root: '根仓文件、README、AGENTS、规则挂载、.gitmodules 与 CI 入口',
          rules: 'AGENTS.md、AGENTS.project.md、docs/agents',
        },
        generatedAt: new Date().toISOString(),
        issues: result.issues,
        summary: {
          errors: result.errors.length,
          warnings: result.warnings.length,
        },
      },
      null,
      2,
    )}\n`,
  );
  return path.join(dir, 'report.json');
}

function printResult(result) {
  for (const item of result.errors) {
    console.log(`- [error] ${item.message}${item.file ? ` (${item.file})` : ''}`);
  }
  for (const item of result.warnings) {
    console.log(`- [warn] ${item.message}${item.file ? ` (${item.file})` : ''}`);
  }
  console.log(`\n根仓检查：错误 ${result.errors.length}，警告 ${result.warnings.length}`);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const root = process.cwd();
  const result = runRootCheck(root);
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    printResult(result);
    const report = await writeReport(root, result).catch(() => undefined);
    if (report) console.log(`报告：${report}`);
  }
  if (result.errors.length || (process.argv.includes('--strict') && result.warnings.length)) {
    process.exit(1);
  }
}
