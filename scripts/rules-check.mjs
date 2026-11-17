#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd());
const failures = [];
const warnings = [];

const fail = (msg) => failures.push(msg);
const warn = (msg) => warnings.push(msg);
const read = (file) => fs.readFileSync(file, 'utf8');

const headerKeys = ['适用：', '必读级别：', '关键结论：', '验证：'];

const THEMES = {
  core: [
    '架构与仓库.md',
    '代码规范.md',
    '函数拆分规范.md',
    '版本与兼容.md',
    'github-仓库与MCP.md',
    '规则体系.md',
  ],
  testing: ['测试框架.md', '测试环境与纪律.md', '覆盖率.md', '发布前必测.md'],
  frontend: ['前端样式规范.md', '组件规范.md', '页面拆分规范.md', '国际化.md', '组件文档与示例.md'],
  security: ['安全基线.md', '安全与签名.md', '凭据与密钥.md', '数据与隐私.md'],
  identity: ['身份与权限.md', '应用与账号生命周期.md'],
  release: ['发布与更新.md', '运维与发布.md'],
  desktop: ['桌面壳.md'],
  api: ['hub-api.md'],
};

function checkHeader(file) {
  const text = read(file);
  for (const key of headerKeys) {
    if (!text.includes(key)) fail(`${path.basename(file)} 缺少文件头字段「${key}」`);
  }
}

function checkLegacyRefs(file, label) {
  const lines = read(file).split('\n');
  for (const [index, line] of lines.entries()) {
    if (/见第\s*\d+\s*节|见上文第\s*\d+\s*条/.test(line)) {
      fail(`${label}:${index + 1} 存在旧式章节引用`);
    }
  }
}

function checkSize(file, label, maxBytes) {
  const size = fs.statSync(file).size;
  if (size > maxBytes) warn(`${label} 超过 ${maxBytes} 字节（当前 ${size} 字节）`);
}

function checkLinks(file, label) {
  const text = read(file);
  const re = /`(docs\/uilo-rules\/[^`]+\.md)`/g;
  for (const match of text.matchAll(re)) {
    if (!fs.existsSync(path.join(root, match[1]))) {
      fail(`${label} 引用不存在的文件：${match[1]}`);
    }
  }
}

const KIT_ALLOWED_PATHS = [
  /^packages\/(basic|form|feedback|layout|navigation|overlay|data)\/[^/]+$/,
  /^packages\/(commons|hooks|functions)\/[^/]+$/,
  /^docs\/agents\/(core|testing|frontend)$/,
];

function checkKitPackageName(kitDir, rel) {
  const abs = path.join(kitDir, rel);
  if (!fs.existsSync(abs)) {
    fail(`kit submodule 目录不存在：${rel}`);
    return;
  }
  if (!rel.startsWith('packages/')) return;
  const pkgFile = path.join(abs, 'package.json');
  if (!fs.existsSync(pkgFile)) {
    fail(`${rel} 缺少 package.json`);
    return;
  }
  let name;
  try {
    name = JSON.parse(read(pkgFile)).name;
  } catch {
    fail(`${rel} package.json 无法解析`);
    return;
  }
  if (!name?.startsWith('@uilo/kit-')) fail(`${rel} 包名不是 @uilo/kit-*：${String(name)}`);
}

function checkKitModulePath(kitDir, rel, seen) {
  if (seen.has(rel)) fail(`kit .gitmodules 重复条目：${rel}`);
  seen.add(rel);
  if (!KIT_ALLOWED_PATHS.some((re) => re.test(rel))) fail(`kit .gitmodules 非法路径：${rel}`);
  checkKitPackageName(kitDir, rel);
}

function checkKitRegistered(kitDir, seen) {
  const packagesDir = path.join(kitDir, 'packages');
  for (const group of fs.readdirSync(packagesDir)) {
    const groupDir = path.join(packagesDir, group);
    if (!fs.statSync(groupDir).isDirectory()) continue;
    for (const name of fs.readdirSync(groupDir)) {
      if (!fs.statSync(path.join(groupDir, name)).isDirectory()) continue;
      const rel = `packages/${group}/${name}`;
      if (!seen.has(rel)) fail(`kit 子库未登记 submodule：${rel}`);
    }
  }
}

function checkKitSubmodules() {
  const kitDir = path.join(root, 'packages', 'kit');
  const modulesFile = path.join(kitDir, '.gitmodules');
  if (!fs.existsSync(kitDir)) {
    warn('packages/kit 不存在，跳过前端 kit 子库校验');
    return;
  }
  if (!fs.existsSync(modulesFile)) {
    fail('packages/kit/.gitmodules 不存在');
    return;
  }
  const paths = [...read(modulesFile).matchAll(/^\s*path\s*=\s*(.+)$/gm)].map((m) => m[1].trim());
  const seen = new Set();
  for (const rel of paths) checkKitModulePath(kitDir, rel, seen);
  checkKitRegistered(kitDir, seen);
}

const agents = path.join(root, 'AGENTS.md');
const rulesDir = path.join(root, 'docs', 'uilo-rules');

if (!fs.existsSync(agents)) fail('AGENTS.md 不存在');
else {
  checkLinks(agents, 'AGENTS.md');
  checkLegacyRefs(agents, 'AGENTS.md');
  checkSize(agents, 'AGENTS.md', 16 * 1024);
}

function checkTheme(theme, files) {
  const dir = path.join(rulesDir, theme);
  if (!fs.existsSync(path.join(dir, 'README.md'))) {
    fail(`${theme} 规则子仓未初始化`);
    return;
  }
  for (const file of files) {
    const target = path.join(dir, file);
    if (!fs.existsSync(target)) {
      fail(`${theme}/${file} 不存在`);
      continue;
    }
    checkHeader(target);
    checkLegacyRefs(target, `${theme}/${file}`);
    checkSize(target, `${theme}/${file}`, 25 * 1024);
  }
}

checkKitSubmodules();

if (!fs.existsSync(path.join(rulesDir, 'README.md'))) {
  fail('docs/uilo-rules 未初始化（执行 git submodule update --init --recursive docs/uilo-rules）');
} else {
  for (const [theme, files] of Object.entries(THEMES)) checkTheme(theme, files);
}

for (const message of warnings) console.log(`警告：${message}`);
for (const message of failures) console.log(`失败：${message}`);

console.log(
  `\n结果：${failures.length === 0 ? '通过' : '失败'}；失败 ${failures.length} 项，警告 ${warnings.length} 项。`,
);
if (failures.length > 0) process.exit(1);
