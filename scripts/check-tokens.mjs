#!/usr/bin/env node
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const tokensFile = join(root, 'packages/kit/packages/commons/tokens/src/styles/tokens.css');
const packagesDir = join(root, 'packages/kit/packages');
const SOURCE_EXTENSIONS = new Set(['.vue', '.css', '.scss', '.less']);
const PUBLIC_VARIABLES = new Set(['--uilo-form-label-width']);
const LOCAL_VARIABLES = [
  {
    file: 'packages/kit/packages/layout/grid/src/UGridCol.vue',
    pattern: /^--uilo-col-/,
  },
];

const extract = (source) => ({
  defined: new Set([...source.matchAll(/(--uilo-[\w-]+)\s*:/g)].map((match) => match[1])),
  used: new Set([...source.matchAll(/var\(\s*(--uilo-[\w-]+)/g)].map((match) => match[1])),
});

const globalTokens = extract(readFileSync(tokensFile, 'utf8')).defined;

const walk = (dir, files = []) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'tests') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (SOURCE_EXTENSIONS.has(entry.name.slice(entry.name.lastIndexOf('.')))) files.push(full);
  }
  return files;
};

const problems = [];
for (const file of walk(packagesDir)) {
  const source = readFileSync(file, 'utf8');
  const { defined, used } = extract(source);
  const relative = file.slice(root.length + 1);
  const known = new Set([...globalTokens, ...defined, ...PUBLIC_VARIABLES]);
  const local = LOCAL_VARIABLES.find((item) => item.file === relative);
  const missing = [...used].filter(
    (token) => !known.has(token) && !(local?.pattern.test(token) ?? false),
  );
  if (missing.length > 0) {
    problems.push({ file: file.slice(root.length + 1), missing: missing.sort() });
  }
}

if (problems.length > 0) {
  console.error('以下文件引用了未定义的 token：');
  for (const { file, missing } of problems) console.error(`- ${file}: ${missing.join(', ')}`);
  console.error(
    '新增 token 必须先写入 packages/kit/packages/commons/tokens/src/styles/tokens.css；未知 token 必须读取该文件确认。',
  );
  process.exit(1);
}
console.log(`token 校验通过：${globalTokens.size} 个全局 token，所有引用均已定义`);
