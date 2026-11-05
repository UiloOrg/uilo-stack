import { describe, expect, it } from 'vitest';

import { maskEmail, redact } from '../src/redact';

describe('maskEmail', () => {
  it('保留前两位与域名', () => {
    expect(maskEmail('alice@example.com')).toBe('al***@example.com');
  });

  it('非邮箱原样返回', () => {
    expect(maskEmail('alice')).toBe('alice');
  });
});

describe('redact', () => {
  it('脱敏敏感键并掩码邮箱', () => {
    const result = redact({
      email: 'alice@example.com',
      password: 'secret',
      nested: { token: 'abc', name: 'bob@example.com' },
    });
    expect(result.password).toBe('[redacted]');
    expect(result.nested.token).toBe('[redacted]');
    expect(result.email).toBe('al***@example.com');
    expect(result.nested.name).toBe('bo*@example.com');
  });

  it('保留非普通对象并处理循环引用', () => {
    const input: Record<string, unknown> = { at: new Date(0) };
    input.self = input;
    const result = redact(input);
    expect(result.at).toBeInstanceOf(Date);
    expect(result.self).toBe('[circular]');
  });
});
