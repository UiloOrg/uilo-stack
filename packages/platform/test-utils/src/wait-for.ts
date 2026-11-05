import { abortError, delay } from './async';

export interface WaitForOptions {
  timeoutMs?: number;
  intervalMs?: number;
  signal?: AbortSignal;
  description?: string;
}

function isReady<T>(value: T): boolean {
  return value !== undefined && value !== null && value !== false;
}

function timeoutError(timeoutMs: number, description?: string, cause?: unknown): Error {
  const detail = description ? `：${description}` : '';
  return new Error(`等待超时（${timeoutMs}ms）${detail}`, { cause });
}

export async function waitFor<T>(
  probe: () => T | Promise<T>,
  options: WaitForOptions = {},
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 5000;
  const intervalMs = options.intervalMs ?? 50;
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown;

  for (;;) {
    if (options.signal?.aborted) throw abortError();
    try {
      const value = await probe();
      if (isReady(value)) return value;
    } catch (error) {
      lastError = error;
    }

    if (Date.now() >= deadline) throw timeoutError(timeoutMs, options.description, lastError);
    await delay(Math.min(intervalMs, Math.max(1, deadline - Date.now())), options.signal);
  }
}
