#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

import {
  checkHeader as checkRuleHeader,
  checkRuleMountRegistrations,
  checkWorkspaceRuleCoverage,
} from '../packages/cli/packages/agents-md/src/rules-check.mjs';

import { KIT_CATEGORIES } from '../packages/kit/categories.ts';

const RULE_TOPICS = [
  'core',
  'testing',
  'frontend',
  'security',
  'identity',
  'release',
  'desktop',
  'api',
];
const COMPONENT_FILES = [
  'tsconfig.json',
  'vite.config.ts',
  'playwright.config.ts',
  '.nvmrc',
  '.editorconfig',
  '.gitattributes',
  '.prettierignore',
  'stylelint.config.mjs',
  'lint-staged.config.mjs',
  'AGENTS.md',
  'README.md',
  'README.zh-CN.md',
];
const COMPONENT_SCRIPTS = [
  'build',
  'typecheck',
  'test',
  'lint',
  'test:rules',
  'test:e2e',
  'docs:gen',
  'ci',
];
const COMMON_SCRIPTS = ['build', 'typecheck', 'test', 'lint'];
const STRICT_SUBMODULE_TYPES = new Set(['component', 'kit']);
const USER_README_PATTERN =
  /^#{1,3} .*(安装|使用|快速开始|接入|usage|install|getting started|quick start)/im;

const exists = (dir, name) => fs.existsSync(path.join(dir, name));
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const rel = (root, dir) => path.relative(root, dir).split(path.sep).join('/') || '.';
const issue = (level, code, message, file) => ({ level, code, message, ...(file ? { file } : {}) });

const gitmodulePaths = (dir) => {
  const file = path.join(dir, '.gitmodules');
  if (!fs.existsSync(file)) return [];
  return execFileSync('git', ['config', '--file', file, '--get-regexp', 'path'], {
    cwd: dir,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split(' ').slice(1).join(' '));
};

const isSymlink = (value) => {
  try {
    return fs.lstatSync(value).isSymbolicLink();
  } catch {
    return false;
  }
};

function addProject(projects, root, dir, { type, repo = true }) {
  projects.push({ label: rel(root, dir), dir, type, repo });
}

function collectCategories(dir, root, projects) {
  for (const category of KIT_CATEGORIES.filter((item) => item.kind === 'component')) {
    const categoryDir = path.join(dir, category.dir);
    if (!fs.existsSync(categoryDir)) continue;
    for (const name of fs.readdirSync(categoryDir)) {
      const componentDir = path.join(categoryDir, name);
      if (fs.existsSync(path.join(componentDir, 'package.json'))) {
        addProject(projects, root, componentDir, { type: 'component' });
      }
    }
  }
}

function collectGroups(dir, root, projects) {
  for (const group of KIT_CATEGORIES.filter((item) => item.kind === 'library')) {
    const groupDir = path.join(dir, group.dir);
    if (!fs.existsSync(groupDir)) continue;
    for (const name of fs.readdirSync(groupDir)) {
      const child = path.join(groupDir, name);
      if (fs.existsSync(path.join(child, 'package.json'))) {
        addProject(projects, root, child, { type: 'library', repo: group.id !== 'commons' });
      }
    }
  }
}

function collectComponents(dir, root, projects) {
  collectCategories(dir, root, projects);
  collectGroups(dir, root, projects);
}

function collectKit(dir, root, projects) {
  addProject(projects, root, dir, { type: 'kit' });
  collectComponents(dir, root, projects);
}

function collectCli(dir, root, projects) {
  addProject(projects, root, dir, { type: 'cli' });
  for (const name of fs.readdirSync(path.join(dir, 'packages'))) {
    const child = path.join(dir, 'packages', name);
    if (fs.existsSync(path.join(child, 'package.json'))) {
      addProject(projects, root, child, { type: 'cli-leaf' });
    }
  }
}

function collectRules(dir, root, projects) {
  addProject(projects, root, dir, { type: 'rules-root' });
  for (const topic of RULE_TOPICS) {
    const topicDir = path.join(dir, topic);
    if (fs.existsSync(topicDir) && fs.readdirSync(topicDir).length > 0)
      addProject(projects, root, topicDir, { type: 'rules-topic', repo: false });
  }
}

const SPECIAL_TYPES = {
  'docs/agents': collectRules,
  'packages/kit': collectKit,
  'packages/cli': collectCli,
};

const LEAF_TYPES = {
  'packages/runtime': 'docs',
  'packages/platform': 'docs',
  'packages/runtime/shell': 'rust',
  'packages/runtime/launcher': 'launcher',
  'packages/hub/server': 'hub-server',
  'packages/hub/admin': 'hub-admin',
};

function collectSubmodule(root, sub, projects) {
  const dir = path.join(root, sub);
  if (!fs.existsSync(dir)) return;
  const special = SPECIAL_TYPES[sub];
  if (special) {
    special(dir, root, projects);
    return;
  }
  const type = LEAF_TYPES[sub];
  if (type) {
    addProject(projects, root, dir, { type });
    return;
  }
  if (fs.existsSync(path.join(dir, 'package.json')))
    addProject(projects, root, dir, { type: 'library' });
}

export function listProjects(root) {
  const projects = [{ label: 'uilo-stack', dir: root, type: 'root', repo: true }];
  for (const sub of gitmodulePaths(root)) collectSubmodule(root, sub, projects);
  return projects;
}

function createContext(project, root) {
  const issues = [];
  return {
    project,
    root,
    issues,
    fail: (code, message, file) => issues.push(issue('error', code, message, file)),
    warn: (code, message, file) => issues.push(issue('warn', code, message, file)),
  };
}

function checkUserReadme(ctx) {
  const { project, warn } = ctx;
  const file = path.join(project.dir, 'README.md');
  if (!fs.existsSync(file)) {
    if (project.type !== 'rules-topic') {
      ctx.fail('readme', `${project.label}: 缺少 README.md`, 'README.md');
    }
    return;
  }
  const content = fs.readFileSync(file, 'utf8');
  if (!USER_README_PATTERN.test(content)) {
    warn(
      'readme-user',
      `${project.label}: README 缺少面向用户的使用/安装章节（开发说明放 AGENTS.md）`,
      'README.md',
    );
  }
  if (/\/Users\/|\/home\/|[A-Za-z]:\\Users\\/.test(content)) {
    warn('readme-local-path', `${project.label}: README 含本机绝对路径`, 'README.md');
  }
}

function checkAgents(ctx) {
  const { project, warn, fail } = ctx;
  if (!project.repo) return;
  const file = path.join(project.dir, 'AGENTS.md');
  if (!fs.existsSync(file)) {
    fail('agents', `${project.label}: 缺少 AGENTS.md`, 'AGENTS.md');
    return;
  }
  const content = fs.readFileSync(file, 'utf8');
  if (!/docs\/agents/.test(content)) {
    warn('agents-rules', `${project.label}: AGENTS.md 未指向共用规则仓`, 'AGENTS.md');
  }
  if (!/pnpm|命令|scripts/.test(content)) {
    warn('agents-commands', `${project.label}: AGENTS.md 缺少运行命令`, 'AGENTS.md');
  }
}

function checkRoot(ctx) {
  const { project, fail, warn } = ctx;
  const required = [
    'AGENTS.md',
    'README.md',
    'pnpm-workspace.yaml',
    'pnpm-lock.yaml',
    'turbo.json',
    'tsconfig.base.json',
    '.nvmrc',
    '.npmrc',
    '.github/workflows/ci.yml',
  ];
  for (const file of required) {
    if (!exists(project.dir, file)) fail('root-file', `缺少 ${file}`, file);
  }
  for (const file of ['.editorconfig', '.gitattributes']) {
    if (!exists(project.dir, file)) warn('root-convention', `缺少 ${file}`, file);
  }
  checkUserReadme(ctx);
}

function checkRust(ctx) {
  const { project, fail, warn } = ctx;
  for (const file of ['Cargo.toml', 'Cargo.lock', 'src/main.rs']) {
    if (!exists(project.dir, file)) fail('rust-file', `缺少 ${file}`, file);
  }
  if (!exists(project.dir, 'tests')) warn('rust-tests', '缺少 tests/', 'tests');
  checkUserReadme(ctx);
  checkAgents(ctx);
}

function checkRulesRoot(ctx) {
  const { project, fail } = ctx;
  checkUserReadme(ctx);
  if (!exists(project.dir, 'README.md') && !exists(project.dir, 'docs/agents/README.md')) {
    fail('rules-index', '缺少 rules README.md', 'README.md');
  }
  if (project.dir === ctx.root) {
    const script = [
      'packages/cli/packages/agents-md/src/rules-check.mjs',
      'scripts/rules-check.mjs',
    ].find((file) => exists(project.dir, file));
    if (!script) {
      fail(
        'rules-index',
        '缺少规则校验脚本',
        'packages/cli/packages/agents-md/src/rules-check.mjs',
      );
    }
  }
}

function checkRulesTopic(ctx) {
  const { project, fail } = ctx;
  checkUserReadme(ctx);
  const files = fs
    .readdirSync(project.dir)
    .filter((name) => name.endsWith('.md') && name !== 'README.md');
  if (files.length === 0)
    fail('rules-topic', '主题目录没有规则 Markdown', rel(ctx.root, project.dir));
  for (const file of files) {
    checkRuleHeader(path.join(project.dir, file), (message) =>
      fail('rules-header', message, path.join(rel(ctx.root, project.dir), file)),
    );
  }
}

function checkPackageMeta(ctx, pkg) {
  const { project, warn } = ctx;
  if (!pkg.description)
    warn('pkg-description', `${project.label}: 缺少 description`, 'package.json');
  if (!pkg.engines?.node)
    warn('pkg-engines', `${project.label}: 缺少 engines.node`, 'package.json');
  if (!pkg.packageManager) warn('pkg-pm', `${project.label}: 缺少 packageManager`, 'package.json');
  if (!pkg.repository) warn('pkg-repository', `${project.label}: 缺少 repository`, 'package.json');
  if (!pkg.private && !pkg.publishConfig) {
    warn('pkg-publish', `${project.label}: 发布包缺少 publishConfig`, 'package.json');
  }
}

function checkScripts(ctx, pkg) {
  const { project, fail } = ctx;
  const scripts = pkg.scripts ?? {};
  const exempt = new Set();
  if (pkg.bin) for (const name of ['build', 'dev', 'typecheck']) exempt.add(name);
  if (!exists(project.dir, 'tsconfig.json'))
    for (const name of ['build', 'typecheck']) exempt.add(name);
  if (pkg.name === '@uilo/kit-tokens') for (const name of ['test', 'typecheck']) exempt.add(name);
  for (const name of COMMON_SCRIPTS) {
    if (!scripts[name] && !exempt.has(name)) {
      fail('script', `${project.label}: 缺少 ${name} 命令`, 'package.json');
    }
  }
  if (!['build', 'dev'].some((name) => scripts[name]) && !exempt.has('build')) {
    fail('script-build', '缺少 build 或 dev 命令', 'package.json');
  }
}

/** 组件类型既可写在 `src/*.types.ts`，也可写在 SFC 的 `<script>` 块。 */
/** 组件元数据来源：src/meta.ts、根目录 meta.json，或 package.json 回退。 */
function hasComponentMeta(dir) {
  return (
    exists(dir, 'src/meta.ts') ||
    exists(dir, 'meta.json') ||
    hasPackageMeta(path.join(dir, 'package.json'))
  );
}

function hasPackageMeta(file) {
  try {
    const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Boolean(pkg.name) && (Boolean(pkg.description) || Boolean(pkg.uilo));
  } catch {
    return false;
  }
}

function hasComponentTypes(dir) {
  const srcDir = path.join(dir, 'src');
  let files = [];
  try {
    files = fs.readdirSync(srcDir);
  } catch {
    return false;
  }
  if (files.some((name) => name.endsWith('.types.ts'))) return true;
  return files
    .filter((name) => name.endsWith('.vue'))
    .some((name) => {
      const text = fs.readFileSync(path.join(srcDir, name), 'utf8');
      const scripts = [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)]
        .map((match) => match[1] ?? '')
        .join('\n');
      return /export\s+(?:interface|type)\s+\w+/.test(scripts);
    });
}

function checkComponent(ctx, pkg) {
  const { project, fail, warn } = ctx;
  for (const file of COMPONENT_FILES) {
    if (!exists(project.dir, file)) fail('component-file', `组件缺少 ${file}`, file);
  }
  for (const name of COMPONENT_SCRIPTS) {
    if (!pkg.scripts?.[name]) fail('component-script', `组件缺少 ${name} 命令`, 'package.json');
  }
  if (!pkg.peerDependencies?.vue)
    warn('component-peer', '缺少 peerDependencies.vue', 'package.json');
  if (!pkg.files?.includes('dist')) {
    fail('component-files', 'package.json files 未包含 dist', 'package.json');
  }
  if (!pkg.exports?.['.'])
    fail('component-exports', 'package.json 缺少 exports. 入口', 'package.json');
  if (!pkg.exports?.['./style.css']) {
    fail('component-style', 'package.json 缺少 exports./style.css', 'package.json');
  }
  const src = path.join(project.dir, 'src');
  if (!hasComponentMeta(project.dir)) {
    fail('component-meta', '缺少组件元数据（src/meta.ts / meta.json / package.json）', 'src');
  }
  if (!hasComponentTypes(project.dir)) {
    fail('component-types', '缺少类型声明（src/*.types.ts 或 .vue 的 <script> 块）', 'src');
  }
  if (!fs.readdirSync(src).some((name) => /^U.+\.vue$/.test(name))) {
    fail('component-vue', '缺少 src/U*.vue', 'src');
  }
  if (!exists(project.dir, 'examples')) fail('component-examples', '缺少 examples/', 'examples');
  checkSingleComponent(ctx, pkg);
  checkComponentTests(ctx);
}

const SINGLE_COMPONENT_EXCEPTIONS = new Set([
  '@uilo/kit-grid',
  '@uilo/kit-app-shell',
  '@uilo/kit-splitter',
]);

function checkSingleComponent(ctx, pkg) {
  const indexFile = path.join(ctx.project.dir, 'src/index.ts');
  if (!exists(ctx.project.dir, 'src/index.ts')) return;
  const content = fs.readFileSync(indexFile, 'utf8');
  const components = [...content.matchAll(/export \{ default as (U[A-Za-z]+) \}/g)].map(
    (match) => match[1],
  );
  const childComponents = new Set(['UStep', 'UTimeColumns', 'UDrawerActions', 'UDrawerMobile']);
  const primary = components.filter((name) => !childComponents.has(name));
  if (primary.length > 1 && !SINGLE_COMPONENT_EXCEPTIONS.has(pkg.name)) {
    ctx.fail(
      'component-single',
      `一个包只能导出一个 UI 组件，发现：${components.join(', ')}`,
      'src/index.ts',
    );
  }
}

function checkComponentTests(ctx) {
  const { project, fail } = ctx;
  if (!exists(project.dir, 'tests')) {
    fail('component-tests', '缺少 tests/', 'tests');
    return;
  }
  const tests = fs.readdirSync(path.join(project.dir, 'tests'));
  if (!tests.some((name) => name.endsWith('.test.ts'))) {
    fail('component-unit', 'tests/ 缺少单元测试', 'tests');
  }
  const e2eDir = path.join(project.dir, 'tests/e2e');
  if (
    !exists(project.dir, 'tests/e2e') ||
    !fs.readdirSync(e2eDir).some((n) => n.endsWith('.spec.ts'))
  ) {
    fail('component-e2e', 'tests/e2e 缺少 spec', 'tests/e2e');
  }
}

const TYPE_CHECKS = {
  launcher(ctx) {
    for (const file of ['electron.vite.config.ts', 'playwright.config.ts']) {
      if (!exists(ctx.project.dir, file)) ctx.fail('launcher-file', `缺少 ${file}`, file);
    }
    for (const part of ['src/main', 'src/preload', 'src/renderer']) {
      if (!exists(ctx.project.dir, part)) ctx.fail('launcher-part', `缺少 ${part}`, part);
    }
  },
  'hub-server'(ctx) {
    for (const file of ['prisma/schema.prisma', 'jest.config.cjs', 'tsconfig.json', '.env']) {
      if (!exists(ctx.project.dir, file)) ctx.fail('hub-server-file', `缺少 ${file}`, file);
    }
  },
  'hub-admin'(ctx) {
    for (const file of ['index.html', 'vite.config.ts', 'src/main.ts']) {
      if (!exists(ctx.project.dir, file)) ctx.fail('hub-admin-file', `缺少 ${file}`, file);
    }
  },
  kit(ctx) {
    for (const file of ['src/index.ts', 'docs/.vitepress/config.mts', 'docs/index.md']) {
      if (!exists(ctx.project.dir, file)) ctx.fail('kit-file', `缺少 ${file}`, file);
    }
  },
  'cli-leaf'(ctx, pkg) {
    if (!pkg.bin) return;
    const bin = typeof pkg.bin === 'string' ? pkg.bin : Object.values(pkg.bin)[0];
    if (bin && !fs.existsSync(path.join(ctx.project.dir, bin))) {
      ctx.fail('cli-bin', `bin 指向的文件不存在：${bin}`, 'package.json');
    }
  },
};

function checkNpmProject(ctx) {
  const { project } = ctx;
  if (!exists(project.dir, 'package.json')) {
    ctx.fail('package-json', '缺少 package.json', 'package.json');
    return;
  }
  const pkg = readJson(path.join(project.dir, 'package.json'));
  checkUserReadme(ctx);
  checkAgents(ctx);
  if (project.repo && !exists(project.dir, '.gitignore')) {
    ctx.fail('gitignore', '缺少 .gitignore', '.gitignore');
  }
  checkScripts(ctx, pkg);
  checkPackageMeta(ctx, pkg);
  if (project.type === 'component') checkComponent(ctx, pkg);
  TYPE_CHECKS[project.type]?.(ctx, pkg);
}

export function checkProject(project, root) {
  const ctx = createContext(project, root);
  if (project.type === 'root') checkRoot(ctx);
  else if (project.type === 'rust') checkRust(ctx);
  else if (project.type === 'rules-root') checkRulesRoot(ctx);
  else if (project.type === 'rules-topic') checkRulesTopic(ctx);
  else if (project.type === 'docs') checkAgents(ctx);
  else checkNpmProject(ctx);
  return ctx.issues;
}

function checkComponentVersions(projects) {
  const versions = new Set(
    projects
      .filter((project) => project.type === 'component')
      .map((project) => readJson(path.join(project.dir, 'package.json')).version),
  );
  if (versions.size <= 1) return [];
  return [issue('warn', 'version-drift', `组件版本不一致：${[...versions].join(', ')}`)];
}

function checkRuleMount(root, project) {
  const declared = gitmodulePaths(project.dir).filter((item) => item.startsWith('docs/agents'));
  const issues = [];
  if (STRICT_SUBMODULE_TYPES.has(project.type) && declared.length === 0) {
    issues.push(
      issue(
        'error',
        'rules-mount',
        `${project.label}: 独立仓缺少 docs/agents submodule`,
        '.gitmodules',
      ),
    );
  }
  for (const item of declared) {
    if (isSymlink(path.join(project.dir, item))) {
      issues.push(
        issue(
          'error',
          'rules-mount',
          `${project.label}/${item}: 规则目录不得为软链`,
          '.gitmodules',
        ),
      );
    }
  }
  for (const message of checkRuleMountRegistrations(project.dir, project.label)) {
    issues.push(issue('error', 'rules-mount', message, '.gitmodules'));
  }
  const agentsDir = path.join(project.dir, 'docs/agents');
  if (fs.existsSync(agentsDir)) {
    for (const name of fs.readdirSync(agentsDir)) {
      if (isSymlink(path.join(agentsDir, name))) {
        issues.push(
          issue('error', 'rules-mount', `${project.label}/docs/agents/${name}: 规则目录不得为软链`),
        );
      }
    }
  }
  return issues;
}

function checkRuleMounts(root, projects) {
  const issues = projects
    .filter((project) => project.repo)
    .flatMap((project) => checkRuleMount(root, project));
  for (const message of checkWorkspaceRuleCoverage(
    root,
    projects.filter((project) => project.repo).map((project) => project.dir),
  )) {
    issues.push(issue('error', 'rules-mount', message, '.gitmodules'));
  }
  return issues;
}

function checkCi(root) {
  const file = path.join(root, '.github/workflows/ci.yml');
  if (!fs.existsSync(file)) return [];
  const content = fs.readFileSync(file, 'utf8');
  const issues = [];
  for (const [, matrixPath] of content.matchAll(/^\s*-\s*(packages\/[^\s]+)\s*$/gm)) {
    if (!fs.existsSync(path.join(root, matrixPath))) {
      issues.push(
        issue(
          'error',
          'ci-path',
          `CI matrix 指向不存在的路径：${matrixPath}`,
          '.github/workflows/ci.yml',
        ),
      );
    }
  }
  if (!content.includes('runtime/shell')) {
    issues.push(
      issue('warn', 'ci-shell', 'CI 未包含 shell 的 cargo 构建/测试', '.github/workflows/ci.yml'),
    );
  }
  return issues;
}

function checkLockfiles(projects) {
  const issues = [];
  for (const project of projects) {
    if (!project.repo || project.type === 'rust') continue;
    const pkgPath = path.join(project.dir, 'package.json');
    if (!fs.existsSync(pkgPath)) continue;
    const pkg = readJson(pkgPath);
    if (!pkg.private && !fs.existsSync(path.join(project.dir, 'pnpm-lock.yaml'))) {
      issues.push(
        issue('warn', 'lockfile', `${project.label}: 发布包缺少 pnpm-lock.yaml`, 'pnpm-lock.yaml'),
      );
    }
  }
  return issues;
}

function normalizeProjectRuleLine(line) {
  return line
    .replace(/`[^`]*`/g, '')
    .replace(/[\s#>*_~\-—–:：;；。，,./\\|()[\]{}'"“”‘’、]/g, '')
    .toLowerCase();
}

function collectRuleMarkdown(dir) {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectRuleMarkdown(full));
    } else if (
      entry.name.endsWith('.md') &&
      entry.name !== 'README.md' &&
      entry.name !== 'AGENTS.md' &&
      entry.name !== 'CONTRIBUTING.md' &&
      entry.name !== 'SECURITY.md' &&
      entry.name !== 'CODE_OF_CONDUCT.md'
    ) {
      files.push(full);
    }
  }
  return files;
}

function checkProjectRuleDuplication(root) {
  const projectFile = path.join(root, 'AGENTS.project.md');
  if (!fs.existsSync(projectFile)) return [];
  const publicTexts = [
    ...collectRuleMarkdown(path.join(root, 'docs/agents')),
    ...collectRuleMarkdown(path.join(root, 'docs/agents.custom')),
  ].map((file) => normalizeProjectRuleLine(fs.readFileSync(file, 'utf8')));
  const issues = [];
  const lines = fs.readFileSync(projectFile, 'utf8').split(/\r?\n/);
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('>')) continue;
    const content = line
      .replace(/^[-*]\s+/, '')
      .replace(/^\d+\.\s+/, '')
      .replace(/\*\*/g, '');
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
}

export function checkGlobal(root, projects) {
  return [
    ...checkComponentVersions(projects),
    ...checkRuleMounts(root, projects),
    ...checkProjectRuleDuplication(root),
    ...checkCi(root),
    ...checkLockfiles(projects),
  ];
}

export function runRepoCheck(root) {
  const projects = listProjects(root);
  const issues = [
    ...projects.flatMap((project) => checkProject(project, root)),
    ...checkGlobal(root, projects),
  ];
  return {
    projects,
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
          projects: '根/子仓 .gitmodules + workspace 目录',
          rules: 'AGENTS.md、execution-plan、docs/agents',
          readme: '面向用户的使用说明（安装/使用/快速开始）',
        },
        generatedAt: new Date().toISOString(),
        projects: result.projects.map(({ label, type }) => ({ label, type })),
        issues: result.issues,
        summary: {
          projects: result.projects.length,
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
  const visible = new Set([
    'readme-user',
    'agents-rules',
    'agents-commands',
    'root-convention',
    'ci-shell',
  ]);
  for (const item of result.warnings.filter((entry) => visible.has(entry.code))) {
    console.log(`- [warn] ${item.message}${item.file ? ` (${item.file})` : ''}`);
  }
  const byCode = new Map();
  for (const item of result.warnings.filter((entry) => !visible.has(entry.code))) {
    byCode.set(item.code, (byCode.get(item.code) || 0) + 1);
  }
  if (byCode.size) {
    console.log(
      `- [warn] 其他：${[...byCode].map(([code, count]) => `${code}=${count}`).join(', ')}`,
    );
  }
  console.log(
    `\n结构检查：${result.projects.length} 个项目，错误 ${result.errors.length}，警告 ${result.warnings.length}`,
  );
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const root = process.cwd();
  const result = runRepoCheck(root);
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
