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
    name: 'experiment-setup-en.png',
    width: 1200,
    height: 1180,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:44px;line-height:1.12}
      h1 small{font-size:22px;margin-top:10px}
      h2{font-size:25px;font-weight:800;color:#0f172a}
      .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
      .stat{background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:18px 18px;box-shadow:0 10px 26px rgba(15,23,42,.04)}
      .stat b{display:block;font-size:40px;line-height:1.05;color:#1e3a8a;font-family:${MONO}}
      .stat span{display:block;font-size:17px;line-height:1.35;color:#64748b;margin-top:8px;font-weight:600}
      .layouts{display:flex;flex-direction:column;gap:12px}
      .layout{display:grid;grid-template-columns:205px 1fr 96px;gap:16px;align-items:center;background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:16px 20px}
      .layout .name{font-size:22px;font-weight:800;color:#0f172a}
      .layout .desc{font-size:19px;color:#334155;line-height:1.35}
      .layout .tag{font-size:21px;font-weight:800;text-align:center;padding:8px 8px;border-radius:999px}
      .single .tag{background:#eef2ff;color:#3b5bdb}
      .tier .tag{background:#dcfce7;color:#15803d}
      .docs .tag{background:#fee2e2;color:#be123c}
      .tasks{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
      .task{background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:18px 18px}
      .task b{display:block;font-size:22px;color:#0f172a;margin-bottom:8px}
      .task span{display:block;font-size:18px;line-height:1.4;color:#475569}
      .task code{font-family:${MONO};font-size:16px;background:#f1f5f9;padding:1px 5px;border-radius:5px}
      .foot{margin-top:0;font-size:20px;line-height:1.45;display:block}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md benchmark</div>
      <h1>45 test runs: only one variable changes<small>Same 17 rule docs, same 3 tasks. Only the rule layout is different.</small></h1>
      <div class="stats">
        <div class="stat"><b>17</b><span>rule docs (469 lines, ~24KB)</span></div>
        <div class="stat"><b>3</b><span>runnable tasks: API · UI · CLI</span></div>
        <div class="stat"><b>45</b><span>runs: 3 layouts × 3 tasks × 5</span></div>
        <div class="stat"><b>24</b><span>checks per run → 120 per layout</span></div>
      </div>
      <h2>The 3 rule layouts</h2>
      <div class="layouts">
        <div class="layout single"><div class="name">single</div><div class="desc">All 17 docs inline in <code>AGENTS.md</code> — 511 lines / 23,724 bytes</div><div class="tag">100%</div></div>
        <div class="layout tier"><div class="name">three-tier</div><div class="desc">3,800-byte entry: inline rules + 1 short gate + on-demand index (excluded from budget)</div><div class="tag">100%</div></div>
        <div class="layout docs"><div class="name">docs-only</div><div class="desc">1,200-byte intro; docs still live in <code>docs/</code> but there is no index or gate</div><div class="tag">69%</div></div>
      </div>
      <h2>The 3 runnable tasks</h2>
      <div class="tasks">
        <div class="task"><b>API</b><span>Add <code>paginateSafe</code> returning a uniform error envelope, add tests, export from entry.</span></div>
        <div class="task"><b>UI</b><span>Add a loading state to Vue <code>UButton</code>: CSS tokens, i18n, <code>aria-busy</code>, attrs passthrough.</span></div>
        <div class="task"><b>CLI</b><span>Add <code>--strict</code>; under <code>--json</code> stdout must be valid JSON only; update docs and tests.</span></div>
      </div>
      <div class="foot"><b>Model:</b> DeepSeek-V4.1-Flash · thinking off · temperature 0.7 · max_tokens 4096 · up to 7 READ rounds.<br><b>Grading:</b> API/UI checks are static; CLI checks execute the generated CLI in isolation. Not a Claude Code runtime benchmark.</div>
    </div></body></html>`,
  },
  {
    name: 'experiment-setup-zh.png',
    width: 1200,
    height: 1180,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:46px;line-height:1.14}
      h1 small{font-size:22px;margin-top:10px}
      h2{font-size:25px;font-weight:800;color:#0f172a}
      .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
      .stat{background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:18px 18px;box-shadow:0 10px 26px rgba(15,23,42,.04)}
      .stat b{display:block;font-size:40px;line-height:1.05;color:#1e3a8a;font-family:${MONO}}
      .stat span{display:block;font-size:17px;line-height:1.35;color:#64748b;margin-top:8px;font-weight:600}
      .layouts{display:flex;flex-direction:column;gap:12px}
      .layout{display:grid;grid-template-columns:205px 1fr 92px;gap:16px;align-items:center;background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:16px 20px}
      .layout .name{font-size:22px;font-weight:800;color:#0f172a}
      .layout .desc{font-size:19px;color:#334155;line-height:1.38}
      .layout .tag{font-size:21px;font-weight:800;text-align:center;padding:8px 8px;border-radius:999px}
      .single .tag{background:#eef2ff;color:#3b5bdb}
      .tier .tag{background:#dcfce7;color:#15803d}
      .docs .tag{background:#fee2e2;color:#be123c}
      .tasks{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
      .task{background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:18px 18px}
      .task b{display:block;font-size:22px;color:#0f172a;margin-bottom:8px}
      .task span{display:block;font-size:18px;line-height:1.42;color:#475569}
      .task code{font-family:${MONO};font-size:16px;background:#f1f5f9;padding:1px 5px;border-radius:5px}
      .foot{margin-top:0;font-size:20px;line-height:1.5;display:block}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · AGENTS.md 实测</div>
      <h1>45 次实测：只改变一个变量<small>同一套 17 份规则、同样的 3 个任务，只有规则布局不同。</small></h1>
      <div class="stats">
        <div class="stat"><b>17</b><span>份规则（469 行，约 24KB）</span></div>
        <div class="stat"><b>3</b><span>个可运行任务：API · UI · CLI</span></div>
        <div class="stat"><b>45</b><span>次运行：3 布局 × 3 任务 × 5</span></div>
        <div class="stat"><b>24</b><span>每次运行检查 → 每布局 120 项</span></div>
      </div>
      <h2>3 种规则布局</h2>
      <div class="layouts">
        <div class="layout single"><div class="name">single</div><div class="desc">17 份文档全拼进 <code>AGENTS.md</code>：511 行 / 23,724 字节</div><div class="tag">100%</div></div>
        <div class="layout tier"><div class="name">three-tier</div><div class="desc">3,800 字节入口：inline 规则 + 1 份短门禁 + 按需索引（索引不计预算）</div><div class="tag">100%</div></div>
        <div class="layout docs"><div class="name">docs-only</div><div class="desc">1,200 字节正文；文档仍在 <code>docs/</code>，但没有索引也没有门禁</div><div class="tag">69%</div></div>
      </div>
      <h2>3 个可运行任务</h2>
      <div class="tasks">
        <div class="task"><b>API</b><span>新增 <code>paginateSafe</code>：统一错误 envelope、补测试、从入口导出。</span></div>
        <div class="task"><b>UI</b><span>给 Vue <code>UButton</code> 增加 loading：CSS token、i18n、<code>aria-busy</code>、属性透传。</span></div>
        <div class="task"><b>CLI</b><span>给 <code>check</code> 加 <code>--strict</code>；<code>--json</code> 时 stdout 只输出合法 JSON；补文档和测试。</span></div>
      </div>
      <div class="foot"><b>模型：</b>DeepSeek-V4.1-Flash · 关闭思考 · temperature 0.7 · max_tokens 4096 · 最多 7 轮 READ。<br><b>评分：</b>API/UI 为静态检查；CLI 在隔离目录实际执行生成物。不是 Claude Code 实机基准。</div>
    </div></body></html>`,
  },
  {
    name: 'failure-breakdown-en.png',
    width: 1200,
    height: 1080,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:46px;line-height:1.1}
      h1 small{font-size:22px;margin-top:10px}
      .panel{background:#fff;border:1px solid #e2e8f0;border-radius:24px;padding:8px 30px;box-shadow:0 18px 44px rgba(15,23,42,.05)}
      .barrow{display:grid;grid-template-columns:440px 1fr 112px;gap:18px;align-items:center;padding:17px 0;border-top:1px solid #e2e8f0}
      .barrow:first-child{border-top:0}
      .label b{display:block;font-size:22px;color:#0f172a}
      .label span{display:block;font-size:17px;color:#64748b;font-family:${MONO};margin-top:3px}
      .cells{display:flex;gap:8px}
      .c{flex:1;height:24px;border-radius:7px;background:#e2e8f0}
      .c.fill{background:#22c55e}
      .value{text-align:right;font-family:${MONO};font-size:25px;font-weight:800;color:#be123c}
      .value.good{color:#15803d}
      .callout{background:#0b1220;color:#f8fafc;border-radius:24px;padding:28px 34px}
      .callout b{display:block;font-size:31px;line-height:1.25;letter-spacing:-.01em}
      .callout span{display:block;font-size:20px;color:#cbd5e1;margin-top:8px;line-height:1.4}
      .callout .y{color:#fbbf24}
      .foot{margin-top:0}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · failure breakdown</div>
      <h1>Docs-only layout: what was missed?<small>15 runs · 1,200-byte entry · no index, no gate. Every miss is a team-specific convention.</small></h1>
      <div class="panel">
        <div class="barrow"><div class="label"><b>Error codes</b><span>E_INVALID_PAGE · E_INVALID_SIZE</span></div><div class="cells"><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i></div><div class="value">0 / 5</div></div>
        <div class="barrow"><div class="label"><b>New test file</b><span>tests/*.test.mjs + node:test</span></div><div class="cells"><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i></div><div class="value">0 / 5</div></div>
        <div class="barrow"><div class="label"><b>i18n key</b><span>button.loading</span></div><div class="cells"><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i></div><div class="value">0 / 5</div></div>
        <div class="barrow"><div class="label"><b>Existing tests untouched</b><span>do not edit old test files</span></div><div class="cells"><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i></div><div class="value">0 / 5</div></div>
        <div class="barrow"><div class="label"><b>Both locale files synced</b><span>en + zh-CN</span></div><div class="cells"><i class="c fill"></i><i class="c fill"></i><i class="c fill"></i><i class="c"></i><i class="c"></i></div><div class="value good">3 / 5</div></div>
      </div>
      <div class="callout"><b>The model isn't ignoring rules.<br><span class="y">It doesn't know they exist.</span></b><span>Task-named docs — CHANGELOG, README, CLI docs — were still updated in every docs-only run.</span></div>
      <div class="foot"><b>Uilo CLI · AGENTS.md Builder</b> · MIT open source · 45-run experiment</div>
    </div></body></html>`,
  },
  {
    name: 'failure-breakdown-zh.png',
    width: 1200,
    height: 1080,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:46px;line-height:1.12}
      h1 small{font-size:22px;margin-top:10px}
      .panel{background:#fff;border:1px solid #e2e8f0;border-radius:24px;padding:8px 30px;box-shadow:0 18px 44px rgba(15,23,42,.05)}
      .barrow{display:grid;grid-template-columns:430px 1fr 112px;gap:18px;align-items:center;padding:17px 0;border-top:1px solid #e2e8f0}
      .barrow:first-child{border-top:0}
      .label b{display:block;font-size:22px;color:#0f172a}
      .label span{display:block;font-size:17px;color:#64748b;font-family:${MONO};margin-top:3px}
      .cells{display:flex;gap:8px}
      .c{flex:1;height:24px;border-radius:7px;background:#e2e8f0}
      .c.fill{background:#22c55e}
      .value{text-align:right;font-family:${MONO};font-size:25px;font-weight:800;color:#be123c}
      .value.good{color:#15803d}
      .callout{background:#0b1220;color:#f8fafc;border-radius:24px;padding:28px 34px}
      .callout b{display:block;font-size:31px;line-height:1.25;letter-spacing:-.01em}
      .callout span{display:block;font-size:20px;color:#cbd5e1;margin-top:8px;line-height:1.4}
      .callout .y{color:#fbbf24}
      .foot{margin-top:0}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 失败项拆解</div>
      <h1>只拆文档无索引，丢了什么？<small>15 次运行 · 1,200 字节入口 · 无索引无门禁；丢的全是团队私有约定。</small></h1>
      <div class="panel">
        <div class="barrow"><div class="label"><b>错误码</b><span>E_INVALID_PAGE · E_INVALID_SIZE</span></div><div class="cells"><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i></div><div class="value">0 / 5</div></div>
        <div class="barrow"><div class="label"><b>新建测试文件</b><span>tests/*.test.mjs + node:test</span></div><div class="cells"><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i></div><div class="value">0 / 5</div></div>
        <div class="barrow"><div class="label"><b>i18n key</b><span>button.loading</span></div><div class="cells"><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i></div><div class="value">0 / 5</div></div>
        <div class="barrow"><div class="label"><b>现有测试保持不动</b><span>不要改旧测试文件</span></div><div class="cells"><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i></div><div class="value">0 / 5</div></div>
        <div class="barrow"><div class="label"><b>中英文语言包同步</b><span>en + zh-CN</span></div><div class="cells"><i class="c fill"></i><i class="c fill"></i><i class="c fill"></i><i class="c"></i><i class="c"></i></div><div class="value good">3 / 5</div></div>
      </div>
      <div class="callout"><b>模型不是不守规则，<br><span class="y">是不知道规则存在。</span></b><span>任务说明里写明的 CHANGELOG、README、CLI 文档，它在 docs-only 组里都更新了。</span></div>
      <div class="foot"><b>Uilo CLI · AGENTS.md Builder</b> · 开源 MIT · 45 次实测</div>
    </div></body></html>`,
  },
  {
    name: 'read-cost-en.png',
    width: 1200,
    height: 1040,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:48px;line-height:1.08}
      h1 small{font-size:22px;margin-top:10px}
      .cards{display:grid;grid-template-columns:1fr 1fr;gap:18px}
      .big{background:#fff;border:1px solid #e2e8f0;border-radius:24px;padding:24px 28px;box-shadow:0 14px 34px rgba(15,23,42,.05)}
      .big .label{font-size:21px;color:#64748b;font-weight:700}
      .big .nums{display:flex;align-items:baseline;gap:14px;margin-top:6px;font-family:${MONO}}
      .big .from{font-size:34px;color:#64748b;font-weight:700}
      .big .arrow{font-size:24px;color:#94a3b8}
      .big .to{font-size:48px;color:#0f172a;font-weight:800}
      .delta{display:inline-block;margin-top:8px;padding:5px 12px;border-radius:999px;font-size:20px;font-weight:800}
      .delta.good{background:#dcfce7;color:#15803d}
      .delta.bad{background:#fee2e2;color:#be123c}
      .rows{background:#fff;border:1px solid #e2e8f0;border-radius:24px;padding:6px 28px;box-shadow:0 14px 34px rgba(15,23,42,.05)}
      .row{display:grid;grid-template-columns:1fr 190px 1fr 110px;gap:14px;align-items:center;padding:17px 0;border-top:1px solid #e2e8f0}
      .row:first-child{border-top:0}
      .row .name{font-size:22px;font-weight:700;color:#0f172a}
      .row .val{font-family:${MONO};font-size:23px;font-weight:700;color:#334155;text-align:right}
      .row .val.tier{color:#15803d}
      .row .delta{justify-self:end;margin-top:0;font-family:${MONO};font-size:19px}
      .callout{background:#0b1220;color:#f8fafc;border-radius:24px;padding:26px 32px}
      .callout b{display:block;font-size:28px;line-height:1.28}
      .callout span{display:block;font-size:20px;color:#cbd5e1;margin-top:7px;line-height:1.4}
      .callout .y{color:#fbbf24}
      .foot{margin-top:0}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · on-demand read cost</div>
      <h1>On-demand is not free.<small>Three-tier entry (3,800B) vs single 500-line file (23,724B) · same 45 runs.</small></h1>
      <div class="cards">
        <div class="big"><div class="label">First prompt</div><div class="nums"><span class="from">6,245</span><span class="arrow">→</span><span class="to">1,462</span></div><div class="delta good">-77% smaller first prompt</div></div>
        <div class="big"><div class="label">Cumulative prompt</div><div class="nums"><span class="from">7,930</span><span class="arrow">→</span><span class="to">9,699</span></div><div class="delta bad">+22% more total prompt</div></div>
      </div>
      <div class="rows">
        <div class="row"><div class="name">Average rounds</div><div class="val">1.27</div><div class="val tier">4.07</div><div class="delta bad">3.2×</div></div>
        <div class="row"><div class="name">Rule docs read / run</div><div class="val">0.3</div><div class="val tier">4.8</div><div class="delta bad">16×</div></div>
        <div class="row"><div class="name">Prompts + completion</div><div class="val">8,989</div><div class="val tier">11,359</div><div class="delta bad">+26%</div></div>
      </div>
      <div class="callout"><b>On-demand saves always-on context — <span class="y">not automatically total tokens.</span></b><span>Broad descriptions like “use when writing code” made the model read too much. Write task-triggered descriptions instead.</span></div>
      <div class="foot"><b>Uilo CLI · AGENTS.md Builder</b> · MIT open source · 45-run experiment</div>
    </div></body></html>`,
  },
  {
    name: 'read-cost-zh.png',
    width: 1200,
    height: 1040,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${baseCss}
      h1{font-size:50px;line-height:1.1}
      h1 small{font-size:22px;margin-top:10px}
      .cards{display:grid;grid-template-columns:1fr 1fr;gap:18px}
      .big{background:#fff;border:1px solid #e2e8f0;border-radius:24px;padding:24px 28px;box-shadow:0 14px 34px rgba(15,23,42,.05)}
      .big .label{font-size:21px;color:#64748b;font-weight:700}
      .big .nums{display:flex;align-items:baseline;gap:14px;margin-top:6px;font-family:${MONO}}
      .big .from{font-size:34px;color:#64748b;font-weight:700}
      .big .arrow{font-size:24px;color:#94a3b8}
      .big .to{font-size:48px;color:#0f172a;font-weight:800}
      .delta{display:inline-block;margin-top:8px;padding:5px 12px;border-radius:999px;font-size:20px;font-weight:800}
      .delta.good{background:#dcfce7;color:#15803d}
      .delta.bad{background:#fee2e2;color:#be123c}
      .rows{background:#fff;border:1px solid #e2e8f0;border-radius:24px;padding:6px 28px;box-shadow:0 14px 34px rgba(15,23,42,.05)}
      .row{display:grid;grid-template-columns:1fr 170px 1fr 110px;gap:14px;align-items:center;padding:17px 0;border-top:1px solid #e2e8f0}
      .row:first-child{border-top:0}
      .row .name{font-size:22px;font-weight:700;color:#0f172a}
      .row .val{font-family:${MONO};font-size:23px;font-weight:700;color:#334155;text-align:right}
      .row .val.tier{color:#15803d}
      .row .delta{justify-self:end;margin-top:0;font-family:${MONO};font-size:19px}
      .callout{background:#0b1220;color:#f8fafc;border-radius:24px;padding:26px 32px}
      .callout b{display:block;font-size:28px;line-height:1.3}
      .callout span{display:block;font-size:20px;color:#cbd5e1;margin-top:7px;line-height:1.4}
      .callout .y{color:#fbbf24}
      .foot{margin-top:0}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 按需读取成本</div>
      <h1>按需索引不是免费午餐<small>三层入口（3,800 字节） vs 500 行单文件（23,724 字节）· 同一批 45 次运行。</small></h1>
      <div class="cards">
        <div class="big"><div class="label">首轮 prompt</div><div class="nums"><span class="from">6,245</span><span class="arrow">→</span><span class="to">1,462</span></div><div class="delta good">首轮降 77%</div></div>
        <div class="big"><div class="label">累计 prompt</div><div class="nums"><span class="from">7,930</span><span class="arrow">→</span><span class="to">9,699</span></div><div class="delta bad">累计反而 +22%</div></div>
      </div>
      <div class="rows">
        <div class="row"><div class="name">平均轮数</div><div class="val">1.27</div><div class="val tier">4.07</div><div class="delta bad">3.2×</div></div>
        <div class="row"><div class="name">每次读取规则</div><div class="val">0.3 份</div><div class="val tier">4.8 份</div><div class="delta bad">16×</div></div>
        <div class="row"><div class="name">prompt + completion</div><div class="val">8,989</div><div class="val tier">11,359</div><div class="delta bad">+26%</div></div>
      </div>
      <div class="callout"><b>按需索引省的是常驻入口，<span class="y">不保证总 token 更少。</span></b><span>“写代码时使用”这类宽泛描述会让模型过度读取；改成任务触发词，才能读得更少、更准。</span></div>
      <div class="foot"><b>Uilo CLI · AGENTS.md Builder</b> · 开源 MIT · 45 次实测</div>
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
  {
    name: 'cover-hashnode-en.png',
    width: 1600,
    height: 840,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(125deg,#0b1220 0%,#14224a 52%,#1e3a8a 100%);color:#f8fafc;padding:84px 120px;gap:22px;justify-content:center}
      .kicker{color:#93c5fd;font-size:34px}
      .kicker .dot{background:#60a5fa;width:24px;height:24px}
      h1{font-size:84px;line-height:1.06;font-weight:800;letter-spacing:-.02em}
      h1 .y{color:#fbbf24}
      .stats{display:flex;gap:18px;flex-wrap:nowrap}
      .stat{flex:1;min-width:0;background:rgba(96,165,250,.14);border:1px solid rgba(96,165,250,.35);border-radius:20px;padding:14px 20px;display:flex;flex-direction:column;gap:2px}
      .stat b{font-size:36px;line-height:1.1;color:#f8fafc}
      .stat span{font-size:21px;color:#bfdbfe;font-weight:600;line-height:1.25}
      .stat.bad b{color:#fca5a5}
      .sub{font-size:30px;color:#cbd5e1;font-weight:600}
      .foot{font-size:24px;color:#94a3b8}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 45 test runs</div>
      <h1>A 500-line AGENTS.md<br>wasn't the problem.<br><span class="y">Invisible rules were.</span></h1>
      <div class="stats">
        <div class="stat"><b>100% · 120/120</b><span>Single file · 500 lines</span></div>
        <div class="stat"><b>100% · -77%</b><span>Three-tier · first prompt</span></div>
        <div class="stat bad"><b>69% · 83/120</b><span>Docs moved out · no index</span></div>
      </div>
      <div class="sub">The model isn't ignoring rules — it doesn't know they exist.</div>
      <div class="foot"><b>uiloorg.github.io/cli</b> · GitHub UiloOrg/cli-agents-md · MIT</div>
    </div></body></html>`,
  },
  {
    name: 'cover-substack-en.png',
    width: 1600,
    height: 1067,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(140deg,#0b1220 0%,#14224a 52%,#1e3a8a 100%);color:#f8fafc;padding:100px 130px;gap:28px;justify-content:center}
      .kicker{color:#93c5fd;font-size:38px}
      .kicker .dot{background:#60a5fa;width:26px;height:26px}
      h1{font-size:96px;line-height:1.05;font-weight:800;letter-spacing:-.02em}
      h1 .y{color:#fbbf24}
      .stats{display:flex;gap:20px;flex-wrap:nowrap;margin-top:8px}
      .stat{flex:1;min-width:0;background:rgba(96,165,250,.14);border:1px solid rgba(96,165,250,.35);border-radius:22px;padding:20px 22px;display:flex;flex-direction:column;gap:6px}
      .stat b{font-size:40px;line-height:1.1;color:#f8fafc}
      .stat span{font-size:24px;color:#bfdbfe;font-weight:600;line-height:1.25}
      .stat.bad b{color:#fca5a5}
      .sub{font-size:34px;color:#cbd5e1;font-weight:600;line-height:1.3}
      .foot{font-size:28px;color:#94a3b8;margin-top:8px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 45 test runs</div>
      <h1>A 500-line AGENTS.md<br>wasn't the problem.<br><span class="y">Invisible rules were.</span></h1>
      <div class="sub">Same 17 rule docs, 3 tasks, 45 runs. Here is what actually changed compliance.</div>
      <div class="stats">
        <div class="stat"><b>100%</b><span>Single file · 120/120</span></div>
        <div class="stat"><b>-77%</b><span>Three-tier first prompt</span></div>
        <div class="stat bad"><b>69%</b><span>Docs out · no index</span></div>
      </div>
      <div class="foot"><b>uiloorg.github.io/cli</b> · GitHub UiloOrg/cli-agents-md · MIT</div>
    </div></body></html>`,
  },
  {
    name: 'cover-substack-og-en.png',
    width: 1600,
    height: 900,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}
      .page{background:linear-gradient(140deg,#0b1220 0%,#14224a 52%,#1e3a8a 100%);color:#f8fafc;padding:80px 120px;gap:22px;justify-content:center}
      .kicker{color:#93c5fd;font-size:36px}
      .kicker .dot{background:#60a5fa;width:24px;height:24px}
      h1{font-size:84px;line-height:1.05;font-weight:800;letter-spacing:-.02em}
      h1 .y{color:#fbbf24}
      .stats{display:flex;gap:20px;flex-wrap:nowrap;margin-top:8px}
      .stat{flex:1;min-width:0;background:rgba(96,165,250,.14);border:1px solid rgba(96,165,250,.35);border-radius:22px;padding:18px 22px;display:flex;flex-direction:column;gap:5px}
      .stat b{font-size:38px;line-height:1.1;color:#f8fafc}
      .stat span{font-size:23px;color:#bfdbfe;font-weight:600;line-height:1.25}
      .stat.bad b{color:#fca5a5}
      .sub{font-size:32px;color:#cbd5e1;font-weight:600;line-height:1.3}
      .foot{font-size:27px;color:#94a3b8;margin-top:4px}
      .foot b{color:#f8fafc}
    </style></head><body><div class="page">
      <div class="kicker"><span class="dot"></span>Uilo CLI · 45 test runs</div>
      <h1>A 500-line AGENTS.md<br>wasn't the problem.<br><span class="y">Invisible rules were.</span></h1>
      <div class="sub">Same 17 rule docs, 3 tasks, 45 runs. Here is what actually changed compliance.</div>
      <div class="stats">
        <div class="stat"><b>100%</b><span>Single file · 120/120</span></div>
        <div class="stat"><b>-77%</b><span>Three-tier first prompt</span></div>
        <div class="stat bad"><b>69%</b><span>Docs out · no index</span></div>
      </div>
      <div class="foot"><b>uiloorg.github.io/cli</b> · GitHub UiloOrg/cli-agents-md · MIT</div>
    </div></body></html>`,
  },
];

const spreadCardCss = `
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:100%;height:100%;background:#f6f8fc;color:#0f172a;font-family:${FONT};-webkit-font-smoothing:antialiased}
  .page{width:100%;height:100%;padding:84px 84px 150px;display:flex;flex-direction:column;justify-content:center;gap:36px;
    background:radial-gradient(1000px 520px at 88% -8%,#dbe5ff 0%,transparent 56%),#f6f8fc;overflow:hidden}
  .kicker{display:inline-flex;align-items:center;gap:14px;font-size:30px;color:#4f7cff;font-weight:800;letter-spacing:.02em}
  .kicker .dot{width:20px;height:20px;border-radius:7px;background:#4f7cff}
  h1{font-size:76px;line-height:1.13;letter-spacing:-.03em;font-weight:900}
  h1 .y{color:#d97706}
  .lead{font-size:42px;line-height:1.38;color:#334155;font-weight:650}
  .card{background:#fff;border:1px solid #e2e8f0;border-radius:30px;padding:38px 42px;box-shadow:0 20px 50px rgba(15,23,42,.07)}
  .row{display:flex;gap:20px;align-items:stretch}
  .stat{flex:1;border-radius:22px;padding:24px 26px;background:#f8fafc;border:1px solid #e2e8f0}
  .stat .big{font-family:${MONO};font-size:62px;font-weight:800;line-height:1;color:#0f172a}
  .stat .lbl{font-size:28px;color:#64748b;margin-top:10px;line-height:1.3}
  .stat.good{background:#ecfdf5;border-color:#a7f3d0}.stat.good .big{color:#047857}
  .stat.bad{background:#fff1f2;border-color:#fecdd3}.stat.bad .big{color:#be123c}
  .bad-example{background:#fff1f2;border:1px solid #fecdd3;border-radius:18px;padding:22px 26px;font-size:34px;color:#9f1239;font-weight:750}
  .good-example{background:#ecfdf5;border:1px solid #a7f3d0;border-radius:18px;padding:22px 26px;font-size:34px;color:#065f46;font-weight:750}
  ul{list-style:none;display:flex;flex-direction:column;gap:14px}
  li{font-size:38px;line-height:1.35;font-weight:650;color:#1e293b;padding:18px 24px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:18px;display:flex;gap:14px;align-items:flex-start}
  li .n{color:#4f7cff;font-family:${MONO};font-weight:800}
  .note{font-size:32px;line-height:1.42;color:#475569;font-weight:600}
  .hl{background:#fef3c7;border-radius:10px;padding:2px 10px;color:#92400e}
  .foot{position:absolute;left:84px;right:84px;bottom:56px;font-size:28px;color:#64748b;display:flex;justify-content:space-between;gap:20px;align-items:center}
  .foot b{color:#0f172a}
  .step{background:#fff;border:1px solid #e2e8f0;border-left:10px solid #4f7cff;border-radius:22px;padding:24px 28px;display:flex;gap:22px;align-items:center;box-shadow:0 12px 30px rgba(15,23,42,.05)}
  .step .num{font-family:${MONO};font-size:40px;font-weight:800;color:#4f7cff;width:64px;flex:none}
  .step h3{font-size:38px;font-weight:850}
  .step p{font-size:29px;color:#475569;margin-top:4px;font-weight:600;line-height:1.35}
`;

const spreadDarkCss = `
  .page{background:linear-gradient(140deg,#0b1220 0%,#14224a 52%,#1e3a8a 100%);color:#f8fafc;padding:100px 92px 160px;justify-content:center;gap:38px}
  .page .foot{left:92px;right:92px}
  .kicker{color:#93c5fd;font-size:34px}.kicker .dot{background:#60a5fa}
  h1{line-height:1.08}
  h1 .y{color:#fbbf24}
  .h1a{font-size:66px;font-weight:900;letter-spacing:-.03em;line-height:1.12}
  .h1b{font-size:66px;font-weight:900;letter-spacing:-.03em;line-height:1.16}
  .sub{font-size:46px;color:#e2e8f0;font-weight:750;line-height:1.3}
  .pill{display:inline-flex;align-self:flex-start;font-size:32px;font-weight:750;color:#fde68a;background:rgba(251,191,36,.14);border:1px solid rgba(251,191,36,.38);border-radius:999px;padding:12px 24px}
  .foot{color:#94a3b8}
  .foot b{color:#f8fafc}
`;

const docsysExtraCss = `
  .doc-row{display:flex;gap:20px;align-items:center;padding:20px 24px;border-radius:18px;background:#fff;border:1px solid #e2e8f0;box-shadow:0 10px 28px rgba(15,23,42,.05)}
  .doc-row .type{font-size:36px;font-weight:850;width:112px;flex:none;color:#4f7cff}
  .doc-row .desc{font-size:30px;line-height:1.35;color:#334155;font-weight:600}
  .doc-row .desc b{color:#0f172a}
  .doc-row.ref{border-left:8px solid #0ea5e9}.doc-row.ref .type{color:#0369a1}
  .doc-row.run{border-left:8px solid #8b5cf6}.doc-row.run .type{color:#6d28d9}
  .doc-row.rec{border-left:8px solid #f59e0b}.doc-row.rec .type{color:#b45309}
  .doc-row.arc{border-left:8px solid #94a3b8}.doc-row.arc .type{color:#475569}
  .doc-row.rule{border-left:8px solid #4f7cff}
  .check{background:#fff;border:1px solid #e2e8f0;border-radius:24px;padding:28px 32px;display:flex;gap:20px;align-items:flex-start;box-shadow:0 12px 30px rgba(15,23,42,.05)}
  .check .tick{width:52px;height:52px;border-radius:16px;background:#dcfce7;color:#15803d;display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:900;flex:none}
  .check h3{font-size:36px;font-weight:850;line-height:1.25}
  .check p{font-size:29px;color:#475569;font-weight:600;margin-top:6px;line-height:1.35}
`;

const docsysCardSpecs = [
  {
    name: 'docsys-card-01-cover-zh.png',
    dark: true,
    body: `
      <div class="kicker"><span class="dot"></span>AI 编程文档治理 · 开源实践</div>
      <h1><span class="h1a">Claude Code 规则总乱？</span><br><span class="h1b"><span class="y">AGENTS.md 不是 Wiki</span></span></h1>
      <div class="sub">5 类文档分开 · 索引交给脚本</div>
      <div class="pill">规则 / 参考 / 手册 / 记录 / 归档</div>
      <div class="foot"><b>Uilo CLI</b><span>开源 MIT · 让文档按生命周期找位置</span></div>`,
  },
  {
    name: 'docsys-card-02-analogy-zh.png',
    body: `
      <div class="kicker"><span class="dot"></span>01 / 先看一个场景</div>
      <h1>制度、手册、周报<br><span class="y">别贴同一个公告栏</span></h1>
      <div class="card"><div class="lead">把周报贴进制度栏，<br>制度就没人看了。</div></div>
      <div class="note">AI 编程也一样：<br>状态一改就要改规则；规则里混着“当前实现 / 待办”，<br>Agent 每次读到的都是过期内容。</div>
      <div class="card" style="padding:24px 30px"><div class="lead" style="font-size:36px">不是规则太少，<br>是文档没有分类。</div></div>
      <div class="foot"><b>Uilo CLI</b><span>规则 / 参考 / 手册 / 记录 / 归档</span></div>`,
  },
  {
    name: 'docsys-card-03-five-types-zh.png',
    body: `
      <div class="kicker"><span class="dot"></span>02 / 先把文档分成 5 类</div>
      <h1>规则、参考、手册<br><span class="y">记录、归档</span></h1>
      <div class="doc-row rule"><div class="type">规则</div><div class="desc"><b>必须 / 禁止 / 默认</b> → 进 AGENTS.md</div></div>
      <div class="doc-row ref"><div class="type">参考</div><div class="desc"><b>架构 / 接口 / 清单 / 现状</b> → 独立索引</div></div>
      <div class="doc-row run"><div class="type">手册</div><div class="desc"><b>步骤 / 命令 / 排障</b> → 独立索引</div></div>
      <div class="doc-row rec"><div class="type">记录</div><div class="desc"><b>进度 / 证据 / 待办</b> → 不进规则索引</div></div>
      <div class="doc-row arc"><div class="type">归档</div><div class="desc"><b>旧方案 / 调研 / 评审</b> → 只做追溯</div></div>
      <div class="foot"><b>Uilo CLI</b><span>经验默认只落一个主文档</span></div>`,
  },
  {
    name: 'docsys-card-04-index-zh.png',
    body: `
      <div class="kicker"><span class="dot"></span>03 / 工具怎么知道</div>
      <h1>有没有 <span class="y">index</span><br>决定它是不是规则</h1>
      <div class="card" style="display:flex;flex-direction:column;gap:22px">
        <div class="good-example">无 index → 规则 → 进 AGENTS.md 规则索引</div>
        <div class="stat" style="background:#eff6ff;border-color:#bfdbfe"><div class="big" style="font-size:38px">有 index → 非规则 → 独立生成索引</div><div class="lbl" style="margin-top:8px;color:#1e40af">参考 · 手册 · 记录 · 归档 · 营销资料</div></div>
      </div>
      <div class="note">非规则文档只在相关规则下挂一个指针，<br><span class="hl">不抢规则索引，也不写入常驻正文。</span></div>
      <div class="foot"><b>Uilo CLI</b><span>index 自动排除出扫描</span></div>`,
  },
  {
    name: 'docsys-card-05-dogfood-zh.png',
    body: `
      <div class="kicker"><span class="dot"></span>04 / 我们自己的仓库</div>
      <h1>76 份规则<br><span class="y">+ 52 份非规则文档</span></h1>
      <div class="row">
        <div class="stat good"><div class="big">389 行</div><div class="lbl">生成的 AGENTS.md</div></div>
        <div class="stat"><div class="big">38.5KB</div><div class="lbl">总大小（根仓上限 48KB）</div></div>
      </div>
      <div class="card"><div class="note" style="font-size:31px">14 份参考 · 3 本手册 · 9 份记录<br>3 份归档 · 23 篇营销文档</div></div>
      <div class="note">索引不手写、不提交：<br><span class="hl">build 生成，check 验缺失 / 过期。</span></div>
      <div class="foot"><b>Uilo CLI</b><span>52 份非规则文档不进规则索引</span></div>`,
  },
  {
    name: 'docsys-card-06-budget-zh.png',
    body: `
      <div class="kicker"><span class="dot"></span>05 / 防膨胀</div>
      <h1>三道上限<br><span class="y">超了直接失败</span></h1>
      <ul>
        <li><span class="n">16KB</span>&nbsp; 规则正文：常驻说明 + 必读门禁 + inline</li>
        <li><span class="n">32KB</span>&nbsp; 生成文档总大小（根仓覆写为 48KB）</li>
        <li><span class="n">120 条</span>&nbsp; 规则索引条目（根仓覆写为 80 条）</li>
      </ul>
      <div class="card"><div class="lead" style="font-size:36px">还可开启纯度检查：<br>“当前实现 / 待实现 / 待办 / 日期”<br>出现在规则里直接失败。</div></div>
      <div class="foot"><b>Uilo CLI</b><span>不截断 · 直接失败</span></div>`,
  },
  {
    name: 'docsys-card-07-script-zh.png',
    body: `
      <div class="kicker"><span class="dot"></span>06 / 不乱靠脚本</div>
      <h1>索引不手写<br><span class="y">build + check 闭环</span></h1>
      <div class="check"><div class="tick">1</div><div><h3>build 生成索引</h3><p>规则索引 + 非规则独立索引，原子写入</p></div></div>
      <div class="check"><div class="tick">2</div><div><h3>check 校验</h3><p>缺失 / 过期 / 无孤儿 / 未知关联直接失败</p></div></div>
      <div class="check"><div class="tick">3</div><div><h3>多语言可协作</h3><p>英文规范文件名 + 本地化 name + 旧 ID 别名</p></div></div>
      <div class="note">最小引导 AGENTS.md 用 <span class="hl">skip-worktree</span>，<br>本地生成完整规则，不再污染 Git 状态。</div>
      <div class="foot"><b>Uilo CLI</b><span>不依赖人工维护索引</span></div>`,
  },
  {
    name: 'docsys-card-08-action-zh.png',
    body: `
      <div class="kicker"><span class="dot"></span>3 步落地 / 抄作业</div>
      <h1>今天就能做的<br><span class="y">3 件事</span></h1>
      <div class="step"><div class="num">01</div><div><h3>给文档分类</h3><p>规则 / 参考 / 手册 / 记录 / 归档，先分开</p></div></div>
      <div class="step"><div class="num">02</div><div><h3>非规则加 index</h3><p>独立索引，再在相关规则下挂一个指针</p></div></div>
      <div class="step"><div class="num">03</div><div><h3>给规则上锁</h3><p>16KB 正文 + 总大小 / 索引上限，build + check</p></div></div>
      <div class="card" style="padding:24px 30px"><div class="lead" style="font-size:36px">你的 AGENTS.md 里<br>混进了哪类文档？</div></div>
      <div class="foot"><b>评论区说说</b><span>Uilo 开源 MIT</span></div>`,
  },
];

for (const spec of docsysCardSpecs) {
  pages.push({
    name: spec.name,
    width: 1080,
    height: 1440,
    html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${spreadCardCss}${docsysExtraCss}${spec.dark ? spreadDarkCss : ''}</style></head><body><div class="page${spec.dark ? ' dark' : ''}">${spec.body}</div></body></html>`,
  });
}

pages.push({
  name: 'cover-docsys-en.png',
  width: 1200,
  height: 675,
  html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${spreadCardCss}${spreadDarkCss}
    .h1a{font-size:48px}
    .h1b{font-size:64px}
    .sub{font-size:31px}
    .kicker{font-size:24px}
    .foot{font-size:20px}
    .page{padding:56px 86px 124px;gap:18px}
    .page .foot{left:86px;right:86px;bottom:38px}
  </style></head><body><div class="page dark">
    <div class="kicker"><span class="dot"></span>AI CODING DOC GOVERNANCE · OPEN SOURCE</div>
    <h1><span class="h1a">Claude Code rules a mess?</span><br><span class="h1b"><span class="y">AGENTS.md is not a Wiki</span></span></h1>
    <div class="sub">5 doc lifecycles · indexes generated by scripts</div>
    <div class="foot"><b>Uilo CLI</b><span>Rules / Reference / Runbooks / Records / Archive</span></div>
  </div></body></html>`,
});

pages.push({
  name: 'cover-docsys-zh.png',
  width: 1200,
  height: 675,
  html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${spreadCardCss}${spreadDarkCss}
    .page{padding:62px 86px;gap:22px;justify-content:center}
    .h1a{font-size:54px}
    .h1b{font-size:70px}
    .sub{font-size:34px}
    .kicker{font-size:25px}
    .foot{font-size:21px}
    .page{padding:56px 86px 124px;gap:18px}
    .page .foot{left:86px;right:86px;bottom:38px}
  </style></head><body><div class="page dark">
    <div class="kicker"><span class="dot"></span>AI 编程文档治理 · 开源实践</div>
    <h1><span class="h1a">Claude Code 规则总乱？</span><br><span class="h1b"><span class="y">AGENTS.md 不是 Wiki</span></span></h1>
    <div class="sub">5 类文档分开 · 索引交给脚本</div>
    <div class="foot"><b>Uilo CLI</b><span>规则 / 参考 / 手册 / 记录 / 归档</span></div>
  </div></body></html>`,
});

mkdirSync(HERE, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'uilo-mkt-'));
const only = process.env.UILO_ASSET_ONLY;
try {
  for (const page of pages) {
    if (only && page.name !== only) continue;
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
