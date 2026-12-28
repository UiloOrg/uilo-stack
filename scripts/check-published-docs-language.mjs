#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  findSourceLocaleResidue,
  formatSourceLocaleResidue,
} from '../packages/cli/packages/press/src/language.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const TARGET_LOCALE = 'en-US';
const SOURCE_LOCALE = 'zh-CN';
const DEFAULT_REGISTRY = process.env.UILO_NPM_REGISTRY || 'https://registry.npmjs.org';
const SEARCH_ROOTS = [
  'packages/cli',
  'packages/kit',
  'packages/platform',
  'packages/runtime',
  'packages/hub',
];
const SKIP_DIRS = new Set([
  '.git',
  '.turbo',
  'artifacts',
  'coverage',
  'dist',
  'docs',
  'infra',
  'node_modules',
  'out',
  'target',
  'tests',
]);

/** 检查一份已发布包的 description 与 README 是否残留源语言文案。 */
export const auditPublishedPackage = ({ name, version, description = '', readme = '' }) => {
  const issues = [];
  const descHits = findSourceLocaleResidue(description, {
    locale: TARGET_LOCALE,
    sourceLocale: SOURCE_LOCALE,
  });
  if (descHits.length) {
    issues.push({
      package: name,
      version,
      field: 'description',
      residue: formatSourceLocaleResidue(descHits),
    });
  }
  if (!readme) {
    issues.push({ package: name, version, field: 'README.md', residue: 'missing README.md' });
    return issues;
  }
  const readmeHits = findSourceLocaleResidue(readme, {
    locale: TARGET_LOCALE,
    sourceLocale: SOURCE_LOCALE,
    skipLanguageSwitch: true,
  });
  if (readmeHits.length) {
    issues.push({
      package: name,
      version,
      field: 'README.md',
      residue: formatSourceLocaleResidue(readmeHits),
    });
  }
  return issues;
};

const walkPackages = (root) => {
  const packages = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name));
        continue;
      }
      if (entry.name !== 'package.json') continue;
      const file = join(dir, 'package.json');
      let pkg;
      try {
        pkg = JSON.parse(readFileSync(file, 'utf8'));
      } catch {
        continue;
      }
      if (
        typeof pkg.name === 'string' &&
        pkg.name.startsWith('@uilo/') &&
        pkg.publishConfig?.access === 'public' &&
        !pkg.private
      ) {
        packages.push({ name: pkg.name, dir: dir.slice(root.length + 1) || '.' });
      }
    }
  };
  for (const sub of SEARCH_ROOTS) {
    try {
      walk(join(root, sub));
    } catch {
      // 可选目录不存在时跳过
    }
  }
  const unique = new Map();
  for (const item of packages) unique.set(item.name, item);
  return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name));
};

export const collectPublicPackages = (root = ROOT) => walkPackages(root);

const fetchWithRetry = async (url, options = {}, attempts = 3) => {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(url, { ...options, signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
};

const readTarEntry = (tarballPath, entry) => {
  try {
    return execFileSync('tar', ['-xOf', tarballPath, entry], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 30_000,
    });
  } catch {
    return '';
  }
};

const auditOne = async ({ name }, registry) => {
  const encoded = encodeURIComponent(name);
  const packumentResponse = await fetchWithRetry(`${registry}/${encoded}`);
  const packument = await packumentResponse.json();
  const version = packument['dist-tags']?.latest;
  if (!version) {
    return [
      { package: name, version: 'unknown', field: 'registry', residue: 'missing latest tag' },
    ];
  }
  const manifest = packument.versions?.[version];
  if (!manifest?.dist?.tarball) {
    return [{ package: name, version, field: 'registry', residue: 'missing tarball metadata' }];
  }
  const tarballResponse = await fetchWithRetry(manifest.dist.tarball);
  const buffer = Buffer.from(await tarballResponse.arrayBuffer());
  const dir = mkdtempSync(join(tmpdir(), 'uilo-published-audit-'));
  try {
    const tarballPath = join(dir, 'package.tgz');
    writeFileSync(tarballPath, buffer);
    const tarballPkg = JSON.parse(readTarEntry(tarballPath, 'package/package.json') || '{}');
    const readme = readTarEntry(tarballPath, 'package/README.md');
    return auditPublishedPackage({
      name,
      version,
      description: tarballPkg.description ?? manifest.description ?? '',
      readme,
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

export const auditPublishedDocsLanguage = async ({
  root = ROOT,
  registry = DEFAULT_REGISTRY,
  packages,
} = {}) => {
  const targets = packages ?? collectPublicPackages(root).map((item) => item.name);
  const issues = [];
  const queue = [...targets];
  const worker = async () => {
    while (queue.length) {
      const name = queue.shift();
      try {
        issues.push(...(await auditOne({ name }, registry)));
      } catch (error) {
        issues.push({
          package: name,
          version: 'unknown',
          field: 'registry',
          residue: error instanceof Error ? error.message : String(error),
        });
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  return { checked: targets.length, issues };
};

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  const onlyIndex = argv.indexOf('--only');
  const only = onlyIndex >= 0 ? argv[onlyIndex + 1]?.split(',').filter(Boolean) : undefined;
  const { checked, issues } = await auditPublishedDocsLanguage({
    packages: only,
  });
  if (argv.includes('--json')) {
    console.log(JSON.stringify({ checked, issues }, null, 2));
  } else if (issues.length) {
    console.error(`已发布文档语言残留（${issues.length} 项，检查 ${checked} 个公开包）：`);
    for (const issue of issues) {
      console.error(`- ${issue.package}@${issue.version} ${issue.field}：${issue.residue}`);
    }
  } else {
    console.log(`published docs language：检查通过（${checked} 个公开包）`);
  }
  if (issues.length) process.exit(1);
}
