#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { discoverRuleRoots } from '../packages/cli/packages/config/src/rules/agents.mjs';
import { resolveDomain } from '../packages/cli/packages/config/src/rules/config.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_FILES = [
  'rules.config.ts',
  'rules.config.mjs',
  'rules.config.js',
  'rules.config.json',
];
const args = new Set(process.argv.slice(2));
const write = args.has('--write');
const check = args.has('--check');

const configContent = (domain) =>
  `import { ${domain} } from '@uilo/config/rules';\n\nexport default ${domain};\n`;

const planRepo = (rel) => {
  const repo = path.resolve(root, rel);
  const domain = resolveDomain(rel);
  if (!domain) return { rel, error: '无法识别规则域' };

  const existing = CONFIG_FILES.find((name) => fs.existsSync(path.join(repo, name)));
  if (existing && existing !== 'rules.config.mjs') {
    return { rel, domain, error: `存在 ${existing}，需手动迁移` };
  }

  const file = path.join(repo, 'rules.config.mjs');
  const expected = configContent(domain);
  const actual = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  return { rel, domain, file, expected, changed: actual !== expected };
};

const plans = discoverRuleRoots(root).map(planRepo);
const errors = plans.filter((plan) => plan.error);
const changes = plans.filter((plan) => !plan.error && plan.changed);

for (const plan of errors) console.error(`错误：${plan.rel} — ${plan.error}`);
if (write) {
  for (const plan of changes) fs.writeFileSync(plan.file, plan.expected);
}

const counts = plans.reduce((acc, plan) => {
  const key = plan.domain ?? 'unknown';
  acc[key] = (acc[key] ?? 0) + 1;
  return acc;
}, {});
const summary = Object.entries(counts)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([domain, count]) => `${domain}=${count}`)
  .join(' ');

console.log(
  `规则配置迁移：${write ? '已写入' : '待写入'} ${changes.length} 项，共 ${plans.length} 个仓（${summary}）。`,
);
if (changes.length && !write) {
  for (const plan of changes) console.log(`  ${plan.rel} → ${plan.domain}`);
}
if (errors.length) process.exit(1);
if (check && changes.length) process.exit(1);
