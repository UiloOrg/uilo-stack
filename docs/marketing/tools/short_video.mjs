// 生成 9:16 竖屏推广短视频（1080x1920），音频用 Edge 神经语音。
// 运行：node docs/marketing/tools/short_video.mjs [out.mp4]
import { spawnSync, execSync } from 'node:child_process';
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
const VOICE = process.env.TTS_VOICE || 'zh-CN-XiaoxiaoNeural';
const TTS_MODE = process.env.TTS_MODE || 'edge';
const SF_VOICE = process.env.SF_VOICE || 'FunAudioLLM/CosyVoice2-0.5B:alex';
const SF_INSTR =
  process.env.SF_INSTRUCTIONS ||
  '用兴奋、有冲击力的短视频解说语气播报，重点词加强，语速稍快，不要平铺直叙';
const sfTTS = async (text, out, speed) => {
  const key = execSync('security find-generic-password -s uilo-siliconflow -a apikey -w', {
    encoding: 'utf8',
  }).trim();
  const res = await fetch('https://api.siliconflow.cn/v1/audio/speech', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'FunAudioLLM/CosyVoice2-0.5B',
      voice: SF_VOICE,
      input: text,
      response_format: 'mp3',
      speed,
      instructions: SF_INSTR,
    }),
  });
  if (!res.ok)
    throw new Error('siliconflow tts ' + res.status + ' ' + (await res.text()).slice(0, 120));
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
};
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
    speed: 1.08,
    rate: '+9%',
    pitch: '+4Hz',
    html: `<div class="kicker">Uilo 开源 · AGENTS.md Builder</div><h1>写满 500 行<br>Agent 还是<br><span class="hl">不听话？</span></h1><div class="sub">先别怪模型——是入口把红线稀释了！</div><div class="foot">3 层读取，把规则压进 16KB</div>`,
    tts: '写了 500 行 AGENTS.md，Agent 还是不听话？先别怪模型——是你的入口把红线稀释了！',
  },
  {
    id: 2,
    speed: 1.03,
    rate: '+4%',
    pitch: '+0Hz',
    html: `<div class="kicker">问题</div><h1>规则越全<br><span class="hl">执行越差？</span></h1><div class="card bad"><p>✗ 每次任务全量加载，红线被无关内容淹没</p></div><div class="card bad"><p>✗ 文档移进 docs/，Agent 不知道读哪份</p></div><div class="card bad"><p>✗ 入口没有预算，越写越长</p></div>`,
    tts: '规则越写越全，效果反而越来越差？每次任务都全量加载，红线被无关内容淹没；移进 docs 目录，Agent 又不知道有哪些文档、该读哪一份！',
  },
  {
    id: 3,
    speed: 1.0,
    rate: '+0%',
    pitch: '-2Hz',
    html: `<div class="kicker">解法</div><h1>3 层读取<br>压进 <span class="hl">16KB</span></h1><div class="card"><h2><span class="num">01</span>inline · 常驻正文</h2><p>红线、项目说明，直接进系统提示</p></div><div class="card"><h2><span class="num">02</span>always · 必读门禁</h2><p>绝对路径，操作前主动读取</p></div><div class="card"><h2><span class="num">03</span>按需索引</h2><p>id — description，判断相关再读</p></div><div class="card"><span class="chip">16KB 硬预算</span><span class="chip">索引不计入</span><span class="chip">check 只读</span></div>`,
    tts: '解法就三层：第一层 inline，红线写进入口；第二层 always，操作前按绝对路径读必读门禁；第三层按需索引，Agent 看描述判断相关再读。入口 16KB 硬预算，超了直接报错！',
  },
  {
    id: 4,
    speed: 1.02,
    rate: '+2%',
    pitch: '+0Hz',
    html: `<div class="kicker">真实演示</div><h1>先读门禁<br>再按索引取文档</h1><div class="foot" style="margin-top:0">只取相关文档，不再全量加载</div><div class="foot">文档：uiloorg.github.io/cli</div>`,
    tts: '看真实编码代理会话：先读必读门禁，再按任务从索引里只取相关文档。',
  },
  {
    id: 5,
    speed: 1.05,
    rate: '+3%',
    pitch: '+2Hz',
    html: `<div class="kicker">接入</div><h1>2 分钟接入<br>3 条命令</h1><div class="mono">$ pnpm add -D @uilo/cli-agents-md @uilo/config<br>$ pnpm exec uilo-agents-md<br>$ pnpm exec uilo-agents-md check</div><div class="foot">零配置可用 · check 可进 CI · MIT 开源</div>`,
    tts: '接入只要两分钟：安装、构建，再用 check 做只读校验，直接放进 CI！',
  },
  {
    id: 6,
    speed: 1.08,
    rate: '+8%',
    pitch: '+5Hz',
    html: `<div class="kicker">Uilo · 开源 MIT</div><h1>把规则收进<br><span class="hl">16KB 入口</span></h1><div class="card"><p style="font-size:44px;color:#f8fafc">文档 <b>uiloorg.github.io/cli</b><br>GitHub <b>UiloOrg/cli-agents-md</b></p></div><div class="big">你的 AGENTS.md 现在多少行？<br>评论区告诉我！</div>`,
    tts: '开源 MIT，文档地址 uiloorg 点 github 点 io。你的 AGENTS.md 现在多少行？评论区告诉我！',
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
    if (TTS_MODE === 'siliconflow') {
      await sfTTS(s.tts, mp3, s.speed || 1.04);
    } else {
      const t = spawnSync(
        TTS,
        [
          EDGE,
          '--voice',
          VOICE,
          '--rate',
          s.rate || '+0%',
          '--pitch',
          s.pitch || '+0Hz',
          '--out',
          mp3,
          '--text',
          s.tts,
        ],
        { timeout: 60000 },
      );
      if (t.status !== 0 || !existsSync(mp3))
        throw new Error(`tts ${s.id} failed: ${String(t.stderr).slice(0, 200)}`);
    }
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
