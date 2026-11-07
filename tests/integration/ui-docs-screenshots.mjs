import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';

import { chromium } from '@playwright/test';

const root = new URL('../..', import.meta.url).pathname;
const site = join(root, 'packages', 'ui', 'docs', '.vitepress', 'dist');
const target = join(root, 'docs', 'screenshots', 'ui');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
};

const serve = async () => {
  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1');
    let file = join(site, url.pathname === '/' ? 'index.html' : url.pathname);
    try {
      const info = await stat(file);
      if (info.isDirectory()) file = join(file, 'index.html');
    } catch {
      file = join(site, '404.html');
    }
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  return { server, url: `http://127.0.0.1:${address.port}` };
};

const { server, url } = await serve();
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    locale: 'zh-CN',
  });
  const page = await context.newPage();
  const pages = [
    ['overview', '/components/'],
    ['button', '/components/button'],
    ['input', '/components/input'],
    ['form-field', '/components/form-field'],
    ['card', '/components/card'],
    ['table', '/components/table'],
    ['tabs', '/components/tabs'],
    ['pagination', '/components/pagination'],
    ['dialog', '/components/dialog'],
    ['drawer', '/components/drawer'],
    ['tooltip', '/components/tooltip'],
    ['en-overview', '/en/components/'],
    ['en-button', '/en/components/button'],
    ['en-input', '/en/components/input'],
    ['en-table', '/en/components/table'],
    ['en-tabs', '/en/components/tabs'],
    ['en-pagination', '/en/components/pagination'],
    ['en-dialog', '/en/components/dialog'],
    ['en-drawer', '/en/components/drawer'],
    ['en-tooltip', '/en/components/tooltip'],
  ];

  for (const [name, path] of pages) {
    await page.goto(`${url}${path}`, { waitUntil: 'networkidle' });
    if (name.startsWith('en-')) {
      const hasChinese = await page.evaluate(() => /[\u4e00-\u9fff]/.test(document.body.innerText));
      if (hasChinese) throw new Error(`${name} 英文页面仍含中文文案`);
    }
    await page.screenshot({ path: join(target, `${name}-desktop.png`), fullPage: true });
    const overflowDesktop = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    if (overflowDesktop > 1) throw new Error(`${name} 1440 视口横向溢出 ${overflowDesktop}px`);

    await page.setViewportSize({ width: 320, height: 800 });
    await page.reload({ waitUntil: 'networkidle' });
    const overflowNarrow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    if (overflowNarrow > 1) throw new Error(`${name} 320 视口横向溢出 ${overflowNarrow}px`);
    await page.screenshot({ path: join(target, `${name}-narrow.png`), fullPage: false });
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  console.log('================ UI 文档截图 ================');
  console.log('结论：通过');
  console.log(`截图：${target}（${pages.map(([name]) => name).join('/')}）`);
  console.log('=============================================');
} finally {
  await browser.close();
  server.close();
}
