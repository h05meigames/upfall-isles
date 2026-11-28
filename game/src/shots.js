// The scenes behind ?shot=start|upfall|deep|win. Each starts from the seed, puts the delver
// where the scene needs it and plays the real rules forward a little, so the same seed always
// gives the same frame.
import { CINDER, CLOUD, DRIFT, ISLES, PLAYER, SLATE, SOIL, STEP, TILE } from './config.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

/** Hold the controls for `seconds`, so loose blocks settle and the camera catches up. */
function hold(game, seconds, controls = {}) {
  const base = { move: 0, jump: false, slot: -1, dig: false, build: false, mouse: { x: 0, y: 0 } };
  for (let t = 0; t < seconds; t += STEP) game.step(STEP, { ...base, ...controls });
}

/** The lowest solid row of a column, searched from the isle's crown down. */
function undersideOf(world, x, from) {
  let y = from;
  while (world.solid(x, y) && y < from + 16) y += 1;
  return y - 1;
}

/** Sit the delver on the cell row `floor` at column `tx`. */
function standOn(game, tx, floor) {
  const body = game.player.body;
  body.x = tx + 0.5 - PLAYER.width / 2;
  body.y = floor - PLAYER.height - 0.002;
  body.vx = 0;
  body.vy = 0;
  body.onFoot = true;
  body.facing = 1;
  game.camera.x = (body.x + PLAYER.width / 2) * TILE - 640;
  game.camera.y = (body.y + PLAYER.height / 2) * TILE - 360;
  game.follow(1);
}

/** Hang the delver with its head just under the solid cell at (tx, ceiling). */
function hangUnder(game, tx, ceiling) {
  const body = game.player.body;
  body.x = tx + 0.5 - PLAYER.width / 2;
  body.y = ceiling + 1.002;
  body.vx = 0;
  body.vy = 0;
  body.onFoot = true;
  body.facing = 1;
  game.camera.x = (body.x + PLAYER.width / 2) * TILE - 640;
  game.camera.y = (body.y + PLAYER.height / 2) * TILE - 360;
  game.follow(1);
}

/** Hollow out the two cells the body fills and one for headroom, leaving the floor solid. */
function carveStand(game, tx, floor) {
  for (let dy = -3; dy <= -1; dy += 1) {
    game.world.dig(tx, floor + dy);
    game.world.dig(tx + 1, floor + dy);
  }
  for (let dx = 0; dx <= 1; dx += 1) {
    const id = game.world.get(tx + dx, floor);
    if (id === CINDER || !game.world.solid(tx + dx, floor)) game.world.set(tx + dx, floor, SLATE);
  }
}

function setRun(game, patch) {
  Object.assign(game.run, patch);
}

/** Set `game` to the named scene; unknown names fall back to the title. */
export function stageShot(name, game) {
  game.reset();

  if (name === 'upfall') {
    const isle = ISLES[2];
    game.run.mode = MODE_PLAY;
    game.state.gravity = -1;
    const ceiling = undersideOf(game.world, isle.x - 4, isle.y);
    hangUnder(game, isle.x - 4, ceiling);
    hold(game, 0.5);
    // A cloudstone ledge along the ceiling, with drift blocks floating up to meet it.
    game.run.slot = 2;
    game.buildAt(isle.x - 7, ceiling);
    game.buildAt(isle.x - 6, ceiling);
    game.world.place(isle.x - 3, ceiling + 5, DRIFT);
    game.world.place(isle.x - 3, ceiling + 9, DRIFT);
    setRun(game, { time: 47, gems: 3, deep: 1, sky: 2, dug: 19, placed: 6, flips: 5, carried: { [SOIL]: 9, [SLATE]: 4, [CLOUD]: 2, [DRIFT]: 3 } });
    game.toast('Gravity flipped — falling up', 'flip');
    hold(game, 1.3);
    game.run.toastAt = game.run.time - 0.4;
    return game;
  }

  if (name === 'deep') {
    game.run.mode = MODE_PLAY;
    const target = game.world.state.gems.find((gem) => gem.region === 'deep' && gem.x > 30) ?? game.world.state.gems[0];
    const tx = target.x - 2;
    const floor = target.y + 2;
    carveStand(game, tx, floor);
    carveStand(game, tx, floor + 1);
    game.world.set(target.x + 2, floor - 2, CINDER);
    game.world.set(tx + 3, floor - 1, CINDER);
    game.world.place(tx - 1, floor + 1, SOIL);
    standOn(game, tx, floor);
    setRun(game, { time: 96, gems: 3, deep: 2, sky: 1, dug: 34, placed: 9, flips: 3, carried: { [SOIL]: 11, [SLATE]: 7, [CLOUD]: 2, [DRIFT]: 4 } });
    hold(game, 0.5);
    game.toast('Cinder ahead — mine around it', 'info');
    game.run.toastAt = game.run.time - 0.3;
    return game;
  }

  if (name === 'win') {
    game.run.mode = MODE_WON;
    setRun(game, { time: 214, gems: 8, deep: 4, sky: 4, dug: 63, placed: 28, flips: 11 });
    game.state.gravity = -1;
    const isle = ISLES[3];
    const ceiling = undersideOf(game.world, isle.x, isle.y);
    hangUnder(game, isle.x, ceiling);
    hold(game, 0.3);
    // Keep the isle and the hanging delver in the open right-hand half, clear of the card.
    game.camera.x = Math.max(0, Math.min(game.world.width * TILE - 1280, (isle.x + 0.5) * TILE - 980));
    return game;
  }

  game.run.mode = MODE_TITLE;
  return game;
}
