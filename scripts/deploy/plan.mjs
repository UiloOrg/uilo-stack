#!/usr/bin/env node
import { readFile } from 'node:fs/promises';

import { formatPlan, planSync } from './lib/plan.mjs';

const [, , localPath, remotePath, ...flags] = process.argv;
if (!localPath || !remotePath) {
  console.error('用法：node scripts/deploy/plan.mjs <本地清单> <远端清单> [--summary]');
  process.exit(1);
}

const local = JSON.parse(await readFile(localPath, 'utf8'));
const remote = JSON.parse(await readFile(remotePath, 'utf8'));
const plan = planSync(local, remote);

if (flags.includes('--summary')) {
  console.log(formatPlan(plan));
} else {
  process.stdout.write(`${JSON.stringify(plan, null, 2)}\n`);
}
