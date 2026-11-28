// The rules of a run: the Deep and its isles, the delver, gravity and its flips, the blocks
// carried, the shards taken in each region, the clock, and how a run ends (all eight shards,
// the cinder, or the void). One step advances the loose blocks, the body, and the mine or
// build the mouse asked for.
import { AIR, BLOCKS, CINDER, DRIFT, FLIP_COOLDOWN, GEM, GEMS, HOTBAR, MOSS, PLAYER, START_CARRY, TILE, VIEW } from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

const SPAWN_X = 46;
const DIG_EVERY = 0.085;
const BUILD_EVERY = 0.11;

export function createGame(random, particles, audio) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const camera = { x: 0, y: 0 };
  const run = {
    mode: MODE_TITLE,
    time: 0,
    gems: 0,
    deep: 0,
    sky: 0,
    slot: 0,
    carried: { ...START_CARRY },
    dug: 0,
    placed: 0,
    flips: 0,
    cause: '',
    toast: '',
    toastKind: 'info',
    toastAt: -10,
  };
  const state = { gravity: 1, flipClock: 0, digClock: 0, buildClock: 0, shake: 0, winTime: 0 };

  function reset() {
    world.generate();
    player.spawn(SPAWN_X);
    Object.assign(run, {
      time: 0,
      gems: 0,
      deep: 0,
      sky: 0,
      slot: 0,
      carried: { ...START_CARRY },
      dug: 0,
      placed: 0,
      flips: 0,
      cause: '',
      toast: '',
      toastKind: 'info',
      toastAt: -10,
    });
    Object.assign(state, { gravity: 1, flipClock: 0, digClock: 0, buildClock: 0, shake: 0 });
    particles.clear();
    follow(1);
  }

  /** Ease the camera onto the delver, kept inside the world. */
  function follow(rate) {
    const body = player.body;
    const tx = (body.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
    const ty = (body.y + PLAYER.height / 2) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  /** The cell under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function toast(text, kind = 'info') {
    run.toast = text;
    run.toastKind = kind;
    run.toastAt = run.time;
  }

  /** G: gravity turns over, and everything loose starts falling the other way. */
  function flip() {
    if (run.mode !== MODE_PLAY || state.flipClock > 0) return false;
    state.gravity *= -1;
    state.flipClock = FLIP_COOLDOWN;
    run.flips += 1;
    const body = player.body;
    particles.ring(body.x + PLAYER.width / 2, body.y + PLAYER.height / 2, state.gravity < 0 ? '#ffd27a' : '#7ce7d5');
    particles.burst(body.x + PLAYER.width / 2, body.y + PLAYER.height / 2, 14, ['#ffe9b0', '#ffb347', '#7ce7d5'], {
      spread: 6,
      life: 0.5,
      size: 3,
      gravity: 0,
    });
    audio.flip(state.gravity < 0);
    toast(state.gravity < 0 ? 'Gravity flipped — falling up' : 'Gravity restored — falling down', 'flip');
    return true;
  }

  function win() {
    run.mode = MODE_WON;
    state.winTime = run.time;
    audio.win();
    particles.burst(player.body.x + PLAYER.width / 2, player.body.y + PLAYER.height / 2, 30, ['#ffd27a', '#ffe9b0', '#7ce7d5', '#ff8fb1'], {
      spread: 8,
      life: 1.1,
      size: 4,
      gravity: 0,
    });
  }

  function lose(cause) {
    run.cause = cause;
    run.mode = MODE_LOST;
    state.shake = Math.max(state.shake, 10);
    audio.lose();
  }

  /** Mine the cell; the delver keeps whatever block it was made of. */
  function digAt(cx, cy) {
    if (run.mode !== MODE_PLAY || !player.reaches(cx, cy)) return false;
    const id = world.dig(cx, cy);
    if (id === AIR) return false;
    run.dug += 1;
    const art = BLOCKS[id].art;
    particles.burst(cx + 0.5, cy + 0.5, 8, [art.light, art.base, art.dark], { spread: 3.4, life: 0.45, size: 3 });
    if (id === GEM) {
      const spot = world.state.gems.find((gem) => gem.x === cx && gem.y === cy);
      const region = spot ? spot.region : 'deep';
      run.gems += 1;
      if (region === 'deep') run.deep += 1;
      else run.sky += 1;
      particles.burst(cx + 0.5, cy + 0.5, 22, ['#ffe9b0', '#ffd27a', '#ff8fb1', '#9cf5e6'], { spread: 6, life: 0.85, size: 4, gravity: 2 });
      audio.gem();
      if (run.gems >= GEMS.total) {
        win();
      } else {
        toast(
          region === 'deep'
            ? `Deep shard ${run.deep} of ${GEMS.deep} — ${GEMS.total - run.gems} to go`
            : `Sky shard ${run.sky} of ${GEMS.sky} — ${GEMS.total - run.gems} to go`,
          'gem',
        );
      }
      return true;
    }
    const yieldId = BLOCKS[id].yields;
    if (yieldId !== null && run.carried[yieldId] !== undefined) run.carried[yieldId] += 1;
    audio.dig(id === MOSS ? 1.25 : id === DRIFT ? 0.75 : 1);
    return true;
  }

  /** Build the block in the selected slot, if it is carried, in reach and not inside the delver. */
  function buildAt(cx, cy) {
    if (run.mode !== MODE_PLAY) return false;
    const id = HOTBAR[run.slot];
    if (!run.carried[id] || !player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    const art = BLOCKS[id].art;
    particles.burst(cx + 0.5, cy + 0.5, 5, [art.light, art.base], { spread: 2, life: 0.3, size: 2 });
    audio.place();
    return true;
  }

  /** One step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    state.flipClock = Math.max(0, state.flipClock - dt);
    state.digClock = Math.max(0, state.digClock - dt);
    state.buildClock = Math.max(0, state.buildClock - dt);
    state.shake = Math.max(0, state.shake - dt * 34);

    world.settle(dt, state.gravity);
    const landed = player.step(dt, controls.move, controls.jump, state.gravity);
    if (landed.impact > 13) {
      state.shake = Math.min(9, landed.impact * 0.22);
      audio.land(landed.impact);
      particles.burst(
        player.body.x + PLAYER.width / 2,
        state.gravity > 0 ? player.body.y + PLAYER.height : player.body.y,
        9,
        ['#cfd6e6', '#8b93a8', '#eef2ff'],
        { spread: 3, life: 0.35, size: 3, gravity: 6 },
      );
    }

    if (player.touches(CINDER)) {
      lose('cinder');
      return;
    }
    if (player.outOfWorld()) {
      lose(state.gravity < 0 ? 'upfall' : 'abyss');
      return;
    }

    if (controls.slot >= 0) run.slot = controls.slot;
    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig && state.digClock <= 0) {
      if (digAt(cell.x, cell.y)) state.digClock = DIG_EVERY;
    }
    if (controls.build && state.buildClock <= 0) {
      if (buildAt(cell.x, cell.y)) state.buildClock = BUILD_EVERY;
    }
    follow(0.16);
    particles.update(dt, state.gravity);
  }

  reset();
  return {
    world,
    player,
    run,
    camera,
    state,
    particles,
    reset,
    step,
    follow,
    flip,
    cellAt,
    digAt,
    buildAt,
    toast,
    blockName: (id) => BLOCKS[id].name,
  };
}
