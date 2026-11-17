#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

const readPaths = (file) => {
  if (!fs.existsSync(file)) return [];
  const output = execFileSync('git', ['config', '--file', file, '--get-regexp', 'path'], {
    cwd: path.dirname(file),
    encoding: 'utf8',
  }).trim();
  if (!output) return [];
  return output
    .split('\n')
    .map((line) => line.split(' ').slice(1).join(' '))
    .filter(Boolean);
};

const hasCiScript = (dir) => {
  const file = path.join(dir, 'package.json');
  if (!fs.existsSync(file)) return false;
  try {
    return Boolean(JSON.parse(fs.readFileSync(file, 'utf8')).scripts?.ci);
  } catch {
    return false;
  }
};

const packages = [];
for (const sub of readPaths(path.join(root, '.gitmodules'))) {
  const dir = path.join(root, sub);
  if (hasCiScript(dir)) packages.push(sub);
  for (const child of readPaths(path.join(dir, '.gitmodules'))) {
    const childDir = path.join(dir, child);
    if (sub === 'packages/kit') continue;
    if (hasCiScript(childDir)) packages.push(`${sub}/${child}`);
  }
}

const selection = process.argv[2] ?? 'packages';
const value = selection === 'packages' ? packages : [];
console.log(JSON.stringify(value));
