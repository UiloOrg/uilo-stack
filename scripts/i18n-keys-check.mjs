import { checkDir, findLocaleDirs, SOURCE_LOCALE } from './i18n/keys.mjs';

const root = process.argv[2] ?? process.cwd();
const dirs = await findLocaleDirs(root);

console.log(`[i18n] 根目录：${root}`);
if (dirs.length === 0) {
  console.log(`[i18n] 未发现 src/locales，跳过（等待内置应用接入，源语言 ${SOURCE_LOCALE}）`);
  process.exit(0);
}

const results = [];
for (const dir of dirs) results.push(await checkDir(dir));
const failures = results.filter((item) => item.errors.length > 0);

for (const result of results) {
  const status = result.errors.length === 0 ? '通过' : '失败';
  console.log(`[i18n] ${result.dir}：${status}（${result.locales.join(', ')}）`);
  for (const error of result.errors) console.log(`  - ${error}`);
}

console.log('\n========== i18n key 检查 ==========');
console.log(
  `目录：${dirs.length}，locale 文件：${results.reduce((n, r) => n + r.locales.length, 0)}`,
);
console.log(`结论：${failures.length === 0 ? '通过' : `失败（${failures.length} 个目录）`}`);
console.log(`退出码：${failures.length === 0 ? 0 : 1}`);
console.log('===================================');
process.exit(failures.length === 0 ? 0 : 1);
