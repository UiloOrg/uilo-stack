import { append, composeConfig, ops, map } from '@uilo/config';
import { defineUiloConfig } from '@uilo/config/docs';
import { defaultRules, root } from '@uilo/config/rules';

export default defineUiloConfig({
  rules: composeConfig(defaultRules, {
    ...root,
    totalLimit: 49152,
    indexLimit: 80,
    sources: ops(
      map((source) => (source.name === '公共规则' ? { ...source, optional: false } : source)),
      append({
        name: '营销资料',
        desc: '制作、修改或复盘 Uilo 推广内容、渠道和素材时使用（非规则）',
        glob: 'docs/marketing/**/*.md',
        exclude: ['**/README.md', 'docs/marketing/experiments/rule-compliance/rules/**'],
        index: 'docs/marketing/index.md',
        relatedRules: ['promotion'],
        optional: true,
      }),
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
