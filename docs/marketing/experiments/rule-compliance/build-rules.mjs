// 生成实测用的两种规则布局：
// - rules/three-tier：供 uilo-agents-md build 生成三层入口（源码文档保留 frontmatter）
// - rules/single/AGENTS.md：把同一份内容拼成 ~500 行单文件（无索引、无门禁）
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { always, docs, inline, singleOrder } from './rules.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const THREE = join(HERE, 'rules', 'three-tier');
const SINGLE = join(HERE, 'rules', 'single');

rmSync(THREE, { recursive: true, force: true });
rmSync(SINGLE, { recursive: true, force: true });
mkdirSync(THREE, { recursive: true });
mkdirSync(SINGLE, { recursive: true });

const frontmatter = (doc) => `---\nname: ${doc.name}\ndescription: '${doc.description}'\n---\n\n`;

writeFileSync(join(THREE, 'AGENTS.project.md'), inline, 'utf8');

for (const doc of docs) {
  const file = join(THREE, 'docs', 'agents', `${doc.id}.md`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, frontmatter(doc) + doc.body.trimEnd() + '\n', 'utf8');
}

const config = {
  rules: {
    always,
    outputs: ['AGENTS.md'],
    sources: [
      { name: '项目说明', glob: 'AGENTS.project.md', inline: true },
      {
        name: '规则',
        desc: '先按 description 判断相关性，命中后读取基准目录下对应文档全文。',
        glob: 'docs/agents/**/*.md',
        exclude: ['**/README.md', '**/AGENTS.md'],
      },
    ],
  },
};
writeFileSync(join(THREE, 'uilo.config.json'), JSON.stringify(config, null, 2) + '\n', 'utf8');

const byId = new Map(docs.map((doc) => [doc.id, doc]));
const parts = [inline.trimEnd()];
for (const id of singleOrder) {
  const doc = byId.get(id);
  if (!doc) throw new Error(`singleOrder 引用了不存在的规则：${id}`);
  parts.push(doc.body.trimEnd());
}
const single = parts.join('\n\n') + '\n';
writeFileSync(join(SINGLE, 'AGENTS.md'), single, 'utf8');

const lineCount = single.split('\n').length;
const bytes = Buffer.byteLength(single, 'utf8');
console.log(`single AGENTS.md: ${lineCount} lines, ${bytes} bytes`);
let totalLines = 0;
for (const doc of docs) totalLines += doc.body.split('\n').length;
console.log(`corpus docs: ${docs.length}, ${totalLines} lines`);
