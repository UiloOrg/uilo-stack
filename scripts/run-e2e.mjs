import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cli = require.resolve('@playwright/test/cli');
const runId =
  process.env.UILO_TEST_RUN_ID ??
  process.env.UILO_E2E_RUN_ID ??
  new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
const args = process.argv.slice(2).filter((arg) => arg !== '--');
const child = spawn(process.execPath, [cli, 'test', ...args], {
  stdio: 'inherit',
  env: { ...process.env, UILO_TEST_RUN_ID: runId, UILO_E2E_RUN_ID: runId },
});

const forward = (signal) => {
  if (!child.killed) child.kill(signal);
};
process.on('SIGINT', () => forward('SIGINT'));
process.on('SIGTERM', () => forward('SIGTERM'));

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
