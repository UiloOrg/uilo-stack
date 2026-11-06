#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const specPath = resolve(root, 'packages/hub/server/openapi.json');
const outPath = resolve(root, 'packages/platform/shared/src/generated/api-routes.ts');
const METHODS = ['get', 'post', 'delete'];

const doc = JSON.parse(readFileSync(specPath, 'utf8'));
const routes = [];
for (const [path, item] of Object.entries(doc.paths ?? {})) {
  for (const method of METHODS) {
    if (!item[method]) continue;
    routes.push({ method, path });
  }
}
routes.sort((a, b) => `${a.path}:${a.method}`.localeCompare(`${b.path}:${b.method}`));

const lines = routes
  .map((route) => `  { method: '${route.method}', path: '${route.path}' },`)
  .join('\n');
writeFileSync(
  outPath,
  `// 由 scripts/generate-api-client.mjs 生成，勿手改。\nimport type { RouteDef } from '../api-client';\n\nexport const apiRoutes: readonly RouteDef[] = [\n${lines}\n];\n`,
);
console.log(`[uilo] api routes -> ${routes.length} 条`);
