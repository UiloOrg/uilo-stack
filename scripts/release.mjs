#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const apply = process.argv.includes('--apply');
const root = process.cwd();
const TIMEOUT = 30 * 60 * 1000;

const step = (index, total, label) => console.log(`\n=== [${index}/${total}] ${label} ===`);
const run = (command, args) => {
  console.log(`$ ${command} ${args.join(' ')}`);
  if (!apply) return;
  execFileSync(command, args, { cwd: root, stdio: 'inherit', timeout: TIMEOUT });
};
const gitOut = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

const version = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).version;
const pendingChangesets = readdirSync(resolve(root, '.changeset')).filter(
  (file) => file.endsWith('.md') && file.toLowerCase() !== 'readme.md',
);

console.log(`uilo-stack release${apply ? '' : '（dry-run）'}：目标版本 v${version}`);

if (apply) {
  if (gitOut(['status', '--porcelain'])) {
    console.error('工作区存在未提交改动，请先提交或暂存后再发布。');
    process.exit(1);
  }
  if (pendingChangesets.length === 0) {
    console.error('无待发布变更：.changeset 下没有变更集，先运行 pnpm changeset。');
    process.exit(1);
  }
}

step(1, 7, '生成版本与 changelog');
run('pnpm', ['exec', 'changeset', 'version']);

step(2, 7, '构建产物');
run('pnpm', ['build']);

step(3, 7, '更新 readme / 文档站 / 更新日志页');
run('pnpm', ['--filter', '@uilo/kit', 'docs:gen']);

step(4, 7, '发布版本（使用当前 npm 配置）');
run('pnpm', ['exec', 'changeset', 'publish']);

step(5, 7, '提交发布产物到 git');
run('git', ['add', '-A']);
const staged = apply ? gitOut(['diff', '--cached', '--name-only']) : 'preview';
if (staged) {
  run('git', ['commit', '--no-verify', '-m', `chore(release): v${version}`]);
} else {
  console.log('无产物改动，跳过提交。');
}

step(6, 7, `打整栈 tag v${version}`);
if (gitOut(['tag', '--list', `v${version}`])) {
  console.log(`tag v${version} 已存在，跳过。`);
} else {
  run('git', ['tag', '-a', `v${version}`, '-m', `release v${version}`]);
}

step(7, 7, '校验工作区已最新');
if (apply && gitOut(['status', '--porcelain'])) {
  console.error('发布后仍有未提交改动，请检查生成物。');
  process.exit(1);
}

console.log(`\n================ 发布完成${apply ? '' : '（dry-run）'}：v${version} ================`);
