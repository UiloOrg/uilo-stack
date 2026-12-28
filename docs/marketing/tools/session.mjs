// 通用登录态管理：会话级 Cookie 登录后保存为 storageState，下次在新窗口注入复用。
//   node docs/marketing/tools/session.mjs show <site>     # 列出已保存 Cookie 名称（不含值）
import { chromium } from 'playwright';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const DIR = join(homedir(), '.uilo', 'sessions');
const file = (site) => join(DIR, `${site}.json`);
export const saveState = (ctx, site) => {
  mkdirSync(DIR, { recursive: true });
  return ctx.storageState().then((s) => {
    writeFileSync(file(site), JSON.stringify(s), { mode: 0o600 });
    return s;
  });
};
export const loadCookies = (site) => {
  const f = file(site);
  if (!existsSync(f)) return [];
  try {
    return JSON.parse(readFileSync(f, 'utf8')).cookies || [];
  } catch {
    return [];
  }
};
// 打开独立 headless 窗口（非持久）并注入已保存的全部 Cookie（含会话级）
export const openWithSession = async (
  site,
  { headless = true, viewport = { width: 1440, height: 900 } } = {},
) => {
  const browser = await chromium.launch({ channel: 'chrome', headless, args: ['--no-first-run'] });
  const ctx = await browser.newContext({ viewport, locale: 'zh-CN' });
  const cookies = loadCookies(site);
  if (cookies.length) await ctx.addCookies(cookies);
  return { browser, ctx, cookieCount: cookies.length };
};
const main = async () => {
  const [cmd, site] = process.argv.slice(2);
  if (cmd === 'show') {
    const cs = loadCookies(site);
    console.log(
      site,
      'cookies:',
      cs.length,
      cs
        .filter((c) => /session|sid|uid|token|auth/i.test(c.name))
        .map((c) => c.name)
        .join(','),
    );
  }
};
if (process.argv[1] && process.argv[1].endsWith('session.mjs')) await main();
