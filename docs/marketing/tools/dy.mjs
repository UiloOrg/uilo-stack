// 抖音创作者中心（PC）助手：复用已保存会话状态（~/.uilo/marketing-state.json）或指定页面操作。
// 用法：node docs/marketing/tools/dy.mjs text [url] [screenshot]
import { chromium } from 'playwright';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const openCtx = async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-first-run'],
  });
  const ctx = await browser.newContext({
    storageState: join(homedir(), '.uilo', 'marketing-state.json'),
    viewport: { width: 1440, height: 900 },
    locale: 'zh-CN',
  });
  const page = await ctx.newPage();
  return { browser, ctx, page };
};

const main = async () => {
  const [cmd, url, shot] = process.argv.slice(2);
  const target = url || 'https://creator.douyin.com/creator-micro/content/manage';
  const { browser, page } = await openCtx();
  await page
    .goto(target, { waitUntil: 'domcontentloaded', timeout: 45000 })
    .catch((e) => console.log('goto:', e.message));
  await page.waitForTimeout(6000);
  console.log('title:', await page.title());
  console.log('url:', page.url());
  console.log(
    (
      await page
        .locator('body')
        .innerText()
        .catch(() => '')
    ).slice(0, 2500),
  );
  if (shot) await page.screenshot({ path: shot });
  await browser.close();
};

if (process.argv[1] && process.argv[1].endsWith('dy.mjs')) await main();
