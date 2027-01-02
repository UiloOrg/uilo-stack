#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pressCli = path.join(rootDir, 'packages/cli/packages/press/src/cli.mjs');

const required = [
  'README.md',
  'README.zh-CN.md',
  'site/index.md',
  'site/zh-CN/index.md',
  'site/.vitepress/config.mts',
  'AGENTS.project.md',
];
const failures = [];

for (const file of required) {
  if (!fs.existsSync(path.join(rootDir, file))) failures.push(`缺少根文档文件：${file}`);
}

const read = (file) => {
  try {
    return fs.readFileSync(path.join(rootDir, file), 'utf8');
  } catch {
    return '';
  }
};

const readmeEn = read('README.md');
const readmeZh = read('README.zh-CN.md');
if (readmeEn && !readmeEn.includes('README.zh-CN.md')) {
  failures.push('README.md 缺少指向 README.zh-CN.md 的语言切换链接');
}
if (readmeZh && !/README\.md\b/.test(readmeZh)) {
  failures.push('README.zh-CN.md 缺少指向 README.md 的语言切换链接');
}

const siteConfig = read('site/.vitepress/config.mts');
if (siteConfig && !siteConfig.includes("siteId: 'root'")) {
  failures.push("site/.vitepress/config.mts 缺少 siteId: 'root'");
}
if (siteConfig && !siteConfig.includes('zh-CN')) {
  failures.push('site/.vitepress/config.mts 缺少 zh-CN 站点/导航配置');
}

if (!fs.existsSync(pressCli)) {
  failures.push('缺少共享 uilo-press CLI，无法执行根文档语言检查');
} else {
  const result = spawnSync(
    process.execPath,
    [
      pressCli,
      'check-language',
      '--root',
      rootDir,
      '--lang',
      'en-US',
      '--skip',
      'packages,docs,infra,scripts',
    ],
    { encoding: 'utf8' },
  );
  if (result.status !== 0) {
    failures.push(result.stderr.trim() || result.stdout.trim() || '根文档语言检查失败');
  }
}

if (failures.length > 0) {
  console.error('根文档检查失败：');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log('根文档检查通过：README/site 双语配对与英文残留检查通过');
