#!/usr/bin/env node
import { checkSubComponents } from '../packages/cli/packages/agents-md/src/sub-components.mjs';

const failures = [];
const count = checkSubComponents({
  root: process.cwd(),
  report: (message) => failures.push(message),
});

if (failures.length > 0) {
  console.error('复合组件 subComponents 检查失败：');
  for (const failure of failures) console.error(`- ${failure}`);
  console.error(
    '修复：按 docs/agents/frontend/subcomponent-passthrough.md 实现 subComponents、测试并同步规范清单；组件独立开发时运行 `uilo-agents-md check --only sub-components`。',
  );
  process.exit(1);
}
console.log(`复合组件检查通过：${count} 个内部组件透传`);
