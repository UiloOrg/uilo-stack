#!/usr/bin/env node
const items = [
  ['Launcher 安装', '基线安装与启动'],
  ['resources 整包更新', '整包替换与版本更新'],
  ['asar 增量补丁', '补丁合成与 sha 校验'],
  ['更新回滚', 'resources.prev 回滚'],
  ['isolated 启动', '独立进程与崩溃隔离'],
  ['登录会话', '登录、刷新、登出、短期 token'],
  ['地区/语言', '市场可见性与语言回退'],
  ['Hub 发布', '草稿、锁定、覆盖重发、补丁'],
];

console.log('发布前必测（框架占位）');
for (const [name, goal] of items) {
  console.log(`  [待接入] ${name}：${goal}`);
}
console.log('\n结果：框架就绪；0 项已接入，8 项待接入。');
console.log(
  '接入后请把对应场景从 docs/uilo-rules/testing/发布前必测.md 的占位命令替换为真实命令。',
);
