#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const localCli = path.join(root, 'packages/cli/packages/subrepo-manager/src/cli.mjs');

const run = (command, args, label) => {
  console.log(`[init] ${label}...`);
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    timeout: 600_000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  });
  if (result.error || result.status !== 0) {
    console.error(`[init] ${label} 失败。`);
    process.exit(result.status || 1);
  }
};

if (!fs.existsSync(path.join(root, '.gitmodules'))) {
  console.log('[init] 未发现 .gitmodules，跳过子仓库初始化。');
  process.exit(0);
}

if (fs.existsSync(localCli)) {
  run(
    process.execPath,
    [
      localCli,
      'sync',
      '--root',
      root,
      '--recursive',
      '--exclude',
      'packages/**/docs/agents/**',
      '--exclude',
      'packages/**/docs/agents.custom/**',
      '--exclude',
      'packages/**/docs/agents.project/**',
    ],
    '初始化子仓库',
  );
} else {
  run('git', ['submodule', 'sync', '--recursive'], '同步子仓库配置');
  run('git', ['submodule', 'update', '--init', '--recursive'], '初始化子仓库');
}

console.log('[init] 子仓库初始化完成。');

const shellDir = path.join(root, 'packages/runtime/shell');
if (fs.existsSync(path.join(shellDir, '.githooks/pre-push'))) {
  const hooks = spawnSync('git', ['config', 'core.hooksPath', '.githooks'], {
    cwd: shellDir,
    stdio: 'inherit',
  });
  if (hooks.status === 0) console.log('[init] 已配置 shell pre-push hook。');
}
