#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const runId =
  process.env.UILO_TEST_RUN_ID ??
  new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
const artifacts = join(process.cwd(), 'tests', 'artifacts', runId, 'release-gate');
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';

const scenarios = [
  {
    id: 'install',
    name: 'Launcher 安装',
    goal: '安装写入注册表、卸载清理',
    commands: [
      {
        command: 'node',
        args: ['scripts/run-e2e.mjs', '--grep', 'install-uninstall'],
        env: { UILO_TEST_RUN_ID: `${runId}-install` },
      },
    ],
  },
  {
    id: 'update-full',
    name: 'resources 整包更新',
    goal: '整包替换、保留上一版本',
    commands: [
      {
        command: pnpm,
        args: [
          '--filter',
          '@uilo/launcher',
          'exec',
          'vitest',
          'run',
          'tests/main/updater/apply.test.ts',
          '-t',
          '整包替换',
        ],
      },
    ],
  },
  {
    id: 'update-patch',
    name: 'asar 增量补丁',
    goal: 'RPAT2 生成/合成与 sha 校验',
    commands: [
      {
        command: pnpm,
        args: ['--filter', '@uilo/shared', 'exec', 'vitest', 'run', 'tests/patch.test.ts'],
      },
    ],
  },
  {
    id: 'rollback',
    name: '更新回滚',
    goal: 'resources.prev 回滚',
    commands: [
      {
        command: pnpm,
        args: [
          '--filter',
          '@uilo/launcher',
          'exec',
          'vitest',
          'run',
          'tests/main/updater/apply.test.ts',
          '-t',
          '回滚',
        ],
      },
    ],
  },
  {
    id: 'isolated-start',
    name: 'isolated 启动',
    goal: '独立进程、bridge 环境与握手',
    commands: [
      {
        command: 'node',
        args: ['scripts/run-e2e.mjs', '--grep', 'isolated-start'],
        env: { UILO_TEST_RUN_ID: `${runId}-isolated` },
      },
    ],
  },
  {
    id: 'auth',
    name: '登录会话',
    goal: '登录、刷新、登出、safeStorage',
    commands: [
      {
        command: pnpm,
        args: ['--filter', '@uilo/launcher', 'exec', 'vitest', 'run', 'tests/main/auth.test.ts'],
      },
    ],
  },
  {
    id: 'region-language',
    name: '地区/语言',
    goal: '市场可见性与 i18n key 一致性',
    commands: [
      {
        command: pnpm,
        args: [
          '--filter',
          '@uilo/hub-server',
          'exec',
          'jest',
          'tests/modules/market/market.service.spec.ts',
        ],
      },
      { command: 'node', args: ['--test', 'tests/i18n/keys.test.mjs'] },
    ],
  },
  {
    id: 'manifest-signature',
    name: 'manifest 签名',
    goal: '多签名信封、trust list 轮换、trusted comment 绑定',
    commands: [
      {
        command: pnpm,
        args: ['--filter', '@uilo/cli-build', 'exec', 'vitest', 'run', 'tests/sign.test.ts'],
      },
    ],
  },
  {
    id: 'fault-injection',
    name: '故障注入',
    goal: '断网保留断点、超时中止、篡改包清理',
    commands: [
      {
        command: pnpm,
        args: [
          '--filter',
          '@uilo/launcher',
          'exec',
          'vitest',
          'run',
          'tests/main/updater/download.test.ts',
        ],
      },
    ],
  },
  {
    id: 'publish',
    name: 'Hub 发布',
    goal: '草稿、锁定、覆盖重发、补丁字段',
    commands: [
      {
        command: pnpm,
        args: [
          '--filter',
          '@uilo/hub-server',
          'exec',
          'jest',
          'tests/modules/releases/release.service.spec.ts',
        ],
      },
    ],
  },
];

const execute = (command, args, env = {}) => {
  const started = Date.now();
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env: { ...process.env, CI: '1', ...env },
    encoding: 'utf8',
    timeout: 600_000,
  });
  return {
    status: result.status === 0 ? 'passed' : 'failed',
    code: result.status,
    durationMs: Date.now() - started,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
  };
};

await mkdir(artifacts, { recursive: true });
const results = [];
let failed = false;

for (const scenario of scenarios) {
  if (failed) {
    results.push({ ...scenario, status: 'skipped' });
    continue;
  }
  const commandResults = [];
  for (const step of scenario.commands) {
    const result = execute(step.command, step.args, step.env);
    commandResults.push({ command: step.command, args: step.args, ...result });
    if (result.status === 'failed') break;
  }

  const status = commandResults.every((item) => item.status === 'passed') ? 'passed' : 'failed';
  failed ||= status === 'failed';
  results.push({
    id: scenario.id,
    name: scenario.name,
    goal: scenario.goal,
    status,
    commandResults,
  });

  console.log(`${status === 'passed' ? '✓' : '✗'} ${scenario.name}：${scenario.goal}`);
  for (const item of commandResults.filter((entry) => entry.status === 'failed')) {
    console.error(item.output.split('\n').slice(-40).join('\n'));
  }
}

await writeFile(
  join(artifacts, 'release-gate.json'),
  `${JSON.stringify({ runId, status: failed ? 'failed' : 'passed', results }, null, 2)}\n`,
);

const passed = results.filter((item) => item.status === 'passed').length;
console.log('\n================ 发布门禁结果 ================');
console.log(`结论：${failed ? '未通过' : '通过'}（${passed}/${scenarios.length}）`);
console.log(`报告：${join(artifacts, 'release-gate.json')}`);
console.log('=============================================');
process.exit(failed ? 1 : 0);
