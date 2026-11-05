import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';

const IGNORED = new Set(['.git', 'node_modules', '.turbo', 'coverage', '.DS_Store']);

async function hashFile(file) {
  const hash = createHash('sha256');
  await pipeline(createReadStream(file), hash);
  return hash.digest('hex');
}

async function collect(root, dir, ignore, out) {
  const items = await readdir(dir, { withFileTypes: true });
  for (const item of items) {
    if (ignore.has(item.name)) continue;
    const full = join(dir, item.name);
    if (item.isDirectory()) {
      await collect(root, full, ignore, out);
      continue;
    }
    if (!item.isFile()) continue;
    const rel = relative(root, full).split(sep).join('/');
    const info = await stat(full);
    out[rel] = { size: info.size, sha256: await hashFile(full) };
  }
}

function sorted(entries) {
  const result = {};
  for (const key of Object.keys(entries).sort()) result[key] = entries[key];
  return result;
}

export async function buildManifest(root, options = {}) {
  const ignore = new Set([...IGNORED, ...(options.ignore ?? [])]);
  const entries = {};
  await collect(root, root, ignore, entries);
  return {
    version: options.version ?? 'unknown',
    generatedAt: new Date().toISOString(),
    files: sorted(entries),
  };
}
