import { describe, expect, it } from 'vitest';

import { waitFor } from '../src/wait-for';

describe('waitFor', () => {
  it('条件命中即返回，不做固定等待', async () => {
    let attempts = 0;
    const start = Date.now();
    const value = await waitFor(
      () => {
        attempts += 1;
        return attempts >= 3 ? 'ready' : undefined;
      },
      { timeoutMs: 1000, intervalMs: 5 },
    );
    expect(value).toBe('ready');
    expect(attempts).toBe(3);
    expect(Date.now() - start).toBeLessThan(500);
  });

  it('超时带描述抛出', async () => {
    await expect(
      waitFor(() => false, { timeoutMs: 30, intervalMs: 5, description: '等待服务就绪' }),
    ).rejects.toThrow('等待超时');
  });
});
