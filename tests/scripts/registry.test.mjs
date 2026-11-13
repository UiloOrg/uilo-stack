import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  backupFileName,
  ping,
  pruneBackups,
  resolveRegistryPaths,
  waitForHealthy,
} from '../../scripts/registry.mjs';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

async function withServer(handler, fn) {
  const server = createServer(handler);
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((done) => server.close(done));
  }
}

test('默认路径指向本地 4873 与 infra/registry/data', () => {
  const paths = resolveRegistryPaths({});
  assert.equal(paths.port, 4873);
  assert.equal(paths.url, 'http://127.0.0.1:4873');
  assert.equal(paths.dataDir, join(rootDir, 'infra/registry/data'));
  assert.equal(paths.backupDir, join(rootDir, 'infra/registry/backups'));
});

test('端口与数据目录可覆盖', () => {
  const paths = resolveRegistryPaths({
    UILO_REGISTRY_PORT: '5000',
    UILO_REGISTRY_DATA: '/tmp/uilo-reg',
  });
  assert.equal(paths.url, 'http://127.0.0.1:5000');
  assert.equal(paths.dataDir, '/tmp/uilo-reg');
  assert.equal(paths.backupDir, '/tmp/backups');
});

test('非法端口直接报错', () => {
  assert.throws(() => resolveRegistryPaths({ UILO_REGISTRY_PORT: '0' }), /非法/);
  assert.throws(() => resolveRegistryPaths({ UILO_REGISTRY_PORT: 'abc' }), /非法/);
  assert.throws(() => resolveRegistryPaths({ UILO_REGISTRY_PORT: '70000' }), /非法/);
});

test('备份文件名不含冒号且按时间排序', () => {
  const first = backupFileName(new Date('2026-11-08T08:20:21.000Z'));
  const second = backupFileName(new Date('2026-11-09T08:20:21.000Z'));
  assert.equal(first, 'uilo-registry-20261108T082021.tar.gz');
  assert.ok(first < second);
  assert.equal(pruneBackups(['a', 'b', 'c'], 2).length, 1);
  assert.deepEqual(pruneBackups(['a', 'b', 'c'], 2), ['a']);
  assert.deepEqual(pruneBackups(['a'], 7), []);
  assert.throws(() => pruneBackups(['a'], 0), /keep/);
});

test('ping 只在 /-/ping 返回 2xx 时为真', async () => {
  await withServer(
    (request, response) => {
      response.statusCode = request.url === '/-/ping' ? 200 : 500;
      response.end();
    },
    async (url) => {
      assert.equal(await ping(url), true);
    },
  );
  await withServer(
    (request, response) => {
      response.statusCode = 401;
      response.end();
    },
    async (url) => {
      assert.equal(await ping(url), false);
    },
  );
  assert.equal(await ping('http://127.0.0.1:1', { timeout: 200 }), false);
});

test('waitForHealthy 在服务就绪后返回真', async () => {
  await withServer(
    (request, response) => {
      response.statusCode = 200;
      response.end();
    },
    async (url) => {
      assert.equal(await waitForHealthy(url, { attempts: 3, interval: 20 }), true);
    },
  );
  assert.equal(await waitForHealthy('http://127.0.0.1:1', { attempts: 2, interval: 20 }), false);
});

test('compose 只绑定回环地址并带健康检查', async () => {
  const compose = await readFile(join(rootDir, 'infra/registry/docker-compose.yml'), 'utf8');
  assert.match(compose, /127\.0\.0\.1/);
  assert.match(compose, /\/-\/ping/);
  assert.match(compose, /\.\/config\.yaml:\/verdaccio\/conf\/config\.yaml:ro/);
  assert.match(compose, /UILO_REGISTRY_IMAGE/);
});

test('config 对 @uilo/* 拒绝匿名访问与发布', async () => {
  const config = await readFile(join(rootDir, 'infra/registry/config.yaml'), 'utf8');
  const scope = config.slice(config.indexOf("'@uilo/*'"), config.indexOf("'**'"));
  assert.match(scope, /access: \$authenticated/);
  assert.match(scope, /publish: \$authenticated/);
  assert.match(scope, /unpublish: \$authenticated/);
  assert.match(config, /max_users: \d+/);
  assert.match(config, /file: \/verdaccio\/storage\/htpasswd/);
  assert.match(config, /listen: 0\.0\.0\.0:4873/);
});
