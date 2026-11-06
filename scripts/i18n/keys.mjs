import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

export const SOURCE_LOCALE = 'zh-CN';

export async function findLocaleDirs(root) {
  const dirs = [];
  async function walk(dir) {
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      const full = join(dir, entry.name);
      if (!entry.isDirectory()) continue;
      if (entry.name === 'locales' && basename(dir) === 'src') {
        const files = await readdir(full).catch(() => []);
        if (files.some((file) => file.endsWith('.json'))) dirs.push(full);
      } else {
        await walk(full);
      }
    }
  }
  await walk(root);
  return dirs.sort();
}

export function flatten(value, prefix = '', out = new Map()) {
  for (const [key, item] of Object.entries(value ?? {})) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (item && typeof item === 'object' && !Array.isArray(item)) flatten(item, path, out);
    else out.set(path, item);
  }
  return out;
}

export async function readLocales(dir) {
  const files = (await readdir(dir)).filter((file) => file.endsWith('.json')).sort();
  const locales = new Map();
  for (const file of files) {
    const locale = file.slice(0, -'.json'.length);
    const data = JSON.parse(await readFile(join(dir, file), 'utf8'));
    locales.set(locale, flatten(data));
  }
  return locales;
}

function compareKeys(source, target) {
  const missing = [];
  const extra = [];
  for (const key of source.keys()) if (!target.has(key)) missing.push(key);
  for (const key of target.keys()) if (!source.has(key)) extra.push(key);
  return { missing, extra };
}

function emptyKeys(entries) {
  const empty = [];
  for (const [key, value] of entries) {
    if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) {
      empty.push(key);
    }
  }
  return empty;
}

export async function checkDir(dir) {
  const locales = await readLocales(dir);
  const source = locales.get(SOURCE_LOCALE);
  if (!source) {
    return { dir, locales: [...locales.keys()], errors: [`缺少源语言 ${SOURCE_LOCALE}.json`] };
  }
  const errors = [];
  for (const [locale, entries] of locales) {
    for (const key of emptyKeys(entries)) errors.push(`${locale}: 空值 ${key}`);
    if (locale === SOURCE_LOCALE) continue;
    const { missing, extra } = compareKeys(source, entries);
    for (const key of missing) errors.push(`${locale}: 缺少 ${key}`);
    for (const key of extra) errors.push(`${locale}: 多余 ${key}`);
  }
  return { dir, locales: [...locales.keys()], errors };
}
