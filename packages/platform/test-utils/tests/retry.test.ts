import { describe, expect, it } from 'vitest';

import { retry } from '../src/retry';

describe('retry', () => {
  it('失败后按次数重试并返回成功结果', async () => {
    let calls = 0;
    const result = await retry(
      async () => {
        calls += 1;
        if (calls < 3) throw new Error('temporary');
        return 'ok';
      },
      { attempts: 3, delayMs: 1 },
    );
    expect(result).toBe('ok');
    expect(calls).toBe(3);
  });

  it('shouldRetry=false 时立即失败', async () => {
    let calls = 0;
    await expect(
      retry(
        async () => {
          calls += 1;
          throw new Error('fatal');
        },
        { attempts: 5, delayMs: 1, shouldRetry: () => false },
      ),
    ).rejects.toThrow('fatal');
    expect(calls).toBe(1);
  });

  it('已中止时不再执行', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(retry(async () => 'ok', { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});
