import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  collectRules,
  composeAgents,
  readRulesConfig,
  validateRules,
} from '../../packages/cli/packages/rules/src/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const cli = path.join(root, 'packages/cli/packages/rules/src/cli.mjs');

const front = ({ name, description }) => `---\nname: ${name}\ndescription: ${description}\n---\n\n`;

const write = (dir, rel, content) => {
  const file = path.join(dir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

const makeProject = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uilo-rules-repo-'));
  for (const [id, description] of [
    ['a', '规则 A'],
    ['b', '规则 B'],
    ['c', '规则 C'],
  ]) {
    write(
      dir,
      `docs/agents/core/${id}.md`,
      front({ name: `"rule-${id}"`, description: `"${description}"` }) + `# 规则 ${id}\n`,
    );
  }
  return dir;
};

test('仓库规则校验通过', () => {
  const result = spawnSync(process.execPath, [cli, 'validate', '--root', root], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
});

test('仓库规则索引校验通过', () => {
  const result = spawnSync(process.execPath, [cli, 'index', '--check', '--root', root], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
});

test('索引产物只含相对 id 与 description', () => {
  const dir = makeProject();
  try {
    const { rules } = collectRules(dir, {
      stateDir: path.join(dir, '.state'),
      useCache: false,
    });
    assert.equal(rules.length, 3);
    assert.ok(rules.every((item) => !path.isAbsolute(item.path)));
    assert.deepEqual(rules.map((item) => item.id).sort(), ['core/a', 'core/b', 'core/c']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('必读规则在产物顶部生成门禁并列路径', () => {
  const dir = makeProject();
  try {
    write(dir, 'rules.config.json', JSON.stringify({ always: ['core/a'], resident: [] }));
    const { rules } = collectRules(dir, {
      stateDir: path.join(dir, '.state'),
      useCache: false,
    });
    const config = readRulesConfig(dir);
    const agents = composeAgents(dir, rules, config);
    assert.match(agents, /^> 生成物：/);
    assert.match(agents, /# 必读门禁（强制，先于一切操作）/);
    assert.match(agents, /违反视为任务未完成/);
    assert.ok(agents.includes(`> 基准目录：\`${fs.realpathSync(dir)}\``));
    assert.match(agents, /`docs\/agents\/core\/a\.md` — 启动必读全文。/);
    assert.ok(agents.indexOf('# 必读门禁') < agents.indexOf('## 规则索引'));
    assert.doesNotMatch(agents, /### 必读门禁/);
    assert.doesNotMatch(agents, /## 强制读取/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('always 规则未在当前仓挂载时被跳过且不报错', () => {
  const dir = makeProject();
  try {
    write(dir, 'rules.config.json', JSON.stringify({ always: ['core/missing'], resident: [] }));
    const { errors } = validateRules(dir, { stateDir: path.join(dir, '.state') });
    assert.deepEqual(errors, []);
    const { rules } = collectRules(dir, {
      stateDir: path.join(dir, '.state'),
      useCache: false,
    });
    const agents = composeAgents(dir, rules, readRulesConfig(dir));
    assert.doesNotMatch(agents, /# 必读门禁/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('未配置 always 时不生成必读门禁', () => {
  const dir = makeProject();
  try {
    write(dir, 'rules.config.json', JSON.stringify({ always: [], resident: [] }));
    const { rules } = collectRules(dir, {
      stateDir: path.join(dir, '.state'),
      useCache: false,
    });
    const agents = composeAgents(dir, rules, readRulesConfig(dir));
    assert.doesNotMatch(agents, /# 必读门禁/);
    assert.match(agents, /## 规则索引/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('缓存只解析变化文件', () => {
  const dir = makeProject();
  const stateDir = path.join(dir, '.state');
  try {
    const first = collectRules(dir, { stateDir });
    assert.equal(first.stats.parsedFiles, 3);
    const second = collectRules(dir, { stateDir });
    assert.equal(second.stats.parsedFiles, 0);
    fs.appendFileSync(path.join(dir, 'docs/agents/core/b.md'), '\n变更\n');
    const third = collectRules(dir, { stateDir });
    assert.equal(third.stats.parsedFiles, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('resident 内联正文并把 frontmatter 渲染为引用块，索引不含 resident', () => {
  const dir = makeProject();
  try {
    write(dir, 'rules.config.mjs', "export default { always: [], resident: ['core/a'] };\n");
    const { rules } = collectRules(dir, {
      stateDir: path.join(dir, '.state'),
      useCache: false,
    });
    const config = readRulesConfig(dir);
    const agents = composeAgents(dir, rules, config);
    assert.match(agents, /# 规则 a\n\n> 规则 `rule-a` — 规则 A/);
    assert.doesNotMatch(agents, /---\nname:/);
    assert.doesNotMatch(agents, /### 常驻/);
    assert.doesNotMatch(agents, /### 必读/);
    assert.match(agents, /### 公共规则/);
    assert.doesNotMatch(agents, /### 公共规则[\s\S]*- core\/a/);
    assert.doesNotMatch(agents, /### 按需/);
    assert.doesNotMatch(agents, /### 必读/);
    assert.doesNotMatch(agents, /RULES-INDEX/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AGENTS.md 正文超过 16KB 时报错', () => {
  const dir = makeProject();
  try {
    write(dir, 'AGENTS.project.md', `# 项目\n\n${'x'.repeat(17000)}\n`);
    const { errors } = validateRules(dir, { stateDir: path.join(dir, '.state') });
    assert.ok(errors.some((error) => error.includes('超过 16384 字节')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
