// 生成带动效的 9:16 短视频（逐场景录制保证音画对齐；HTML/CSS 动画 + CDP 录帧 + Edge/CosyVoice2 解说）。
// 运行：TTS_MODE=edge node docs/marketing/tools/short_video_anim.mjs [out.mp4]
import { chromium } from 'playwright';
import { execSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const FFPROBE = '/opt/homebrew/bin/ffprobe';
const DEMO = 'file://' + join(ROOT, 'packages/cli/docs/public/demos/uilo-agents-md-demo-zh-CN.mp4');
const OUT = resolve(process.argv[2] || join(HERE, '../assets/uilo-agents-md-short-zh-v8.mp4'));
const TTS_MODE = process.env.TTS_MODE || 'edge';
const EDGE_PY = '/tmp/ttsenv/bin/python';
const EDGE_JS = join(ROOT, '.kilo/skills/homepage-demo-video/scripts/edge-tts-ipv4.py');
const EDGE_VOICE = process.env.TTS_VOICE || 'zh-CN-YunjianNeural';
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
  if (!res.ok) throw new Error('tts ' + res.status + ' ' + (await res.text()).slice(0, 120));
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
};

const scenes = [
  {
    rate: '+12%',
    pitch: '+6Hz',
    speed: 1.08,
    tts: '写了 500 行 AGENTS.md，Agent 还是不听话？先别怪模型——是你的入口把红线稀释了！',
    html: `
    <div class="kicker anim d1">Uilo 开源 · AGENTS.md Builder</div>
    <h1><span class="anim d2">写满 500 行</span><br><span class="anim d3">Agent 还是</span><br><span class="hl anim pop d4">不听话？</span></h1>
    <div class="sub anim d5">先别怪模型 <b>——是你的入口把红线稀释了！</b></div>
    <div class="foot anim d6">3 层读取，把规则压进 <b class="hl">16KB</b></div>`,
  },
  {
    rate: '+6%',
    pitch: '+2Hz',
    speed: 1.03,
    tts: '规则越写越全，效果反而越来越差？每次任务都全量加载，红线被无关内容淹没；移进 docs 目录，Agent 又不知道有哪些文档、该读哪一份！',
    html: `
    <div class="kicker anim d1">问题</div>
    <h1><span class="anim d2">规则越全</span><br><span class="hl anim pop d3">执行越差？</span></h1>
    <div class="card bad anim d4"><p>✗ 每次任务<strong>全量加载</strong>，红线被淹没</p></div>
    <div class="card bad anim d5"><p>✗ 文档移进 docs/，<strong>Agent 不知道读哪份</strong></p></div>
    <div class="card bad anim d6"><p>✗ 入口没有预算，<strong>越写越长</strong></p></div>`,
  },
  {
    rate: '+2%',
    pitch: '-2Hz',
    speed: 1.0,
    tts: '解法就三层：第一层 inline，红线写进入口；第二层 always，操作前按绝对路径读必读门禁；第三层按需索引，Agent 看描述判断相关再读。入口 16KB 硬预算，超了直接报错！',
    html: `
    <div class="kicker anim d1">解法</div>
    <h1><span class="anim d2">3 层读取</span><br><span class="anim d3">压进 <span class="hl">16KB</span></span></h1>
    <div class="card anim d4"><h2><span class="num pop">01</span>inline · 常驻正文</h2><p>红线、项目说明，直接进系统提示</p></div>
    <div class="card anim d5"><h2><span class="num pop">02</span>always · 必读门禁</h2><p>绝对路径，操作前主动读取</p></div>
    <div class="card anim d6"><h2><span class="num pop">03</span>按需索引</h2><p>id — description，判断相关再读</p></div>
    <div class="card anim d7"><span class="chip">16KB 硬预算</span><span class="chip">索引不计入</span><span class="chip">check 只读</span></div>`,
  },
  {
    rate: '+4%',
    pitch: '+0Hz',
    speed: 1.02,
    video: true,
    tts: '看这段工作流演示：先读必读门禁，再按任务从索引里只取相关文档。',
    html: `
    <div class="kicker anim d1">工作流演示 · 动画 + 会话录屏节选</div>
    <h1><span class="anim d2">先读门禁</span><br><span class="anim d3">再按索引取文档</span></h1>
    <div class="demo anim d4"><video id="demo" src="${DEMO}" muted playsinline preload="auto"></video></div>
    <div class="foot anim d5">官网演示节选 · 完整 2 分钟见 <b>uiloorg.github.io/cli</b></div>`,
  },
  {
    rate: '+6%',
    pitch: '+2Hz',
    speed: 1.05,
    tts: '接入只要两分钟：安装、构建，再用 check 做只读校验，直接放进 CI！',
    html: `
    <div class="kicker anim d1">接入</div>
    <h1><span class="anim d2">2 分钟接入</span><br><span class="hl anim pop d3">3 条命令</span></h1>
    <div class="mono anim d4"><span class="ln">$ pnpm add -D @uilo/cli-agents-md @uilo/config</span><span class="ln">$ pnpm exec uilo-agents-md</span><span class="ln">$ pnpm exec uilo-agents-md check</span></div>
    <div class="foot anim d6">零配置可用 · check 可进 CI · <b>MIT 开源</b></div>`,
  },
  {
    rate: '+10%',
    pitch: '+5Hz',
    speed: 1.08,
    tts: '开源 MIT，文档地址 uiloorg 点 github 点 io。你的 AGENTS.md 现在多少行？评论区告诉我！',
    html: `
    <div class="kicker anim d1">Uilo · 开源 MIT</div>
    <h1><span class="anim d2">把规则收进</span><br><span class="hl anim pop d3">16KB 入口</span></h1>
    <div class="card anim d4"><p style="font-size:42px;color:#f8fafc">文档 <b>uiloorg.github.io/cli</b><br>GitHub <b>UiloOrg/cli-agents-md</b></p></div>
    <div class="big anim d5">你的 AGENTS.md 现在多少行？<br>评论区告诉我！</div>`,
  },
];

const css = `*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1920px;overflow:hidden}
body{background:linear-gradient(160deg,#08101f 0%,#13244d 52%,#1d3a8a 100%);color:#f8fafc;font-family:"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC",sans-serif;position:relative}
.orb{position:absolute;border-radius:50%;filter:blur(90px);opacity:.55;animation:float 6s ease-in-out infinite alternate}
.o1{width:560px;height:560px;background:#4f7cff;left:-140px;top:-120px;animation-duration:4.2s}
.o2{width:500px;height:500px;background:#0ea5e9;right:-160px;bottom:120px;animation-delay:-2s;animation-duration:4.8s}
.o3{width:400px;height:400px;background:#8b5cf6;left:320px;bottom:-120px;animation-delay:-4s;animation-duration:5.4s}
@keyframes float{from{transform:translate(-40px,20px) scale(1)}to{transform:translate(120px,-90px) scale(1.28)}}
.scene{position:absolute;inset:0;display:flex;flex-direction:column;gap:40px;padding:110px 84px;z-index:2}
.kicker{font-size:36px;font-weight:700;color:#93c5fd;letter-spacing:.03em;display:flex;gap:14px;align-items:center}
.kicker:before{content:"";width:22px;height:22px;border-radius:8px;background:#60a5fa;display:inline-block}
h1{font-size:96px;line-height:1.14;font-weight:800;letter-spacing:-.02em}
.hl{color:#fbbf24;background:linear-gradient(90deg,#fbbf24,#fff3c4,#fbbf24);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 2.4s linear infinite}
@keyframes shine{to{background-position:-200% 0}}
.scene{transform-origin:50% 42%}
body.go .scene{animation:kenburns var(--dur,8s) linear forwards}
@keyframes kenburns{from{transform:scale(1)}to{transform:scale(1.1)}}
.sweep{position:absolute;top:-40%;left:-70%;width:46%;height:180%;background:linear-gradient(90deg,transparent,rgba(147,197,253,.2),transparent);transform:rotate(18deg);animation:sweep 3.2s linear infinite;z-index:1;pointer-events:none}
@keyframes sweep{from{left:-70%}to{left:140%}}
.glyphs span{position:absolute;font-family:"SF Mono",Menlo,monospace;font-size:64px;color:rgba(147,197,253,.16);animation:driftY 5s ease-in-out infinite alternate;z-index:1;white-space:nowrap}
.g1{left:60px;top:220px}.g2{right:40px;top:620px;animation-delay:-2s;font-size:80px}.g3{left:70px;bottom:420px;animation-delay:-3s}.g4{right:60px;bottom:260px;animation-delay:-1s;font-size:54px}
@keyframes driftY{from{transform:translateY(-30px)}to{transform:translateY(50px)}}
.sub{font-size:46px;line-height:1.5;color:#cbd5e1;font-weight:600}
.sub b{color:#fbbf24}
.foot{margin-top:auto;font-size:38px;color:#94a3b8;line-height:1.6}
.foot b{color:#f8fafc}
.big{font-size:54px;font-weight:800;color:#fbbf24;line-height:1.35}
.card{background:rgba(255,255,255,.08);border:2px solid rgba(147,197,253,.3);border-radius:32px;padding:34px 40px}
.card h2{font-size:50px;font-weight:800;display:flex;align-items:center}
.card p{font-size:38px;line-height:1.4;color:#cbd5e1;margin-top:10px}
.bad{border-color:rgba(244,63,94,.5);background:rgba(244,63,94,.13)}
.bad p{color:#fecdd3;font-size:40px}
.bad strong{color:#fff}
.num{display:inline-block;min-width:78px;height:78px;border-radius:22px;background:#4f7cff;color:#fff;font-size:42px;font-weight:800;text-align:center;line-height:78px;margin-right:20px;font-family:"SF Mono",Menlo,monospace}
.chip{background:rgba(34,197,94,.18);color:#bbf7d0;border:1px solid rgba(34,197,94,.4);border-radius:999px;padding:10px 24px;font-size:34px;font-weight:700;display:inline-block;margin:6px 10px 0 0}
.mono{font-family:"SF Mono",Menlo,monospace;font-size:36px;line-height:1.7;background:#0b1220;border:2px solid rgba(147,197,253,.25);border-radius:24px;padding:30px 34px;color:#e2e8f0;word-break:break-all;display:flex;flex-direction:column;gap:8px}
.mono .ln{display:block}
.demo{flex:1;display:flex;align-items:center;justify-content:center;min-height:0}
.demo video{width:912px;height:auto;border-radius:20px;border:2px solid rgba(147,197,253,.35);box-shadow:0 24px 60px rgba(0,0,0,.5);background:#000}
.anim{opacity:0;transform:translateY(46px)}
body.go .anim{animation:rise .6s cubic-bezier(.2,.9,.25,1.06) forwards}
body.go .anim.pop{animation:pop .55s cubic-bezier(.2,1.5,.4,1) forwards}
body.go .anim.d1{animation-delay:.12s}body.go .anim.d2{animation-delay:.35s}body.go .anim.d3{animation-delay:.65s}body.go .anim.d4{animation-delay:.95s}body.go .anim.d5{animation-delay:1.35s}body.go .anim.d6{animation-delay:1.8s}body.go .anim.d7{animation-delay:2.3s}
@keyframes rise{to{opacity:1;transform:none}}
@keyframes pop{0%{opacity:0;transform:scale(.55)}100%{opacity:1;transform:scale(1)}}
.dot{position:absolute;width:14px;height:14px;border-radius:50%;background:#93c5fd;opacity:.65;filter:blur(1px);animation:drift 5s ease-in-out infinite alternate}
.dA{left:120px;top:300px}.dB{right:180px;top:900px;animation-delay:-2s;background:#fbbf24}.dC{left:240px;bottom:400px;animation-delay:-3.5s}
@keyframes drift{from{transform:translate(0,0) scale(1);opacity:.35}to{transform:translate(70px,-60px) scale(1.8);opacity:.85}}
.progress{position:absolute;left:0;bottom:0;height:12px;background:linear-gradient(90deg,#60a5fa,#fbbf24);z-index:5;width:0}
body.go .progress{animation:grow linear forwards}
@keyframes grow{to{width:100%}}`;

const pageHtml = (
  scene,
  dur,
) => `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${css}</style></head><body>
  <div class="orb o1"></div><div class="orb o2"></div><div class="orb o3"></div><div class="dot dA"></div><div class="dot dB"></div><div class="dot dC"></div><div class="sweep"></div><div class="glyphs"><span class="g1">{ }</span><span class="g2">&lt;/&gt;</span><span class="g3">AGENTS.md</span><span class="g4">16KB</span></div>
  <section class="scene" style="--dur:${dur}s"><div class="progress" style="animation-duration:${dur}s"></div>${scene.html}</section>
  <script>
    window.__start = function(){
      document.body.classList.add('go');
      const v = document.querySelector('#demo');
      if (v) { try { v.currentTime = 16; v.play().catch(()=>{}); } catch(e){} }
    };
  </script></body></html>`;

const run = async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'uilo-anim-'));
  try {
    const browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--no-first-run', '--autoplay-policy=no-user-gesture-required'],
    });
    const segs = [];
    let total = 0;
    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i];
      const mp3 = join(tmp, `a${i}.mp3`);
      if (TTS_MODE === 'siliconflow') await sfTTS(s.tts, mp3, s.speed);
      else {
        const r = spawnSync(
          EDGE_PY,
          [
            EDGE_JS,
            '--voice',
            EDGE_VOICE,
            '--rate=' + (s.rate || '+0%'),
            '--pitch=' + (s.pitch || '+0Hz'),
            '--out',
            mp3,
            '--text',
            s.tts,
          ],
          { timeout: 60000 },
        );
        if (r.status !== 0 || !existsSync(mp3))
          throw new Error('edge tts failed scene ' + i + ' ' + String(r.stderr).slice(0, 200));
      }
      // 去掉首尾静音，避免语音空白
      const trim1 = join(tmp, `t${i}a.wav`);
      const tsm = join(tmp, `t${i}.wav`);
      spawnSync(
        FFMPEG,
        [
          '-y',
          '-v',
          'error',
          '-i',
          mp3,
          '-af',
          'silenceremove=start_periods=1:start_duration=0:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_duration=0:start_threshold=-45dB,areverse,aformat=sample_rates=48000:channel_layouts=stereo',
          '-c:a',
          'pcm_s16le',
          trim1,
        ],
        { timeout: 30000 },
      );
      spawnSync(
        FFMPEG,
        [
          '-y',
          '-v',
          'error',
          '-i',
          trim1,
          '-af',
          'silenceremove=stop_periods=-1:stop_duration=0.18:stop_threshold=-45dB:stop_silence=0.06',
          '-c:a',
          'pcm_s16le',
          tsm,
        ],
        { timeout: 30000 },
      );
      const ad = parseFloat(
        spawnSync(
          FFPROBE,
          ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tsm],
          { encoding: 'utf8' },
        ).stdout.trim(),
      );
      const dur = Math.max(1.8, ad + 0.12);
      total += dur;
      console.log(`scene ${i + 1}: audio ${ad.toFixed(2)}s -> ${dur.toFixed(2)}s`);
      // 音频段
      const aseg = join(tmp, `a${i}.m4a`);
      spawnSync(
        FFMPEG,
        [
          '-y',
          '-v',
          'error',
          '-i',
          tsm,
          '-af',
          `apad=whole_dur=${dur},atrim=0:${dur},aformat=sample_rates=48000:channel_layouts=stereo`,
          '-c:a',
          'aac',
          '-b:a',
          '160k',
          aseg,
        ],
        { timeout: 30000 },
      );
      // 录制该场景
      const htmlFile = join(tmp, `s${i}.html`);
      writeFileSync(htmlFile, pageHtml(s, dur), 'utf8');
      const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 } });
      const page = await ctx.newPage();
      await page.goto('file://' + htmlFile, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(600);
      const cdp = await ctx.newCDPSession(page);
      const frames = [];
      cdp.on('Page.screencastFrame', async (ev) => {
        frames.push({ data: ev.data, ts: ev.metadata.timestamp });
        await cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(() => {});
      });
      await cdp.send('Page.startScreencast', {
        format: 'jpeg',
        quality: 82,
        maxWidth: 1080,
        maxHeight: 1920,
        everyNthFrame: 1,
      });
      await page.waitForTimeout(200);
      const tStart = Date.now() / 1000;
      await page.evaluate(() => window.__start());
      await page.waitForTimeout(Math.ceil(dur * 1000) + 350);
      await cdp.send('Page.stopScreencast').catch(() => {});
      await ctx.close();
      // 生成帧清单（严格按 dur 归一，起始/结束对齐）
      const kept = frames.filter((f) => f.ts >= tStart - 0.03);
      const lines = [];
      const fdir = join(tmp, `f${i}`);
      mkdirSync(fdir, { recursive: true });
      for (let k = 0; k < kept.length; k++) {
        const startT = Math.min(dur - 0.02, Math.max(0, kept[k].ts - tStart));
        const endT =
          k + 1 < kept.length
            ? Math.min(dur, Math.max(startT + 0.02, kept[k + 1].ts - tStart))
            : dur;
        const fname = join(fdir, `f${String(k).padStart(5, '0')}.jpg`);
        writeFileSync(fname, Buffer.from(kept[k].data, 'base64'));
        lines.push(`file '${fname}'`, `duration ${(endT - startT).toFixed(3)}`);
      }
      if (kept.length)
        lines.push(`file '${join(fdir, `f${String(kept.length - 1).padStart(5, '0')}.jpg`)}'`);
      const flist = join(tmp, `flist${i}.txt`);
      writeFileSync(flist, lines.join('\n'));
      const segOut = join(tmp, `seg${i}.mp4`);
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
          flist,
          '-i',
          aseg,
          '-map',
          '0:v:0',
          '-map',
          '1:a:0',
          '-vf',
          'fps=30,format=yuv420p',
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '20',
          '-c:a',
          'aac',
          '-b:a',
          '160k',
          '-t',
          String(dur),
          segOut,
        ],
        { timeout: 180000 },
      );
      if (r.status !== 0) throw new Error('scene encode failed ' + String(r.stderr).slice(0, 300));
      console.log(`  frames ${kept.length} -> ${segOut}`);
      segs.push(segOut);
    }
    await browser.close();
    const list = join(tmp, 'all.txt');
    writeFileSync(list, segs.map((s) => `file '${s}'`).join('\n'));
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
      { timeout: 180000 },
    );
    if (r.status !== 0) throw new Error('concat failed ' + String(r.stderr).slice(0, 300));
    console.log('OUTPUT', OUT, 'total', total.toFixed(2));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
};
await run();
