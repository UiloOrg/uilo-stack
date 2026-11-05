import { stat } from 'node:fs/promises';

import type { Page, TestInfo } from '@playwright/test';

export type ShotKind = 'focus' | 'before' | 'after';

const SHOT_CLASS: Record<ShotKind, string> = {
  focus: 'uilo-shot-focus',
  before: 'uilo-shot-before',
  after: 'uilo-shot-after',
};

const SHOT_STYLE_ID = 'uilo-shot-style';

export interface CaptureStepOptions {
  selector?: string;
  kind?: ShotKind;
  fullPage?: boolean;
  timeoutMs?: number;
}

export function shotCss(): string {
  return `
.uilo-shot-focus,
.uilo-shot-before,
.uilo-shot-after {
  outline: 2px solid #4f7cff !important;
  outline-offset: 3px !important;
  box-shadow: 0 0 0 6px rgb(79 124 255 / 24%) !important;
  border-radius: 6px;
  position: relative;
  z-index: 1;
}
.uilo-shot-before {
  outline-color: #f43f5e !important;
  box-shadow: 0 0 0 6px rgb(244 63 94 / 22%) !important;
}
.uilo-shot-after {
  outline-color: #22c55e !important;
  box-shadow: 0 0 0 6px rgb(34 197 94 / 22%) !important;
}
`;
}

async function ensureShotStyle(page: Page): Promise<void> {
  await page.evaluate(
    ({ id, css }) => {
      if (document.getElementById(id)) return;
      const style = document.createElement('style');
      style.id = id;
      style.textContent = css;
      document.head.append(style);
    },
    { id: SHOT_STYLE_ID, css: shotCss() },
  );
}

export async function highlight(
  page: Page,
  selector: string,
  kind: ShotKind = 'focus',
  timeoutMs = 10_000,
): Promise<void> {
  const target = page.locator(selector).first();
  await target.waitFor({ state: 'visible', timeout: timeoutMs });
  await ensureShotStyle(page);
  await target.evaluate((element, className) => element.classList.add(className), SHOT_CLASS[kind]);
}

export async function clearHighlights(page: Page): Promise<void> {
  await page.evaluate((classes) => {
    for (const className of classes) {
      for (const element of document.querySelectorAll(`.${className}`)) {
        element.classList.remove(className);
      }
    }
  }, Object.values(SHOT_CLASS));
}

export async function captureStep(
  page: Page,
  testInfo: TestInfo,
  name: string,
  options: CaptureStepOptions = {},
): Promise<string> {
  if (options.selector) {
    await highlight(page, options.selector, options.kind ?? 'focus', options.timeoutMs ?? 10_000);
  }
  try {
    const path = testInfo.outputPath(`${name}.png`);
    await page.screenshot({ path, fullPage: options.fullPage ?? false });
    const info = await stat(path);
    if (info.size === 0) throw new Error(`截图为空：${path}`);
    await testInfo.attach(name, { path, contentType: 'image/png' });
    return path;
  } finally {
    await clearHighlights(page);
  }
}
