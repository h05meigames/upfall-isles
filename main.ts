// Upfall Isles — the entry program for make.fun's Make Minecraft bounty. It hands the game in:
// it copies game/ and screenshots/ from beside this file into the output directory, then writes
// dossier.json, the summary the judge reads, with the vendored make.fun library. Node 22 or later,
// standard library only, and no network.
//
// Play the game locally with `node serve.ts` and open http://localhost:8080.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps. They do not change the dossier's bytes; they make the library refuse a
// game the scorer would refuse (more than four screenshots or one over 256 KiB, more than 993
// files or 48 MiB of game files, a path under game/ over 1,000 bytes), so the entry fails here
// instead of at the gate.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(output, { recursive: true });

// The game is plain static files: index.html and its modules, no build step.
cpSync(join(root, 'game'), join(output, 'game'), { recursive: true });

// The screenshots the maker took of it, the first by name the cover.
const shots = join(output, 'screenshots');
mkdirSync(shots, { recursive: true });
if (existsSync(join(root, 'screenshots'))) cpSync(join(root, 'screenshots'), shots, { recursive: true });

writeFileSync(join(output, 'dossier.json'), buildDossier(output, CAPS));
