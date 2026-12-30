import { composeConfig, ops, map } from '@uilo/config';
import { defineUiloConfig } from '@uilo/config/docs';
import { defaultRules, root } from '@uilo/config/rules';

export default defineUiloConfig({
  rules: composeConfig(defaultRules, {
    ...root,
    totalLimit: 24576,
    indexLimit: 80,
    sources: ops(
      map((source) => (source.name === '公共规则' ? { ...source, optional: false } : source)),
    ),
  }),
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
