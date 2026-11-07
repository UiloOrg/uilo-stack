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
