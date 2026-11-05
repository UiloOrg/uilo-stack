const SECRET_KEY = /pass(word)?|secret|token|authorization|cookie|api[-_]?key/i;

export function maskEmail(value: string): string {
  const at = value.indexOf('@');
  if (at <= 0) return value;
  const name = value.slice(0, at);
  const domain = value.slice(at);
  const head = name.slice(0, 2);
  return `${head}${'*'.repeat(Math.max(1, name.length - head.length))}${domain}`;
}

function isPlainObject(value: object): boolean {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function walk(value: unknown, seen: WeakSet<object>): unknown {
  if (Array.isArray(value)) return value.map((item) => walk(item, seen));
  if (typeof value === 'string') return value.includes('@') ? maskEmail(value) : value;
  if (!value || typeof value !== 'object') return value;
  if (seen.has(value)) return '[circular]';
  if (!isPlainObject(value)) return value;

  seen.add(value);
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    result[key] = SECRET_KEY.test(key) ? '[redacted]' : walk(item, seen);
  }
  return result;
}

export function redact<T>(value: T): T {
  return walk(value, new WeakSet()) as T;
}
