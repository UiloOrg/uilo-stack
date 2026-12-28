// 生成推广信息图（PNG）。依赖本机 Google Chrome headless 与系统中文黑体。
// 运行：node docs/marketing/assets/generate.mjs
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FONT = '"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';
const MONO = '"SF Mono","JetBrains Mono",Menlo,monospace';

const baseCss = `
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:100%;height:100%;background:#f6f8fc;color:#0f172a;font-family:${FONT};-webkit-font-smoothing:antialiased}
  .page{width:100%;height:100%;padding:72px;display:flex;flex-direction:column;gap:36px;
    background:radial-gradient(1200px 600px at 85% -10%,#dbe5ff 0%,transparent 55%),#f6f8fc}
  .kicker{display:inline-flex;align-items:center;gap:12px;font-size:26px;color:#4f7cff;font-weight:700;letter-spacing:.02em}
  .kicker .dot{width:18px;height:18px;border-radius:6px;background:#4f7cff}
  h1{font-size:64px;line-height:1.15;letter-spacing:-.02em;font-weight:800}
  h1 small{display:block;font-size:28px;color:#64748b;font-weight:500;margin-top:14px;letter-spacing:0}
  .card{background:#fff;border:1px solid #e2e8f0;border-radius:28px;padding:36px 40px;box-shadow:0 18px 44px rgba(15,23,42,.06)}
  .mono{font-family:${MONO};font-size:22px;background:#0f172a;color:#e2e8f0;border-radius:14px;padding:14px 20px;display:inline-block}
  .chip{display:inline-block;font-size:22px;padding:6px 16px;border-radius:999px;background:#eef2ff;color:#3b5bdb;font-weight:600}
  .foot{margin-top:auto;font-size:24px;color:#475569;display:flex;gap:28px;align-items:center;flex-wrap:wrap}
  .foot b{color:#0f172a}
`;

const pages = [
  {
    name: 'three-tier-model.png',
    width: 1200,
    height: 1400,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .tier{display:grid;grid-template-columns:96px 1fr;gap:28px;align-items:start}
      .tier .num{width:96px;height:96px;border-radius:24px;display:flex;align-items:center;justify-content:center;
        font-size:40px;font-weight:800;color:#fff;font-family:${MONO}}
      .tier h2{font-size:38px;font-weight:800;letter-spacing:-.01em}
      .tier .tag{font-size:24px;color:#64748b;margin-top:6px}
      .tier p{font-size:26px;color:#334155;margin-top:16px;line-height:1.5}
      .chips{margin-top:16px;display:flex;gap:12px;flex-wrap:wrap}
      .t1 .num{background:#4f7cff}.t2 .num{background:#0ea5e9}.t3 .num{background:#22c55e}
      .t1 .chip{background:#eef2ff;color:#3b5bdb}.t2 .chip{background:#e0f2fe;color:#0369a1}.t3 .chip{background:#dcfce7;color:#15803d}
      .bar{background:#0f172a;color:#e2e8f0;border-radius:20px;padding:26px 32px;font-size:25px;display:flex;gap:20px;flex-wrap:wrap}
      .bar b{color:#93c5fd}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · @uilo/cli-agents-md</div>
      <h1>AGENTS.md 的三层读取模型<small>入口只放需要的，其余按需读取</small></h1>
      <div class="card tier t1"><div class="num">01</div><div>
        <h2>inline · 常驻正文</h2><div class="tag">直接写入 AGENTS.md / CLAUDE.md 正文</div>
        <p>随入口进入系统提示，优先级最高，不会被普通上下文压缩裁掉。</p>
        <div class="chips"><span class="chip">红线</span><span class="chip">项目说明</span><span class="chip">短约束</span></div>
      </div></div>
      <div class="card tier t2"><div class="num">02</div><div>
        <h2>always · 必读门禁</h2><div class="tag">顶部列出 + 绝对文件路径</div>
        <p>操作前由 Agent 主动读取，作为工具结果进入上下文。</p>
        <div class="chips"><span class="chip">规则体系</span><span class="chip">发布流程</span><span class="chip">测试纪律</span></div>
      </div></div>
      <div class="card tier t3"><div class="num">03</div><div>
        <h2>按需索引 · on-demand</h2><div class="tag">id — description + 每组基准目录</div>
        <p>Agent 先看描述，判断与任务相关后再读全文。</p>
        <div class="chips"><span class="chip">组件规范</span><span class="chip">领域参考</span><span class="chip">Skill</span></div>
      </div></div>
      <div class="bar"><span>入口预算 <b>16KB</b>（rules.limit）</span><span>索引不计入预算</span><span>build 幂等</span><span>check 只读</span></div>
    </div></body></html>`,
  },
  {
    name: 'before-after.png',
    width: 1200,
    height: 1200,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:56px}
      .cols{display:grid;grid-template-columns:1fr 1fr;gap:32px;flex:1}
      .col{border-radius:28px;padding:36px;display:flex;flex-direction:column;gap:20px}
      .bad{background:#fff1f2;border:1px solid #fecdd3}
      .good{background:#f0fdf4;border:1px solid #bbf7d0}
      .col h2{font-size:34px;display:flex;align-items:center;gap:14px}
      .bad h2{color:#be123c}.good h2{color:#15803d}
      .badge{width:44px;height:44px;border-radius:14px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:26px;font-weight:800}
      .bad .badge{background:#f43f5e}.good .badge{background:#22c55e}
      .col p{font-size:25px;line-height:1.55;color:#334155}
      .col ul{list-style:none;display:flex;flex-direction:column;gap:12px}
      .col li{font-size:24px;line-height:1.4;padding:12px 16px;border-radius:14px;background:rgba(255,255,255,.7);border:1px solid rgba(15,23,42,.06)}
      .col .mono{font-size:20px}
      .bar{display:flex;gap:16px;flex-wrap:wrap}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 一次改造</div>
      <h1>AGENTS.md 膨胀前后</h1>
      <div class="cols">
        <div class="col bad">
          <h2><span class="badge">✗</span>500 行的入口</h2>
          <p>每次任务全部加载，红线混在无关内容里被稀释；把文档移到 docs/ 之后，Agent 又不知道有哪些文档、在哪读。</p>
          <ul>
            <li>入口越来越长，重点越来越不显眼</li>
            <li>下沉后的规则很难再被找到</li>
            <li>没有 CI 能验证的“规则预算”</li>
          </ul>
        </div>
        <div class="col good">
          <h2><span class="badge">✓</span>16KB 入口 + 按需读取</h2>
          <p>常驻的短规则、操作前必读的门禁，以及带 description 的索引；Agent 判断相关后自己打开文件。</p>
          <ul>
            <li>inline / always / 按需索引 三层</li>
            <li>索引 id — description + 基准目录</li>
            <li>超预算构建前直接报错</li>
          </ul>
        </div>
      </div>
      <div class="bar">
        <span class="mono">pnpm exec uilo-agents-md</span>
        <span class="mono">pnpm exec uilo-agents-md check</span>
      </div>
    </div></body></html>`,
  },
  {
    name: 'comparison.png',
    width: 1200,
    height: 1300,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:56px}
      table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid #e2e8f0;border-radius:24px;overflow:hidden;font-size:24px}
      th{background:#eef2ff;color:#1e3a8a;text-align:left;padding:22px 24px;font-size:23px;font-weight:700}
      td{padding:24px;border-top:1px solid #e2e8f0;color:#334155;vertical-align:top;line-height:1.4}
      td:first-child{font-weight:700;color:#0f172a;width:28%}
      tr.hi td{background:#f0fdf4}
      tr.hi td:first-child{color:#15803d}
      .notes{display:flex;gap:20px;flex-wrap:wrap}
      .note{flex:1;min-width:280px;background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:24px 28px;font-size:23px;color:#334155;line-height:1.5}
      .note b{color:#0f172a;display:block;margin-bottom:8px;font-size:24px}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 边界与分工</div>
      <h1>它解决哪一段？</h1>
      <table>
        <tr><th>方案</th><th>入口方式</th><th>索引性质</th><th>额外服务</th></tr>
        <tr><td>单文件 AGENTS.md</td><td>全量常驻</td><td>—</td><td>无</td></tr>
        <tr class="hi"><td>uilo-agents-md</td><td>三层读取 + 16KB 预算</td><td>确定性索引，可评审</td><td>无</td></tr>
        <tr><td>向量检索</td><td>按相似度召回</td><td>概率召回</td><td>向量库</td></tr>
        <tr><td>rulesync / Ruler</td><td>分发到各 Agent 原生格式</td><td>—</td><td>可与本工具串联</td></tr>
      </table>
      <div class="notes">
        <div class="note"><b>与 rulesync / Ruler 互补</b>先收拢成统一源并生成标准入口，再交给分发工具写到 .cursor/rules、.claude/skills 等。</div>
        <div class="note"><b>不是向量检索</b>不建向量库；把有哪些文档、去哪读、适合什么任务写进可审阅的静态入口。</div>
      </div>
      <div class="foot"><span>文档 <b>uiloorg.github.io/cli</b></span><span>GitHub <b>UiloOrg/cli-agents-md</b></span><span>MIT</span></div>
    </div></body></html>`,
  },
  {
    name: 'avatar-uilo.png',
    width: 512,
    height: 512,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .av{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:radial-gradient(440px 440px at 50% 32%,#ffffff 0%,#eef2ff 68%,#dbe5ff 100%)}
      .av svg{width:340px;height:340px}
    </style></head><body><div class="av"><svg viewBox="0 0 32 32" aria-label="Uilo"><path d="M7.5 5v14a7 7 0 0 0 7 7h3a7 7 0 0 0 7-7V5" fill="none" stroke="#5763c4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="13" y="8.5" width="6" height="6" rx="1.75" fill="#18181b"/></svg></div></body></html>`,
  },
  {
    name: 'cover-vertical.png',
    width: 1080,
    height: 1920,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(160deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:120px 80px;gap:64px;justify-content:center}
      .kicker{color:#93c5fd;font-size:40px;margin-bottom:40px}
      .kicker .dot{background:#60a5fa;width:28px;height:28px}
      h1{font-size:128px;line-height:1.08}
      .sub{font-size:52px;color:#cbd5e1;line-height:1.5;font-weight:600}
      .pill{display:inline-flex;gap:20px;flex-wrap:wrap;margin-top:20px}
      .pill span{font-size:38px;padding:14px 30px;border-radius:999px;background:rgba(96,165,250,.16);color:#bfdbfe;border:1px solid rgba(96,165,250,.35);font-weight:600}
      .foot{color:#94a3b8;font-size:34px;margin-top:70px}
      .foot b{color:#e2e8f0}
      .big{font-family:${MONO};font-size:52px;color:#fbbf24;font-weight:700}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 开源 MIT</div>
      <h1>AGENTS.md<br>太长了？</h1>
      <div class="sub">分成三层：常驻 · 必读 · 按需索引<br>Agent 需要时再读。</div>
      <div class="pill"><span>入口 16KB 预算</span><span>check 只读校验</span><span>零配置可用</span></div>
      <div class="big">pnpm exec uilo-agents-md</div>
      <div class="foot"><b>@uilo/cli-agents-md</b> · uiloorg.github.io/cli</div>
    </div></body></html>`,
  },
];

mkdirSync(HERE, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'uilo-mkt-'));
try {
  for (const page of pages) {
    const htmlFile = join(tmp, `${page.name}.html`);
    writeFileSync(htmlFile, page.html, 'utf8');
    const out = resolve(HERE, page.name);
    const r = spawnSync(
      CHROME,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--no-first-run',
        '--disable-extensions',
        '--force-device-scale-factor=1',
        `--window-size=${page.width},${page.height}`,
        `--user-data-dir=${join(tmp, 'profile')}`,
        `--screenshot=${out}`,
        `file://${htmlFile}`,
      ],
      { timeout: 60000, encoding: 'utf8' },
    );
    console.log(page.name, r.status, existsSync(out) ? 'ok' : 'missing');
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
