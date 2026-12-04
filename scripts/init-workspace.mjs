#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { discoverRuleRoots } from '../packages/cli/packages/rules/src/agents.mjs';
import { collectRules, readRulesConfig } from '../packages/cli/packages/rules/src/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rulesCore = path.join(root, 'docs', 'agents', 'core');
const cli = path.join(root, 'packages', 'cli', 'packages', 'rules', 'src', 'cli.mjs');
const CONFIG_FILES = [
  'rules.config.ts',
  'rules.config.mjs',
  'rules.config.js',
  'rules.config.json',
];

const runNode = (script, args = [], label) => {
  console.log(`[init] ${label}...`);
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    stdio: 'inherit',
    timeout: 120_000,
  });
  return !result.error && result.status === 0;
};

const writeRepoConfig = (repo, config) => {
  if (CONFIG_FILES.some((name) => fs.existsSync(path.join(repo, name)))) return false;
  const { rules } = collectRules(repo, { useCache: false });
  const known = new Set(rules.map((rule) => rule.id));
  const always = config.always.filter((id) => known.has(id));
  const resident = config.resident.filter((id) => known.has(id));
  if (!always.length) always.push('core/规则体系');
  const format = (ids) => `[${ids.map((id) => `'${id}'`).join(', ')}]`;
  const content = [
    "import { defineRulesConfig } from '@uilo/cli-rules/config';",
    '',
    'export default defineRulesConfig({',
    `  always: ${format(always)},`,
    `  resident: ${format(resident)},`,
    '});',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(repo, 'rules.config.mjs'), content);
  return true;
};

if (!fs.existsSync(rulesCore)) {
  console.log('[init] 未检测到规则源（docs/agents/core 不存在），跳过初始化。');
  process.exit(0);
}

if (process.argv.includes('--link')) {
  if (process.env.CI) {
    console.log('[init] CI 环境跳过规则软链。');
    process.exit(0);
  }
  if (!runNode(path.join(root, 'scripts', 'rules-link.mjs'), [], '链接子仓规则')) {
    console.warn('[init] 规则软链失败，已跳过（由 rules:link:check 负责门禁）。');
  }
  process.exit(0);
}

const rootConfig = readRulesConfig(root);
if (rootConfig.error) {
  console.warn(`[init] 根规则配置无法加载：${rootConfig.error}`);
} else {
  for (const rel of discoverRuleRoots(root)) {
    if (writeRepoConfig(path.resolve(root, rel), rootConfig)) {
      console.log(`[init] 生成 ${rel}/rules.config.mjs`);
    }
  }
}

if (!runNode(cli, ['agents', '--write', '--lenient'], '生成规则索引')) {
  console.error('[init] 生成规则索引失败，初始化中止。');
  process.exit(1);
}

console.log('[init] 工作区初始化完成。');
