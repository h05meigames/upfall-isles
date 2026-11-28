// Small square motes for feedback: dust when a block breaks or lands, a burst when a shard is
// taken, a ring when gravity flips. World space, so the camera carries them.
import { hash2 } from './random.js';

export function createParticles() {
  const motes = [];
  const rings = [];

  function burst(x, y, count, colors, opts = {}) {
    const { spread = 5, lift = 4, life = 0.5, size = 4, gravity = 12, drift = 0 } = opts;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + hash2(i, x * 7 + y, 3) * 0.7;
      const speed = spread * (0.35 + hash2(i, y, 7) * 0.9);
      motes.push({
        x,
        y,
        vx: Math.cos(angle) * speed + drift,
        vy: Math.sin(angle) * speed - lift,
        life,
        maxLife: life,
        size: size * (0.6 + hash2(i, x, 11) * 0.8),
        color: colors[i % colors.length],
        gravity,
      });
    }
  }

  function ring(x, y, color) {
    rings.push({ x, y, age: 0, life: 0.5, color });
  }

  function update(dt, gravityDir) {
    for (let i = motes.length - 1; i >= 0; i -= 1) {
      const m = motes[i];
      m.life -= dt;
      if (m.life <= 0) {
        motes.splice(i, 1);
        continue;
      }
      m.vy += m.gravity * gravityDir * dt;
      m.vx *= 0.985;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
    }
    for (let i = rings.length - 1; i >= 0; i -= 1) {
      rings[i].age += dt;
      if (rings[i].age >= rings[i].life) rings.splice(i, 1);
    }
  }

  function drawMotes(g, camera, tile) {
    for (const m of motes) {
      const fade = Math.max(0, Math.min(1, m.life / m.maxLife));
      g.globalAlpha = fade;
      g.fillStyle = m.color;
      const size = Math.max(1, m.size * fade);
      g.fillRect(m.x * tile - camera.x - size / 2, m.y * tile - camera.y - size / 2, size, size);
    }
    g.globalAlpha = 1;
  }

  function drawRings(g, camera, tile) {
    for (const r of rings) {
      const k = r.age / r.life;
      g.globalAlpha = (1 - k) * 0.7;
      g.strokeStyle = r.color;
      g.lineWidth = 3 * (1 - k) + 1;
      g.beginPath();
      g.arc(r.x * tile - camera.x, r.y * tile - camera.y, 6 + k * 46, 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  function clear() {
    motes.length = 0;
    rings.length = 0;
  }

  return { burst, ring, update, drawMotes, drawRings, clear, motes, rings };
}
