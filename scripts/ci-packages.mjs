#!/usr/bin/env node
import { execFileSync } from 'node:child_process';

const packages = JSON.parse(
  execFileSync('node', ['scripts/ci-matrix.mjs', 'packages'], { encoding: 'utf8' }),
);

for (const packagePath of packages) {
  console.log(`== ${packagePath}`);
  execFileSync('pnpm', ['--dir', packagePath, 'run', 'ci'], { stdio: 'inherit' });
}
