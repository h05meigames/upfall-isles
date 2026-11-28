// Boot and the one loop: input is read every frame, the run advances in fixed 1/60 s steps and
// the renderer paints what is there. Title, play, pause, win and loss screens.
//
// ?seed=N fixes the world. ?shot=start|upfall|deep|win (with &seed=N) stages that scene, paints
// it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createArt } from './art.js';
import { createParticles } from './particles.js';
import { createAudio } from './audio.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON, createGame } from './game.js';
import { ACTION_CONFIRM, ACTION_FLIP, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

if (params.has('debug')) window.__game = null;

const canvas = document.getElementById('game');
const art = createArt(seed);
const particles = createParticles();
const audio = createAudio();
const game = createGame(createRandom(seed), particles, audio);
const renderer = createRenderer(canvas, art);
if (params.has('debug')) window.__game = game;
const idleMouse = { x: VIEW.width / 2 + 60, y: VIEW.height / 2 };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(seconds) {
  try {
    window.localStorage.setItem(BEST_KEY, String(seconds));
  } catch {
    // Storage can be off: the best descent then lasts this visit only.
  }
}

function runShot(name) {
  stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, idleMouse, readBest(), performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let started = performance.now();

  function begin() {
    game.reset();
    game.run.mode = MODE_PLAY;
    game.toast('G flips gravity — the sky isles are above', 'flip');
    input.takeActions();
  }

  function recordWin() {
    const seconds = Math.floor(game.run.time);
    if (best <= 0 || seconds < best) {
      best = seconds;
      saveBest(seconds);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const { run } = game;

    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      game.toast(muted ? 'Sound off' : 'Sound on', 'info');
    }
    if (actions) audio.ensure();

    if (actions & ACTION_CONFIRM && (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST)) {
      begin();
    } else if (actions & ACTION_FLIP && run.mode === MODE_PLAY) {
      game.flip();
    } else if (actions & ACTION_PAUSE) {
      if (run.mode === MODE_PLAY) run.mode = MODE_PAUSED;
      else if (run.mode === MODE_PAUSED) run.mode = MODE_PLAY;
    } else if (actions & ACTION_CONFIRM && run.mode === MODE_PAUSED) {
      run.mode = MODE_PLAY;
    }

    while (accumulator >= STEP) {
      const slot = input.takeSlot();
      game.step(STEP, {
        move: input.move(),
        jump: input.jump(),
        slot,
        dig: input.mouse.dig,
        build: input.mouse.build,
        mouse: input.mouse,
      });
      if (run.mode === MODE_WON) recordWin();
      accumulator -= STEP;
    }

    renderer.draw(game, input.mouse, best, (now - started) / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  window.addEventListener('pointerdown', () => audio.ensure(), { once: true });

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
