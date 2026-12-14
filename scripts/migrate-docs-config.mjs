#!/usr/bin/env node
import { access, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const COMPONENT_CATEGORIES = new Set([
  'basic',
  'form',
  'feedback',
  'layout',
  'navigation',
  'overlay',
  'data',
]);
const CATEGORY_LABELS = {
  basic: { 'zh-CN': '基础', 'en-US': 'Basic' },
  form: { 'zh-CN': '表单', 'en-US': 'Form' },
  feedback: { 'zh-CN': '反馈', 'en-US': 'Feedback' },
  layout: { 'zh-CN': '布局', 'en-US': 'Layout' },
  navigation: { 'zh-CN': '导航', 'en-US': 'Navigation' },
  overlay: { 'zh-CN': '浮层', 'en-US': 'Overlay' },
  data: { 'zh-CN': '数据', 'en-US': 'Data' },
  commons: { 'zh-CN': '通用', 'en-US': 'Commons' },
  functions: { 'zh-CN': '函数', 'en-US': 'Functions' },
  hooks: { 'zh-CN': '组合式函数', 'en-US': 'Hooks' },
  cli: { 'zh-CN': '命令行', 'en-US': 'CLI' },
  tools: { 'zh-CN': '工具', 'en-US': 'Tools' },
  runtime: { 'zh-CN': '桌面运行时', 'en-US': 'Runtime' },
  platform: { 'zh-CN': '平台能力', 'en-US': 'Platform' },
};
const CONFIG_FILES = ['uilo.config.ts', 'uilo.config.mjs', 'uilo.config.js', 'uilo.config.json'];

const exists = (file) =>
  access(file)
    .then(() => true)
    .catch(() => false);

const readOption = (name) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : '';
};

const pascal = (value) => value.replace(/(^|[-_])([a-z0-9])/g, (_, __, char) => char.toUpperCase());

const componentSlug = (name) =>
  name
    .replace(/^U/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase();

const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));

const kindOf = (pkg, category, siteId) => {
  if (pkg.uilo?.kind) return pkg.uilo.kind;
  if (siteId === 'cli') return pkg.bin ? 'cli' : 'library';
  if (siteId === 'runtime') return 'guide';
  return COMPONENT_CATEGORIES.has(category) ? 'component' : 'library';
};

const configBody = ({
  kind,
  name,
  slug,
  siteId,
  sitePath,
  category,
  since,
  examplesOrder,
  flushExamples,
  readmeBanner,
}) => {
  const lines = [
    "import { defineUiloConfig } from '@uilo/config/docs';",
    '',
    'export default defineUiloConfig({',
    '  docs: {',
    '    package: {',
    `      kind: '${kind}',`,
    `      name: '${name}',`,
    `      slug: '${slug}',`,
    `      siteId: '${siteId}',`,
    `      sitePath: '${sitePath}',`,
  ];
  if (category && CATEGORY_LABELS[category]) {
    lines.push(`      category: ${JSON.stringify(CATEGORY_LABELS[category])},`);
  }
  if (since) lines.push(`      since: '${since}',`);
  if (examplesOrder?.length) {
    lines.push(`      examplesOrder: ${JSON.stringify(examplesOrder)},`);
  }
  if (flushExamples) lines.push('      flushExamples: true,');
  if (readmeBanner) lines.push(`      readmeBanner: ${JSON.stringify(readmeBanner)},`);
  lines.push('    },', '  },', '});', '');
  return lines.join('\n');
};

export const planMigration = async (root, { domain: domainFilter } = {}) => {
  const plans = [];
  const domains = [
    { dir: 'packages/kit/packages', siteId: 'kit', prefix: 'components' },
    { dir: 'packages/cli/packages', siteId: 'cli', prefix: 'packages' },
    { dir: 'packages/runtime', siteId: 'runtime', prefix: 'guide' },
    { dir: 'packages/platform', siteId: 'platform', prefix: 'packages' },
  ].filter((domain) => !domainFilter || domain.siteId === domainFilter);

  const addPackage = async (dir, categoryName, domain) => {
    const pkgFile = join(dir, 'package.json');
    if (!(await exists(pkgFile))) return;
    if ((await Promise.all(CONFIG_FILES.map((file) => exists(join(dir, file))))).some(Boolean)) {
      return;
    }
    const pkg = await readJson(pkgFile);
    const kind = kindOf(pkg, categoryName, domain.siteId);
    if (kind !== 'component' && kind !== 'cli') {
      const zh = await exists(join(dir, 'content', 'zh-CN.md'));
      const en = await exists(join(dir, 'content', 'en-US.md'));
      if (!zh || !en) return;
    }
    const name =
      kind === 'component'
        ? (pkg.uilo?.name ?? `U${pascal(String(pkg.name).replace(/^@uilo\//, ''))}`)
        : (pkg.uilo?.name ?? pkg.name);
    const slug =
      pkg.uilo?.slug ??
      (kind === 'component' ? componentSlug(name) : String(pkg.name).replace(/^@uilo\//, ''));
    const label =
      domain.siteId === 'cli'
        ? kind === 'cli'
          ? 'cli'
          : 'tools'
        : domain.siteId === 'kit'
          ? categoryName
          : domain.siteId;
    const sitePath =
      domain.siteId === 'cli' && kind === 'cli' ? `cli/${slug}` : `${domain.prefix}/${slug}`;

    plans.push({
      dir,
      file: join(dir, 'uilo.config.ts'),
      content: configBody({
        kind,
        name,
        slug,
        siteId: domain.siteId,
        sitePath,
        category: label,
        since: pkg.uilo?.since,
        examplesOrder: pkg.uilo?.examplesOrder,
        flushExamples: pkg.uilo?.flushExamples,
        readmeBanner: pkg.uilo?.readmeBanner,
      }),
    });
  };

  for (const domain of domains) {
    const base = resolve(root, domain.dir);
    const children = await readdir(base, { withFileTypes: true }).catch(() => []);
    for (const child of children.filter((item) => item.isDirectory())) {
      const childDir = join(base, child.name);
      if (await exists(join(childDir, 'package.json'))) {
        await addPackage(childDir, child.name, domain);
        continue;
      }
      const packages = await readdir(childDir, { withFileTypes: true }).catch(() => []);
      for (const item of packages.filter((entry) => entry.isDirectory())) {
        await addPackage(join(childDir, item.name), child.name, domain);
      }
    }
  }
  return plans;
};

export const writeMigration = async (plans, { write = false } = {}) => {
  const written = [];
  for (const plan of plans) {
    if (write) {
      await writeFile(plan.file, plan.content);
      written.push(plan.file);
    }
  }
  return written;
};

const listPackageDirs = async (childDir, category) => {
  if (await exists(join(childDir, 'package.json'))) return [{ dir: childDir, category }];
  const entries = await readdir(childDir, { withFileTypes: true }).catch(() => []);
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({ dir: join(childDir, entry.name), category }));
};

const pruneCandidate = async (item, siteId) => {
  const config = join(item.dir, 'uilo.config.ts');
  if (!(await exists(config))) return null;
  const pkg = await readJson(join(item.dir, 'package.json'));
  const kind = kindOf(pkg, item.category, siteId);
  if (kind === 'component' || kind === 'cli') return null;
  const zh = await exists(join(item.dir, 'content', 'zh-CN.md'));
  const en = await exists(join(item.dir, 'content', 'en-US.md'));
  if (zh && en) return null;
  await rm(config);
  return config;
};

export const pruneConfigs = async (root, { domain: domainFilter } = {}) => {
  const removed = [];
  const domains = [
    { dir: 'packages/kit/packages', siteId: 'kit' },
    { dir: 'packages/cli/packages', siteId: 'cli' },
    { dir: 'packages/runtime', siteId: 'runtime' },
    { dir: 'packages/platform', siteId: 'platform' },
  ].filter((domain) => !domainFilter || domain.siteId === domainFilter);

  for (const domain of domains) {
    const base = resolve(root, domain.dir);
    const children = await readdir(base, { withFileTypes: true }).catch(() => []);
    for (const child of children.filter((item) => item.isDirectory())) {
      const dirs = await listPackageDirs(join(base, child.name), child.name);
      for (const item of dirs) {
        const removedPath = await pruneCandidate(item, domain.siteId);
        if (removedPath) removed.push(removedPath);
      }
    }
  }
  return removed;
};

const isEntry = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) {
  const root = resolve(readOption('--root') || process.cwd());
  const write = process.argv.includes('--write');
  const domain = readOption('--domain') || undefined;
  if (process.argv.includes('--prune')) {
    const removed = await pruneConfigs(root, { domain });
    for (const file of removed) console.log(`[docs:migrate] 删除 ${file}`);
    console.log(`[docs:migrate] 已删除 ${removed.length} 个无文档源的配置`);
    process.exit(0);
  }
  const plans = await planMigration(root, { domain });
  for (const plan of plans) {
    console.log(`[docs:migrate] ${write ? '写入' : '待写入'} ${plan.file}`);
  }
  await writeMigration(plans, { write });
  console.log(`[docs:migrate] ${write ? '已写入' : 'dry-run'} ${plans.length} 个配置`);
}
