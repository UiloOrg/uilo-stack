import { defineUiloConfig } from '@uilo/config/docs';

export default defineUiloConfig({
  docs: {
    package: {
      kind: 'guide',
      name: 'Uilo Stack',
      slug: 'uilo-stack',
      siteId: 'root',
      sitePath: '/',
      category: { 'zh-CN': '方案', 'en-US': 'Stack' },
      since: '0.1.0',
    },
  },
});
