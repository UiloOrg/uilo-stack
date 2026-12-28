// PC 端推广浏览器助手：复用独立 Chrome profile（登录态保存于 ~/.uilo/marketing-chrome），不触碰用户日常浏览器。
// 用法：
//   node docs/marketing/tools/pc.mjs open <url> [screenshot]
//   node docs/marketing/tools/pc.mjs text <url>
import { chromium } from 'playwright';
import { homedir } from 'node:os';
import { join } from 'node:path';

const PROFILE = join(homedir(), '.uilo', 'marketing-chrome');

export const launch = () =>
  chromium.launchPersistentContext(PROFILE, {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 900 },
    locale: 'zh-CN',
    args: ['--no-first-run', '--no-default-browser-check'],
  });

const main = async () => {
  const [cmd, url, shot] = process.argv.slice(2);
  const ctx = await launch();
  const page = ctx.pages()[0] || (await ctx.newPage());
  const target = url || 'https://creator.douyin.com/creator-micro/home';
  await page
    .goto(target, { waitUntil: 'domcontentloaded', timeout: 45000 })
    .catch((e) => console.log('goto:', e.message));
  await page.waitForTimeout(6000);
  console.log('title:', await page.title());
  console.log('url:', page.url());
  if (cmd === 'text')
    console.log(
      (
        await page
          .locator('body')
          .innerText()
          .catch(() => '')
      ).slice(0, 2000),
    );
  if (shot) await page.screenshot({ path: shot });
  await ctx.close();
};

if (process.argv[1] && process.argv[1].endsWith('pc.mjs')) await main();
