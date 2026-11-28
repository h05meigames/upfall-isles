// The block grid: generation of the Deep and the sky isles, cell reads and writes, mining
// and building, and the twist's loose blocks, which fall toward gravity whichever way it
// points. Generation records every gem with the region it belongs to so the run can count
// the deep shards and the sky shards apart.
import { AIR, BLOCKS, CINDER, CLOUD, CRUST, DRIFT, FALL_EVERY, GEM, GEMS, ISLES, MOSS, SLATE, SOIL, WORLD } from './config.js';

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = {
    cells,
    surface: new Int16Array(w),
    underside: new Int16Array(w),
    gems: [],
    fallClock: 0,
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const isLoose = (x, y) => BLOCKS[get(x, y)].loose;

  /** A hollow: a small air pocket in the rock, never through the crown or a shard. */
  function hollow(cx, cy, radius) {
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (dx * dx + dy * dy > radius * radius + 0.6) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (!inside(x, y) || y < state.surface[Math.max(0, Math.min(w - 1, x))] + 3) continue;
        const here = get(x, y);
        if (here === CINDER || here === GEM) continue;
        set(x, y, AIR);
      }
    }
  }

  /** A ragged blob of `id`, centred on a cell, with a chance of a solid speck of `speck`. */
  function blob(cx, cy, radius, id, speck = AIR, speckChance = 0.18) {
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (dx * dx + dy * dy > radius * radius + 0.6) continue;
        const here = get(cx + dx, cy + dy);
        if (here === AIR || here === CINDER || here === GEM) continue;
        set(cx + dx, cy + dy, random() < speckChance ? speck : id);
      }
    }
  }

  /** Put a shard in rock, nudging it around until it lands in plain slate; returns true when placed. */
  function placeGem(x, y, region) {
    for (let tries = 0; tries < 40; tries += 1) {
      const cx = x + ((tries % 5) - 2);
      const cy = y + Math.floor(tries / 5) - 3;
      if (!inside(cx, cy) || get(cx, cy) !== SLATE) continue;
      set(cx, cy, GEM);
      state.gems.push({ x: cx, y: cy, region });
      return true;
    }
    return false;
  }

  function generate() {
    cells.fill(AIR);
    state.gems.length = 0;
    state.fallClock = 0;

    // The Deep: a rolling moss crown, a band of loam, slate underneath and a ragged belly.
    let crown = CRUST.top;
    for (let x = 0; x < w; x += 1) {
      crown += Math.round((random() - 0.5) * 2);
      crown = Math.max(CRUST.top - 3, Math.min(CRUST.top + 3, crown));
      state.surface[x] = crown;
      const belly = CRUST.bottom + Math.round(3 * Math.sin(x * 0.27)) + (random() < 0.3 ? 1 : 0);
      state.underside[x] = Math.max(CRUST.bottom - 6, Math.min(h - 8, belly));
      for (let y = crown; y <= state.underside[x]; y += 1) {
        if (y === crown) set(x, y, MOSS);
        else if (y <= crown + 3) set(x, y, SOIL);
        else if (y === state.underside[x]) set(x, y, random() < 0.12 ? SOIL : SLATE);
        else if ((y - crown) % 11 === 0 && random() < 0.45) set(x, y, SOIL);
        else set(x, y, SLATE);
      }
    }

    // Pockets the player has to read before mining: driftdust that falls, cinder that kills.
    for (let i = 0; i < 5; i += 1) {
      const x = 10 + Math.floor(random() * (w - 20));
      const y = CRUST.top + 9 + Math.floor(random() * 16);
      blob(x, y, 1 + Math.floor(random() * 2), DRIFT, AIR, 0.15);
    }
    for (let i = 0; i < 6; i += 1) {
      const x = 8 + Math.floor(random() * (w - 16));
      const y = CRUST.top + 13 + Math.floor(random() * (CRUST.bottom - CRUST.top - 16));
      blob(x, y, 1 + Math.floor(random() * 2), CINDER, SLATE, 0.25);
    }
    // Caves: a few hollows so the rock has rooms and dead ends, not just one long shaft.
    for (let i = 0; i < 5; i += 1) {
      const x = 8 + Math.floor(random() * (w - 16));
      const y = CRUST.top + 10 + Math.floor(random() * 20);
      hollow(x, y, 1 + Math.floor(random() * 2));
    }

    // The deep shards: spread across the width, buried well under the crown.
    for (let i = 0; i < GEMS.deep; i += 1) {
      const x = Math.floor(((i + 0.5) / GEMS.deep) * w + (random() - 0.5) * 12);
      const y = CRUST.top + 16 + Math.floor(random() * (CRUST.bottom - CRUST.top - 22));
      if (!placeGem(x, y, 'deep')) placeGem(x, y + 4, 'deep');
    }

    // The sky isles: lenses of cloudstone with a mossy crown, each hiding one shard.
    for (const isle of ISLES) {
      const columns = [];
      for (let dx = -isle.w; dx <= isle.w; dx += 1) {
        const k = 1 - (dx / (isle.w + 0.8)) ** 2;
        if (k <= 0.04) continue;
        // The crown dips toward the edges, so the isle reads as a lens, not a slab.
        const top = isle.y + Math.round((1 - k) * 2.6);
        const th = Math.max(1, Math.round(isle.t * (0.35 + 1.4 * k)) + (random() < 0.3 ? 1 : 0));
        columns.push({ dx, th, top });
        for (let dy = 0; dy < th; dy += 1) set(isle.x + dx, top + dy, dy === 0 && random() < 0.85 ? MOSS : CLOUD);
        // A stub or two of cloudstone hanging from the belly gives the isle its silhouette.
        if (dx !== isle.gem.dx && random() < (k > 0.4 ? 0.2 : 0.4)) set(isle.x + dx, top + th, CLOUD);
      }
      const pick = columns.find((c) => c.dx === isle.gem.dx) ?? columns[Math.floor(columns.length / 2)];
      const gy = pick.top + (isle.gem.depth === 0 ? pick.th - 1 : Math.min(1, pick.th - 1));
      set(isle.x + pick.dx, gy, GEM);
      state.gems.push({ x: isle.x + pick.dx, y: gy, region: 'sky' });
    }

    // A few lone stones in the open sky: places to rest, and to build from.
    for (let i = 0; i < 5; i += 1) {
      const x = 10 + Math.floor(random() * (w - 20));
      const y = 38 + Math.floor(random() * 22);
      set(x, y, CLOUD);
      if (random() < 0.4) set(x, y - 1, DRIFT);
    }

    // Under the Deep there is nothing at all: mine through its belly and the world ends.
  }

  /** Mine a cell; returns the block that stood there, or AIR when nothing could be mined. */
  function dig(x, y) {
    const id = get(x, y);
    if (id === AIR || !inside(x, y)) return AIR;
    const block = BLOCKS[id];
    if (block.unbreakable || id === CINDER) return AIR;
    set(x, y, AIR);
    return id;
  }

  /** Build in an empty cell; false when the cell is taken. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /**
   * The twist: every loose block with air or cinder on its gravity side moves one tile that
   * way. With gravity flipped the driftdust climbs. Returns how many tiles it moved.
   */
  function settle(dt, gravity) {
    state.fallClock += dt;
    if (state.fallClock < FALL_EVERY) return 0;
    state.fallClock -= FALL_EVERY;
    let moved = 0;
    if (gravity > 0) {
      for (let y = h - 2; y >= 0; y -= 1) {
        for (let x = 0; x < w; x += 1) {
          if (!isLoose(x, y)) continue;
          const below = get(x, y + 1);
          if (below === AIR || below === CINDER) {
            set(x, y + 1, below === CINDER ? CINDER : DRIFT);
            set(x, y, AIR);
            moved += 1;
          }
        }
      }
    } else {
      for (let y = 1; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          if (!isLoose(x, y)) continue;
          const above = get(x, y - 1);
          if (above === AIR || above === CINDER) {
            set(x, y - 1, above === CINDER ? CINDER : DRIFT);
            set(x, y, AIR);
            moved += 1;
          }
        }
      }
    }
    return moved;
  }

  /** The first solid cell of column x from the sky down. */
  function topAt(x) {
    for (let y = 0; y < h; y += 1) if (solid(x, y)) return y;
    return h - 1;
  }

  function remaining(region) {
    return state.gems.filter((gem) => gem.region === region && get(gem.x, gem.y) === GEM).length;
  }

  generate();
  return { state, get, set, solid, dig, place, settle, topAt, remaining, generate, width: w, height: h };
}
