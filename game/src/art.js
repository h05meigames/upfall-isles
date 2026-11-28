// The game's own art, all painted in code: one chunky pixel texture per block (three shades
// of each, so no wall repeats), the deep-to-sky backdrop with its stars, aurora and far
// isles, the hooded delver with its lantern, and the title poster.
import { AIR, ANCHOR, BLOCKS, CINDER, CLOUD, DRIFT, GEM, MOSS, SLATE, SOIL, TILE, VIEW } from './config.js';
import { createRandom, hash2 } from './random.js';

const PALETTE = {
  skyHigh: { top: '#05060f', mid: '#0c1c33', low: '#173a52' },
  skyMid: { top: '#080d22', mid: '#17415f', low: '#2b6f7c' },
  skyDeep: { top: '#03040a', mid: '#081020', low: '#141a2e' },
  star: '#dff0ff',
  auroraA: '#4de3c8',
  auroraB: '#8f6bff',
  farIsle: '#0a1626',
  farIsleEdge: '#16324a',
};

function rgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function css([r, g, b], a = 1) {
  return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
}

function mix(a, b, t) {
  const pa = rgb(a);
  const pb = rgb(b);
  const k = Math.max(0, Math.min(1, t));
  return css([pa[0] + (pb[0] - pa[0]) * k, pa[1] + (pb[1] - pa[1]) * k, pa[2] + (pb[2] - pa[2]) * k]);
}

function shade(hex, amount) {
  const [r, g, b] = rgb(hex);
  const step = amount * 255;
  return css([Math.max(0, Math.min(255, r + step)), Math.max(0, Math.min(255, g + step)), Math.max(0, Math.min(255, b + step))]);
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function paintBlock(block, id, variant, seed) {
  const size = TILE;
  const canvas = makeCanvas(size, size);
  const g = canvas.getContext('2d');
  const random = createRandom(seed + id * 131 + variant * 977);
  const art = block.art;

  g.fillStyle = art.base;
  g.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      g.fillStyle = shade(art.base, (random() - 0.5) * 0.2);
      g.fillRect(x, y, 4, 4);
    }
  }

  if (id === MOSS) {
    g.fillStyle = art.light;
    g.fillRect(0, 0, size, 7);
    for (let x = 0; x < size; x += 2) {
      const drip = 2 + Math.floor(random() * 5);
      if (random() < 0.55) {
        g.fillStyle = random() < 0.5 ? art.base : art.light;
        g.fillRect(x, 6, 2, drip);
      }
    }
    for (let i = 0; i < 8; i += 1) {
      g.fillStyle = art.fleck;
      g.globalAlpha = 0.6;
      g.fillRect(Math.floor(random() * size), Math.floor(random() * 6), 2, 2);
    }
    g.globalAlpha = 1;
  } else if (id === SOIL) {
    for (let i = 0; i < 9; i += 1) {
      g.fillStyle = random() < 0.5 ? art.light : art.dark;
      g.fillRect(Math.floor(random() * (size - 4)), Math.floor(random() * (size - 3)), 3, 2);
    }
    g.fillStyle = art.fleck;
    g.globalAlpha = 0.35;
    g.fillRect(4, 20, 2, 2);
    g.fillRect(24, 9, 2, 2);
    g.globalAlpha = 1;
  } else if (id === SLATE) {
    g.strokeStyle = art.dark;
    g.globalAlpha = 0.65;
    g.lineWidth = 2;
    for (let i = 0; i < 2; i += 1) {
      g.beginPath();
      let x = -2;
      let y = 6 + random() * 20;
      g.moveTo(x, y);
      while (x < size + 2) {
        x += 5 + random() * 6;
        y += (random() - 0.5) * 7;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.fillStyle = art.fleck;
    g.globalAlpha = 0.5;
    for (let i = 0; i < 4; i += 1) g.fillRect(Math.floor(random() * size), Math.floor(random() * size), 2, 1);
    g.globalAlpha = 1;
  } else if (id === DRIFT) {
    for (let y = 3; y < size; y += 6) {
      g.strokeStyle = y % 12 === 3 ? art.light : art.dark;
      g.globalAlpha = 0.5;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= size; x += 5) g.lineTo(x, y + Math.sin((x + variant * 7) * 0.35) * 1.6);
      g.stroke();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 6; i += 1) {
      g.fillStyle = art.fleck;
      g.fillRect(Math.floor(random() * size), Math.floor(random() * size), 2, 2);
    }
  } else if (id === CLOUD) {
    for (let i = 0; i < 6; i += 1) {
      g.fillStyle = i % 2 ? art.light : art.fleck;
      g.globalAlpha = 0.28;
      g.beginPath();
      g.arc(random() * size, random() * size, 4 + random() * 6, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = art.light;
    g.fillRect(0, 0, size, 4);
  } else if (id === CINDER) {
    g.fillStyle = art.dark;
    g.fillRect(0, 0, size, size);
    g.strokeStyle = art.light;
    g.shadowColor = art.light;
    g.shadowBlur = 6;
    g.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      g.beginPath();
      let x = random() * size;
      let y = 0;
      g.moveTo(x, y);
      while (y < size) {
        x += (random() - 0.5) * 9;
        y += 4 + random() * 5;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.shadowBlur = 0;
    g.fillStyle = art.fleck;
    for (let i = 0; i < 5; i += 1) g.fillRect(Math.floor(random() * size), Math.floor(random() * size), 2, 2);
  } else if (id === GEM) {
    g.fillStyle = shade(art.base, 0.03);
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        g.fillStyle = shade(art.base, (random() - 0.5) * 0.14);
        g.fillRect(x, y, 4, 4);
      }
    }
    const cx = size / 2;
    const cy = size / 2;
    g.save();
    g.shadowColor = art.fleck;
    g.shadowBlur = 9;
    g.beginPath();
    g.moveTo(cx, cy - 10);
    g.lineTo(cx + 8, cy - 2);
    g.lineTo(cx + 5, cy + 9);
    g.lineTo(cx - 5, cy + 9);
    g.lineTo(cx - 8, cy - 2);
    g.closePath();
    g.fillStyle = art.light;
    g.fill();
    g.restore();
    g.beginPath();
    g.moveTo(cx, cy - 8);
    g.lineTo(cx + 4, cy);
    g.lineTo(cx, cy + 7);
    g.lineTo(cx - 3, cy - 1);
    g.closePath();
    g.fillStyle = '#fff6d8';
    g.fill();
    g.strokeStyle = art.dark;
    g.lineWidth = 1;
    g.stroke();
  } else if (id === ANCHOR) {
    g.strokeStyle = art.fleck;
    g.globalAlpha = 0.5;
    g.lineWidth = 1;
    for (let i = 0; i < 2; i += 1) {
      g.beginPath();
      g.moveTo(6 + i * 12, 8);
      g.lineTo(12 + i * 12, 16);
      g.lineTo(8 + i * 12, 24);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,255,255,0.1)';
  g.fillRect(0, 0, size, 2);
  g.fillRect(0, 0, 2, size);
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.fillRect(0, size - 2, size, 2);
  g.fillRect(size - 2, 0, 2, size);
  g.strokeStyle = 'rgba(0,0,0,0.14)';
  g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, size - 1, size - 1);
  return canvas;
}

export function createArt(seed = 1) {
  const textures = BLOCKS.map((block, id) => (id === AIR ? null : [0, 1, 2].map((variant) => paintBlock(block, id, variant, seed))));
  const stars = Array.from({ length: 150 }, (_, i) => ({
    x: hash2(i, 3, 1) * 2400,
    y: hash2(i, 9, 2) * 1600,
    r: 0.8 + hash2(i, 5, 3) * 1.7,
    phase: hash2(i, 7, 4) * Math.PI * 2,
    warm: hash2(i, 11, 5) < 0.18,
  }));
  const farIsles = Array.from({ length: 5 }, (_, i) => ({
    x: hash2(i, 21, 6) * 2000 - 200,
    y: 120 + hash2(i, 31, 7) * 900,
    w: 110 + hash2(i, 41, 8) * 200,
    h: 26 + hash2(i, 51, 9) * 46,
  }));

  /** Which of the three skies the camera is looking at, by how deep it has gone. */
  function skyFor(camera, worldHeight) {
    const span = Math.max(1, worldHeight * TILE - VIEW.height);
    const depth = Math.max(0, Math.min(1, camera.y / span));
    if (depth < 0.35) {
      const k = depth / 0.35;
      return {
        top: mix(PALETTE.skyHigh.top, PALETTE.skyMid.top, k),
        mid: mix(PALETTE.skyHigh.mid, PALETTE.skyMid.mid, k),
        low: mix(PALETTE.skyHigh.low, PALETTE.skyMid.low, k),
      };
    }
    const k = (depth - 0.35) / 0.65;
    return {
      top: mix(PALETTE.skyMid.top, PALETTE.skyDeep.top, k),
      mid: mix(PALETTE.skyMid.mid, PALETTE.skyDeep.mid, k),
      low: mix(PALETTE.skyMid.low, PALETTE.skyDeep.low, k),
    };
  }

  function drawAurora(g, time, strength) {
    for (let ribbon = 0; ribbon < 3; ribbon += 1) {
      const base = 120 + ribbon * 70;
      g.beginPath();
      g.moveTo(-40, base);
      for (let x = -40; x <= VIEW.width + 40; x += 40) {
        const wave = Math.sin(x * 0.004 + time * (0.12 + ribbon * 0.03) + ribbon) * 46;
        g.lineTo(x, base + wave + Math.sin(x * 0.011 - time * 0.2) * 14);
      }
      const grad = g.createLinearGradient(0, base - 90, 0, base + 120);
      grad.addColorStop(0, 'rgba(77,227,200,0)');
      grad.addColorStop(0.5, ribbon % 2 ? PALETTE.auroraB : PALETTE.auroraA);
      grad.addColorStop(1, 'rgba(143,107,255,0)');
      g.strokeStyle = grad;
      g.globalAlpha = 0.1 * strength;
      g.lineWidth = 42 + ribbon * 16;
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  function drawStars(g, camera, time, strength) {
    for (const star of stars) {
      const px = ((star.x - camera.x * 0.12) % 2400 + 2400) % 2400 - 240;
      const py = ((star.y - camera.y * 0.22) % 1600 + 1600) % 1600 - 200;
      if (py < -10 || py > VIEW.height + 10) continue;
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.4 + star.phase);
      g.globalAlpha = Math.max(0, strength) * (0.35 + twinkle * 0.55);
      g.fillStyle = star.warm ? '#ffd9a8' : PALETTE.star;
      g.fillRect(px, py, star.r, star.r);
      if (star.r > 2) {
        g.globalAlpha *= 0.4;
        g.fillRect(px - 2, py + 0.5, star.r + 4, 1);
        g.fillRect(px + 0.5, py - 2, 1, star.r + 4);
      }
    }
    g.globalAlpha = 1;
  }

  /** Distant isles: a soft crown, a jagged belly and a thin rim of sky light on top. */
  function farIslePath(g, px, py, w, h, salt) {
    const half = w / 2;
    g.beginPath();
    g.moveTo(px - half, py);
    g.quadraticCurveTo(px, py - h, px + half, py);
    const points = 7;
    for (let i = points; i >= 0; i -= 1) {
      const t = i / points;
      const x = px + half - t * w;
      const dip = h * (0.35 + hash2(i, salt, 12) * 0.95) * Math.sin(t * Math.PI);
      g.lineTo(x, py + dip);
    }
    g.closePath();
  }

  function drawFarIsles(g, camera) {
    for (const [i, isle] of farIsles.entries()) {
      const px = isle.x - camera.x * 0.3;
      const py = isle.y - camera.y * 0.3;
      if (px < -400 || px > VIEW.width + 400 || py < -240 || py > VIEW.height + 240) continue;
      farIslePath(g, px, py, isle.w, isle.h, i + 3);
      g.fillStyle = PALETTE.farIsle;
      g.fill();
      g.strokeStyle = PALETTE.farIsleEdge;
      g.globalAlpha = 0.45;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(px - isle.w / 2 + 4, py);
      g.quadraticCurveTo(px, py - isle.h, px + isle.w / 2 - 4, py);
      g.stroke();
      g.globalAlpha = 1;
    }
  }

  /** The backdrop behind the blocks: sky gradient, far isles, aurora, stars. */
  function drawSky(g, camera, worldHeight, time) {
    const sky = skyFor(camera, worldHeight);
    const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, sky.top);
    grad.addColorStop(0.55, sky.mid);
    grad.addColorStop(1, sky.low);
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    const span = Math.max(1, worldHeight * TILE - VIEW.height);
    const highness = 1 - Math.max(0, Math.min(1, camera.y / span));
    drawFarIsles(g, camera);
    drawAurora(g, time, 0.4 + highness * 0.9);
    drawStars(g, camera, time, 0.25 + highness * 0.9);
  }

  /** The delver: a hooded coat, a scarf, a lantern that hangs toward gravity. */
  function drawDelver(g, x, y, w, h, opts) {
    const { gravity = 1, facing = 1, time = 0, walking = false, airborne = false } = opts;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const swing = walking ? Math.sin(time * 12) : Math.sin(time * 2.2) * 0.25;
    const coat = '#f4e6c2';
    const coatShade = '#c2aa79';
    const hood = '#2f9e94';
    const hoodDark = '#175f5b';
    const ink = 'rgba(10,16,26,0.85)';

    g.save();
    g.translate(cx, cy);
    g.rotate(gravity < 0 ? Math.PI : 0);
    g.scale(facing, 1);

    // Scarf trailing behind the delver, toward the way it does not face.
    g.fillStyle = '#ff8f6b';
    g.strokeStyle = ink;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-w * 0.16, -h * 0.2);
    g.quadraticCurveTo(-w * 0.7, -h * (0.22 + swing * 0.03), -w * 0.95, -h * (0.12 + swing * 0.06));
    g.quadraticCurveTo(-w * 0.62, -h * 0.08, -w * 0.16, -h * 0.1);
    g.closePath();
    g.fill();
    g.stroke();

    // Legs: stubby boots, swinging when walking and tucked up when airborne.
    const legTop = h * 0.16;
    const legLen = airborne ? h * 0.16 : h * 0.3;
    g.fillStyle = '#2a4155';
    g.strokeStyle = ink;
    g.lineWidth = 1.2;
    g.beginPath();
    g.rect(-w * 0.32 + swing * w * 0.14, legTop, w * 0.26, legLen);
    g.fill();
    g.stroke();
    g.beginPath();
    g.rect(w * 0.06 - swing * w * 0.14, legTop, w * 0.26, legLen);
    g.fill();
    g.stroke();
    g.fillStyle = '#12202c';
    g.fillRect(-w * 0.34 + swing * w * 0.14, legTop + legLen - 3, w * 0.3, 3);
    g.fillRect(w * 0.04 - swing * w * 0.14, legTop + legLen - 3, w * 0.3, 3);

    // Coat.
    g.fillStyle = coat;
    g.beginPath();
    g.moveTo(-w * 0.4, -h * 0.18);
    g.lineTo(w * 0.4, -h * 0.18);
    g.lineTo(w * 0.48, h * 0.19 + swing * 1.5);
    g.lineTo(-w * 0.48, h * 0.19 - swing * 1.5);
    g.closePath();
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = 1.4;
    g.stroke();
    g.fillStyle = coatShade;
    g.fillRect(-w * 0.44, h * 0.06, w * 0.88, 2.5);
    g.fillStyle = hoodDark;
    g.fillRect(-w * 0.05, -h * 0.18, w * 0.1, h * 0.3);

    // Lantern: a warm glass box on a short cord, with its glow.
    const lx = w * 0.56;
    const ly = h * 0.22 + swing * 3;
    const glow = g.createRadialGradient(lx, ly, 1, lx, ly, w * 1.6);
    glow.addColorStop(0, 'rgba(255,222,150,0.6)');
    glow.addColorStop(0.45, 'rgba(255,170,70,0.18)');
    glow.addColorStop(1, 'rgba(255,170,70,0)');
    g.fillStyle = glow;
    g.fillRect(lx - w * 1.6, ly - w * 1.6, w * 3.2, w * 3.2);
    g.strokeStyle = ink;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(w * 0.34, h * 0.02);
    g.lineTo(lx, ly - h * 0.08);
    g.stroke();
    g.fillStyle = '#3a2a1c';
    g.fillRect(lx - 5, ly - 6, 10, 12);
    g.fillStyle = '#ffcf6a';
    g.fillRect(lx - 3.5, ly - 4.5, 7, 9);
    g.fillStyle = '#fff3c9';
    g.fillRect(lx - 2, ly - 3, 4, 5);

    // Hood, with the face set into it.
    g.fillStyle = hood;
    g.strokeStyle = ink;
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(0, -h * 0.32, w * 0.42, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = hoodDark;
    g.lineWidth = Math.max(2, w * 0.1);
    g.beginPath();
    g.arc(-w * 0.02, -h * 0.33, w * 0.36, Math.PI * 1.12, Math.PI * 1.72);
    g.stroke();
    g.fillStyle = '#f6cfa6';
    g.beginPath();
    g.ellipse(w * 0.08, -h * 0.31, w * 0.19, w * 0.23, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#22303a';
    const eye = Math.max(2, w * 0.1);
    g.fillRect(w * 0.13, -h * 0.33, eye, eye);
    g.restore();
  }

  function drawSparkle(g, x, y, radius, time, color = '#ffe9b0') {
    const pulse = 0.6 + 0.4 * Math.sin(time * 3);
    const grad = g.createRadialGradient(x, y, 1, x, y, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, 'rgba(255,210,122,0.35)');
    grad.addColorStop(1, 'rgba(255,210,122,0)');
    g.globalAlpha = pulse;
    g.fillStyle = grad;
    g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    g.globalAlpha = 1;
    g.fillStyle = '#fff8e0';
    const arm = radius * 0.5 * pulse;
    g.fillRect(x - arm, y - 1, arm * 2, 2);
    g.fillRect(x - 1, y - arm, 2, arm * 2);
  }

  /** One poster isle: a pale belly, a mossy crown and a few vines drifting under it. */
  function posterIsle(g, isle, time, salt) {
    const half = isle.w / 2;
    g.fillStyle = '#2a3d52';
    g.beginPath();
    g.moveTo(isle.x - half, isle.y);
    g.quadraticCurveTo(isle.x, isle.y + isle.h * 2.6, isle.x + half, isle.y);
    for (let i = 6; i >= 1; i -= 1) {
      const t = i / 6;
      const dip = isle.h * (0.35 + hash2(i, salt, 21) * 1.5) * Math.sin(t * Math.PI);
      g.lineTo(isle.x + half - t * isle.w, isle.y + dip);
    }
    g.closePath();
    g.fill();

    g.fillStyle = '#2f7a63';
    g.beginPath();
    g.ellipse(isle.x, isle.y, half, isle.h * 0.5, 0, Math.PI, Math.PI * 2);
    g.fill();
    g.fillStyle = '#57b08a';
    g.beginPath();
    g.ellipse(isle.x, isle.y - 3, half - 10, isle.h * 0.36, 0, Math.PI, Math.PI * 2);
    g.fill();

    g.strokeStyle = 'rgba(120,190,170,0.5)';
    g.lineWidth = 2.5;
    for (let i = 0; i < 4; i += 1) {
      const vx = isle.x - half * 0.55 + i * (half * 0.37);
      g.beginPath();
      g.moveTo(vx, isle.y + isle.h * 0.3);
      g.bezierCurveTo(
        vx + Math.sin(time * 0.9 + i) * 8,
        isle.y + isle.h * 0.62,
        vx + 9 * Math.cos(time * 0.7 + i) * 0.6,
        isle.y + isle.h * 0.86,
        vx + Math.sin(time * 0.5 + i) * 4,
        isle.y + isle.h * 1.02,
      );
      g.stroke();
    }
  }

  /**
   * The title poster: isles in a starry sky, the delver hanging upside down under one of them
   * with its lantern lit, and shards glittering in the dark.
   */
  function drawPoster(g, time) {
    const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, '#05081a');
    grad.addColorStop(0.45, '#0f2a46');
    grad.addColorStop(1, '#1f5c6a');
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    drawAurora(g, time, 1.1);
    drawStars(g, { x: time * 5, y: 0 }, 120 * TILE, time);

    const bob = (k) => Math.sin(time * 0.7 + k) * 7;
    posterIsle(g, { x: 170, y: 268 + bob(0), w: 300, h: 34 }, time, 1);
    const host = { x: 1088, y: 330 + bob(2.8), w: 330, h: 38 };
    posterIsle(g, host, time, 3);

    drawSparkle(g, 236, 298 + bob(0.4), 22, time);
    drawSparkle(g, 1176, 360 + bob(2.2), 26, time + 1);

    // The delver, upside down under the right-hand isle, scarf hanging toward the sky.
    drawDelver(g, host.x - 24, host.y + 34, 48, 96, { gravity: -1, facing: -1, time, walking: false, airborne: true });

    g.fillStyle = 'rgba(4,8,18,0.22)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  return { textures, paintBlock, drawSky, drawDelver, drawSparkle, drawPoster, PALETTE };
}
