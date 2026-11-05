#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { buildManifest } from './lib/manifest.mjs';

const [, , target, ...flags] = process.argv;
if (!target) {
  console.error('用法：node scripts/deploy/manifest.mjs <目录> [--out <file>] [--version <v>]');
  process.exit(1);
}

const outIndex = flags.indexOf('--out');
const versionIndex = flags.indexOf('--version');
const manifest = await buildManifest(resolve(target), {
  version: versionIndex >= 0 ? flags[versionIndex + 1] : undefined,
});
const json = `${JSON.stringify(manifest, null, 2)}\n`;

if (outIndex >= 0 && flags[outIndex + 1]) {
  await writeFile(flags[outIndex + 1], json, 'utf8');
  console.log(`清单：${flags[outIndex + 1]}`);
} else {
  process.stdout.write(json);
}
