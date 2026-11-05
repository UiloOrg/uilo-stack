import { describe, expect, it } from 'vitest';

import { shotCss } from '../src/playwright';

describe('shotCss', () => {
  it('包含统一焦点/前后对比色与高亮样式', () => {
    const css = shotCss();
    expect(css).toContain('#4f7cff');
    expect(css).toContain('#f43f5e');
    expect(css).toContain('#22c55e');
    expect(css).toContain('outline-offset: 3px');
    expect(css).toContain('uilo-shot-focus');
  });
});
