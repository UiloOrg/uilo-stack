import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

const pad = (value) => String(value).padStart(2, '0');

/** 生成 UTC 时间戳，形如 20261118-104500。 */
export const timestamp = (date) => {
  const value = date ?? new Date();
  return (
    [value.getUTCFullYear(), pad(value.getUTCMonth() + 1), pad(value.getUTCDate())].join('') +
    '-' +
    [pad(value.getUTCHours()), pad(value.getUTCMinutes()), pad(value.getUTCSeconds())].join('')
  );
};

/**
 * 计算备份计划，纯函数便于测试。
 * @param {{ outDir: string, version: string, now?: Date }} options
 */
export const planBackup = ({ outDir, version, now }) => {
  const stamp = timestamp(now);
  const file = join(outDir, `uilo-hub-${version}-${stamp}.dump`);
  return {
    file,
    manifest: `${file}.json`,
    args: ['--format=custom', '--no-owner', '--file', file],
  };
};

/**
 * 选出超出保留数量的旧备份（按文件名时间倒序保留）。
 * @param {string[]} files
 * @param {number} keep
 */
export const selectExpired = (files, keep) => {
  const dumps = files
    .filter((file) => file.endsWith('.dump'))
    .sort()
    .reverse();
  return dumps.slice(Math.max(0, keep));
};

/**
 * 生成备份清单：大小与 sha256。
 * @param {string} file
 * @param {string} version
 */
export const buildManifest = async (file, version) => {
  const [buffer, info] = await Promise.all([readFile(file), stat(file)]);
  return {
    version,
    file,
    size: info.size,
    sha256: createHash('sha256').update(buffer).digest('hex'),
    createdAt: new Date().toISOString(),
  };
};
