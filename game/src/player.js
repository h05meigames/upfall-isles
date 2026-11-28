// The delver's body: a box that walks, jumps and falls through the block grid, stopped by
// solid cells on each axis in turn. Gravity is a direction, so the same code lands the
// delver on a floor when it points down and on a ceiling when it points up; jumping always
// pushes against gravity. Also the reach and overlap tests the mouse uses.
import { PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onFoot: false, facing: 1 };

  function spawn(x) {
    const top = world.topAt(Math.floor(x));
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = top - PLAYER.height - 0.01;
    body.vx = 0;
    body.vy = 0;
    body.onFoot = true;
    body.facing = 1;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    return false;
  }

  /**
   * One step of the body. `move` is -1, 0 or 1, `jump` asks to leap, `gravity` is +1 down or
   * -1 up. Returns the cell the body stands on, or null, and the speed it landed at.
   */
  function step(dt, move, jump, gravity) {
    const wasAir = !body.onFoot;
    const falling = body.vy * gravity;
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (jump && body.onFoot) body.vy = -gravity * PLAYER.jump;
    body.vy += gravity * PLAYER.gravity * dt;
    body.vy = Math.max(-PLAYER.maxFall, Math.min(PLAYER.maxFall, body.vy));

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onFoot = false;
    let impact = 0;
    if (!blocked(body.x, ny)) {
      body.y = ny;
    } else if (body.vy * gravity > 0) {
      // Landed: the cell on the gravity side stops the body.
      body.y = gravity > 0 ? Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001 : Math.floor(ny) + 1.001;
      body.onFoot = true;
      impact = wasAir ? Math.abs(body.vy) : 0;
      body.vy = 0;
    } else {
      // Bumped a block on the other side: move flush against it.
      body.y = body.vy > 0 ? Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001 : Math.ceil(ny) + 0.001;
      body.vy = 0;
    }

    // A loose block that settled into the body: step out of it on the gravity side.
    for (let i = 0; i < 4 && blocked(body.x, body.y); i += 1) body.y -= gravity;
    return { impact, falling };
  }

  /** Whether a cell is within the delver's reach. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the body (no building inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  /** Whether the body is touching the block id spread over its cells. */
  function touches(id) {
    const x0 = Math.floor(body.x);
    const x1 = Math.floor(body.x + PLAYER.width - 1e-4);
    const y0 = Math.floor(body.y);
    const y1 = Math.floor(body.y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.get(cx, cy) === id) return true;
    return false;
  }

  /** Whether the body has left the world in any direction. */
  function outOfWorld() {
    return body.y + PLAYER.height < 0 || body.y > world.height || body.x + PLAYER.width < 0 || body.x > world.width;
  }

  return { body, spawn, step, reaches, overlaps, touches, outOfWorld, blocked };
}
