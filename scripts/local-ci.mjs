import { execFileSync, spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const runId =
  process.env.UILO_TEST_RUN_ID ??
  new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
const logDir = join('tests', 'artifacts', 'ci', runId);
mkdirSync(logDir, { recursive: true });
const logPath = join(logDir, 'ci.log');
const log = createWriteStream(logPath);
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const STEP_TIMEOUT_MS = 10 * 60 * 1000;
const TOTAL_TIMEOUT_MS = 90 * 60 * 1000;
const root = process.cwd();

const skippedRepos = [];

const hasCiScript = (dir) => {
  try {
    return Boolean(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).scripts?.ci);
  } catch {
    return false;
  }
};

const addRepo = (repos, label, dir) => {
  if (!existsSync(join(dir, 'package.json'))) return;
  if (hasCiScript(dir)) repos.push({ label, dir });
  else skippedRepos.push(label);
};

const listSubRepos = () => {
  const repos = [];
  const gitmodules = join(root, '.gitmodules');
  if (!existsSync(gitmodules)) return repos;
  const paths = execFileSync('git', ['config', '--file', gitmodules, '--get-regexp', 'path'], {
    cwd: root,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .map((line) => line.split(' ')[1]);
  for (const sub of paths) {
    const dir = join(root, sub);
    addRepo(repos, sub, dir);
    const nested = join(dir, '.gitmodules');
    if (!existsSync(nested)) continue;
    const children = execFileSync('git', ['config', '--file', nested, '--get-regexp', 'path'], {
      cwd: dir,
      encoding: 'utf8',
    })
      .trim()
      .split('\n')
      .map((line) => line.split(' ')[1]);
    for (const child of children) {
      addRepo(repos, `${sub}/${child}`, join(dir, child));
    }
  }
  return repos;
};

const steps = [
  { name: 'format:root', command: pnpm, args: ['format:check'] },
  { name: 'lint:root', command: pnpm, args: ['lint:root'] },
  ...listSubRepos().map((repo) => ({
    name: repo.label,
    command: pnpm,
    args: ['run', 'ci'],
    cwd: repo.dir,
  })),
  { name: 'test:deploy', command: pnpm, args: ['test:deploy'] },
  { name: 'test:i18n', command: pnpm, args: ['test:i18n'] },
  { name: 'test:docs', command: pnpm, args: ['test:docs'] },
  { name: 'test:tokens', command: pnpm, args: ['test:tokens'] },
  { name: 'test:units', command: pnpm, args: ['test:units'] },
  { name: 'test:rules', command: pnpm, args: ['test:rules'] },
  { name: 'test:sub-components', command: pnpm, args: ['test:sub-components'] },
  { name: 'repo-check', command: pnpm, args: ['repo-check'] },
  { name: 'test:repo', command: pnpm, args: ['test:repo'] },
  { name: 'test:ops', command: pnpm, args: ['test:ops'] },
];

function write(chunk) {
  log.write(chunk);
  process.stdout.write(chunk);
}

function runStep(step) {
  return new Promise((resolve) => {
    const started = Date.now();
    let settled = false;
    let timedOut = false;
    write(`\n=== [${step.name}] ${step.command} ${step.args.join(' ')}\n`);
    const child = spawn(step.command, step.args, {
      cwd: step.cwd ?? root,
      env: { ...process.env, CI: '1', PAGER: 'cat', GIT_TERMINAL_PROMPT: '0' },
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    });
    const finish = (ok, code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const duration = Date.now() - started;
      write(
        `--- [${step.name}] ${ok ? '通过' : '失败'} (${(duration / 1000).toFixed(1)}s)${
          timedOut ? ' 超时' : ''
        }\n`,
      );
      resolve({ name: step.name, ok, code, duration, timedOut });
    };
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
      setTimeout(() => child.kill('SIGKILL'), 5000).unref();
    }, STEP_TIMEOUT_MS);
    child.stdout.on('data', (data) => write(data.toString()));
    child.stderr.on('data', (data) => write(data.toString()));
    child.on('error', (error) => {
      write(`--- [${step.name}] 启动失败：${error.message}\n`);
      finish(false, 1);
    });
    child.on('close', (code) => finish(code === 0 && !timedOut, code ?? 1));
  });
}

const started = Date.now();
const totalTimer = setTimeout(() => {
  write(`\n总时长超过 ${TOTAL_TIMEOUT_MS / 60000} 分钟，终止。\n`);
  log.end();
  process.exit(1);
}, TOTAL_TIMEOUT_MS);
totalTimer.unref();

const results = [];
for (const step of steps) {
  const result = await runStep(step);
  results.push(result);
  if (!result.ok) break;
}

clearTimeout(totalTimer);
const passed = results.filter((item) => item.ok).length;
const failed = results.length - passed;
const ok = failed === 0 && results.length === steps.length;
const duration = ((Date.now() - started) / 1000).toFixed(1);
const last = results[results.length - 1];

write('\n================ 本地 CI 结果 ================\n');
write(`结论：${ok ? '通过' : '失败'}\n`);
write(`阶段：通过 ${passed}/${steps.length}，失败 ${failed}\n`);
if (skippedRepos.length) {
  write(`跳过（无 ci 脚本）：${skippedRepos.join(', ')}\n`);
}
if (!ok && last) {
  write(`首个失败：${last.name}（退出码 ${last.code}${last.timedOut ? '，超时' : ''}）\n`);
}
write(`耗时：${duration}s\n`);
write(`日志：${logPath}\n`);
write(`退出码：${ok ? 0 : 1}\n`);
write('==============================================\n');
log.end();
process.exitCode = ok ? 0 : 1;
