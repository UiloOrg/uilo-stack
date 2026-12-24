#!/usr/bin/env node
const fs = require('node:fs');

const port = Number(process.env.CDP_PORT || 39333);
const targetMode = process.env.CDP_TARGET || 'workbench';

async function connect() {
  const response = await fetch(`http://127.0.0.1:${port}/json/list`);
  const targets = await response.json();
  const target = targetMode === 'webview'
    ? targets.find((item) => item.type === 'iframe' && item.url.includes('extensionId=kilocode.kilo-code'))
    : targets.find((item) => item.type === 'page' && item.url.includes('workbench.html'));
  if (!target) throw new Error(`No CDP target for ${targetMode}`);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let seq = 0;
  const pending = new Map();
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(message.error.message));
    else entry.resolve(message.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP timeout: ${method}`));
    }, 30000);
    pending.set(id, {
      resolve: (value) => { clearTimeout(timer); resolve(value); },
      reject: (error) => { clearTimeout(timer); reject(error); },
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression, awaitPromise = true) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Evaluation failed');
    return result.result.value;
  };
  return { ws, send, evaluate, target };
}

const documentExpr = `(() => {
  const target = ${JSON.stringify(targetMode === 'webview')};
  if (!target) return document;
  const frame = document.getElementById('active-frame');
  return frame && frame.contentDocument;
})()`;

const waitFor = async (evaluate, expression, timeout) => {
  const started = Date.now();
  let last;
  while (Date.now() - started < timeout) {
    last = await evaluate(expression);
    if (last) return last;
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  throw new Error(`Wait timeout: ${expression}; last=${JSON.stringify(last)}`);
};

const keyMap = {
  F1: { key: 'F1', code: 'F1', vk: 112 },
  Enter: { key: 'Enter', code: 'Enter', vk: 13 },
  Escape: { key: 'Escape', code: 'Escape', vk: 27 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', vk: 40 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', vk: 38 },
};

async function press(send, combo) {
  const parts = combo.split('+');
  const key = parts.pop();
  const modifiers = { Alt: 1, Control: 2, Meta: 4, Shift: 8 };
  let mods = 0;
  for (const part of parts) mods |= modifiers[part] || 0;
  const info = keyMap[key];
  if (!info) throw new Error(`Unsupported key: ${key}`);
  for (const type of ['rawKeyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', {
      type,
      modifiers: mods,
      key: info.key,
      code: info.code,
      windowsVirtualKeyCode: info.vk,
      nativeVirtualKeyCode: info.vk,
    });
  }
}

async function click(send, evaluate, selector) {
  const point = await evaluate(`(() => {
    const doc = ${documentExpr};
    const el = doc && doc.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  })()`);
  if (!point) throw new Error(`Visible element not found: ${selector}`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, x: point.x, y: point.y, button: 'left', clickCount: 1 });
  }
}

async function main() {
  const [action, ...args] = process.argv.slice(2);
  const { ws, send, evaluate, target } = await connect();
  try {
    if (action === 'list') {
      console.log(JSON.stringify({ type: target.type, title: target.title, url: target.url }, null, 2));
    } else if (action === 'eval') {
      const value = await evaluate(args.join(' '));
      console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
    } else if (action === 'key') {
      await press(send, args[0]);
    } else if (action === 'type') {
      await send('Input.insertText', { text: args.join(' ') });
    } else if (action === 'click') {
      await click(send, evaluate, args[0]);
    } else if (action === 'screenshot') {
      const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(args[0], Buffer.from(result.data, 'base64'));
      console.log(args[0]);
    } else if (action === 'wait') {
      const expression = args[0];
      const timeout = Number(args[1] || 10000);
      const value = await waitFor(evaluate, expression, timeout);
      console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
    } else {
      throw new Error(`Unknown action: ${action}`);
    }
  } finally {
    ws.close();
  }
}

main().then(() => process.exit(0)).catch((error) => { console.error(error.stack || error); process.exit(1); });
