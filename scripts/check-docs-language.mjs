#!/usr/bin/env node
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  findSourceLocaleResidue,
  formatSourceLocaleResidue,
} from '../packages/cli/packages/press/src/language.mjs';

const DEFAULT_ROOT = resolve(import.meta.dirname, '..');
const TARGET_LOCALE = 'en-US';
const SOURCE_LOCALE = 'zh-CN';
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
const SOURCE_FILE = /\.(?:d\.[cm]?ts|[cm]?ts|tsx|[cm]?js|jsx|vue)$/;
const ENGLISH_TSDOC_TAGS = new Set([
  'en',
  'paramEn',
  'returnsEn',
  'defaultEn',
  'deprecatedEn',
  'exampleEn',
  'seeEn',
]);

const isSkippedDir = (name) => SKIP_DIRS.has(name) || /^zh-cn$/i.test(name);
const isTargetVue = (name) => name.endsWith('.en-US.vue');

const flattenStrings = (value, prefix = '', result = []) => {
  if (typeof value === 'string') {
    result.push([prefix, value]);
    return result;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => flattenStrings(item, `${prefix}[${index}]`, result));
    return result;
  }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      flattenStrings(item, prefix ? `${prefix}.${key}` : key, result);
    }
  }
  return result;
};

const englishTsdocSegments = (text) => {
  const segments = [];
  for (const block of String(text).matchAll(/\/\*\*([\s\S]*?)\*\//g)) {
    const raw = block[1];
    const tags = [...raw.matchAll(/(?<!`)@([A-Za-z][\w]*)\b/g)];
    tags.forEach((tag, index) => {
      if (!ENGLISH_TSDOC_TAGS.has(tag[1])) return;
      const start = tag.index + tag[0].length;
      const end = tags[index + 1]?.index ?? raw.length;
      let body = raw
        .slice(start, end)
        .replace(/^\s*\*\s?/gm, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (tag[1] === 'paramEn') body = body.replace(/^\S+\s*/, '');
      if (body) segments.push({ tag: `@${tag[1]}`, body });
    });
  }
  return segments;
};

export const scanDocsLanguage = (root = DEFAULT_ROOT) => {
  const issues = [];
  const counts = { packageJson: 0, readme: 0, content: 0, examples: 0, i18n: 0, tsdoc: 0 };
  const report = (file, label, text, options = {}) => {
    const hits = findSourceLocaleResidue(text, {
      locale: TARGET_LOCALE,
      sourceLocale: SOURCE_LOCALE,
      ...options,
    });
    if (!hits.length) return;
    issues.push({
      file: relative(root, file).split(sep).join('/'),
      label,
      residue: formatSourceLocaleResidue(hits),
    });
  };
  const inspectPackage = (file) => {
    counts.packageJson += 1;
    const pkg = JSON.parse(readFileSync(file, 'utf8'));
    if (typeof pkg.description === 'string') {
      report(file, 'description', pkg.description);
    }
  };
  const inspectReadme = (file) => {
    counts.readme += 1;
    report(file, 'README.md', readFileSync(file, 'utf8'), { skipLanguageSwitch: true });
  };
  const inspectContent = (file, dir) => {
    if (basename(dir) !== 'content') return;
    counts.content += 1;
    report(file, 'content/en-US.md', readFileSync(file, 'utf8'));
  };
  const inspectI18n = (file) => {
    counts.i18n += 1;
    let data;
    try {
      data = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      return;
    }
    for (const [key, value] of flattenStrings(data)) {
      const hits = findSourceLocaleResidue(value, {
        locale: TARGET_LOCALE,
        sourceLocale: SOURCE_LOCALE,
      });
      if (!hits.length) continue;
      issues.push({
        file: relative(root, file).split(sep).join('/'),
        label: `en-US.json:${key}`,
        residue: formatSourceLocaleResidue(hits),
      });
    }
  };
  const inspectTsdoc = (file) => {
    const text = readFileSync(file, 'utf8');
    for (const { tag, body } of englishTsdocSegments(text)) {
      counts.tsdoc += 1;
      const hits = findSourceLocaleResidue(body, {
        locale: TARGET_LOCALE,
        sourceLocale: SOURCE_LOCALE,
      });
      if (!hits.length) continue;
      issues.push({
        file: relative(root, file).split(sep).join('/'),
        label: `TSDoc ${tag}`,
        residue: formatSourceLocaleResidue(hits),
      });
    }
  };
  const inspectExample = (file, entryName) => {
    counts.examples += 1;
    report(file, entryName, readFileSync(file, 'utf8'));
  };
  const handlers = {
    'package.json': inspectPackage,
    'README.md': inspectReadme,
    'en-US.md': inspectContent,
  };
  const inspectEntry = (dir, entry) => {
    const file = join(dir, entry.name);
    if (isTargetVue(entry.name)) {
      inspectExample(file, entry.name);
      return;
    }
    if (entry.name === 'en-US.json' && basename(dir) === 'i18n') {
      inspectI18n(file);
      return;
    }
    if (SOURCE_FILE.test(entry.name)) {
      inspectTsdoc(file);
      return;
    }
    handlers[entry.name]?.(file, dir);
  };
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!isSkippedDir(entry.name)) walk(join(dir, entry.name));
        continue;
      }
      inspectEntry(dir, entry);
    }
  };
  walk(root);
  return { issues, counts };
};

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { issues, counts } = scanDocsLanguage();
  if (issues.length) {
    console.error(`英文文档语言残留检查失败（${issues.length} 项）：`);
    for (const issue of issues) {
      console.error(`- ${issue.file}（${issue.label}）：${issue.residue}`);
    }
    process.exit(1);
  }
  console.log(
    `docs language：检查通过（${counts.packageJson} 个包描述、${counts.readme} 个 README、${counts.content} 个英文内容源、${counts.examples} 个英文示例、${counts.i18n} 个英文语言包、${counts.tsdoc} 条英文 TSDoc）`,
  );
}
