import { defineUiloConfig } from '@uilo/config/docs';
import { root } from '@uilo/config/rules';

export default defineUiloConfig({
  rules: root,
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
