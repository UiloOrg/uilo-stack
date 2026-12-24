#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.env.CDP_PORT || 39333);
const lang = process.argv[2] === 'zh' ? 'zh' : 'en';
const outDir = path.resolve(process.argv[3] || path.join(process.cwd(), `raw-${lang}`));
const promptText = process.env.PROMPT || (lang === 'zh'
  ? '为 0.3.0 发布做准备：遵循仓库规则，读取必读文档，运行适用的发布前检查与规则校验，检查项目是否满足发布条件并汇报结论。不要修改文件，也不要运行会写文件的命令。'
  : 'Prepare for the 0.3.0 release: follow the repository rules, read the required documents, inspect the project, and report whether it is ready to release. Do not modify any files or run commands that write files.');
const framesDir = path.join(outDir, 'frames');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(framesDir, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connectTarget(predicate) {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const target = targets.find(predicate);
  if (!target) throw new Error('CDP target not found');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let seq = 0;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const entry = pending.get(message.id);
      if (!entry) return;
      pending.delete(message.id);
      if (message.error) entry.reject(new Error(`${message.error.message}: ${JSON.stringify(message.error.data || '')}`));
      else entry.resolve(message.result);
      return;
    }
    for (const handler of listeners.get(message.method) || []) handler(message.params);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const on = (method, handler) => {
    if (!listeners.has(method)) listeners.set(method, []);
    listeners.get(method).push(handler);
  };
  return { ws, send, on };
}

async function evaluate(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Evaluation failed');
  return result.result.value;
}

async function waitFor(fn, timeoutMs, intervalMs = 150) {
  const started = Date.now();
  let last;
  while (Date.now() - started < timeoutMs) {
    last = await fn();
    if (last) return last;
    await sleep(intervalMs);
  }
  throw new Error(`Wait timeout: ${JSON.stringify(last)}`);
}

async function webviewText(wv) {
  return evaluate(wv, `(() => {
    const frame = document.getElementById('active-frame');
    const doc = frame && frame.contentDocument;
    return doc && doc.body ? doc.body.innerText : '';
  })()`);
}

async function main() {
  const wb = await connectTarget((t) => t.type === 'page' && t.url.includes('workbench.html'));
  const wv = await connectTarget((t) => t.type === 'iframe' && t.url.includes('extensionId=kilocode.kilo-code'));
  await wb.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 896, deviceScaleFactor: 1, mobile: false });
  await wb.send('Page.enable');
  await waitFor(async () => (await webviewText(wv)).includes('DeepSeek V4.1 Flash 1017'), 30000);

  const frames = [];
  let stopping = false;
  let startedAt = 0;
  const addFrame = (base64) => {
    const name = `frame-${String(frames.length + 1).padStart(6, '0')}.jpg`;
    fs.writeFileSync(path.join(framesDir, name), Buffer.from(base64, 'base64'));
    frames.push({ file: name, ts: (Date.now() - startedAt) / 1000 });
  };
  wb.on('Page.screencastFrame', async ({ data, sessionId }) => {
    if (stopping) return;
    addFrame(data);
    try { await wb.send('Page.screencastFrameAck', { sessionId }); } catch {}
  });

  const visibility = await evaluate(wb, 'document.visibilityState');
  let pollPromise = null;
  startedAt = Date.now();
  if (visibility === 'visible') {
    await wb.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1440, maxHeight: 896, everyNthFrame: 1 });
  } else {
    // Hidden/occluded VS Code only emits the first screencast frame; captureScreenshot still renders full state.
    pollPromise = (async () => {
      while (!stopping) {
        const tick = Date.now();
        const shot = await wb.send('Page.captureScreenshot', { format: 'jpeg', quality: 86, captureBeyondViewport: false });
        if (!stopping) addFrame(shot.data);
        await sleep(Math.max(0, 90 - (Date.now() - tick)));
      }
    })();
  }
  await sleep(900);

  await evaluate(wv, `(() => {
    const doc = document.getElementById('active-frame').contentDocument;
    doc.querySelector('textarea').focus();
    return true;
  })()`);
  for (const chunk of promptText.match(/[\s\S]{1,4}/g)) {
    await wv.send('Input.insertText', { text: chunk });
    await sleep(lang === 'zh' ? 32 : 24);
  }
  await waitFor(() => evaluate(wv, `document.getElementById('active-frame').contentDocument.querySelector('textarea')?.value.includes(${JSON.stringify(promptText.slice(0, 30))})`), 5000);
  await sleep(350);
  for (const type of ['rawKeyDown', 'keyUp']) {
    await wv.send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  }

  let sawRunning = false;
  let stableBody = '';
  let stableCount = 0;
  const started = Date.now();
  await waitFor(async () => {
    const body = await webviewText(wv);
    const running = /Esc\s*(to stop|停止)/.test(body) || /Thinking|Exploring|Running commands|正在思考|正在探索|正在运行/.test(body);
    if (running) sawRunning = true;
    if (sawRunning && !running && body.length > 600) {
      if (body === stableBody) stableCount += 1;
      else { stableBody = body; stableCount = 0; }
      return stableCount >= 4;
    }
    stableBody = body;
    stableCount = 0;
    if (Date.now() - started > 90000) throw new Error(`turn timeout; tail=${body.slice(-1200)}`);
    return false;
  }, 95000, 200);
  await sleep(700);

  stopping = true;
  const stoppedAt = Date.now();
  if (pollPromise) await pollPromise;
  else await wb.send('Page.stopScreencast');
  const firstTs = frames[0]?.ts ?? 0;
  const normalized = frames.map((f) => ({ file: f.file, ts: Math.max(0, Number((f.ts - firstTs).toFixed(4))) }));
  const duration = Math.max(0.1, (stoppedAt - startedAt) / 1000 - firstTs);
  const manifest = { lang, prompt: promptText, width: 1440, height: 896, duration, frameCount: normalized.length, frames: normalized };
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(path.join(outDir, 'transcript-fragment.txt'), stableBody);
  console.log(JSON.stringify({ lang, outDir, frameCount: normalized.length, duration }, null, 2));
  wb.ws.close();
  wv.ws.close();
}

main().then(() => process.exit(0)).catch((error) => { console.error(error.stack || error); process.exit(1); });
