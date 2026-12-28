import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { scanDocsLanguage } from '../../scripts/check-docs-language.mjs';

const fixture = (files) => {
  const root = mkdtempSync(join(tmpdir(), 'uilo-docs-language-'));
  for (const [rel, content] of Object.entries(files)) {
    const file = join(root, rel);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, content);
  }
  return root;
};

test('docs language check accepts clean English docs and language switch', (t) => {
  const root = fixture({
    'package.json': JSON.stringify({ name: 'fixture', description: 'English package description' }),
    'README.md': 'English | [简体中文](README.zh-CN.md)\n\nEnglish docs.\n',
    'README.zh-CN.md': '中文文档。\n',
    'content/en-US.md': 'English content.\n',
    'content/zh-CN.md': '中文内容。\n',
    'examples/BasicDemo.en-US.vue': '<template><div>Demo</div></template>\n',
    'src/i18n/en-US.json': JSON.stringify({
      'meta.title': 'Demo',
      'meta.description': 'Demo desc',
    }),
    'src/demo.ts': '/** @en English description. */\nexport const demo = 1;\n',
  });
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const { issues, counts } = scanDocsLanguage(root);
  assert.deepEqual(issues, []);
  assert.deepEqual(counts, {
    packageJson: 1,
    readme: 1,
    content: 1,
    examples: 1,
    i18n: 1,
    tsdoc: 1,
  });
});

test('docs language check rejects Chinese and full-width punctuation in English docs', (t) => {
  const root = fixture({
    'package.json': JSON.stringify({ name: 'fixture', description: '中文描述' }),
    'README.md': 'English | [简体中文](README.zh-CN.md)\n\n中文文档：残留\n',
    'content/en-US.md': '中文内容。\n',
    'examples/BasicDemo.en-US.vue': '<template><div>中文</div></template>\n',
    'src/i18n/en-US.json': JSON.stringify({ 'meta.description': '中文描述' }),
    'src/demo.ts': '/** @en 中文注释。 */\nexport const demo = 1;\n',
  });
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const { issues } = scanDocsLanguage(root);
  assert.equal(issues.length, 6);
  assert.deepEqual(
    issues.map((issue) => issue.file).sort(),
    [
      'README.md',
      'content/en-US.md',
      'examples/BasicDemo.en-US.vue',
      'package.json',
      'src/demo.ts',
      'src/i18n/en-US.json',
    ].sort(),
  );
});

test('docs language check allows bilingual TSDoc lines but rejects English tag residue', (t) => {
  const root = fixture({
    'src/clean.ts':
      '/** @param options 构建选项。 @paramEn options Build options. */\nexport const a = 1;\n',
    'src/bad.ts': '/** 中文说明。 @en Bad 中文 text. */\nexport const b = 2;\n',
  });
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const { issues, counts } = scanDocsLanguage(root);
  assert.equal(counts.tsdoc, 2);
  assert.equal(issues.length, 1);
  assert.equal(issues[0].file, 'src/bad.ts');
});
