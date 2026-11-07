import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

import { chromium } from '@playwright/test';
import { highlight } from '@uilo/test-utils/playwright';

const root = new URL('../..', import.meta.url).pathname;
const runId =
  process.env.UILO_TEST_RUN_ID ??
  new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
const artifacts = join(root, 'tests', 'artifacts', runId, 'integration');
const screenshots = join(root, 'docs', 'screenshots', 'admin');
const container = `uilo-pg-int-${randomBytes(3).toString('hex')}`;
let hub;
let admin;

const freePort = () =>
  new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() =>
        address && typeof address !== 'string'
          ? resolve(address.port)
          : reject(new Error('no port')),
      );
    });
  });

const run = (args, options = {}) =>
  execFileSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', args, {
    cwd: root,
    env: { ...process.env, CI: '1', ...options.env },
    stdio: 'pipe',
    timeout: 300_000,
  });

const start = (args, env = {}) => {
  const child = spawn(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', args, {
    cwd: root,
    env: { ...process.env, ...env },
    detached: process.platform !== 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const log = [];
  child.stdout.on('data', (chunk) => log.push(chunk.toString()));
  child.stderr.on('data', (chunk) => log.push(chunk.toString()));
  return { child, log };
};

const stop = async (proc) => {
  if (!proc) return;
  try {
    if (process.platform === 'win32') proc.child.kill();
    else process.kill(-proc.child.pid, 'SIGTERM');
  } catch {
    return;
  }
  await delay(500);
};

const waitHttp = async (url, timeoutMs = 60_000) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // 服务尚未就绪
    }
    await delay(300);
  }
  throw new Error(`等待超时：${url}`);
};

const waitPg = async () => {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    try {
      execFileSync('docker', ['exec', container, 'pg_isready', '-U', 'uilo'], { stdio: 'ignore' });
      return;
    } catch {
      await delay(500);
    }
  }
  throw new Error('等待 Postgres 超时');
};

const psql = (sql) =>
  execFileSync(
    'docker',
    ['exec', container, 'psql', '-U', 'uilo', '-d', 'uilo', '-v', 'ON_ERROR_STOP=1', '-c', sql],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );

const postJson = async (url, body, token) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  assert.ok(response.ok, `${url} -> ${response.status} ${text}`);
  return text ? JSON.parse(text) : undefined;
};

test('Admin 报错与性能看板连接真实 Hub/Postgres', { timeout: 300_000 }, async () => {
  await mkdir(artifacts, { recursive: true });
  await mkdir(screenshots, { recursive: true });
  const dataDir = join(tmpdir(), `uilo-int-${runId}`);
  await rm(dataDir, { recursive: true, force: true });
  await mkdir(dataDir, { recursive: true });

  const pgPort = await freePort();
  const hubPort = await freePort();
  const adminPort = await freePort();
  const hubUrl = `http://127.0.0.1:${hubPort}`;
  const adminUrl = `http://127.0.0.1:${adminPort}`;
  const databaseUrl = `postgresql://uilo:uilo@127.0.0.1:${pgPort}/uilo?schema=public`;

  try {
    run(['--filter', '@uilo/test-utils', 'build']);
    run(['--filter', '@uilo/hub-server', 'build']);

    execFileSync(
      'docker',
      [
        'run',
        '-d',
        '--rm',
        '--name',
        container,
        '-e',
        'POSTGRES_USER=uilo',
        '-e',
        'POSTGRES_PASSWORD=uilo',
        '-e',
        'POSTGRES_DB=uilo',
        '-p',
        `127.0.0.1:${pgPort}:5432`,
        'postgres:16-alpine',
      ],
      { stdio: 'pipe' },
    );
    await waitPg();
    run(['--filter', '@uilo/hub-server', 'exec', 'prisma', 'migrate', 'deploy'], {
      env: { DATABASE_URL: databaseUrl },
    });

    hub = start(['--filter', '@uilo/hub-server', 'start'], {
      PORT: String(hubPort),
      DATABASE_URL: databaseUrl,
      JWT_SECRET: 'integration-secret-at-least-32-characters',
      PUBLIC_BASE_URL: hubUrl,
      UILO_DATA_DIR: join(dataDir, 'data'),
      NODE_ENV: 'test',
    });
    await waitHttp(`${hubUrl}/health`);

    const email = `admin-${runId.replaceAll(/[^a-z0-9]/gi, '').slice(-8)}@example.com`;
    const password = 'Integration123!';
    const registered = await postJson(`${hubUrl}/v1/auth/register`, {
      email,
      password,
      locale: 'zh-CN',
    });
    assert.ok(registered.devCode, '开发环境应返回验证码');
    await postJson(`${hubUrl}/v1/auth/verify-email`, { email, code: registered.devCode });
    const login = await postJson(`${hubUrl}/v1/auth/login`, { email, password });
    const token = login.accessToken;

    psql(
      `INSERT INTO "Permission" (id, code) VALUES ('perm-telemetry-read', 'telemetry:read') ON CONFLICT (code) DO NOTHING;
       INSERT INTO "UserPermission" (id, "userId", "permissionId", effect)
       SELECT 'up-telemetry-read', '${login.user.id}', id, 'ALLOW' FROM "Permission" WHERE code = 'telemetry:read'
       ON CONFLICT ("userId", "permissionId") DO NOTHING;`,
    );

    await postJson(`${hubUrl}/v1/telemetry/errors`, {
      items: [{ appId: 'demo.app', code: 'E_BOOT', message: '启动失败' }],
    });
    await postJson(`${hubUrl}/v1/telemetry/performance`, {
      items: [
        { appId: 'demo.app', metric: 'startup', value: 420, unit: 'ms', platform: 'darwin' },
        { appId: 'demo.app', metric: 'startup', value: 380, unit: 'ms', platform: 'darwin' },
      ],
    });

    const errorsResponse = await fetch(
      `${hubUrl}/v1/telemetry/errors?appId=demo.app&page=1&limit=50`,
      { headers: { authorization: `Bearer ${token}` } },
    );
    assert.equal(errorsResponse.status, 200);
    const errors = await errorsResponse.json();
    assert.equal(errors.total, 1);
    assert.equal(errors.items[0].code, 'E_BOOT');

    const performanceResponse = await fetch(
      `${hubUrl}/v1/telemetry/performance/summary?appId=demo.app`,
      { headers: { authorization: `Bearer ${token}` } },
    );
    assert.equal(performanceResponse.status, 200);
    const performance = await performanceResponse.json();
    assert.equal(performance.samples, 2);
    assert.equal(performance.items[0].metric, 'startup');
    assert.equal(performance.items[0].average, 400);

    admin = start(
      [
        '--filter',
        '@uilo/hub-admin',
        'dev',
        '--port',
        String(adminPort),
        '--strictPort',
        '--host',
        '127.0.0.1',
      ],
      {
        VITE_HUB_URL: hubUrl,
      },
    );
    await waitHttp(adminUrl);

    const browser = await chromium.launch();
    try {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 2,
        locale: 'zh-CN',
      });
      const page = await context.newPage();
      await page.goto(adminUrl);
      await page.evaluate(
        ([key, value]) => localStorage.setItem(key, value),
        ['uilo.admin.token', token],
      );

      await page.goto(`${adminUrl}/errors`);
      await page.getByRole('cell', { name: 'E_BOOT' }).waitFor({ timeout: 30_000 });
      await highlight(page, '.table tbody tr', 'focus');
      const errorsShot = join(screenshots, '06-errors.png');
      await page.screenshot({ path: errorsShot });

      await page.goto(`${adminUrl}/performance`);
      await page.getByRole('cell', { name: /startup/ }).waitFor({ timeout: 30_000 });
      await highlight(page, '.table tbody tr', 'focus');
      const performanceShot = join(screenshots, '07-performance.png');
      await page.screenshot({ path: performanceShot });

      await writeFile(
        join(artifacts, 'evidence.json'),
        `${JSON.stringify(
          {
            hubUrl,
            adminUrl,
            errors: errors.items,
            performance: performance.items,
            screenshots: [errorsShot, performanceShot],
          },
          null,
          2,
        )}\n`,
      );
      console.info(`[integration] 截图：${errorsShot}`);
      console.info(`[integration] 截图：${performanceShot}`);
    } finally {
      await browser.close();
    }

    console.info('[integration] 通过：真实 Hub/Postgres + Admin 报错/性能看板');
  } catch (error) {
    await mkdir(artifacts, { recursive: true });
    await writeFile(join(artifacts, 'hub.log'), (hub?.log ?? []).join(''), 'utf8').catch(
      () => undefined,
    );
    await writeFile(join(artifacts, 'admin.log'), (admin?.log ?? []).join(''), 'utf8').catch(
      () => undefined,
    );
    throw error;
  } finally {
    await stop(admin);
    await stop(hub);
    try {
      execFileSync('docker', ['rm', '-f', container], { stdio: 'ignore' });
    } catch {
      // 容器已退出
    }
    await rm(dataDir, { recursive: true, force: true });
  }
});
