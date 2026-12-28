import { mergeDocsNav, readDocsNav } from '@uilo/config/docs-site';
import { defineDocsSiteConfig } from '@uilo/docs-theme/config';

const base = process.env.UILO_SITE_BASE;

export default defineDocsSiteConfig({
  ...(base ? { base } : {}),
  siteId: 'root',
  title: 'Uilo',
  description: 'Uilo 文档站点矩阵',
  editLink: false,
  nav: mergeDocsNav(
    {
      'en-US': [{ text: 'GitHub', link: 'https://github.com/UiloOrg' }],
      'zh-CN': [{ text: 'GitHub', link: 'https://github.com/UiloOrg' }],
    },
    readDocsNav(new URL('./nav.json', import.meta.url)),
  ),
  themeConfig: {
    socialLinks: [{ icon: 'github', link: 'https://github.com/UiloOrg' }],
  },
});
