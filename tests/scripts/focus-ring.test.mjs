import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { checkFocusRingSource } from '../../scripts/check-focus-ring.mjs';

const check = (source) => checkFocusRingSource(source, 'fixture.css');

describe('焦点环校验', () => {
  it('接受统一的焦点环 token', () => {
    const source = `
      .a:focus-visible {
        outline: var(--uilo-focus-ring-width) solid var(--uilo-color-focus-ring);
        outline-offset: var(--uilo-focus-ring-offset);
      }
      .b:focus-visible {
        outline-offset: calc(-1 * var(--uilo-focus-ring-offset));
      }
      .c:focus-within {
        outline: var(--uilo-focus-ring-width) solid var(--uilo-color-focus-ring);
        outline-offset: var(--uilo-pixel-offset);
      }
    `;
    assert.deepEqual(check(source), []);
  });

  it('接受深色媒体层的焦点环颜色', () => {
    const source = `
      .a:focus-visible {
        outline: var(--uilo-focus-ring-width) solid var(--uilo-color-media-fg);
      }
    `;
    assert.deepEqual(check(source), []);
  });

  it('拒绝非焦点环颜色', () => {
    const problems = check(`
      .a:focus-visible {
        outline: var(--uilo-focus-ring-width) solid var(--uilo-color-action-primary);
      }
    `);
    assert.equal(problems.length, 1);
  });

  it('允许用中性边框或背景状态替代 outline', () => {
    assert.deepEqual(check('.a:focus-visible { outline: none; }'), []);
    assert.deepEqual(check('.a:focus-visible { outline: 0; }'), []);
    assert.deepEqual(
      check(
        '.a:focus-visible { outline: var(--uilo-focus-ring-width) solid var(--uilo-color-border-strong); }',
      ),
      [],
    );
  });

  it('拒绝硬编码颜色', () => {
    assert.equal(check('.a:focus-visible { outline: 2px solid #4f7cff; }').length, 1);
  });

  it('拒绝非法 offset', () => {
    assert.equal(check('.a:focus-visible { outline-offset: var(--uilo-space-2); }').length, 1);
  });

  it('忽略不含 outline 的组合选择器', () => {
    assert.deepEqual(
      check('.a:hover, .a:focus-visible { color: var(--uilo-color-text-primary); }'),
      [],
    );
  });
});
