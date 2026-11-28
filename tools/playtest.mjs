// Local development only: drives a short session in headless Chromium (start, walk, flip
// gravity, mine) and prints the game state after each step, to prove the loop runs.
import { spawn } from 'node:child_process';

const CHROME = process.env.CHROME_PATH ?? `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const url = process.argv[2] ?? 'http://localhost:8080/?seed=7&debug=1';
const port = 9900 + Math.floor(Math.random() * 90);
const chrome = spawn(
  CHROME,
  ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--mute-audio', `--remote-debugging-port=${port}`, '--user-data-dir=/tmp/upfall-play', 'about:blank'],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let ws;
let nextId = 1;
const waiting = new Map();
const errors = [];

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    setTimeout(() => reject(new Error(`${method} timed out`)), 15000);
  });
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'evaluate failed');
  return result.result.value;
}

async function key(type, code, keyName, keyCode) {
  await send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
}

const KEYS = {
  space: ['Space', ' ', 32],
  g: ['KeyG', 'g', 71],
  d: ['KeyD', 'd', 68],
};

async function main() {
  let page = null;
  for (let i = 0; i < 100 && !page; i += 1) {
    try {
      page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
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
      errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      errors.push(message.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
  });

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(1200);

  const state = () =>
    evaluate(`JSON.stringify({
      mode: window.__game.run.mode,
      gravity: window.__game.state.gravity,
      x: +window.__game.player.body.x.toFixed(2),
      y: +window.__game.player.body.y.toFixed(2),
      onFoot: window.__game.player.body.onFoot,
      time: +window.__game.run.time.toFixed(1),
      gems: window.__game.run.gems,
      carried: window.__game.run.carried
    })`);

  console.log('loaded      ', await state());

  await key('keyDown', ...KEYS.space);
  await key('keyUp', ...KEYS.space);
  await sleep(400);
  console.log('after start ', await state());

  const before = JSON.parse(await state());
  await key('keyDown', ...KEYS.d);
  await sleep(700);
  await key('keyUp', ...KEYS.d);
  const moved = JSON.parse(await state());
  console.log('walked right', `x ${before.x} -> ${moved.x}`);

  await key('keyDown', ...KEYS.g);
  await key('keyUp', ...KEYS.g);
  await sleep(150);
  console.log('flipped     ', await state());
  await sleep(1400);
  const rising = JSON.parse(await state());
  console.log('after rise  ', `y ${moved.y} -> ${rising.y}, gravity ${rising.gravity}, onFoot ${rising.onFoot}`);

  await key('keyDown', ...KEYS.g);
  await key('keyUp', ...KEYS.g);
  await sleep(1500);
  console.log('flipped back', await state());

  const footing = await evaluate(`(() => {
    const g = window.__game;
    const b = g.player.body;
    const x0 = Math.floor(b.x);
    const x1 = Math.floor(b.x + 0.78 - 1e-4);
    const y0 = Math.floor(b.y);
    const y1 = Math.floor(b.y + 1.66 - 1e-4);
    const cells = [];
    for (let y = y0 - 1; y <= y1 + 2; y += 1) for (let x = x0; x <= x1; x += 1) cells.push(x + ',' + y + '=' + g.world.get(x, y));
    return JSON.stringify({ y: b.y, bottom: b.y + 1.66, onFoot: b.onFoot, vy: b.vy, cells });
  })()`);
  console.log('footing     ', footing);

  const mined = await evaluate(`(() => {
    const g = window.__game;
    const b = g.player.body;
    const before = g.world.get(Math.floor(b.x), Math.floor(b.y + 2.2));
    const cell = { x: Math.floor(b.x), y: Math.floor(b.y + 1.6) };
    const ok = g.digAt(cell.x, cell.y);
    return JSON.stringify({ cell, before, ok, after: g.world.get(cell.x, cell.y), carried: g.run.carried, dug: g.run.dug });
  })()`);
  console.log('mined below ', mined);

  const built = await evaluate(`(() => {
    const g = window.__game;
    const b = g.player.body;
    g.run.slot = 0;
    const ok = g.buildAt(Math.floor(b.x) + 2, Math.floor(b.y) + 1);
    return JSON.stringify({ ok, placed: g.run.placed, soil: g.run.carried[2] });
  })()`);
  console.log('built       ', built);

  const landing = await evaluate('(() => {' +
    'const g = window.__game;' +
    'const noop = { move: 0, jump: false, slot: -1, dig: false, build: false, mouse: { x: 0, y: 0 } };' +
    'const b = g.player.body;' +
    'b.x = 46; b.y = 60; b.vy = 0; b.vx = 0; b.onFoot = false;' +
    'for (let i = 0; i < 150; i += 1) g.step(1 / 60, noop);' +
    'const col = [];' +
    'for (let y = 68; y <= 74; y += 1) col.push(y + "=" + g.world.get(46, y));' +
    'return JSON.stringify({ mode: g.run.mode, y: +b.y.toFixed(2), onFoot: b.onFoot, vy: b.vy, surface: g.world.state.surface[46], col });' +
    '})()');
  console.log('landing     ', landing);

  const voidLoss = await evaluate('(() => {' +
    'const g = window.__game;' +
    'const noop = { move: 0, jump: false, slot: -1, dig: false, build: false, mouse: { x: 0, y: 0 } };' +
    'const b = g.player.body;' +
    'b.y = g.world.height + 2;' +
    'g.step(1 / 60, noop);' +
    'return JSON.stringify({ mode: g.run.mode, cause: g.run.cause });' +
    '})()');
  console.log('void loss   ', voidLoss);

  console.log('final       ', await state());
  console.log(errors.length ? `ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no console errors');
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
