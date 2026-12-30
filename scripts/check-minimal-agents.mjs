#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const expected = `# 必读

必须先完整阅读 [BOOTSTRAP.md](./BOOTSTRAP.md)，按其中流程完成子仓库同步与规则构建后再开始工作。

> 本文件是受版本控制的初始化引导。运行 \`uilo-agents-md build\` 后会被完整规则覆盖；生成结果不提交，禁止手改。
`;

const normalize = (value) => value.replace(/\r\n/g, '\n').trimEnd();

const staged = execFileSync('git', ['show', ':AGENTS.md'], {
  cwd: root,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'ignore'],
});

if (normalize(staged) !== normalize(expected)) {
  console.error('AGENTS.md 暂存内容必须保持最小引导模板，不能提交构建生成的完整规则内容。');
  console.error('请执行 git checkout -- AGENTS.md 恢复最小模板后重新暂存。');
  process.exit(1);
}

const working = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
if (normalize(working) !== normalize(expected)) {
  console.log('AGENTS.md 工作区为构建生成内容（允许本地使用，不提交）。');
}
