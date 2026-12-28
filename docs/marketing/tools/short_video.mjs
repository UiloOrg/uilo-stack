// 生成 9:16 竖屏推广短视频（1080x1920），音频用 Edge 神经语音。
// 运行：node docs/marketing/tools/short_video.mjs [out.mp4]
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const FFPROBE = '/opt/homebrew/bin/ffprobe';
const TTS = '/tmp/ttsenv/bin/python';
const EDGE = join(ROOT, '.kilo/skills/homepage-demo-video/scripts/edge-tts-ipv4.py');
const DEMO = join(ROOT, 'packages/cli/docs/public/demos/uilo-agents-md-demo-zh-CN.mp4');
const OUT = resolve(process.argv[2] || join(HERE, '../assets/uilo-agents-md-short-zh.mp4'));

const css = `*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1920px}
body{background:linear-gradient(160deg,#08101f 0%,#13244d 52%,#1d3a8a 100%);color:#f8fafc;
  font-family:"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC",sans-serif;padding:110px 84px;display:flex;flex-direction:column;gap:46px}
.kicker{font-size:36px;font-weight:700;color:#93c5fd;letter-spacing:.03em;display:flex;gap:14px;align-items:center}
.kicker:before{content:"";width:22px;height:22px;border-radius:8px;background:#60a5fa;display:inline-block}
h1{font-size:96px;line-height:1.12;font-weight:800;letter-spacing:-.02em}
h1 .hl{color:#fbbf24}
.sub{font-size:44px;line-height:1.45;color:#cbd5e1;font-weight:600}
.card{background:rgba(255,255,255,.08);border:2px solid rgba(147,197,253,.3);border-radius:34px;padding:38px 42px}
.card h2{font-size:52px;font-weight:800}
.card p{font-size:38px;line-height:1.4;color:#cbd5e1;margin-top:12px}
.num{display:inline-block;min-width:78px;height:78px;border-radius:22px;background:#4f7cff;color:#fff;font-size:42px;font-weight:800;text-align:center;line-height:78px;margin-right:20px;font-family:"SF Mono",Menlo,monospace}
.bad{border-color:rgba(244,63,94,.45);background:rgba(244,63,94,.12)}
.bad p{color:#fecdd3;font-size:42px}
.good span.chip{background:rgba(34,197,94,.18);color:#bbf7d0;border:1px solid rgba(34,197,94,.4);border-radius:999px;padding:10px 24px;font-size:34px;font-weight:700;display:inline-block;margin:6px 10px 0 0}
.mono{font-family:"SF Mono",Menlo,monospace;font-size:40px;line-height:1.55;background:#0b1220;border:2px solid rgba(147,197,253,.25);border-radius:24px;padding:34px 38px;color:#e2e8f0;word-break:break-all}
.foot{margin-top:auto;font-size:38px;color:#94a3b8;line-height:1.6}
.foot b{color:#f8fafc}
.big{font-size:54px;font-weight:800;color:#fbbf24;line-height:1.35}
.dot{color:#60a5fa}`;

const slides = [
  {
    id: 1,
    html: `<div class="kicker">Uilo 开源 · AGENTS.md Builder</div><h1>AGENTS.md<br>越写越长？<br><span class="hl">Agent 反而不听话</span></h1><div class="sub">不是模型变笨——是入口被稀释了</div><div class="foot">30 秒讲清三层读取模型</div>`,
    tts: 'AGENTS.md 越写越长，Agent 反而不听话了？不是模型变笨，是入口被稀释了。',
  },
  {
    id: 2,
    html: `<div class="kicker">问题</div><h1>500 行的入口<br>每次都全量加载</h1><div class="card bad"><p>✗ 红线混在无关内容里，被稀释</p></div><div class="card bad"><p>✗ 规则移到 docs/，Agent 又找不到</p></div><div class="card bad"><p>✗ 规则越全，执行反而越差</p></div>`,
    tts: '几百行的入口，每次任务都要全量加载，红线混在无关内容里；把规则移到文档目录，Agent 又不知道有哪些文档、该读哪一份。',
  },
  {
    id: 3,
    html: `<div class="kicker">解法</div><h1>三层读取模型</h1><div class="card"><h2><span class="num">01</span>inline · 常驻正文</h2><p>红线、项目说明，直接进系统提示</p></div><div class="card"><h2><span class="num">02</span>always · 必读门禁</h2><p>绝对路径，操作前主动读取</p></div><div class="card"><h2><span class="num">03</span>按需索引</h2><p>id — description，判断相关再读</p></div><div class="card"><span class="chip">入口预算 16KB</span><span class="chip">索引不计入</span><span class="chip">check 只读</span></div>`,
    tts: '解法是三层读取：常驻短规则写进入口；必读门禁在操作前按路径读取；其余文档进入带描述的索引，判断相关再读，入口预算十六 K B。',
  },
  {
    id: 4,
    html: `<div class="kicker">真实演示</div><h1>先读门禁<br>再按索引找文档</h1><div class="foot" style="margin-top:0">真实编码代理会话 · 完整演示约 2 分钟</div><div class="foot">文档：uiloorg.github.io/cli</div>`,
    tts: '这是真实的编码代理会话：先读门禁，再按任务从索引里找到需要的文档。',
  },
  {
    id: 5,
    html: `<div class="kicker">接入</div><h1>10 分钟接入</h1><div class="mono">$ pnpm add -D @uilo/cli-agents-md @uilo/config<br>$ pnpm exec uilo-agents-md<br>$ pnpm exec uilo-agents-md check</div><div class="foot">零配置可用 · check 只读可进 CI · MIT 开源</div>`,
    tts: '一个命令接入：安装，生成，再用 check 做只读校验，可以直接放进 CI。',
  },
  {
    id: 6,
    html: `<div class="kicker">Uilo · 开源 MIT</div><h1>把规则收进<br><span class="hl">16KB 入口</span></h1><div class="card"><p style="font-size:44px;color:#f8fafc">文档 <b>uiloorg.github.io/cli</b><br>GitHub <b>UiloOrg/cli-agents-md</b></p></div><div class="big">你的 AGENTS.md 现在多少行？<br>评论区聊聊</div>`,
    tts: '开源 MIT，文档在 uiloorg 点 github 点 io。你的 AGENTS.md 现在多少行？评论区聊聊。',
  },
];

const tmp = mkdtempSync(join(tmpdir(), 'uilo-short-'));
mkdirSync(join(HERE, '../assets'), { recursive: true });
try {
  // 1) 生成幻灯片 PNG 与 TTS
  for (const s of slides) {
    const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${css}</style></head><body>${s.html}</body></html>`;
    const hf = join(tmp, `s${s.id}.html`);
    writeFileSync(hf, html, 'utf8');
    const png = join(tmp, `s${s.id}.png`);
    const r = spawnSync(
      CHROME,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--no-first-run',
        '--force-device-scale-factor=1',
        '--window-size=1080,1920',
        `--user-data-dir=${join(tmp, 'chrome')}`,
        `--screenshot=${png}`,
        `file://${hf}`,
      ],
      { timeout: 60000 },
    );
    if (r.status !== 0 || !existsSync(png)) throw new Error(`slide ${s.id} failed`);
    const mp3 = join(tmp, `a${s.id}.mp3`);
    const t = spawnSync(
      TTS,
      [EDGE, '--voice', 'zh-CN-XiaoxiaoNeural', '--out', mp3, '--text', s.tts],
      { timeout: 60000 },
    );
    if (t.status !== 0 || !existsSync(mp3))
      throw new Error(`tts ${s.id} failed: ${String(t.stderr).slice(0, 200)}`);
    const d = parseFloat(
      spawnSync(
        FFPROBE,
        ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3],
        { encoding: 'utf8' },
      ).stdout.trim(),
    );
    s.dur = Math.max(2, d + 0.45);
    console.log(`scene ${s.id}: audio ${d.toFixed(2)}s -> clip ${s.dur.toFixed(2)}s`);
  }
  // 2) 逐场景生成片段
  for (const s of slides) {
    const png = join(tmp, `s${s.id}.png`),
      mp3 = join(tmp, `a${s.id}.mp3`),
      clip = join(tmp, `c${s.id}.mp4`);
    let args;
    if (s.id === 4) {
      args = [
        '-y',
        '-v',
        'error',
        '-loop',
        '1',
        '-t',
        String(s.dur),
        '-i',
        png,
        '-ss',
        '16',
        '-t',
        String(s.dur),
        '-i',
        DEMO,
        '-i',
        mp3,
        '-filter_complex',
        `[1:v]scale=1000:-2,format=yuv420p[vid];[0:v][vid]overlay=40:780:shortest=1,fps=30,format=yuv420p[v];[2:a]apad=whole_dur=${s.dur},atrim=0:${s.dur},aformat=sample_rates=48000:channel_layouts=stereo[a]`,
        '-map',
        '[v]',
        '-map',
        '[a]',
        '-t',
        String(s.dur),
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '20',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        clip,
      ];
    } else {
      args = [
        '-y',
        '-v',
        'error',
        '-loop',
        '1',
        '-t',
        String(s.dur),
        '-i',
        png,
        '-i',
        mp3,
        '-filter_complex',
        `[0:v]fps=30,format=yuv420p[v];[1:a]apad=whole_dur=${s.dur},atrim=0:${s.dur},aformat=sample_rates=48000:channel_layouts=stereo[a]`,
        '-map',
        '[v]',
        '-map',
        '[a]',
        '-t',
        String(s.dur),
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '20',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        clip,
      ];
    }
    const r = spawnSync(FFMPEG, args, { timeout: 120000 });
    if (r.status !== 0) throw new Error(`clip ${s.id} failed: ${String(r.stderr).slice(0, 400)}`);
  }
  // 3) 拼接
  const list = join(tmp, 'list.txt');
  writeFileSync(list, slides.map((s) => `file '${join(tmp, `c${s.id}.mp4`)}'`).join('\n'));
  const r = spawnSync(
    FFMPEG,
    [
      '-y',
      '-v',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      list,
      '-c',
      'copy',
      '-movflags',
      '+faststart',
      OUT,
    ],
    { timeout: 120000 },
  );
  if (r.status !== 0) throw new Error(`concat failed: ${String(r.stderr).slice(0, 400)}`);
  console.log('OUTPUT', OUT);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
