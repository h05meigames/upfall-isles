// Local development only: renders one game scene in headless Chromium, prints its console
// errors, and writes a real screenshot. Not part of the entry's game/.
//   node tools/shoot.mjs <url> <out.jpg> [width] [height]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const CHROME = process.env.CHROME_PATH ?? `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const url = process.argv[2] ?? 'http://localhost:8080/?shot=start&seed=7';
const out = process.argv[3] ?? 'screenshots/shot.jpg';
const width = Number(process.argv[4] ?? 1280);
const height = Number(process.argv[5] ?? 720);
const quality = Number(process.argv[6] ?? 88);
const port = 9500 + Math.floor(Math.random() * 400);

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--mute-audio',
    '--force-device-scale-factor=1',
    `--remote-debugging-port=${port}`,
    '--user-data-dir=/tmp/upfall-chrome',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function targets() {
  const response = await fetch(`http://127.0.0.1:${port}/json/list`);
  return response.json();
}

let ws;
let nextId = 1;
const waiting = new Map();
const problems = [];

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    setTimeout(() => reject(new Error(`${method} timed out`)), 20000);
  });
}

async function main() {
  let page = null;
  for (let i = 0; i < 100 && !page; i += 1) {
    try {
      const list = await targets();
      page = list.find((t) => t.type === 'page');
    } catch {
      await sleep(100);
    }
  }
  if (!page) throw new Error('Chrome never came up');

  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && waiting.has(message.id)) {
      const entry = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) entry.reject(new Error(JSON.stringify(message.error)));
      else entry.resolve(message.result);
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const d = message.params.exceptionDetails;
      problems.push(`exception: ${d.exception?.description ?? d.text}`);
    }
    if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) {
      problems.push(`console.${message.params.type}: ${message.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
    }
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      problems.push(`log: ${message.params.entry.text} ${message.params.entry.url ?? ''}`);
    }
  });

  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });

  let ready = false;
  for (let i = 0; i < 120 && !ready; i += 1) {
    await sleep(100);
    try {
      const result = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
      ready = result.result.value === true;
    } catch {
      // page may still be navigating
    }
  }
  if (!ready) problems.push('window.__shotReady never became true');

  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality });
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));

  console.log(`wrote ${out}`);
  if (problems.length) {
    console.log('--- page problems ---');
    for (const problem of [...new Set(problems)]) console.log(problem);
  } else {
    console.log('no console errors');
  }
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => {
    try {
      ws?.close();
    } catch {
      // already closed
    }
    chrome.kill('SIGKILL');
  });
