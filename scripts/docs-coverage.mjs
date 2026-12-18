#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { KIT_CATEGORIES } from '../packages/kit/categories.ts';

const root = resolve(import.meta.dirname, '..');
const kitPackages = join(root, 'packages/kit/packages');
const baselinePath = join(root, 'docs/docs-coverage-baseline.json');

const propNames = (types) => {
  const block = types.match(/interface Props[^{]*\{([\s\S]*?)\n\}/)?.[1] ?? '';
  return [...block.matchAll(/^\s{2}([A-Za-z][\w]*)\??:/gm)].map((match) => match[1]);
};

const readsTypes = (srcDir) =>
  readdirSync(srcDir)
    .filter((file) => file.endsWith('.types.ts'))
    .map((file) => readFileSync(join(srcDir, file), 'utf8'))
    .join('\n');

const readsExamples = (dir) => {
  const sources = [];
  for (const folder of ['examples', 'gallery']) {
    const target = join(dir, folder);
    if (!existsSync(target)) continue;
    for (const file of readdirSync(target)) {
      if (file.endsWith('.vue')) sources.push(readFileSync(join(target, file), 'utf8'));
    }
  }
  return sources.join('\n');
};

const isCovered = (source, name) => {
  if (name === 'modelValue' && /v-model/.test(source)) return true;
  const kebab = name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
  return (
    new RegExp(`(^|[\\s:>])${kebab}([=\\s/>]|$)`, 'm').test(source) ||
    new RegExp(`\\b${name}\\s*=`).test(source) ||
    new RegExp(`\\b${name}:`).test(source)
  );
};

const collectPackage = (category, name) => {
  const dir = join(kitPackages, category, name);
  const srcDir = join(dir, 'src');
  if (!existsSync(srcDir)) return null;
  const props = propNames(readsTypes(srcDir));
  if (props.length === 0) return null;
  const examples = readsExamples(dir);
  const missing = props.filter((prop) => !isCovered(examples, prop)).sort();
  return { key: `${category}/${name}`, missing };
};

const collect = () => {
  const gaps = {};
  for (const category of KIT_CATEGORIES.filter((item) => item.kind === 'component')) {
    for (const name of readdirSync(join(kitPackages, category.id))) {
      const result = collectPackage(category.id, name);
      if (result && result.missing.length > 0) gaps[result.key] = result.missing;
    }
  }
  return gaps;
};

const gaps = collect();
const check = process.argv.includes('--check');

if (process.argv.includes('--write-baseline')) {
  writeFileSync(baselinePath, `${JSON.stringify(gaps, null, 2)}\n`);
  console.log(`docs coverage baseline -> ${Object.keys(gaps).length} packages`);
  process.exit(0);
}

if (check) {
  const baseline = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, 'utf8')) : {};
  const added = Object.entries(gaps)
    .map(([pkg, props]) => [pkg, props.filter((prop) => !(baseline[pkg] ?? []).includes(prop))])
    .filter(([, props]) => props.length > 0);
  if (added.length > 0) {
    console.error('以下组件新增 props 未在示例中展示：');
    for (const [pkg, props] of added) console.error(`- ${pkg}: ${props.join(', ')}`);
    process.exit(1);
  }
  const total = Object.values(gaps).flat().length;
  console.log(
    `docs coverage：无新增缺口；基线内待补 ${total} 项（${Object.keys(gaps).length} 个组件）`,
  );
  const cleared = Object.keys(baseline).filter((pkg) => !gaps[pkg]);
  if (cleared.length > 0) console.log(`已补齐可移出基线：${cleared.join(', ')}`);
  process.exit(0);
}

for (const [pkg, props] of Object.entries(gaps).sort((a, b) => b[1].length - a[1].length)) {
  console.log(`${pkg} | ${props.join(', ')}`);
}
console.log(
  `\n${Object.keys(gaps).length} 个组件存在示例缺口，共 ${Object.values(gaps).flat().length} 项`,
);
