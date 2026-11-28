// Every tuning number and the whole block table of Upfall Isles, in one place.
// Lengths are in tiles, times in seconds. The twist lives in the two constants at the
// bottom of the file: gravity is a direction (+1 down, -1 up) that G flips.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface in pixels; the canvas is scaled to fit the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 32;

/** The world is a tall column of air with a landmass at its middle and isles in its sky. */
export const WORLD = { width: 96, height: 120 };
/** The great landmass ("the Deep") runs from its mossy crown down to a ragged underside. */
export const CRUST = { top: 70, bottom: 103 };
/** Leaving the world in any direction ends the run: there is nothing under or over the isles. */
export const VOID = { top: 0, bottom: WORLD.height };

/** How many gems the run asks for, split between the deep rock and the sky isles. */
export const GEMS = { deep: 4, sky: 4, total: 8 };

export const AIR = 0;
export const MOSS = 1;
export const SOIL = 2;
export const SLATE = 3;
export const DRIFT = 4;
export const CLOUD = 5;
export const CINDER = 6;
export const GEM = 7;
export const ANCHOR = 8;

/**
 * Each block: its name, whether it is solid, whether it falls when nothing holds it,
 * the block it yields when mined (GEM yields none), and the four colours the tile
 * painter turns into its texture.
 */
export const BLOCKS = [
  { name: 'Air', solid: false, loose: false, yields: null },
  { name: 'Mossbed', solid: true, loose: false, yields: SOIL, art: { base: '#2f7a63', light: '#57b08a', dark: '#1d4c40', fleck: '#8fe0b0' } },
  { name: 'Loam', solid: true, loose: false, yields: SOIL, art: { base: '#6b4a34', light: '#8a6244', dark: '#442e21', fleck: '#a9855f' } },
  { name: 'Slatestone', solid: true, loose: false, yields: SLATE, art: { base: '#4a5b70', light: '#63788f', dark: '#2e3a48', fleck: '#8ba2b8' } },
  { name: 'Driftdust', solid: true, loose: true, yields: DRIFT, art: { base: '#b9a7c9', light: '#dfd2e8', dark: '#8a7a9c', fleck: '#f2e9f7' } },
  { name: 'Cloudstone', solid: true, loose: false, yields: CLOUD, art: { base: '#7f9fc4', light: '#c3d8ef', dark: '#5a7594', fleck: '#eaf4ff' } },
  { name: 'Cinder', solid: false, loose: false, yields: null, art: { base: '#7a1f2b', light: '#ff7a3c', dark: '#3d0d16', fleck: '#ffd08a' } },
  { name: 'Sunshard', solid: true, loose: false, yields: null, art: { base: '#3b3350', light: '#ffe08a', dark: '#221d31', fleck: '#ffb347' } },
  { name: 'Anchorrock', solid: true, loose: false, yields: null, unbreakable: true, art: { base: '#1e2431', light: '#39465c', dark: '#0f131b', fleck: '#5ee0d0' } },
];

/** The blocks a delver can place, in hotbar order (keys 1 to 4). */
export const HOTBAR = [SOIL, SLATE, CLOUD, DRIFT];

/** What a new run carries, by block id. */
export const START_CARRY = { [SOIL]: 12, [SLATE]: 6, [CLOUD]: 2, [DRIFT]: 2 };

/** The body: a slim delver in a hooded coat. */
export const PLAYER = {
  width: 0.78,
  height: 1.66,
  speed: 6.4,
  jump: 12.2,
  gravity: 34,
  maxFall: 34,
  reach: 4.6,
};

/** The sky isles, top to bottom: where each sits, how wide its belly is and which cell hides its shard. */
export const ISLES = [
  { x: 15, y: 15, w: 7, t: 3, gem: { dx: 0, depth: 0 } },
  { x: 37, y: 30, w: 8, t: 2, gem: { dx: -3, depth: 1 } },
  { x: 60, y: 19, w: 9, t: 3, gem: { dx: 3, depth: 0 } },
  { x: 82, y: 10, w: 6, t: 2, gem: { dx: 2, depth: 1 } },
];

/** The twist: how often a loose block moves one tile toward gravity, and how long a flip waits. */
export const FALL_EVERY = 0.11;
export const FLIP_COOLDOWN = 0.24;

/** The best time kept between visits, in localStorage. */
export const BEST_KEY = 'upfall-isles-best';
