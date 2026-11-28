// Drawing: the visible world in its own textures, the delver, the shard and cinder glows, the
// HUD (shards by region, clock, gravity, hotbar, depth gauge) and every screen over it: title,
// pause, the win and the ways to lose.
import { CINDER, GEM, GEMS, HOTBAR, PLAYER, TILE, VIEW, WORLD } from './config.js';
import { hash2 } from './random.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MONO = '"SFMono-Regular", ui-monospace, "Cascadia Mono", Consolas, monospace';
const GOLD = '#ffd27a';
const TEAL = '#7ce7d5';
const INK = '#0a0f1c';

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function roundRect(g, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + radius, y);
  g.arcTo(x + w, y, x + w, y + h, radius);
  g.arcTo(x + w, y + h, x, y + h, radius);
  g.arcTo(x, y + h, x, y, radius);
  g.arcTo(x, y, x + w, y, radius);
  g.closePath();
}

function panel(g, x, y, w, h, opts = {}) {
  const { fill = 'rgba(9,15,28,0.82)', border = 'rgba(124,231,213,0.35)', radius = 16 } = opts;
  roundRect(g, x, y, w, h, radius);
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = border;
  g.lineWidth = 2;
  g.stroke();
}

function diamond(g, x, y, size, color) {
  g.beginPath();
  g.moveTo(x, y - size);
  g.lineTo(x + size * 0.72, y);
  g.lineTo(x, y + size);
  g.lineTo(x - size * 0.72, y);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.lineWidth = 1.5;
  g.stroke();
}

export function createRenderer(canvas, art) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');

  function drawTiles(game, shakeX, shakeY) {
    const { world, camera } = game;
    const x0 = Math.floor(camera.x / TILE) - 1;
    const x1 = x0 + Math.ceil(VIEW.width / TILE) + 2;
    const y0 = Math.floor(camera.y / TILE) - 1;
    const y1 = y0 + Math.ceil(VIEW.height / TILE) + 2;
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === 0) continue;
        const variant = Math.floor(hash2(x, y, id) * 3) % 3;
        const sx = Math.round(x * TILE - camera.x + shakeX);
        const sy = Math.round(y * TILE - camera.y + shakeY);
        g.drawImage(art.textures[id][variant], sx, sy);
        const tint = hash2(x, y, 41);
        if (tint < 0.5) {
          g.fillStyle = `rgba(6,10,22,${0.04 + tint * 0.2})`;
          g.fillRect(sx, sy, TILE, TILE);
        }
      }
    }
  }

  /** Glows over the blocks: cinder breathes, shards shimmer, both only when on screen. */
  function drawBlockGlow(game, time, shakeX, shakeY) {
    const { world, camera } = game;
    const x0 = Math.floor(camera.x / TILE) - 1;
    const x1 = x0 + Math.ceil(VIEW.width / TILE) + 2;
    const y0 = Math.floor(camera.y / TILE) - 1;
    const y1 = y0 + Math.ceil(VIEW.height / TILE) + 2;
    const pulse = 0.55 + 0.35 * Math.sin(time * 2.4);
    g.globalCompositeOperation = 'lighter';
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id !== CINDER && id !== GEM) continue;
        const cx = x * TILE - camera.x + TILE / 2 + shakeX;
        const cy = y * TILE - camera.y + TILE / 2 + shakeY;
        const radius = id === CINDER ? 40 : 34;
        const grad = g.createRadialGradient(cx, cy, 1, cx, cy, radius);
        const tint = id === CINDER ? '255,120,60' : '255,210,122';
        grad.addColorStop(0, `rgba(${tint},${id === CINDER ? 0.26 * pulse : 0.3})`);
        grad.addColorStop(1, `rgba(${tint},0)`);
        g.fillStyle = grad;
        g.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      }
    }
    g.globalCompositeOperation = 'source-over';
    for (const gem of world.state.gems) {
      if (world.get(gem.x, gem.y) !== GEM) continue;
      const sx = (gem.x + 0.5) * TILE - camera.x + shakeX;
      const sy = (gem.y + 0.5) * TILE - camera.y + shakeY;
      if (sx < -40 || sy < -40 || sx > VIEW.width + 40 || sy > VIEW.height + 40) continue;
      art.drawSparkle(g, sx, sy, 20, time + gem.x * 0.3);
    }
  }

  function drawDelver(game, time) {
    const body = game.player.body;
    const shake = game.state.shake;
    const sx = body.x * TILE - game.camera.x + (Math.random() - 0.5) * shake;
    const sy = body.y * TILE - game.camera.y + (Math.random() - 0.5) * shake;
    const lamp = g.createRadialGradient(sx + PLAYER.width * TILE * 0.5, sy + PLAYER.height * TILE * 0.55, 4, sx + PLAYER.width * TILE * 0.5, sy + PLAYER.height * TILE * 0.55, 96);
    lamp.addColorStop(0, 'rgba(255,206,130,0.16)');
    lamp.addColorStop(1, 'rgba(255,206,130,0)');
    g.fillStyle = lamp;
    g.fillRect(sx - 96, sy - 96, PLAYER.width * TILE + 192, PLAYER.height * TILE + 192);
    art.drawDelver(g, sx, sy, PLAYER.width * TILE, PLAYER.height * TILE, {
      gravity: game.state.gravity,
      facing: body.facing >= 0 ? 1 : -1,
      time,
      walking: body.onFoot && Math.abs(body.vx) > 0.5,
      airborne: !body.onFoot,
    });
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const id = game.world.get(cell.x, cell.y);
    g.strokeStyle = id === GEM ? GOLD : '#eef6ff';
    g.globalAlpha = 0.85;
    g.lineWidth = 2;
    g.strokeRect(cell.x * TILE - game.camera.x + 1.5, cell.y * TILE - game.camera.y + 1.5, TILE - 3, TILE - 3);
    g.globalAlpha = 0.14;
    g.fillStyle = id === GEM ? GOLD : '#eef6ff';
    g.fillRect(cell.x * TILE - game.camera.x + 2, cell.y * TILE - game.camera.y + 2, TILE - 4, TILE - 4);
    g.globalAlpha = 1;
  }

  function drawHotbar(game, time) {
    const { run } = game;
    const slotW = 58;
    const gap = 10;
    const total = HOTBAR.length * slotW + (HOTBAR.length - 1) * gap;
    const x0 = VIEW.width / 2 - total / 2;
    const y = VIEW.height - 102;
    HOTBAR.forEach((id, i) => {
      const x = x0 + i * (slotW + gap);
      const selected = i === run.slot;
      panel(g, x, y + (selected ? -6 : 0), slotW, slotW, {
        fill: selected ? 'rgba(24,42,60,0.92)' : 'rgba(9,15,28,0.72)',
        border: selected ? GOLD : 'rgba(150,180,200,0.25)',
        radius: 10,
      });
      const texture = art.textures[id][0];
      const size = 38;
      const offset = selected ? -6 : 0;
      g.drawImage(texture, x + (slotW - size) / 2, y + offset + (slotW - size) / 2 - 2, size, size);
      const have = run.carried[id] ?? 0;
      g.font = `bold 13px ${MONO}`;
      g.textAlign = 'center';
      g.fillStyle = have > 0 ? '#eef6ff' : '#8b95a8';
      g.fillText(String(have), x + slotW / 2, y + offset + slotW - 4);
      g.font = `11px ${FONT}`;
      g.fillStyle = 'rgba(220,235,245,0.55)';
      g.textAlign = 'left';
      g.fillText(String(i + 1), x + 6, y + offset + 14);
    });
    g.textAlign = 'left';
  }

  /** A slim gauge of the whole world, with the delver's place on it and the two regions named. */
  function drawGauge(game) {
    const x = VIEW.width - 58;
    const top = 152;
    const height = 330;
    const span = WORLD.height * TILE;
    const body = game.player.body;
    const p = Math.max(0, Math.min(1, (body.y * TILE) / span));
    panel(g, x - 8, top - 12, 28, height + 24, { fill: 'rgba(9,15,28,0.55)', border: 'rgba(150,180,200,0.18)', radius: 12 });
    g.fillStyle = 'rgba(124,231,213,0.25)';
    g.fillRect(x, top, 12, height * 0.35);
    g.fillStyle = 'rgba(255,210,122,0.22)';
    g.fillRect(x, top + height * 0.62, 12, height * 0.38);
    g.font = `10px ${FONT}`;
    g.textAlign = 'right';
    g.fillStyle = 'rgba(200,230,240,0.6)';
    g.fillText('SKY', x - 12, top + 10);
    g.fillStyle = 'rgba(255,210,122,0.65)';
    g.fillText('DEEP', x - 12, top + height);
    g.fillStyle = '#f4f9ff';
    g.beginPath();
    g.arc(x + 6, top + p * height, 6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#0a0f1c';
    g.lineWidth = 2;
    g.stroke();
    g.textAlign = 'left';
  }

  function drawHud(game, best) {
    const { run } = game;
    panel(g, 20, 18, 262, 92);
    diamond(g, 46, 46, 13, GOLD);
    g.font = `bold 14px ${FONT}`;
    g.fillStyle = 'rgba(200,225,235,0.75)';
    g.fillText('SHARDS', 68, 38);
    g.font = `bold 26px ${MONO}`;
    g.fillStyle = '#f4f9ff';
    g.fillText(`${run.gems} / ${GEMS.total}`, 68, 66);
    g.font = `13px ${FONT}`;
    g.fillStyle = 'rgba(180,210,225,0.85)';
    g.fillText(`deep ${run.deep}/${GEMS.deep}`, 68, 92);
    g.fillStyle = TEAL;
    g.fillText(`sky ${run.sky}/${GEMS.sky}`, 168, 92);

    panel(g, VIEW.width - 212, 18, 192, 76);
    g.textAlign = 'right';
    g.font = `bold 26px ${MONO}`;
    g.fillStyle = '#f4f9ff';
    g.fillText(formatTime(run.time), VIEW.width - 40, 52);
    g.font = `12px ${FONT}`;
    g.fillStyle = 'rgba(180,210,225,0.8)';
    g.fillText(best > 0 ? `best ${formatTime(best)}` : 'first descent', VIEW.width - 40, 76);
    g.textAlign = 'left';

    const up = game.state.gravity < 0;
    const chipW = 186;
    panel(g, 20, 122, chipW, 38, { fill: up ? 'rgba(58,40,16,0.85)' : 'rgba(12,28,40,0.8)', border: up ? GOLD : 'rgba(124,231,213,0.5)', radius: 19 });
    g.save();
    g.translate(44, 141);
    g.rotate(up ? Math.PI : 0);
    g.fillStyle = up ? GOLD : TEAL;
    g.beginPath();
    g.moveTo(0, 9);
    g.lineTo(-8, -3);
    g.lineTo(8, -3);
    g.closePath();
    g.fill();
    g.restore();
    g.font = `bold 13px ${FONT}`;
    g.fillStyle = up ? GOLD : TEAL;
    g.fillText(up ? 'GRAVITY UP' : 'GRAVITY DOWN', 62, 147);

    const since = run.time - run.toastAt;
    if (run.toast && since < 2.8) {
      const alpha = since < 0.2 ? since / 0.2 : since > 2.2 ? Math.max(0, (2.8 - since) / 0.6) : 1;
      g.globalAlpha = alpha;
      g.font = `bold 17px ${FONT}`;
      const width = g.measureText(run.toast).width + 44;
      panel(g, VIEW.width / 2 - width / 2, 104, width, 44, {
        fill: 'rgba(8,14,26,0.78)',
        border: run.toastKind === 'gem' ? GOLD : run.toastKind === 'flip' ? TEAL : 'rgba(150,180,200,0.3)',
        radius: 22,
      });
      g.textAlign = 'center';
      g.fillStyle = run.toastKind === 'gem' ? GOLD : '#eef6ff';
      g.fillText(run.toast, VIEW.width / 2, 132);
      g.textAlign = 'left';
      g.globalAlpha = 1;
    }

    const scrim = g.createLinearGradient(0, VIEW.height - 156, 0, VIEW.height);
    scrim.addColorStop(0, 'rgba(3,6,14,0)');
    scrim.addColorStop(1, 'rgba(3,6,14,0.62)');
    g.fillStyle = scrim;
    g.fillRect(0, VIEW.height - 156, VIEW.width, 156);
    drawHotbar(game);
    drawGauge(game);

    g.font = `12px ${FONT}`;
    g.fillStyle = 'rgba(200,225,235,0.5)';
    g.textAlign = 'center';
    g.fillText('A / D walk   W jump   G flip gravity   LMB mine   RMB build   1-4 block   P pause   M mute', VIEW.width / 2, VIEW.height - 16);
    g.textAlign = 'left';
  }

  function veil(alpha = 0.62) {
    g.fillStyle = `rgba(4,7,14,${alpha})`;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function centered(text, y, size, color, weight = 'bold') {
    g.textAlign = 'center';
    g.font = `${weight} ${size}px ${FONT}`;
    g.fillStyle = color;
    g.fillText(text, VIEW.width / 2, y);
  }

  function keyChip(label, y, width = 190) {
    const x = VIEW.width / 2 - width / 2;
    panel(g, x, y - 26, width, 38, { fill: 'rgba(10,18,32,0.7)', border: 'rgba(124,231,213,0.22)', radius: 12 });
    g.textAlign = 'center';
    g.font = `bold 15px ${MONO}`;
    g.fillStyle = TEAL;
    g.fillText(label, VIEW.width / 2, y);
    g.textAlign = 'left';
  }

  function drawTitle(game, best, time) {
    art.drawPoster(g, time);
    veil(0.18);
    g.textAlign = 'center';
    g.save();
    g.shadowColor = 'rgba(255,210,122,0.55)';
    g.shadowBlur = 28;
    const grad = g.createLinearGradient(0, 90, 0, 210);
    grad.addColorStop(0, '#fff3cf');
    grad.addColorStop(0.55, GOLD);
    grad.addColorStop(1, '#e08a3c');
    g.fillStyle = grad;
    g.font = `bold 108px ${FONT}`;
    if ('letterSpacing' in g) g.letterSpacing = '6px';
    g.fillText('UPFALL ISLES', VIEW.width / 2, 200);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.restore();
    g.shadowBlur = 0;
    g.font = `italic 20px ${FONT}`;
    g.fillStyle = 'rgba(226,245,255,0.9)';
    g.fillText('flip gravity, mine the deep, walk the sky', VIEW.width / 2, 246);

    panel(g, VIEW.width / 2 - 320, 292, 640, 232, { fill: 'rgba(6,12,24,0.72)', border: 'rgba(255,210,122,0.35)' });
    g.font = `bold 16px ${FONT}`;
    g.fillStyle = GOLD;
    g.fillText('EIGHT SHARDS WAIT', VIEW.width / 2, 328);
    g.font = `15px ${FONT}`;
    g.fillStyle = 'rgba(225,238,248,0.92)';
    g.fillText('Four sleep in the rock below. Four hang under the sky isles.', VIEW.width / 2, 358);
    g.fillStyle = 'rgba(190,215,230,0.85)';
    g.fillText('G turns gravity over: you fall up, land on a ceiling, and the dust falls with you.', VIEW.width / 2, 384);
    g.fillText('Mine and build to reach them. Cinder burns. The void takes whoever leaves the isles.', VIEW.width / 2, 408);

    g.font = `bold 13px ${MONO}`;
    g.fillStyle = TEAL;
    g.fillText('A / D  WALK        W  JUMP        G  FLIP GRAVITY', VIEW.width / 2, 446);
    g.fillStyle = 'rgba(255,210,122,0.9)';
    g.fillText('LMB  MINE        RMB  BUILD        1-4  BLOCK', VIEW.width / 2, 470);
    g.fillStyle = 'rgba(200,225,235,0.7)';
    g.fillText('P  PAUSE        M  MUTE', VIEW.width / 2, 494);

    const pulse = 0.65 + 0.35 * Math.sin(time * 3);
    g.globalAlpha = pulse;
    centered('PRESS SPACE TO DIVE IN', 570, 26, '#ffffff');
    g.globalAlpha = 1;
    centered(best > 0 ? `best descent  ${formatTime(best)}` : 'no descent logged yet', 610, 15, 'rgba(210,230,245,0.7)', '400');
  }

  function drawPaused(game) {
    drawHud(game, 0);
    veil(0.55);
    panel(g, VIEW.width / 2 - 190, 300, 380, 120);
    centered('PAUSED', 356, 40, '#ffffff');
    centered('press P to go on', 394, 16, 'rgba(210,230,245,0.8)', '400');
  }

  /** The end screens: a card on the left, with the isle the run ended on still visible beside it. */
  const CARD = { x: 84, y: 156, w: 600, h: 388, center: 384 };

  function cardLine(text, y, size, color, weight = 'bold') {
    g.textAlign = 'center';
    g.font = `${weight} ${size}px ${FONT}`;
    g.fillStyle = color;
    g.fillText(text, CARD.center, y);
    g.textAlign = 'left';
  }

  function drawWon(game, best) {
    veil(0.5);
    panel(g, CARD.x, CARD.y, CARD.w, CARD.h, { border: 'rgba(255,210,122,0.5)' });
    cardLine('EVERY SHARD IS YOURS', 224, 38, GOLD);
    cardLine('The deep and the sky give up their last stone.', 258, 15, 'rgba(225,240,250,0.85)', '400');
    cardLine(formatTime(game.run.time), 336, 64, '#ffffff');
    cardLine(best <= 0 || game.run.time <= best ? 'a new best descent' : `best ${formatTime(best)}`, 366, 14, TEAL, '400');
    cardLine(`${game.run.gems} shards  ·  ${game.run.deep} deep  ·  ${game.run.sky} sky  ·  ${game.run.flips} flips`, 408, 15, 'rgba(210,230,245,0.85)', '400');
    cardLine(`${game.run.dug} blocks mined  ·  ${game.run.placed} built`, 434, 15, 'rgba(210,230,245,0.7)', '400');
    const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 320);
    g.globalAlpha = pulse;
    cardLine('PRESS SPACE TO DIVE AGAIN', 490, 20, '#ffffff');
    g.globalAlpha = 1;
  }

  function drawLost(game, best) {
    const say = {
      upfall: ['LOST TO THE UPFALL', 'You fell off the top of the world. Flip back sooner.'],
      abyss: ['SWALLOWED BY THE DEEP', 'You broke through the underside, and the void took you.'],
      cinder: ['THE CINDER TOOK YOU', 'Cinder burns. Mine around it, never through it.'],
    }[game.run.cause] ?? ['THE ISLES LET GO', 'The world is not a forgiving place.'];
    veil(0.55);
    panel(g, CARD.x, CARD.y, CARD.w, CARD.h, { border: 'rgba(255,120,90,0.45)' });
    cardLine(say[0], 230, 38, '#ff9a7a');
    cardLine(say[1], 264, 15, 'rgba(225,238,248,0.85)', '400');
    cardLine(formatTime(game.run.time), 342, 56, '#ffffff');
    cardLine(`${game.run.gems} of ${GEMS.total} shards  ·  deep ${game.run.deep}/${GEMS.deep}  ·  sky ${game.run.sky}/${GEMS.sky}`, 384, 15, 'rgba(210,230,245,0.8)', '400');
    cardLine(best > 0 ? `best descent ${formatTime(best)}` : 'no descent logged yet', 410, 13, 'rgba(210,230,245,0.6)', '400');
    const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 320);
    g.globalAlpha = pulse;
    cardLine('PRESS SPACE TO TRY AGAIN', 468, 20, '#ffffff');
    g.globalAlpha = 1;
  }

  /**
   * Paint one frame of `game`: sky, world, delver, HUD, and the screen its mode asks for.
   * `best` is the best descent kept (0 for none) and `time` the seconds since boot.
   */
  function draw(game, mouse, best, time) {
    art.drawSky(g, game.camera, game.world.height, time);
    const shake = game.state.shake;
    const shakeX = (Math.random() - 0.5) * shake;
    const shakeY = (Math.random() - 0.5) * shake;
    drawTiles(game, shakeX, shakeY);
    drawBlockGlow(game, time, shakeX, shakeY);
    game.particles.drawRings(g, game.camera, TILE);
    game.particles.drawMotes(g, game.camera, TILE);
    drawDelver(game, time);

    const vignette = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 250, VIEW.width / 2, VIEW.height / 2, 800);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(2,4,10,0.4)');
    g.fillStyle = vignette;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    const { run } = game;
    if (run.mode === MODE_PLAY) {
      drawAim(game, mouse);
      drawHud(game, best);
    } else if (run.mode === MODE_TITLE) {
      drawTitle(game, best, time);
    } else if (run.mode === MODE_PAUSED) {
      drawPaused(game);
    } else if (run.mode === MODE_WON) {
      drawWon(game, best);
    } else if (run.mode === MODE_LOST) {
      drawLost(game, best);
    }
  }

  return { draw };
}
