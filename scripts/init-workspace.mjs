#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rulesCore = path.join(root, 'docs', 'agents', 'core');
const cli = path.join(root, 'packages', 'cli', 'packages', 'agents-md', 'src', 'cli.mjs');

const runNode = (script, args = [], label) => {
  console.log(`[init] ${label}...`);
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    stdio: 'inherit',
    timeout: 120_000,
  });
  return !result.error && result.status === 0;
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

const i18nDir = path.join(root, 'packages', 'platform', 'i18n');
const ensureI18nBuilt = () => {
  if (fs.existsSync(path.join(i18nDir, 'dist', 'index.js'))) return true;
  console.log('[init] 构建 @uilo/i18n...');
  const args = ['--filter', '@uilo/i18n', 'run', 'build'];
  const result = process.env.npm_execpath
    ? spawnSync(process.execPath, [process.env.npm_execpath, ...args], {
        cwd: root,
        stdio: 'inherit',
        timeout: 120_000,
      })
    : spawnSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', args, {
        cwd: root,
        stdio: 'inherit',
        timeout: 120_000,
      });
  return !result.error && result.status === 0;
};

if (!ensureI18nBuilt()) {
  console.error('[init] 构建 @uilo/i18n 失败，初始化中止。');
  process.exit(1);
}

if (!runNode(cli, ['build', '--workspace'], '构建规则文档')) {
  console.error('[init] 构建规则文档失败，初始化中止。');
  process.exit(1);
}

console.log('[init] 工作区初始化完成。');
