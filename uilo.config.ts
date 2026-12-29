import { defineUiloConfig } from '@uilo/config/docs';
import { root } from '@uilo/config/rules';

export default defineUiloConfig({
  rules: { ...root, totalLimit: 24576, indexLimit: 80 },
  docs: {
    package: {
      kind: 'guide',
      name: 'Uilo Stack',
      slug: 'uilo-stack',
      siteId: 'root',
      sitePath: '/',
      category: { 'zh-CN': '方案', 'en-US': 'Stack' },
    },
  },
});
