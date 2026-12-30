#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const publicSteps = [
  ['format:check', ['run', 'format:check']],
  ['lint:root', ['run', 'lint:root']],
  ['repo-check', ['run', 'repo-check']],
  ['test:rules', ['run', 'test:rules']],
  ['test:repo', ['run', 'test:repo']],
  ['test:deploy', ['run', 'test:deploy']],
  ['test:i18n', ['run', 'test:i18n']],
  ['test:sub-components', ['run', 'test:sub-components']],
  ['test:tokens', ['run', 'test:tokens']],
  ['test:units', ['run', 'test:units']],
  ['test:docs', ['run', 'test:docs']],
  ['test:ops', ['run', 'test:ops']],
];
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const results = [];
for (const [name, args] of publicSteps) {
  const result = spawnSync(pnpm, args, {
    cwd: root,
    stdio: 'inherit',
    timeout: 15 * 60 * 1000,
    env: { ...process.env, CI: '1', PAGER: 'cat', GIT_TERMINAL_PROMPT: '0' },
  });
  results.push({ name, ok: !result.error && result.status === 0 });
  if (result.error || result.status !== 0) {
    console.error(`[ci:public] failed at ${name}`);
    break;
  }
}
const ok = results.every((item) => item.ok) && results.length === publicSteps.length;
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ ok, mode: 'public', results }, null, 2));
}
if (!ok) process.exit(1);
