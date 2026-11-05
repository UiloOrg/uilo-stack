import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { withTempDir } from '../src/temp';

describe('withTempDir', () => {
  it('创建独立目录并在结束后清理', async () => {
    let captured = '';
    await withTempDir(async (dir) => {
      captured = dir;
      await writeFile(join(dir, 'fixture.txt'), 'hello', 'utf8');
      expect(await readFile(join(dir, 'fixture.txt'), 'utf8')).toBe('hello');
    });
    await expect(readFile(join(captured, 'fixture.txt'), 'utf8')).rejects.toThrow();
  });

  it('任务抛出时仍然清理', async () => {
    let captured = '';
    await expect(
      withTempDir(async (dir) => {
        captured = dir;
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    await expect(readFile(join(captured, 'x'), 'utf8')).rejects.toThrow();
  });
});
