#!/usr/bin/env node
import { execFileSync } from 'node:child_process';

const target = 'packages/platform/shared/src/generated';
const output = execFileSync('git', ['status', '--porcelain', '--', target], {
  encoding: 'utf8',
}).trim();
if (output) {
  console.error(`API 客户端与 openapi.json 不一致：\n${output}`);
  process.exit(1);
}
console.log('API 客户端无漂移');
