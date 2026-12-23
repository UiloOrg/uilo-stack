import { mergeDocsNav, readDocsNav } from '@uilo/config/docs-site';
import { defineDocsSiteConfig } from '@uilo/docs-theme/config';

export default defineDocsSiteConfig({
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
