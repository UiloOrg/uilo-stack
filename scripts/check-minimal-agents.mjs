#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { runCheck } from '../packages/cli/packages/agents-md/src/check-runner.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const result = runCheck({ root, only: 'bootstrap' });

if (result.diagnostics.length > 0) {
  for (const diagnostic of result.diagnostics) {
    console.error(diagnostic.message);
  }
  process.exit(1);
}
