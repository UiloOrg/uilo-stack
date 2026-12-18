import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { discoverRuleRoots } from '../../packages/cli/packages/rules/src/agents.mjs';
import {
  KIT_COMPONENT_CATEGORY_IDS,
  KIT_LIBRARY_CATEGORY_IDS,
} from '../../packages/kit/categories.ts';
import {
  component,
  defineRulesConfig,
  domains,
  functions,
  resolveDomain,
  root,
} from '../../packages/cli/packages/config/src/rules/config.mjs';
import {
  collectRules,
  composeAgents,
  readRulesConfig,
  validateRules,
} from '../../packages/cli/packages/rules/src/index.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const write = (dir, rel, content) => {
  const file = path.join(dir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

const front = ({ name, description }) =>
  `---\nname: ${name}\ndescription: ${description}\n---\n\n# ${description}\n`;

test('域配置都是 always/resident 数组', () => {
  for (const [name, config] of Object.entries(domains)) {
    assert.ok(Array.isArray(config.always), `${name}.always`);
    assert.ok(Array.isArray(config.resident), `${name}.resident`);
    assert.equal(new Set(config.always).size, config.always.length, `${name}.always 重复`);
    assert.equal(new Set(config.resident).size, config.resident.length, `${name}.resident 重复`);
  }
});

test('defineRulesConfig 原样返回配置', () => {
  assert.equal(defineRulesConfig(root), root);
  assert.equal(defineRulesConfig(component), component);
  assert.equal(defineRulesConfig(functions), functions);
});

test('每个仓库都能解析出规则域', () => {
  const repos = discoverRuleRoots(rootDir);
  assert.ok(repos.includes('packages/kit/packages/basic/badge'));
  for (const rel of repos) {
    assert.notEqual(resolveDomain(rel), null, rel);
  }
});

test('组件与函数子库按目录映射到对应域', () => {
  for (const rel of discoverRuleRoots(rootDir)) {
    if (!rel.startsWith('packages/kit/packages/')) continue;
    const group = rel.split('/')[3];
    if (KIT_COMPONENT_CATEGORY_IDS.includes(group)) {
      assert.equal(resolveDomain(rel), 'component', rel);
    }
    if (KIT_LIBRARY_CATEGORY_IDS.includes(group)) {
      assert.equal(resolveDomain(rel), 'functions', rel);
    }
  }
  assert.equal(resolveDomain('.'), 'root');
  assert.equal(resolveDomain('packages/kit'), 'aggregator');
  assert.equal(resolveDomain('packages/cli/packages/config'), 'cli');
  assert.equal(resolveDomain('packages/runtime/launcher'), 'shell');
  assert.equal(resolveDomain('packages/platform/bridge'), 'platform');
  assert.equal(resolveDomain('packages/hub/server'), 'hub');
  assert.equal(resolveDomain('packages/unknown/pkg'), null);
});

test('域配置引用的规则在根仓全量规则库中存在', () => {
  const { rules } = collectRules(rootDir, { useCache: false });
  const known = new Set(rules.map((rule) => rule.id));
  for (const [name, config] of Object.entries(domains)) {
    for (const id of [...config.always, ...config.resident]) {
      assert.ok(known.has(id), `${name} 引用不存在的规则：${id}`);
    }
  }
});

test('未挂载的域规则在生成时跳过且不报错', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uilo-rules-domain-'));
  try {
    write(dir, 'docs/agents/core/a.md', front({ name: '"core-a"', description: '"规则 A"' }));
    write(dir, 'docs/agents/core/b.md', front({ name: '"core-b"', description: '"规则 B"' }));
    write(
      dir,
      'rules.config.mjs',
      "export default { always: ['core/a', 'security/未挂载'], resident: [] };\n",
    );
    const { errors } = validateRules(dir, { stateDir: path.join(dir, '.state') });
    assert.deepEqual(errors, []);
    const { rules } = collectRules(dir, {
      stateDir: path.join(dir, '.state'),
      useCache: false,
    });
    const agents = composeAgents(dir, rules, readRulesConfig(dir));
    assert.match(agents, /`docs\/agents\/core\/a\.md` — 启动必读全文。/);
    assert.doesNotMatch(agents, /security\/未挂载/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
