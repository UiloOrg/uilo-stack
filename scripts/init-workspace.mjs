#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { discoverRuleRoots } from '../packages/cli/packages/config/src/rules/agents.mjs';
import { resolveDomain } from '../packages/cli/packages/config/src/rules/config.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rulesCore = path.join(root, 'docs', 'agents', 'core');
const cli = path.join(root, 'packages', 'cli', 'packages', 'config', 'src', 'rules', 'cli.mjs');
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

const FORCE_CONFIG = process.argv.includes('--force-config');

const writeRepoConfig = (repo, rel) => {
  const domain = resolveDomain(rel);
  if (!domain) {
    console.warn(`[init] 无法识别 ${rel} 的规则域，跳过配置生成。`);
    return false;
  }
  const content = `import { ${domain} } from '@uilo/config/rules';\n\nexport default ${domain};\n`;
  const existing = CONFIG_FILES.find((name) => fs.existsSync(path.join(repo, name)));
  if (existing) {
    if (!FORCE_CONFIG) return false;
    if (existing !== 'rules.config.mjs') {
      console.warn(`[init] ${rel} 使用 ${existing}，请手动迁移后删除该文件。`);
      return false;
    }
    if (fs.readFileSync(path.join(repo, existing), 'utf8') === content) return false;
  }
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

for (const rel of discoverRuleRoots(root)) {
  if (writeRepoConfig(path.resolve(root, rel), rel)) {
    console.log(`[init] 生成 ${rel}/rules.config.mjs`);
  }
}

if (!runNode(cli, ['agents', '--write', '--lenient'], '生成规则索引')) {
  console.error('[init] 生成规则索引失败，初始化中止。');
  process.exit(1);
}

console.log('[init] 工作区初始化完成。');
