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

function checkForwardPage(file, name) {
  const lines = read(file)
    .split('\n')
    .filter((line) => line.trim()).length;
  if (lines > 5) fail(`转发页 ${name} 超过 5 行（${lines} 行）`);
}

function checkSize(file, label, maxBytes) {
  const size = fs.statSync(file).size;
  if (size > maxBytes) warn(`${label} 超过 ${maxBytes} 字节（当前 ${size} 字节）`);
}

function checkLinks(file, label) {
  const text = read(file);
  const re = /`(docs\/agents\/[^`]+\.md)`/g;
  for (const match of text.matchAll(re)) {
    if (!fs.existsSync(path.join(root, match[1]))) {
      fail(`${label} 引用不存在的文件：${match[1]}`);
    }
  }
}

const agents = path.join(root, 'AGENTS.md');
const docsDir = path.join(root, 'docs', 'agents');
const readme = path.join(docsDir, 'README.md');

if (!fs.existsSync(agents)) fail('AGENTS.md 不存在');
else {
  checkLinks(agents, 'AGENTS.md');
  checkLegacyRefs(agents, 'AGENTS.md');
  checkSize(agents, 'AGENTS.md', 16 * 1024);
}

if (!fs.existsSync(readme)) fail('docs/agents/README.md 不存在');
else {
  const rows = read(readme)
    .split('\n')
    .map((line) => line.match(/^\|\s*`([^`]+\.md)`\s*\|\s*(必读|参考|转发)\s*\|/))
    .filter(Boolean)
    .map((match) => ({ file: match[1], type: match[2] }));

  const seen = new Set(rows.map((row) => row.file));

  for (const row of rows) {
    const file = path.join(docsDir, row.file);
    if (!fs.existsSync(file)) {
      fail(`README 引用不存在的文件：${row.file}`);
      continue;
    }
    if (row.type === '必读') {
      checkHeader(file);
      checkLegacyRefs(file, row.file);
      checkLinks(file, row.file);
      checkSize(file, row.file, 25 * 1024);
    }
    if (row.type === '转发') {
      checkForwardPage(file, row.file);
    }
  }

  for (const file of fs.readdirSync(docsDir).filter((name) => name.endsWith('.md'))) {
    if (file === 'README.md') continue;
    if (!seen.has(file)) fail(`docs/agents/${file} 未在 README 中登记`);
  }
}

for (const message of warnings) console.log(`警告：${message}`);
for (const message of failures) console.log(`失败：${message}`);

console.log(
  `\n结果：${failures.length === 0 ? '通过' : '失败'}；失败 ${failures.length} 项，警告 ${warnings.length} 项。`,
);
if (failures.length > 0) process.exit(1);
