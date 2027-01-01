// Usage: python3 scripts/make-test-photos.py <work>/photo-landscape.png <work>/photo-portrait.png
//        npx setup-skia-web public && CI=1 npx expo start --web --port 8790, then: node scripts/m1-web-evidence.mjs docs/evidence/m1/web-preview <work>
// Captures labelled web-preview screenshots for M1 A1, A3 and A8 by driving headless Chrome over
// the DevTools Protocol. Web preview only: not device evidence.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [, , OUT, SP] = process.argv;
const APP = 'http://localhost:8790';
const PORT = 9333;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const LANDSCAPE = join(SP, 'photo-landscape.png');
const PORTRAIT = join(SP, 'photo-portrait.png');
mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(SP, 'chrome-profile')}`,
  '--no-first-run',
  '--no-default-browser-check',
  'about:blank',
]);

let ws;
let nextId = 1;
const pending = new Map();
const listeners = [];
function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject, method }));
}

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((r) => (ws.onopen = r));
        ws.onmessage = (m) => {
          const msg = JSON.parse(m.data);
          if (msg.id && pending.has(msg.id)) {
            const p = pending.get(msg.id);
            pending.delete(msg.id);
            msg.error ? p.reject(new Error(`${p.method}: ${msg.error.message}`)) : p.resolve(msg.result);
          } else if (msg.method) listeners.forEach((l) => l(msg));
        };
        return;
      }
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}

let fileForChooser = null;
const evaluate = async (expression) =>
  (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;

/** Centre of the smallest visible element whose aria-label (or text) matches. */
async function find(label, { prefix = false, text = false } = {}) {
  return evaluate(`(() => {
    const want = ${JSON.stringify(label)};
    const match = (s) => s && (${prefix} ? s.startsWith(want) : s === want);
    const els = [...document.querySelectorAll('*')].filter((e) => {
      const r = e.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      return match(e.getAttribute('aria-label')) || (${text} && match((e.textContent || '').trim()));
    });
    if (!els.length) return null;
    els.sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height);
    const r = els[0].getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, left: r.x, top: r.y };
  })()`);
}

async function waitFor(label, opts = {}, timeout = 15000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const el = await find(label, opts);
    if (el) return el;
    await sleep(250);
  }
  throw new Error(`not found: ${label}`);
}

async function mouse(type, x, y) {
  await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
}
async function clickAt(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await mouse('mousePressed', x, y);
  await mouse('mouseReleased', x, y);
}
async function click(label, opts) {
  const el = await waitFor(label, opts);
  await clickAt(el.x, el.y);
  await sleep(500);
}
async function drag(x, y, dx, dy) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await mouse('mousePressed', x, y);
  for (let i = 1; i <= 12; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + (dx * i) / 12, y: y + (dy * i) / 12, button: 'left', buttons: 1 });
    await sleep(30);
  }
  await mouse('mouseReleased', x + dx, y + dy);
  await sleep(600);
}

/** The poster on the stage (accessible image), for slot coordinates. */
async function stage() {
  return evaluate(`(() => {
    const imgs = [...document.querySelectorAll('[role="img"]')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 100);
    imgs.sort((a, b) => b.width * b.height - a.width * a.height);
    const r = imgs[0];
    return { left: r.x, top: r.y, w: r.width, h: r.height };
  })()`);
}

async function shot(name, caption) {
  await evaluate(`(() => {
    document.getElementById('evidence-label')?.remove();
    const d = document.createElement('div');
    d.id = 'evidence-label';
    d.textContent = ${JSON.stringify(`Web preview, not device · ${caption}`)};
    Object.assign(d.style, { position: 'fixed', top: '4px', left: '50%', transform: 'translateX(-50%)', zIndex: 99999,
      font: '600 10px -apple-system, sans-serif', color: '#fff', background: 'rgba(179,38,30,0.9)', padding: '3px 8px',
      borderRadius: '10px', pointerEvents: 'none', whiteSpace: 'nowrap' });
    document.body.appendChild(d);
  })()`);
  await sleep(300);
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
  await evaluate(`document.getElementById('evidence-label')?.remove()`);
  console.log('saved', name);
}

async function openCreate() {
  await send('Page.navigate', { url: `${APP}/create` });
  await sleep(6000);
  await waitFor('Start');
}

async function pickPhoto(label, file) {
  fileForChooser = file;
  await click(label);
  await sleep(2500);
}

async function main() {
  await connect();
  listeners.push(async (msg) => {
    if (msg.method === 'Page.fileChooserOpened' && fileForChooser) {
      await send('DOM.setFileInputFiles', { files: [fileForChooser], backendNodeId: msg.params.backendNodeId });
    }
    if (msg.method === 'Page.javascriptDialogOpening') await send('Page.handleJavaScriptDialog', { accept: true });
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('DOM.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: false });
  await send('Page.setInterceptFileChooserDialog', { enabled: true });

  // A1: a blank poster in each preset, fitted to the stage at its exact ratio.
  for (const [name, slug] of [['Story', '9x16'], ['Square', '1x1'], ['Portrait', '4x5'], ['Landscape', '16x9']]) {
    await openCreate();
    await click(name, { prefix: true });
    await click('Start');
    await sleep(2500);
    await shot(`A1-blank-${slug}`, `A1 blank ${name}`);
  }

  // A3: photo in full, rounded and circle placeholders.
  const SLOTS = {
    'f-full': { row: 'Fixture: full photo', rect: { x: 0, y: 0, w: 1, h: 1 } },
    'f-rounded': { row: 'Fixture: rounded photo', rect: { x: 0.12, y: 0.1, w: 0.76, h: 0.5 } },
    'f-circle': { row: 'Fixture: circle photo', rect: { x: 0.25, y: 0.12, w: 0.5, h: 0.5 } },
  };
  for (const [id, { row, rect }] of Object.entries(SLOTS)) {
    await openCreate();
    await click(row, { prefix: true });
    await sleep(2500);
    await pickPhoto('Add photo', LANDSCAPE);
    await shot(`A3-${id}-1-placed`, `A3 ${id} placed`);
    const s = await stage();
    const cx = s.left + (rect.x + rect.w / 2) * s.w;
    const cy = s.top + (rect.y + rect.h / 2) * s.h;
    await click('Fit');
    for (let i = 0; i < 6; i++) await click('Increase Zoom');
    await shot(`A3-${id}-2-zoomed`, `A3 ${id} zoomed`);
    await click('Close panel', { prefix: true }).catch(() => {});
    await drag(cx, cy, 60, 40);
    await shot(`A3-${id}-3-panned`, `A3 ${id} panned`);
    await click('Fit');
    await click('Contain', { prefix: true });
    await shot(`A3-${id}-4-contain`, `A3 ${id} contain`);
    if (id === 'f-rounded') {
      await click('Cover', { prefix: true });
      await click('Close panel', { prefix: true }).catch(() => {});
      await click('Reset');
      await shot(`A3-${id}-5-reset`, `A3 ${id} reset`);
      await pickPhoto('Replace', PORTRAIT);
      await shot(`A3-${id}-6-replaced`, `A3 ${id} replaced`);
      await click('Remove');
      await shot(`A3-${id}-7-removed`, `A3 ${id} removed`);
    }
  }

  // A8: overflow badge and banner; Export stays available.
  await openCreate();
  await click('Start');
  await sleep(2500);
  await click('Text');
  await sleep(800);
  await send('Input.insertText', { text: ' محبت زندگی کا خوبصورت احساس ہے'.repeat(5) });
  await sleep(800);
  await click('Done');
  await sleep(800);
  await shot('A8-overflow', 'A8 overflow');

  console.log('done');
}

main()
  .catch((e) => {
    console.error('FAILED', e.message);
    process.exitCode = 1;
  })
  .finally(() => {
    try {
      ws?.close();
    } catch {}
    chrome.kill();
  });
