import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import type {
  FullConfig,
  FullResult,
  Reporter,
  TestCase,
  TestError,
  TestResult,
} from '@playwright/test/reporter';

type Status = 'passed' | 'failed' | 'timedOut' | 'skipped' | 'interrupted';
type Evidence = 'ok' | 'not-applicable' | 'missing';

interface Shot {
  name: string;
  dataUri: string;
}

interface CaseRow {
  title: string;
  file: string;
  line: number;
  status: Status;
  durationMs: number;
  retries: number;
  flaky: boolean;
  evidence: Evidence;
  shots: Shot[];
  shotFiles: string[];
  error: string;
  stdout: string;
  stderr: string;
  annotations: string[];
}

interface Summary {
  runId: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  status: FullResult['status'];
  env: Record<string, string>;
  cases: CaseRow[];
}

interface Stats {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  flaky: number;
  evidenceMissing: number;
  shots: number;
}

interface Options {
  outputDir?: string;
  runId?: string;
}

const STATUS_LABEL: Record<Status, string> = {
  passed: '通过',
  failed: '失败',
  timedOut: '超时',
  skipped: '跳过',
  interrupted: '中断',
};

const EVIDENCE_LABEL: Record<Evidence, string> = {
  ok: '截图齐全',
  'not-applicable': '无截图（已声明 not-applicable）',
  missing: '缺少截图',
};

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

function stripAnsi(value: string): string {
  return value.replaceAll(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, 'g'), '');
}

function errorText(error?: TestError): string {
  if (!error) return '';
  const message = error.message ?? '';
  const stack = error.stack ?? '';
  return stripAnsi(stack ? `${message}\n\n${stack}` : message);
}

function loadShot(attachment: TestResult['attachments'][number]): Shot | null {
  if (!attachment.contentType.startsWith('image/')) return null;
  if (!attachment.path || !existsSync(attachment.path)) return null;
  const data = readFileSync(attachment.path);
  if (data.length === 0) return null;
  return {
    name: attachment.name,
    dataUri: `data:${attachment.contentType};base64,${data.toString('base64')}`,
  };
}

function loadShots(result: TestResult): Shot[] {
  return result.attachments
    .map(loadShot)
    .filter((shot): shot is Shot => shot !== null)
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
}

function shotPaths(result: TestResult, rootDir: string): string[] {
  return result.attachments
    .filter((item) => item.contentType.startsWith('image/') && item.path)
    .map((item) => relative(rootDir, item.path ?? ''));
}

function evidenceOf(status: Status, shots: Shot[], annotations: TestCase['annotations']): Evidence {
  if (status === 'skipped' || status === 'interrupted') return 'not-applicable';
  if (shots.length > 0) return 'ok';
  const declared = annotations.some(
    (item) =>
      item.type.toLowerCase().includes('screenshot') &&
      /not-applicable/i.test(item.description ?? ''),
  );
  return declared ? 'not-applicable' : 'missing';
}

function toRow(test: TestCase, result: TestResult, rootDir: string, hadFailure: boolean): CaseRow {
  const shots = loadShots(result);
  return {
    title: test.titlePath().filter(Boolean).join(' › '),
    file: relative(rootDir, test.location.file),
    line: test.location.line,
    status: result.status,
    durationMs: result.duration,
    retries: result.retry,
    flaky: hadFailure && result.status === 'passed',
    evidence: evidenceOf(result.status, shots, test.annotations),
    shots,
    shotFiles: shotPaths(result, rootDir),
    error: errorText(result.error),
    stdout: stripAnsi(result.stdout.map((item) => item.toString('utf8')).join('')),
    stderr: stripAnsi(result.stderr.map((item) => item.toString('utf8')).join('')),
    annotations: test.annotations.map(
      (item) => `${item.type}${item.description ? `: ${item.description}` : ''}`,
    ),
  };
}

function statsOf(cases: CaseRow[]): Stats {
  const stats: Stats = {
    total: cases.length,
    passed: 0,
    failed: 0,
    skipped: 0,
    flaky: 0,
    evidenceMissing: 0,
    shots: 0,
  };
  for (const item of cases) {
    if (item.status === 'passed') stats.passed += 1;
    if (item.status === 'failed' || item.status === 'timedOut') stats.failed += 1;
    if (item.status === 'skipped') stats.skipped += 1;
    if (item.flaky) stats.flaky += 1;
    if (item.evidence === 'missing') stats.evidenceMissing += 1;
    stats.shots += item.shots.length;
  }
  return stats;
}

function verdictOf(stats: Stats): { label: string; tone: string; text: string } {
  if (stats.total === 0) {
    return { label: '无有效用例', tone: 'warn', text: '本次运行没有发现可执行的 E2E 用例。' };
  }
  if (stats.failed > 0) {
    return {
      label: '未通过',
      tone: 'fail',
      text: `共 ${stats.total} 项，失败 ${stats.failed} 项。`,
    };
  }
  if (stats.evidenceMissing > 0) {
    return {
      label: '通过但有证据缺口',
      tone: 'warn',
      text: `用例全部通过，但 ${stats.evidenceMissing} 项缺少截图且未声明 not-applicable。`,
    };
  }
  if (stats.passed === 0) {
    return {
      label: '跳过',
      tone: 'skip',
      text: `共 ${stats.total} 项，全部跳过，未验证任何功能。`,
    };
  }
  return {
    label: '通过',
    tone: 'pass',
    text: `共 ${stats.total} 项，通过 ${stats.passed} 项。`,
  };
}

function readCommit(): string {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      encoding: 'utf8',
      timeout: 2000,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return 'unknown';
  }
}

function envInfo(): Record<string, string> {
  return {
    node: process.version,
    platform: `${process.platform} ${process.arch}`,
    commit: readCommit(),
  };
}

function renderCss(): string {
  return `
:root { color-scheme: light dark; --bg:#f6f7f9; --surface:#fff; --text:#1c1f23; --muted:#5c6470;
  --line:#e3e6ea; --pass:#16a34a; --fail:#dc2626; --warn:#d97706; --skip:#6b7280; --accent:#4f7cff; }
@media (prefers-color-scheme: dark) { :root { --bg:#14171a; --surface:#1c2025; --text:#e7eaee;
  --muted:#9aa4b2; --line:#2b3138; --pass:#4ade80; --fail:#f87171; --warn:#fbbf24; --skip:#9ca3af; } }
* { box-sizing: border-box; }
body { margin:0; padding:32px; background:var(--bg); color:var(--text);
  font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif; }
main { max-width:1080px; margin:0 auto; }
h1 { margin:0 0 4px; font-size:22px; }
.sub { color:var(--muted); margin:0 0 20px; }
.verdict { display:flex; align-items:center; gap:12px; padding:16px 20px; background:var(--surface);
  border:1px solid var(--line); border-radius:10px; margin-bottom:16px; }
.verdict .label { font-size:18px; font-weight:650; }
.verdict.pass .label { color:var(--pass); } .verdict.fail .label { color:var(--fail); }
.verdict.warn .label { color:var(--warn); } .verdict.skip .label { color:var(--skip); }
.stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(120px,1fr)); gap:10px;
  margin-bottom:20px; }
.stat { padding:12px 14px; background:var(--surface); border:1px solid var(--line); border-radius:8px; }
.stat .n { font-size:20px; font-weight:650; } .stat .k { color:var(--muted); font-size:12px; }
.env { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:20px; color:var(--muted); font-size:12px; }
.env span { padding:3px 8px; background:var(--surface); border:1px solid var(--line); border-radius:6px; }
h2 { font-size:15px; margin:24px 0 10px; }
details.case { background:var(--surface); border:1px solid var(--line); border-radius:8px;
  margin-bottom:10px; }
details.case > summary { padding:12px 14px; cursor:pointer; display:flex; align-items:center;
  gap:10px; flex-wrap:wrap; }
details.case[open] > summary { border-bottom:1px solid var(--line); }
.badge { padding:2px 8px; border-radius:999px; font-size:12px; font-weight:600; color:#fff; }
.badge.passed { background:var(--pass); } .badge.failed,.badge.timedOut { background:var(--fail); }
.badge.skipped { background:var(--skip); } .badge.interrupted { background:var(--warn); }
.case-title { font-weight:600; }
.meta { color:var(--muted); font-size:12px; margin-left:auto; }
.body { padding:14px; }
.where { color:var(--muted); font-size:12px; margin:0 0 10px; }
.note { margin:0 0 12px; padding:8px 10px; border-radius:6px; background:color-mix(in srgb,var(--warn) 12%,transparent);
  border:1px solid color-mix(in srgb,var(--warn) 35%,var(--line)); font-size:13px; }
.shots { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:12px; margin:12px 0; }
.shot { border:1px solid var(--line); border-radius:8px; overflow:hidden; background:var(--bg); }
.shot .name { padding:6px 10px; font-size:12px; color:var(--muted); border-bottom:1px solid var(--line); }
.shot img { display:block; width:100%; height:auto; }
pre { margin:8px 0; padding:10px; overflow:auto; background:var(--bg); border:1px solid var(--line);
  border-radius:6px; font-size:12px; white-space:pre-wrap; word-break:break-word; }
pre.err { border-color:color-mix(in srgb,var(--fail) 40%,var(--line)); }
.empty { color:var(--muted); font-size:13px; margin:8px 0; }
footer { margin-top:28px; color:var(--muted); font-size:12px; }
`;
}

function renderHead(summary: Summary, verdict: ReturnType<typeof verdictOf>): string {
  return `
<header>
  <h1>Uilo E2E 报告</h1>
  <p class="sub">运行 ${esc(summary.runId)} · ${esc(summary.startedAt)} · 耗时 ${formatMs(summary.durationMs)}</p>
  <div class="verdict ${verdict.tone}">
    <span class="label">${esc(verdict.label)}</span>
    <span>结论：${esc(verdict.text)}</span>
  </div>
</header>`;
}

function renderStats(stats: Stats): string {
  const cells: [string, number][] = [
    ['用例', stats.total],
    ['通过', stats.passed],
    ['失败', stats.failed],
    ['跳过', stats.skipped],
    ['重试后通过', stats.flaky],
    ['截图', stats.shots],
    ['证据缺口', stats.evidenceMissing],
  ];
  return `<section class="stats">${cells
    .map(
      ([key, value]) =>
        `<div class="stat"><div class="n">${value}</div><div class="k">${key}</div></div>`,
    )
    .join('')}</section>`;
}

function renderEnv(env: Record<string, string>): string {
  const rows = Object.entries(env)
    .map(([key, value]) => `<span>${esc(key)}: ${esc(value)}</span>`)
    .join('');
  return `<section class="env">${rows}</section>`;
}

function renderShots(row: CaseRow): string {
  if (row.shots.length === 0) {
    return `<p class="empty">${esc(EVIDENCE_LABEL[row.evidence])}</p>`;
  }
  const items = row.shots
    .map(
      (shot) =>
        `<figure class="shot"><figcaption class="name">${esc(shot.name)}</figcaption>` +
        `<img src="${shot.dataUri}" alt="${esc(shot.name)}" loading="lazy"></figure>`,
    )
    .join('');
  return `<div class="shots">${items}</div>`;
}

function renderNote(row: CaseRow): string {
  if (row.evidence !== 'missing') return '';
  return `<p class="note">证据缺口：未提供截图，且未标注 screenshots: not-applicable。</p>`;
}

function renderError(row: CaseRow): string {
  if (!row.error) return '';
  return `<h3>错误</h3><pre class="err">${esc(row.error)}</pre>`;
}

function renderOutput(row: CaseRow): string {
  const blocks: string[] = [];
  if (row.stdout.trim()) blocks.push(`<h3>标准输出</h3><pre>${esc(row.stdout)}</pre>`);
  if (row.stderr.trim()) blocks.push(`<h3>标准错误</h3><pre>${esc(row.stderr)}</pre>`);
  if (row.annotations.length > 0) {
    blocks.push(`<h3>标注</h3><pre>${esc(row.annotations.join('\n'))}</pre>`);
  }
  return blocks.join('');
}

function renderCase(row: CaseRow): string {
  const open = row.status !== 'passed' || row.evidence === 'missing';
  const meta = `${formatMs(row.durationMs)}${row.retries > 0 ? ` · 重试 ${row.retries} 次` : ''} · ${row.shots.length} 张截图`;
  return `<details class="case"${open ? ' open' : ''}>
  <summary>
    <span class="badge ${row.status}">${STATUS_LABEL[row.status]}</span>
    <span class="case-title">${esc(row.title)}</span>
    <span class="meta">${esc(meta)}</span>
  </summary>
  <div class="body">
    <p class="where">${esc(row.file)}:${row.line} · ${esc(EVIDENCE_LABEL[row.evidence])}</p>
    ${renderNote(row)}
    ${renderError(row)}
    ${renderShots(row)}
    ${renderOutput(row)}
  </div>
</details>`;
}

function renderHtml(summary: Summary): string {
  const stats = statsOf(summary.cases);
  const verdict = verdictOf(stats);
  const env = renderEnv(summary.env);
  const cases = summary.cases.map(renderCase).join('\n');
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Uilo E2E 报告 · ${esc(summary.runId)}</title>
<style>${renderCss()}</style>
</head>
<body>
<main>
${renderHead(summary, verdict)}
${renderStats(stats)}
${env}
<h2>用例明细</h2>
${cases || '<p class="empty">没有用例。</p>'}
<footer>由 tests/e2e/report/reporter.ts 生成 · 结论与截图来自本次运行，报告缺失视为 E2E 未完成。</footer>
</main>
</body>
</html>`;
}

function serialize(summary: Summary): string {
  const cases = summary.cases.map((row) => ({
    ...row,
    shots: row.shots.map((shot) => shot.name),
  }));
  return JSON.stringify({ ...summary, cases }, null, 2);
}

export default class HtmlReporter implements Reporter {
  private config?: FullConfig;
  private readonly cases = new Map<string, CaseRow>();
  private readonly failedBefore = new Set<string>();
  private startedAt = new Date();

  constructor(private readonly options: Options = {}) {}

  onBegin(config: FullConfig): void {
    this.config = config;
    this.startedAt = new Date();
  }

  private projectRoot(): string {
    return this.config?.configFile ? dirname(this.config.configFile) : process.cwd();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    if (result.status === 'failed') this.failedBefore.add(test.id);
    const row = toRow(test, result, this.projectRoot(), this.failedBefore.has(test.id));
    this.cases.set(test.id, row);
  }

  onEnd(result: FullResult): void {
    const runId = this.options.runId ?? this.startedAt.toISOString().replaceAll(':', '-');
    const dir = resolve(this.projectRoot(), this.options.outputDir ?? 'tests/e2e/artifacts/report');
    const summary: Summary = {
      runId,
      startedAt: this.startedAt.toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs: result.duration,
      status: result.status,
      env: envInfo(),
      cases: [...this.cases.values()],
    };
    const html = renderHtml(summary);
    try {
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'index.html'), html, 'utf8');
      writeFileSync(join(dir, 'report.json'), serialize(summary), 'utf8');
      const stats = statsOf(summary.cases);
      console.info(`[e2e] 报告：${join(dir, 'index.html')}`);
      console.info(`[e2e] 结论：${verdictOf(stats).label}（${verdictOf(stats).text}）`);
    } catch (error) {
      console.error(`[e2e] 报告写入失败：${String(error)}`);
    }
  }

  onError(error: TestError): void {
    console.error(`[e2e] 运行错误：${error.message}`);
  }
}
