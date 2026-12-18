import { defineDocsSiteConfig } from '@uilo/docs-theme/config';

export default defineDocsSiteConfig({
  siteId: 'root',
  title: 'Uilo',
  description: 'Uilo 文档站点矩阵',
  nav: {
    'en-US': [{ text: 'GitHub', link: 'https://github.com/UiloOrg' }],
    'zh-CN': [{ text: 'GitHub', link: 'https://github.com/UiloOrg' }],
  },
  themeConfig: {
    socialLinks: [{ icon: 'github', link: 'https://github.com/UiloOrg' }],
  },
});
