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
    name: 'cover-v12.png',
    width: 1080,
    height: 1920,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(160deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:120px 80px;gap:52px;justify-content:center}
      .kicker{color:#93c5fd;font-size:40px;margin-bottom:28px}
      .kicker .dot{background:#60a5fa;width:28px;height:28px}
      h1{font-size:118px;line-height:1.12;font-weight:800}
      h1 .y{color:#fbbf24}
      .sub{font-size:52px;color:#cbd5e1;line-height:1.5;font-weight:700}
      .tag{display:inline-block;font-size:38px;padding:14px 30px;border-radius:999px;background:rgba(96,165,250,.18);color:#bfdbfe;border:1px solid rgba(96,165,250,.4);font-weight:700}
      .foot{color:#94a3b8;font-size:32px;margin-top:60px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md Builder</div>
      <h1>500 行<br>AGENTS.md<br><span class="y">让 Agent 装瞎？</span></h1>
      <div class="sub">3 层读取，砍回 16KB</div>
      <div><span class="tag">公开演示 · 29 秒</span></div>
      <div class="foot"><b>Uilo CLI · 开源 MIT</b></div>
    </div></body></html>`,
  },
  {
    name: 'cover-v11.png',
    width: 1080,
    height: 1920,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(160deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:120px 80px;gap:52px;justify-content:center}
      .kicker{color:#93c5fd;font-size:40px;margin-bottom:28px}
      .kicker .dot{background:#60a5fa;width:28px;height:28px}
      h1{font-size:118px;line-height:1.12;font-weight:800}
      h1 .y{color:#fbbf24}
      .sub{font-size:52px;color:#cbd5e1;line-height:1.5;font-weight:700}
      .tag{display:inline-block;font-size:38px;padding:14px 30px;border-radius:999px;background:rgba(96,165,250,.18);color:#bfdbfe;border:1px solid rgba(96,165,250,.4);font-weight:700}
      .foot{color:#94a3b8;font-size:32px;margin-top:60px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md Builder</div>
      <h1>AGENTS.md<br>太长？<br><span class="y">砍到 16KB</span></h1>
      <div class="sub">3 层读取：常驻 · 必读 · 按需索引</div>
      <div><span class="tag">1 分钟看懂</span></div>
      <div class="foot"><b>Uilo CLI · 开源 MIT</b></div>
    </div></body></html>`,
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
      <div class="foot"><b>Uilo CLI · 开源 MIT</b></div>
    </div></body></html>`,
  },
  {
    name: 'cover-v12-3x4.png',
    width: 1080,
    height: 1440,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(160deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:70px 76px;gap:24px;justify-content:center}
      .kicker{color:#93c5fd;font-size:34px;margin-bottom:10px}
      .kicker .dot{background:#60a5fa;width:24px;height:24px}
      h1{font-size:96px;line-height:1.08;font-weight:800}
      h1 .y{color:#fbbf24}
      .sub{font-size:44px;color:#cbd5e1;line-height:1.4;font-weight:700}
      .tag{display:inline-block;font-size:32px;padding:10px 24px;border-radius:999px;background:rgba(96,165,250,.18);color:#bfdbfe;border:1px solid rgba(96,165,250,.4);font-weight:700}
      .foot{color:#94a3b8;font-size:28px;margin-top:28px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md Builder</div>
      <h1>500 行<br>AGENTS.md<br><span class="y">让 Agent 装瞎？</span></h1>
      <div class="sub">3 层读取，砍回 16KB</div>
      <div><span class="tag">公开演示 · 29 秒</span></div>
      <div class="foot"><b>Uilo CLI · 开源 MIT</b></div>
    </div></body></html>`,
  },
  {
    name: 'cover-v11-3x4.png',
    width: 1080,
    height: 1440,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(160deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:70px 76px;gap:24px;justify-content:center}
      .kicker{color:#93c5fd;font-size:34px;margin-bottom:10px}
      .kicker .dot{background:#60a5fa;width:24px;height:24px}
      h1{font-size:96px;line-height:1.08;font-weight:800}
      h1 .y{color:#fbbf24}
      .sub{font-size:44px;color:#cbd5e1;line-height:1.4;font-weight:700}
      .tag{display:inline-block;font-size:32px;padding:10px 24px;border-radius:999px;background:rgba(96,165,250,.18);color:#bfdbfe;border:1px solid rgba(96,165,250,.4);font-weight:700}
      .foot{color:#94a3b8;font-size:28px;margin-top:28px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md Builder</div>
      <h1>AGENTS.md<br>太长？<br><span class="y">砍到 16KB</span></h1>
      <div class="sub">3 层读取：常驻 · 必读 · 按需索引</div>
      <div><span class="tag">1 分钟看懂</span></div>
      <div class="foot"><b>Uilo CLI · 开源 MIT</b></div>
    </div></body></html>`,
  },
  {
    name: 'cover-v13.png',
    width: 1080,
    height: 1920,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(160deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:120px 80px;gap:48px;justify-content:center}
      .kicker{color:#93c5fd;font-size:40px;margin-bottom:20px}
      .kicker .dot{background:#60a5fa;width:28px;height:28px}
      h1{font-size:112px;line-height:1.1;font-weight:800}
      h1 .y{color:#fbbf24}
      .bubble{display:inline-block;background:#fbbf24;color:#0b1220;font-size:58px;font-weight:800;padding:12px 34px;border-radius:26px 26px 26px 6px;transform:rotate(-2deg);margin-top:8px}
      .sub{font-size:46px;color:#cbd5e1;line-height:1.45;font-weight:700}
      .tag{display:inline-block;font-size:36px;padding:12px 28px;border-radius:999px;background:rgba(96,165,250,.18);color:#bfdbfe;border:1px solid rgba(96,165,250,.4);font-weight:700}
      .foot{color:#94a3b8;font-size:32px;margin-top:52px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md Builder</div>
      <h1>500 行规则<br><span class="y">AI：我只看</span><br><span class="y">前 3 行？</span></h1>
      <div class="bubble">不是模型笨，是规则太长</div>
      <div class="sub">3 层读取 · 16KB 入口 · 模板抄走</div>
      <div><span class="tag">30 秒看懂 · 开源 MIT</span></div>
      <div class="foot"><b>Uilo CLI · 开源 MIT</b></div>
    </div></body></html>`,
  },
  {
    name: 'cover-v13-3x4.png',
    width: 1080,
    height: 1440,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(160deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:64px 72px;gap:24px;justify-content:center}
      .kicker{color:#93c5fd;font-size:32px;margin-bottom:8px}
      .kicker .dot{background:#60a5fa;width:24px;height:24px}
      h1{font-size:88px;line-height:1.08;font-weight:800}
      h1 .y{color:#fbbf24}
      .bubble{display:inline-block;background:#fbbf24;color:#0b1220;font-size:42px;font-weight:800;padding:8px 24px;border-radius:20px 20px 20px 4px;transform:rotate(-2deg)}
      .sub{font-size:40px;color:#cbd5e1;line-height:1.35;font-weight:700}
      .tag{display:inline-block;font-size:30px;padding:8px 22px;border-radius:999px;background:rgba(96,165,250,.18);color:#bfdbfe;border:1px solid rgba(96,165,250,.4);font-weight:700}
      .foot{color:#94a3b8;font-size:28px;margin-top:20px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md Builder</div>
      <h1>500 行规则<br><span class="y">AI：我只看前 3 行？</span></h1>
      <div class="bubble">不是模型笨，是规则太长</div>
      <div class="sub">3 层读取 · 16KB 入口 · 模板抄走</div>
      <div><span class="tag">30 秒看懂 · 开源 MIT</span></div>
      <div class="foot"><b>Uilo CLI · 开源 MIT</b></div>
    </div></body></html>`,
  },
  {
    name: 'cover-devto-v13.png',
    width: 1200,
    height: 504,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(120deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:56px 72px;gap:14px;justify-content:center}
      .kicker{color:#93c5fd;font-size:26px}
      .kicker .dot{background:#60a5fa;width:20px;height:20px}
      h1{font-size:62px;line-height:1.1;font-weight:800}
      h1 .y{color:#fbbf24}
      .sub{font-size:30px;color:#cbd5e1;font-weight:600}
      .foot{font-size:22px;color:#94a3b8;margin-top:6px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md Builder</div>
      <h1>500 行规则，AI 只看了<span class="y">前 3 行？</span></h1>
      <div class="sub">3 层读取 · 16KB 入口硬预算 · 开源 MIT</div>
      <div class="foot"><b>uiloorg.github.io/cli</b> · GitHub UiloOrg/cli-agents-md</div>
    </div></body></html>`,
  },
  {
    name: 'cover-juejin-v13.png',
    width: 1200,
    height: 800,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(140deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:70px 76px;gap:20px;justify-content:center}
      .kicker{color:#93c5fd;font-size:30px}
      .kicker .dot{background:#60a5fa;width:22px;height:22px}
      h1{font-size:86px;line-height:1.1;font-weight:800}
      h1 .y{color:#fbbf24}
      .sub{font-size:38px;color:#cbd5e1;font-weight:700}
      .foot{font-size:26px;color:#94a3b8;margin-top:12px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md Builder</div>
      <h1>Claude Code 规则总读错？<br><span class="y">description 的 5 个写法</span></h1>
      <div class="sub">按需索引 = 路由表 · 16KB 入口预算 · 开源 MIT</div>
      <div class="foot"><b>uiloorg.github.io/cli</b> · GitHub UiloOrg/cli-agents-md</div>
    </div></body></html>`,
  },
  {
    name: 'xiaohongshu-3layer.png',
    width: 1080,
    height: 1440,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{padding:64px 64px;gap:26px;background:radial-gradient(900px 500px at 90% -10%,#fef3c7 0%,transparent 60%),#f8fafc}
      .kicker{font-size:30px}
      h1{font-size:76px;line-height:1.1}
      h1 small{font-size:34px;color:#475569;margin-top:10px}
      .tier{display:grid;grid-template-columns:84px 1fr;gap:22px;align-items:center;padding:26px 30px;border-radius:26px;background:#fff;border:1px solid #e2e8f0;box-shadow:0 12px 30px rgba(15,23,42,.06)}
      .tier .num{width:84px;height:84px;border-radius:22px;display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:800;color:#fff;font-family:${MONO}}
      .tier h2{font-size:40px;font-weight:800}
      .tier p{font-size:28px;color:#475569;margin-top:6px;line-height:1.35}
      .t1 .num{background:#4f7cff}.t2 .num{background:#0ea5e9}.t3 .num{background:#22c55e}
      .bar{background:#0f172a;color:#e2e8f0;border-radius:20px;padding:22px 28px;font-size:28px;display:flex;gap:18px;flex-wrap:wrap}
      .bar b{color:#fbbf24}
      .foot{margin-top:auto;font-size:26px;color:#64748b;display:flex;justify-content:space-between}
      .foot b{color:#0f172a}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 开源 MIT</div>
      <h1>AGENTS.md 太长？<small>3 层拆解法，直接抄作业</small></h1>
      <div class="tier t1"><div class="num">01</div><div><h2>inline · 常驻红线</h2><p>短规则直接写进入口正文，每次都在眼前</p></div></div>
      <div class="tier t2"><div class="num">02</div><div><h2>always · 必读门禁</h2><p>操作前先读，绝对路径 + 启动必读清单</p></div></div>
      <div class="tier t3"><div class="num">03</div><div><h2>按需索引 · on-demand</h2><p>id + description，相关才读全文</p></div></div>
      <div class="bar"><span>入口 <b>16KB</b> 硬预算</span><span>超出直接报错</span><span>check 只读校验</span></div>
      <div class="foot"><span><b>Uilo CLI · AGENTS.md Builder</b></span><span>开源 MIT</span></div>
    </div></body></html>`,
  },
  {
    name: 'three-tier-model-en.png',
    width: 1200,
    height: 1400,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:58px}
      h1 small{font-size:26px}
      .tier{display:grid;grid-template-columns:90px 1fr;gap:26px;align-items:start}
      .tier .num{width:90px;height:90px;border-radius:24px;display:flex;align-items:center;justify-content:center;
        font-size:38px;font-weight:800;color:#fff;font-family:${MONO}}
      .tier h2{font-size:34px;font-weight:800;letter-spacing:-.01em}
      .tier .tag{font-size:21px;color:#64748b;margin-top:6px}
      .tier p{font-size:23px;color:#334155;margin-top:12px;line-height:1.45}
      .chips{margin-top:12px;display:flex;gap:10px;flex-wrap:wrap}
      .chip{font-size:19px;padding:6px 14px}
      .t1 .num{background:#4f7cff}.t2 .num{background:#0ea5e9}.t3 .num{background:#22c55e}
      .t1 .chip{background:#eef2ff;color:#3b5bdb}.t2 .chip{background:#e0f2fe;color:#0369a1}.t3 .chip{background:#dcfce7;color:#15803d}
      .bar{background:#0f172a;color:#e2e8f0;border-radius:20px;padding:22px 28px;font-size:21px;display:flex;gap:18px;flex-wrap:wrap}
      .bar b{color:#93c5fd}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · @uilo/cli-agents-md</div>
      <h1>The 3-tier AGENTS.md model<small>Keep only essentials inline; read the rest on demand</small></h1>
      <div class="card tier t1"><div class="num">01</div><div>
        <h2>inline · always in entry</h2><div class="tag">Written directly into AGENTS.md / CLAUDE.md</div>
        <p>Shipped in the system prompt with top priority — never trimmed by routine context compaction.</p>
        <div class="chips"><span class="chip">red lines</span><span class="chip">project notes</span><span class="chip">short rules</span></div>
      </div></div>
      <div class="card tier t2"><div class="num">02</div><div>
        <h2>always · must-read gates</h2><div class="tag">Listed at the top with absolute file paths</div>
        <p>The agent reads them as a tool result before acting.</p>
        <div class="chips"><span class="chip">core rules</span><span class="chip">release flow</span><span class="chip">test discipline</span></div>
      </div></div>
      <div class="card tier t3"><div class="num">03</div><div>
        <h2>on-demand index</h2><div class="tag">id — description + base directory per group</div>
        <p>The agent scans descriptions and opens only the files that match the task.</p>
        <div class="chips"><span class="chip">component specs</span><span class="chip">domain refs</span><span class="chip">skills</span></div>
      </div></div>
      <div class="bar"><span>Entry budget <b>16KB</b> (rules.limit)</span><span>Index excluded from budget</span><span>Idempotent build</span><span>Read-only check</span></div>
    </div></body></html>`,
  },
  {
    name: 'before-after-en.png',
    width: 1200,
    height: 1200,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:54px}
      .cols{display:grid;grid-template-columns:1fr 1fr;gap:28px;flex:1}
      .col{border-radius:28px;padding:32px;display:flex;flex-direction:column;gap:16px}
      .bad{background:#fff1f2;border:1px solid #fecdd3}
      .good{background:#f0fdf4;border:1px solid #bbf7d0}
      .col h2{font-size:30px;display:flex;align-items:center;gap:12px}
      .bad h2{color:#be123c}.good h2{color:#15803d}
      .badge{width:42px;height:42px;border-radius:14px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:24px;font-weight:800}
      .bad .badge{background:#f43f5e}.good .badge{background:#22c55e}
      .col p{font-size:22px;line-height:1.5;color:#334155}
      .col ul{list-style:none;display:flex;flex-direction:column;gap:10px}
      .col li{font-size:21px;line-height:1.35;padding:10px 14px;border-radius:14px;background:rgba(255,255,255,.7);border:1px solid rgba(15,23,42,.06)}
      .col .mono{font-size:19px}
      .bar{display:flex;gap:16px;flex-wrap:wrap}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · before / after</div>
      <h1>AGENTS.md before &amp; after</h1>
      <div class="cols">
        <div class="col bad">
          <h2><span class="badge">✗</span>500-line entry</h2>
          <p>Loaded in full on every task; red lines get diluted by unrelated content. Move docs to docs/ and the agent no longer knows what exists or where to read.</p>
          <ul>
            <li>Longer entry, buried priorities</li>
            <li>Rules moved out of sight get lost</li>
            <li>No CI-verifiable rule budget</li>
          </ul>
        </div>
        <div class="col good">
          <h2><span class="badge">✓</span>16KB entry + on-demand</h2>
          <p>Short inline rules, must-read gates before risky work, and a description-based index. The agent opens what it needs.</p>
          <ul>
            <li>inline / always / on-demand tiers</li>
            <li>Index: id — description + base dir</li>
            <li>Build fails before over budget</li>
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
    name: 'cover-devto-v13-en.png',
    width: 1200,
    height: 504,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(120deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:48px 64px;gap:10px;justify-content:center}
      .kicker{color:#93c5fd;font-size:24px}
      .kicker .dot{background:#60a5fa;width:20px;height:20px}
      h1{font-size:50px;line-height:1.1;font-weight:800}
      h1 .y{color:#fbbf24}
      .sub{font-size:26px;color:#cbd5e1;font-weight:600}
      .foot{font-size:20px;color:#94a3b8;margin-top:4px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md Builder</div>
      <h1>Your AGENTS.md is <span class="y">500 lines.</span><br>Your coding agent reads only the <span class="y">first 3?</span></h1>
      <div class="sub">3 read levels · 16KB entry budget · MIT open source</div>
      <div class="foot"><b>uiloorg.github.io/cli</b> · GitHub UiloOrg/cli-agents-md</div>
    </div></body></html>`,
  },
  {
    name: 'test-results-zh.png',
    width: 1200,
    height: 1280,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:52px}
      h1 small{font-size:25px}
      table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid #e2e8f0;border-radius:24px;overflow:hidden;font-size:23px}
      th{background:#eef2ff;color:#1e3a8a;text-align:left;padding:20px 22px;font-size:21px;font-weight:700}
      td{padding:22px;border-top:1px solid #e2e8f0;color:#334155;vertical-align:middle;line-height:1.35}
      td:first-child{font-weight:700;color:#0f172a;width:31%}
      .good{color:#15803d;font-weight:800}
      .bad{color:#be123c;font-weight:800}
      .hl{background:#fefce8}
      .notes{display:flex;gap:20px;flex-wrap:wrap}
      .note{flex:1;min-width:280px;background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:22px 26px;font-size:22px;color:#334155;line-height:1.45}
      .note b{color:#0f172a;display:block;margin-bottom:8px;font-size:23px}
      .foot{margin-top:0}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md 实测</div>
      <h1>45 次实测：500 行单文件 vs 三层入口<small>同一套 17 份规则（24KB）、3 个任务、每组 5 次；模型 DeepSeek-V4.1-Flash</small></h1>
      <table>
        <tr><th>规则布局</th><th>规则通过率</th><th>首轮 prompt</th><th>平均轮数</th></tr>
        <tr><td>500 行单文件（23.7KB）</td><td class="good">100%（120/120）</td><td>6,245 tokens</td><td>1.27</td></tr>
        <tr class="hl"><td>三层入口（3.8KB）</td><td class="good">100%（120/120）</td><td class="good">1,462 tokens（-77%）</td><td>4.07</td></tr>
        <tr><td>只拆文档、无索引（1.2KB）</td><td class="bad">69%（83/120）</td><td>765 tokens</td><td>1.67</td></tr>
      </table>
      <div class="notes">
        <div class="note"><b>500 行不是问题</b>单文件 120 项检查全部通过：强模型仍能读到深层规则。</div>
        <div class="note"><b>“看不见”才是问题</b>规则搬去 docs/ 却没有索引/门禁，错误码、测试规范、i18n key 全丢。</div>
      </div>
      <div class="foot"><span><b>Uilo CLI · AGENTS.md Builder</b></span><span>开源 MIT</span><span>基线入口 16KB 硬预算</span></div>
    </div></body></html>`,
  },
  {
    name: 'test-results-en.png',
    width: 1200,
    height: 1280,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:48px}
      h1 small{font-size:23px}
      table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid #e2e8f0;border-radius:24px;overflow:hidden;font-size:22px}
      th{background:#eef2ff;color:#1e3a8a;text-align:left;padding:20px 22px;font-size:20px;font-weight:700}
      td{padding:22px;border-top:1px solid #e2e8f0;color:#334155;vertical-align:middle;line-height:1.35}
      td:first-child{font-weight:700;color:#0f172a;width:33%}
      .good{color:#15803d;font-weight:800}
      .bad{color:#be123c;font-weight:800}
      .hl{background:#fefce8}
      .notes{display:flex;gap:18px;flex-wrap:wrap}
      .note{flex:1;min-width:270px;background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:20px 24px;font-size:20px;color:#334155;line-height:1.45}
      .note b{color:#0f172a;display:block;margin-bottom:8px;font-size:21px}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md benchmark</div>
      <h1>45 test runs: 500-line AGENTS.md vs a 16KB three-tier entry<small>Same 17 rule docs (24KB), 3 tasks, 5 runs per cell; model: DeepSeek-V4.1-Flash</small></h1>
      <table>
        <tr><th>Layout</th><th>Rule pass rate</th><th>First prompt</th><th>Avg rounds</th></tr>
        <tr><td>500-line single file (23.7KB)</td><td class="good">100% (120/120)</td><td>6,245 tokens</td><td>1.27</td></tr>
        <tr class="hl"><td>Three-tier entry (3.8KB)</td><td class="good">100% (120/120)</td><td class="good">1,462 tokens (-77%)</td><td>4.07</td></tr>
        <tr><td>Docs moved out, no index (1.2KB)</td><td class="bad">69% (83/120)</td><td>765 tokens</td><td>1.67</td></tr>
      </table>
      <div class="notes">
        <div class="note"><b>500 lines was not the problem</b>The single file passed all 120 checks — the model still followed buried rules.</div>
        <div class="note"><b>Invisible rules were</b>After moving docs out without an index or gate, error codes, test rules and i18n keys were missed.</div>
      </div>
      <div class="foot"><span><b>Uilo CLI · AGENTS.md Builder</b></span><span>MIT open source</span><span>Hard entry budget: 16KB</span></div>
    </div></body></html>`,
  },
  {
    name: 'cover-flagship-zh.png',
    width: 1200,
    height: 800,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(140deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:64px 72px;gap:16px;justify-content:center}
      .kicker{color:#93c5fd;font-size:28px}
      .kicker .dot{background:#60a5fa;width:20px;height:20px}
      h1{font-size:78px;line-height:1.12;font-weight:800}
      h1 .y{color:#fbbf24}
      .sub{font-size:34px;color:#cbd5e1;font-weight:700}
      .pill{display:inline-block;font-size:24px;padding:10px 22px;border-radius:999px;background:rgba(96,165,250,.18);color:#bfdbfe;border:1px solid rgba(96,165,250,.4);font-weight:700}
      .foot{font-size:24px;color:#94a3b8;margin-top:8px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 45 次实测</div>
      <h1>500 行 AGENTS.md<br><span class="y">不是模型变笨的原因</span></h1>
      <div class="sub">真正翻车的是：规则搬进 docs/ 却没索引</div>
      <div><span class="pill">单文件 100% · 三层 100% · 无索引 69%</span></div>
      <div class="foot"><b>Uilo CLI · 开源 MIT</b> · 16KB 入口硬预算</div>
    </div></body></html>`,
  },
  {
    name: 'cover-flagship-en.png',
    width: 1200,
    height: 504,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(120deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:44px 60px;gap:10px;justify-content:center}
      .kicker{color:#93c5fd;font-size:24px}
      .kicker .dot{background:#60a5fa;width:20px;height:20px}
      h1{font-size:52px;line-height:1.1;font-weight:800}
      h1 .y{color:#fbbf24}
      .sub{font-size:26px;color:#cbd5e1;font-weight:600}
      .foot{font-size:20px;color:#94a3b8;margin-top:4px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 45 test runs</div>
      <h1>A 500-line AGENTS.md wasn't the problem.<br><span class="y">Invisible rules were.</span></h1>
      <div class="sub">Single file 100% · Three-tier 100% (-77% first prompt) · Docs with no index 69%</div>
      <div class="foot"><b>uiloorg.github.io/cli</b> · GitHub UiloOrg/cli-agents-md</div>
    </div></body></html>`,
  },
  {
    name: 'cover-wechat-zh.png',
    width: 1080,
    height: 460,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(120deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:36px 52px;gap:10px;justify-content:center}
      .kicker{color:#93c5fd;font-size:24px}
      .kicker .dot{background:#60a5fa;width:18px;height:18px}
      h1{font-size:56px;line-height:1.08;font-weight:800}
      h1 .y{color:#fbbf24}
      .sub{font-size:27px;color:#cbd5e1;font-weight:700}
      .pill{display:inline-block;font-size:22px;padding:6px 16px;border-radius:999px;background:rgba(96,165,250,.18);color:#bfdbfe;border:1px solid rgba(96,165,250,.4);font-weight:700}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 45 次实测</div>
      <h1>500 行 AGENTS.md 不是元凶，<span class="y">规则“看不见”才是</span></h1>
      <div class="sub">单文件 120/120 全过 · 只拆文档无索引只剩 69%</div>
      <div><span class="pill">首轮 token 降 77% · 附配置</span></div>
    </div></body></html>`,
  },
  {
    name: 'cover-flagship-3x4-zh.png',
    width: 1080,
    height: 1440,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(160deg,#0b1220 0%,#14224a 55%,#1e3a8a 100%);color:#f8fafc;padding:70px 72px;gap:26px;justify-content:center}
      .kicker{color:#93c5fd;font-size:32px}
      .kicker .dot{background:#60a5fa;width:24px;height:24px}
      h1{font-size:92px;line-height:1.1;font-weight:800}
      h1 .y{color:#fbbf24}
      .bubble{display:inline-block;background:#fbbf24;color:#0b1220;font-size:44px;font-weight:800;padding:10px 26px;border-radius:22px 22px 22px 6px;transform:rotate(-2deg)}
      .sub{font-size:40px;color:#cbd5e1;line-height:1.4;font-weight:700}
      .tag{display:inline-block;font-size:30px;padding:8px 22px;border-radius:999px;background:rgba(96,165,250,.18);color:#bfdbfe;border:1px solid rgba(96,165,250,.4);font-weight:700}
      .foot{color:#94a3b8;font-size:28px;margin-top:14px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 45 次实测</div>
      <h1>500 行 AGENTS.md<br><span class="y">不是元凶</span></h1>
      <div class="bubble">规则“看不见”才是</div>
      <div class="sub">单文件 120/120 全过<br>只拆文档无索引只剩 69%</div>
      <div><span class="tag">首轮 token 降 77% · 附配置</span></div>
      <div class="foot"><b>Uilo CLI · 开源 MIT</b></div>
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
