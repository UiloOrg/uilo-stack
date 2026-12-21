import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { readRulesConfig } from '../../packages/cli/packages/rules/src/index.mjs';

const makeRoot = () => fs.mkdtempSync(path.join(os.tmpdir(), 'uilo-rules-config-'));

const write = (root, name, content) => fs.writeFileSync(path.join(root, name), content);

test('读取 uilo.config 的 rules 段并优先于旧 rules.config', () => {
  const root = makeRoot();
  try {
    write(
      root,
      'uilo.config.mjs',
      "export default { rules: { always: ['core/uilo'], resident: [] } };\n",
    );
    write(root, 'rules.config.mjs', "export default { always: ['core/legacy'] };\n");
    const config = readRulesConfig(root);
    assert.equal(config.error, null);
    assert.deepEqual(config.always, ['core/uilo']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('读取 .ts 配置', () => {
  const root = makeRoot();
  try {
    write(
      root,
      'rules.config.ts',
      "export default { always: ['core/a'], resident: ['core/b'] };\n",
    );
    const config = readRulesConfig(root);
    assert.equal(config.error, null);
    assert.deepEqual(config.always, ['core/a']);
    assert.deepEqual(config.resident, ['core/b']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('读取 .mjs 配置', () => {
  const root = makeRoot();
  try {
    write(root, 'rules.config.mjs', "export default { always: ['core/a'] };\n");
    const config = readRulesConfig(root);
    assert.equal(config.error, null);
    assert.deepEqual(config.always, ['core/a']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('读取根风格 ESM .js 配置', () => {
  const root = makeRoot();
  try {
    write(root, 'package.json', '{"type":"module"}\n');
    write(root, 'rules.config.js', "export default { always: ['core/a'] };\n");
    const config = readRulesConfig(root);
    assert.equal(config.error, null);
    assert.deepEqual(config.always, ['core/a']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('读取 .json 配置并过滤非字符串', () => {
  const root = makeRoot();
  try {
    write(root, 'rules.config.json', '{"always":["core/a",1],"resident":["core/b"]}\n');
    const config = readRulesConfig(root);
    assert.equal(config.error, null);
    assert.deepEqual(config.always, ['core/a']);
    assert.deepEqual(config.resident, ['core/b']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('多文件按 ts > mjs > js > json 读取第一个', () => {
  const root = makeRoot();
  try {
    write(root, 'rules.config.ts', "export default { always: ['core/ts'] };\n");
    write(root, 'rules.config.mjs', "export default { always: ['core/mjs'] };\n");
    write(root, 'rules.config.json', '{"always":["core/json"]}\n');
    const config = readRulesConfig(root);
    assert.deepEqual(config.always, ['core/ts']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('配置加载失败时返回错误', () => {
  const root = makeRoot();
  try {
    write(root, 'rules.config.mjs', 'export default {\n');
    const config = readRulesConfig(root);
    assert.match(config.error, /无法加载/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
