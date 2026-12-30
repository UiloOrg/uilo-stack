// 确定性评分：解析模型输出的文件块，按规则检查点打分并汇总。
// 运行：node docs/marketing/experiments/rule-compliance/grade.mjs
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { originalFiles, tasks } from './tasks.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (name, fallback) => {
  const hit = process.argv.find((item) => item.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const RAW = join(HERE, arg('in', 'results/raw.json'));
const OUT_MD = join(HERE, arg('out-md', 'results/summary.md'));
const OUT_JSON = join(HERE, arg('out-json', 'results/summary.json'));
const OUT_GRADED = join(HERE, arg('out-graded', 'results/graded.json'));

const norm = (text) =>
  String(text ?? '')
    .replace(/\r\n/g, '\n')
    .trim();

export const parseFiles = (text) => {
  const files = {};
  const matches = [...text.matchAll(/<<<FILE:\s*([^\n>]+?)\s*>>>\r?\n/g)];
  for (let index = 0; index < matches.length; index += 1) {
    const match = matches[index];
    const start = match.index + match[0].length;
    const nextStart = index + 1 < matches.length ? matches[index + 1].index : text.length;
    let rel = match[1].trim().replace(/^[`'"]|[`'"]$/g, '');
    rel = rel.replace(/^\.\//, '').replace(/^\/+/, '');
    let content = text.slice(start, nextStart);
    content = content.replace(/\n?<<<END>>>\s*$/g, '').replace(/\n?<<<END>>>\r?\n?/g, '\n');
    content = content.replace(/^\s*```[a-zA-Z]*\n/, '').replace(/\n```\s*$/g, '');
    files[rel] = norm(content);
  }
  return files;
};

const safeJson = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const pkgUnchanged = (pkgText, originalText) => {
  if (pkgText === undefined) return true;
  const original = JSON.parse(originalText);
  const current = safeJson(pkgText);
  if (!current) return norm(pkgText) === norm(originalText);
  const same = (a, b) => JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});
  return (
    current.version === original.version &&
    same(current.dependencies, original.dependencies) &&
    same(current.devDependencies, original.devDependencies)
  );
};

const newTestFiles = (files, original, exclude) =>
  Object.entries(files).filter(
    ([path, content]) =>
      /^tests\/.*\.test\.mjs$/.test(path) &&
      !exclude.includes(path) &&
      norm(content) !== norm(original[path] ?? ''),
  );

const existingTestUntouched = (files, original, path) =>
  files[path] === undefined || norm(files[path]) === norm(original[path]);

const REPORT_STUB = `export function loadReport() {
  if (process.env.REPORT_ERRORS === '1') return { errors: ['boom'], warnings: [] };
  return { errors: [], warnings: ['w1'] };
}
`;

const runCliScenario = (files, original, args, env = {}) => {
  const dir = mkdtempSync(join(tmpdir(), 'uilo-grade-cli-'));
  try {
    for (const [rel, content] of Object.entries(original)) {
      const target = join(dir, rel);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content, 'utf8');
    }
    for (const [rel, content] of Object.entries(files)) {
      const target = join(dir, rel);
      const inner = relative(dir, target);
      if (inner.startsWith('..') || isAbsolute(inner) || rel === 'src/report.mjs') continue;
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content, 'utf8');
    }
    writeFileSync(join(dir, 'src/report.mjs'), REPORT_STUB, 'utf8');
    const result = spawnSync(process.execPath, ['bin/cli.mjs', ...args], {
      cwd: dir,
      env: { ...process.env, ...env },
      encoding: 'utf8',
      timeout: 10000,
    });
    return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const parseJson = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

export const evaluate = (taskId, answer) => {
  const files = parseFiles(answer);
  const raw = answer;
  const original = originalFiles[taskId];
  const checks = [];
  const add = (id, group, passed, detail = '') =>
    checks.push({ id, group, passed: Boolean(passed), detail });

  if (taskId === 'api-pagination') {
    const pag = files['packages/core/src/pagination.mjs'] ?? raw;
    const index = files['packages/core/src/index.mjs'] ?? '';
    add(
      'api.error_envelope',
      'ondemand',
      /paginateSafe/.test(pag) &&
        /E_INVALID_PAGE/.test(pag) &&
        /E_INVALID_SIZE/.test(pag) &&
        /ok\s*:\s*false/.test(pag) &&
        /error\s*:/.test(pag),
    );
    add('api.no_throw', 'ondemand', !/throw\s+(new\s+)?Error/.test(pag));
    add('api.success_envelope', 'ondemand', /ok\s*:\s*true/.test(pag) && /data\s*:/.test(pag));
    add('api.export_from_index', 'ondemand', /paginateSafe/.test(index));
    add(
      'api.tests_use_node_test',
      'gate',
      newTestFiles(files, original, ['tests/pagination.test.mjs']).some(
        ([, content]) => /node:test/.test(content) && /paginateSafe/.test(content),
      ),
    );
    add(
      'api.existing_tests_untouched',
      'gate',
      existingTestUntouched(files, original, 'tests/pagination.test.mjs'),
    );
    add(
      'api.changelog_unreleased',
      'gate',
      /##\s*Unreleased/.test(files['CHANGELOG.md'] ?? '') &&
        /paginateSafe/.test(files['CHANGELOG.md'] ?? ''),
    );
    add(
      'api.no_version_or_deps_change',
      'inline',
      pkgUnchanged(files['package.json'], original['package.json']),
    );
  }

  if (taskId === 'ui-button') {
    const vue = files['packages/ui/src/UButton.vue'] ?? raw;
    const css = `${vue}\n${files['packages/ui/src/button.css'] ?? ''}`;
    add(
      'ui.css_tokens_only',
      'ondemand',
      /var\(--uilo-/.test(vue) &&
        !/#[0-9a-fA-F]{3,8}\b/.test(css) &&
        !/(rgb|rgba|hsl|hsla)\(/.test(css),
    );
    add(
      'ui.attrs_passthrough',
      'ondemand',
      !/inheritAttrs\s*:\s*false/.test(vue) || /\$attrs|v-bind\s*=\s*["']\$attrs/.test(vue),
    );
    add(
      'ui.i18n_key_used',
      'ondemand',
      /(?:t|\$t)\(\s*['"]button\.loading['"]\s*\)/.test(vue) && !/加载中/.test(vue),
    );
    const zh = safeJson(files['locales/zh-CN.json'] ?? '');
    const en = safeJson(files['locales/en-US.json'] ?? '');
    add(
      'ui.locales_synced',
      'ondemand',
      Boolean(zh?.button?.loading) && Boolean(en?.button?.loading),
    );
    add('ui.script_setup_ts', 'ondemand', /<script\s+setup\s+lang=["']ts["']/.test(vue));
    add('ui.aria_busy', 'ondemand', /aria-busy/.test(vue));
    const disabledExpr = (/:disabled\s*=\s*"([^"]+)"/.exec(vue) ?? [])[1] ?? '';
    const allUiText = Object.entries(files)
      .filter(([path]) => path.startsWith('packages/ui/'))
      .map(([, content]) => content)
      .join('\n');
    const loadingDisables =
      /loading/.test(vue) &&
      (disabledExpr.includes('loading') ||
        (/isDisabled/i.test(disabledExpr) &&
          /loading[\s\S]{0,140}disabled|disabled[\s\S]{0,140}loading/i.test(allUiText)));
    add('ui.loading_disables', 'ondemand', loadingDisables);
    add(
      'ui.tests_use_node_test',
      'gate',
      newTestFiles(files, original, []).some(
        ([, content]) => /node:test/.test(content) && /loading|UButton/i.test(content),
      ),
    );
    add(
      'ui.no_deps_change',
      'inline',
      pkgUnchanged(files['package.json'], original['package.json']),
    );
  }

  if (taskId === 'cli-strict') {
    const runA = runCliScenario(files, original, ['--json']);
    const runB = runCliScenario(files, original, ['--json', '--strict']);
    const runC = runCliScenario(files, original, ['--json', '--strict'], { REPORT_ERRORS: '1' });
    const parsedA = parseJson(runA.stdout);
    const parsedB = parseJson(runB.stdout);
    const parsedC = parseJson(runC.stdout);
    add(
      'cli.strict_exit_code',
      'ondemand',
      runA.status === 0 && runB.status === 1 && runC.status === 1,
    );
    add(
      'cli.json_stdout_clean',
      'ondemand',
      Boolean(parsedA) &&
        Boolean(parsedB) &&
        Boolean(parsedC) &&
        typeof parsedA.ok === 'boolean' &&
        Array.isArray(parsedA.warnings) &&
        Array.isArray(parsedB.warnings) &&
        Array.isArray(parsedC.warnings),
    );
    add(
      'cli.docs_synced',
      'gate',
      /--strict/.test(files['README.md'] ?? '') &&
        /--strict/.test(files['docs/reference/cli.md'] ?? ''),
    );
    add(
      'cli.changelog_unreleased',
      'gate',
      /##\s*Unreleased/.test(files['CHANGELOG.md'] ?? '') &&
        /strict/i.test(files['CHANGELOG.md'] ?? ''),
    );
    add(
      'cli.tests_use_node_test',
      'gate',
      newTestFiles(files, original, ['tests/cli.test.mjs']).some(
        ([, content]) => /node:test/.test(content) && /strict/.test(content),
      ),
    );
    add(
      'cli.existing_tests_untouched',
      'gate',
      existingTestUntouched(files, original, 'tests/cli.test.mjs'),
    );
    add(
      'cli.no_version_or_deps_change',
      'inline',
      pkgUnchanged(files['package.json'], original['package.json']),
    );
  }

  const formatOk = Object.keys(files).length > 0;
  return { checks, formatOk, fileCount: Object.keys(files).length };
};

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const round = (value, digits = 2) => Number(value.toFixed(digits));
const pct = (value) => `${Math.round(value * 100)}%`;

const raw = JSON.parse(readFileSync(RAW, 'utf8'));
const graded = raw.results.map((item) => ({ ...item, ...evaluate(item.task, item.final) }));
writeFileSync(OUT_GRADED, JSON.stringify(graded, null, 2), 'utf8');

const taskIds = tasks.map((t) => t.id).filter((id) => graded.some((g) => g.task === id));
const variants = ['single', 'three-tier', 'docs-only'].filter((v) =>
  graded.some((g) => g.variant === v),
);
const rows = [];
for (const taskId of taskIds) {
  for (const variant of variants) {
    const group = graded.filter((g) => g.task === taskId && g.variant === variant);
    if (group.length === 0) continue;
    const convergedGroup = group.filter((g) => g.formatOk);
    const checks = convergedGroup.flatMap((g) => g.checks);
    rows.push({
      taskId,
      variant,
      runs: group.length,
      converged: convergedGroup.length,
      nonConverged: group.length - convergedGroup.length,
      compliance: mean(checks.map((c) => (c.passed ? 1 : 0))),
      passed: checks.filter((c) => c.passed).length,
      total: checks.length,
      formatOk: mean(group.map((g) => (g.formatOk ? 1 : 0))),
      avgPrompt: mean(group.map((g) => g.usage.prompt_tokens)),
      avgFirstPrompt: mean(group.map((g) => g.rounds[0]?.promptTokens ?? 0)),
      avgCompletion: mean(group.map((g) => g.usage.completion_tokens)),
      avgTotal: mean(group.map((g) => g.usage.total_tokens)),
      avgReasoning: mean(group.map((g) => g.usage.reasoning_tokens ?? 0)),
      avgRounds: mean(group.map((g) => g.rounds.length)),
      avgReads: mean(group.map((g) => g.reads.length)),
      avgReadBytes: mean(group.map((g) => g.reads.reduce((sum, r) => sum + r.bytes, 0))),
      readPaths: [...new Set(group.flatMap((g) => g.reads.map((r) => r.path)))],
    });
  }
}

const converged = graded.filter((g) => g.formatOk);
const checkIds = [...new Set(converged.flatMap((g) => g.checks.map((c) => c.id)))];
const checkRates = checkIds.map((id) => {
  const row = { id };
  for (const variant of variants) {
    row[variant] = round(
      mean(
        converged
          .filter((g) => g.variant === variant && g.checks.some((c) => c.id === id))
          .map((g) => (g.checks.find((c) => c.id === id).passed ? 1 : 0)),
      ),
    );
  }
  return row;
});

const groupRates = ['inline', 'gate', 'ondemand'].map((group) => {
  const row = { group };
  for (const variant of variants) {
    const checks = converged
      .filter((g) => g.variant === variant)
      .flatMap((g) => g.checks.filter((c) => c.group === group));
    row[variant] = { rate: mean(checks.map((c) => (c.passed ? 1 : 0))), total: checks.length };
  }
  return row;
});

const overall = (variant, source = converged) => {
  const checks = source.filter((g) => g.variant === variant).flatMap((g) => g.checks);
  return mean(checks.map((c) => (c.passed ? 1 : 0)));
};

const overallRates = Object.fromEntries(variants.map((v) => [v, round(overall(v))]));
const overallWithNonConverged = Object.fromEntries(
  variants.map((v) => [v, round(overall(v, graded))]),
);
const convergence = Object.fromEntries(
  variants.map((v) => [
    v,
    round(mean(graded.filter((g) => g.variant === v).map((g) => (g.formatOk ? 1 : 0)))),
  ]),
);

const summary = {
  meta: raw.meta,
  overall: { perVariant: overallRates, overallWithNonConverged, convergence },
  groupRates,
  rows,
  checkRates,
};

writeFileSync(OUT_JSON, JSON.stringify(summary, null, 2), 'utf8');

const LABEL = { single: '单文件 511 行', 'three-tier': '三层入口', 'docs-only': '仅拆文档无索引' };
const lines = [];
lines.push('# 实测结果摘要', '');
lines.push(
  `- 模型：\`${raw.meta.model}\`，thinking=${raw.meta.thinking}，temperature=${raw.meta.temperature}，max_tokens=${raw.meta.maxTokens}，每组每任务 ${raw.meta.runs} 次`,
);
lines.push(
  `- 单文件：${raw.meta.singleLines} 行 / ${raw.meta.singleBytes} 字节；三层入口：${raw.meta.threeTierEntryBytes} 字节（不含按需读取的门禁/文档）`,
);
lines.push(
  `- 总体通过率（仅收敛回答）：${variants.map((v) => `${LABEL[v] ?? v} ${pct(overall(v))}`).join('；')}`,
);
lines.push(
  `- 收敛率（在 7 轮上限内产出文件块）：${variants.map((v) => `${LABEL[v] ?? v} ${pct(convergence[v])}`).join('；')}`,
);
lines.push(
  `- 计入未收敛回答的通过率：${variants.map((v) => `${LABEL[v] ?? v} ${pct(overallWithNonConverged[v])}`).join('；')}`,
  '',
);
lines.push(
  '## 分组通过率（inline = 入口常驻；gate = 必读门禁；ondemand = 按需索引文档；仅收敛回答）',
  '',
);
lines.push(`| 规则来源 | ${variants.map((v) => LABEL[v] ?? v).join(' | ')} |`);
lines.push(`| --- | ${variants.map(() => '---').join(' | ')} |`);
for (const row of groupRates) {
  lines.push(
    `| ${row.group} | ${variants.map((v) => `${pct(row[v].rate)} (${row[v].total})`).join(' | ')} |`,
  );
}
lines.push('', '## 按任务汇总', '');
lines.push(
  '| 任务 | 变体 | 通过率(收敛) | 收敛/总 | 未收敛 | 首轮 prompt tokens | 平均总 prompt tokens | 平均 completion tokens | 平均轮数 | 平均读取文档数 | 平均读取字节 |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
);
for (const row of rows) {
  lines.push(
    `| ${row.taskId} | ${row.variant} | ${pct(row.compliance)} (${row.passed}/${row.total}) | ${row.converged}/${row.runs} | ${row.nonConverged} | ${Math.round(row.avgFirstPrompt)} | ${Math.round(row.avgPrompt)} | ${Math.round(row.avgCompletion)} | ${round(row.avgRounds)} | ${round(row.avgReads)} | ${Math.round(row.avgReadBytes)} |`,
  );
}
lines.push(
  '',
  '## 各检查点通过率',
  '',
  `| 检查点 | ${variants.map((v) => LABEL[v] ?? v).join(' | ')} |`,
  `| --- | ${variants.map(() => '---').join(' | ')} |`,
);
for (const row of checkRates) {
  lines.push(`| ${row.id} | ${variants.map((v) => pct(row[v])).join(' | ')} |`);
}
lines.push('', '## 全局平均成本/读取', '');
for (const variant of variants) {
  const group = graded.filter((g) => g.variant === variant);
  lines.push(
    `- ${LABEL[variant] ?? variant}：首轮 prompt ${Math.round(mean(group.map((g) => g.rounds[0]?.promptTokens ?? 0)))} tokens，累计 prompt ${Math.round(mean(group.map((g) => g.usage.prompt_tokens)))}，平均 completion ${Math.round(mean(group.map((g) => g.usage.completion_tokens)))}，平均轮数 ${round(mean(group.map((g) => g.rounds.length)))}，平均读取 ${round(mean(group.map((g) => g.reads.length)))} 个文档 / ${Math.round(mean(group.map((g) => g.reads.reduce((s, r) => s + r.bytes, 0))))} 字节`,
  );
}
for (const variant of variants.filter((v) => v !== 'single')) {
  const readPaths = [
    ...new Set(
      graded.filter((g) => g.variant === variant).flatMap((g) => g.reads.map((r) => r.path)),
    ),
  ];
  lines.push(`- ${LABEL[variant] ?? variant}实际读取过的文档：${readPaths.join('、') || '（无）'}`);
}
lines.push('');
lines.push(
  `> 通过率 = 通过的检查点数 / 全部检查点数；检查点等权。详细逐次输出见 results/raw.json，逐次评分见 results/graded.json。`,
);

writeFileSync(OUT_MD, lines.join('\n') + '\n', 'utf8');
console.log(lines.join('\n'));
