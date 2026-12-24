import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { planMigration, writeMigration } from '../../scripts/migrate-docs-config.mjs';

const writePackage = async (root, rel, pkg) => {
  const dir = join(root, rel);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'package.json'), JSON.stringify(pkg));
  return dir;
};

test('migration plans component and library configs without touching existing configs', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'uilo-press-migrate-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writePackage(root, 'packages/kit/packages/basic/button', {
    name: '@uilo/kit-button',
    uilo: { name: 'UButton', since: '0.1.0', examplesOrder: ['BasicDemo'] },
  });
  await writePackage(root, 'packages/cli/packages/config', { name: '@uilo/config' });
  await mkdir(join(root, 'packages/cli/packages/config/content'), { recursive: true });
  await writeFile(
    join(root, 'packages/cli/packages/config/content/zh-CN.md'),
    '# 配置\n\n工具。\n',
  );
  await writeFile(
    join(root, 'packages/cli/packages/config/content/en-US.md'),
    '# Config\n\nTool.\n',
  );
  await writePackage(root, 'packages/cli/packages/create', { name: '@uilo/cli-create' });
  await writeFile(
    join(root, 'packages/cli/packages/create/uilo.config.ts'),
    'export default {};\n',
  );

  const plans = await planMigration(root);

  assert.equal(plans.length, 2);
  const button = plans.find((plan) => plan.dir.endsWith('basic/button'));
  assert.match(button.content, /kind: 'component'/);
  assert.match(button.content, /siteId: 'kit'/);
  assert.match(button.content, /sitePath: 'components\/button'/);
  assert.match(button.content, /examplesOrder: \["BasicDemo"\]/);

  const config = plans.find((plan) => plan.dir.endsWith('cli/packages/config'));
  assert.match(config.content, /kind: 'library'/);
  assert.match(config.content, /siteId: 'cli'/);
  assert.match(config.content, /sitePath: 'packages\/config'/);

  await writeMigration(plans, { write: true });
  assert.match(
    await readFile(join(root, 'packages/kit/packages/basic/button/uilo.config.ts'), 'utf8'),
    /defineUiloConfig/,
  );
});

test('migration dry-run does not write files', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'uilo-press-migrate-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writePackage(root, 'packages/kit/packages/basic/button', {
    name: '@uilo/kit-button',
    uilo: { name: 'UButton' },
  });

  const plans = await planMigration(root);
  await writeMigration(plans, { write: false });

  await assert.rejects(
    readFile(join(root, 'packages/kit/packages/basic/button/uilo.config.ts')),
    /ENOENT/,
  );
});
