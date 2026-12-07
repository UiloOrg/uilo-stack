#!/usr/bin/env node
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const packagesDir = join(root, 'packages/kit/packages');
const SOURCE_EXTENSIONS = new Set(['.vue', '.css', '.scss', '.less']);
const ALLOWED_RING_COLORS = new Set(['--uilo-color-focus-ring', '--uilo-color-media-fg']);
const ALLOWED_OFFSETS = new Set([
  'var(--uilo-focus-ring-offset)',
  'calc(-1 * var(--uilo-focus-ring-offset))',
  'var(--uilo-pixel-offset)',
]);
const FOCUS_BLOCK = /([^{}]*:(?:focus-visible|focus-within)[^{}]*)\{([^{}]*)\}/g;
const OUTLINE = /outline\s*:\s*([^;]+);/g;
const OUTLINE_OFFSET = /outline-offset\s*:\s*([^;]+);/g;
const TOKEN = /var\(\s*(--uilo-[\w-]+)\s*\)/g;

const normalize = (value) => value.trim().replace(/\s+/g, ' ');
const problem = (file, where, message) => ({ file, where, message });

const tokenNames = (value) => [...value.matchAll(TOKEN)].map((match) => match[1]);
const ringColors = (value) =>
  tokenNames(value).filter((token) => !token.startsWith('--uilo-focus-ring-'));

const outlineProblem = (file, where, value) => {
  if (/oklch\(|rgba?\(|hsla?\(|#[0-9a-f]{3,8}/i.test(value)) {
    return problem(file, where, `焦点环禁止硬编码颜色：${value}`);
  }
  const colors = ringColors(value);
  const invalid = colors.filter((token) => !ALLOWED_RING_COLORS.has(token));
  if (invalid.length > 0) {
    return problem(
      file,
      where,
      `焦点环颜色必须使用 ${[...ALLOWED_RING_COLORS].join(' 或 ')}，当前为 ${invalid.join(', ')}`,
    );
  }
  if (colors.length === 0) return problem(file, where, `焦点环缺少颜色 token：${value}`);
  return null;
};

const outlineProblems = (file, where, body) => {
  if (/(^|[^\w-])outline\s*:\s*(none|0)(\s|$|;)/.test(body)) {
    return [problem(file, where, '禁止在焦点样式中移除 outline')];
  }
  return [...body.matchAll(OUTLINE)]
    .map(([, value]) => outlineProblem(file, where, normalize(value)))
    .filter(Boolean);
};

const offsetProblems = (file, where, body) =>
  [...body.matchAll(OUTLINE_OFFSET)]
    .map(([, value]) => normalize(value))
    .filter((value) => !ALLOWED_OFFSETS.has(value))
    .map((value) =>
      problem(
        file,
        where,
        `outline-offset 必须使用 ${[...ALLOWED_OFFSETS].join(' / ')}，当前为 ${value}`,
      ),
    );

export function checkFocusRingSource(source, file) {
  return [...source.matchAll(FOCUS_BLOCK)].flatMap(([, selector, body]) => {
    const where = normalize(selector);
    return [...outlineProblems(file, where, body), ...offsetProblems(file, where, body)];
  });
}

const walk = (dir, files = []) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'tests') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (SOURCE_EXTENSIONS.has(entry.name.slice(entry.name.lastIndexOf('.')))) files.push(full);
  }
  return files;
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const problems = walk(packagesDir).flatMap((file) => {
    const relative = file.slice(root.length + 1);
    return checkFocusRingSource(readFileSync(file, 'utf8'), relative);
  });
  if (problems.length > 0) {
    console.error('焦点环样式不一致：');
    for (const { file, where, message } of problems)
      console.error(`- ${file} ${where}: ${message}`);
    console.error('统一使用 --uilo-color-focus-ring；深色媒体层可用 --uilo-color-media-fg。');
    process.exit(1);
  }
  console.log('焦点环校验通过：颜色与 offset 均使用统一 token');
}
