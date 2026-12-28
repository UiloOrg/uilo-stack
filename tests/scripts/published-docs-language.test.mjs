import assert from 'node:assert/strict';
import test from 'node:test';

import { auditPublishedPackage } from '../../scripts/check-published-docs-language.mjs';

test('published audit accepts clean English description and README', () => {
  const issues = auditPublishedPackage({
    name: '@uilo/demo',
    version: '1.0.1',
    description: 'Demo package',
    readme: 'English | [简体中文](README.zh-CN.md)\n\nEnglish docs.\n',
  });
  assert.deepEqual(issues, []);
});

test('published audit rejects Chinese description and README residue', () => {
  const issues = auditPublishedPackage({
    name: '@uilo/demo',
    version: '1.0.0',
    description: '演示包',
    readme: 'English | [简体中文](README.zh-CN.md)\n\n中文残留。\n**Returns**：value\n',
  });
  assert.deepEqual(
    issues.map((issue) => issue.field),
    ['description', 'README.md'],
  );
  assert.match(issues[0].residue, /演示包/);
});

test('published audit reports missing README', () => {
  const issues = auditPublishedPackage({
    name: '@uilo/demo',
    version: '1.0.1',
    description: 'Demo package',
    readme: '',
  });
  assert.equal(issues.length, 1);
  assert.equal(issues[0].field, 'README.md');
  assert.match(issues[0].residue, /missing README/);
});
