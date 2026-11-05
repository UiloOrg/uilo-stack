import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface TempDirOptions {
  prefix?: string;
}

export async function createTempDir(options: TempDirOptions = {}): Promise<string> {
  return mkdtemp(join(tmpdir(), options.prefix ?? 'uilo-test-'));
}

export async function removeTempDir(dir: string): Promise<void> {
  await rm(dir, { recursive: true, force: true, maxRetries: 3 });
}

export async function withTempDir<T>(
  task: (dir: string) => Promise<T>,
  options: TempDirOptions = {},
): Promise<T> {
  const dir = await createTempDir(options);
  try {
    return await task(dir);
  } finally {
    await removeTempDir(dir);
  }
}
