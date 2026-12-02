// Background: the star-forge — deep space, molten glow below, drifting
// girders and embers. Drawn fresh every frame from a seeded starfield.
import { VIEW, FLOOR_Y } from './config.js';
import { makeRng, range } from './random.js';

const stars = [];
{
  const rng = makeRng(1337);
  for (let i = 0; i < 170; i++) {
    stars.push({ x: range(rng, 0, VIEW.w), y: range(rng, 0, 560), r: range(rng, 0.6, 2.2), tw: range(rng, 0.5, 3) });
  }
}
const embers = [];
{
  const rng = makeRng(777);
  for (let i = 0; i < 40; i++) {
    embers.push({ x: range(rng, 0, VIEW.w), y: range(rng, 560, 720), s: range(rng, 8, 26), v: range(rng, 6, 22) });
  }
}

export function drawBackground(ctx, time, dt) {
  // Space gradient.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#070510');
  g.addColorStop(0.62, '#120a2e');
  g.addColorStop(0.85, '#3a1408');
  g.addColorStop(1, '#12060a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Twinkling stars.
  for (const s of stars) {
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * s.tw + s.x));
    ctx.fillStyle = '#dfe6ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  // The forge glow at the bottom.
  const fg = ctx.createRadialGradient(640, 760, 40, 640, 760, 620);
  fg.addColorStop(0, 'rgba(255,122,26,0.5)');
  fg.addColorStop(0.5, 'rgba(255,80,20,0.16)');
  fg.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 380, VIEW.w, VIEW.h - 380);

  // Forge girders (silhouette beams).
  ctx.fillStyle = '#0d0a1e';
  ctx.fillRect(0, FLOOR_Y, VIEW.w, 4);
  for (const x of [120, 420, 760, 1080]) {
    ctx.fillRect(x, FLOOR_Y + 4, 26, VIEW.h - FLOOR_Y);
    ctx.fillStyle = '#171233';
    ctx.fillRect(x, FLOOR_Y + 4, 6, VIEW.h - FLOOR_Y);
    ctx.fillStyle = '#0d0a1e';
  }
  // Molten cracks on the floor.
  ctx.strokeStyle = 'rgba(255,140,26,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, FLOOR_Y + 26); ctx.lineTo(240, FLOOR_Y + 44); ctx.lineTo(430, FLOOR_Y + 30);
  ctx.moveTo(700, FLOOR_Y + 40); ctx.lineTo(900, FLOOR_Y + 24); ctx.lineTo(1150, FLOOR_Y + 46);
  ctx.stroke();

  // Rising embers.
  for (const e of embers) {
    e.y -= e.v * dt;
    e.x += Math.sin(time + e.s) * 8 * dt;
    if (e.y < 560) { e.y = 716; e.x = (e.x + 97) % VIEW.w; }
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ff9a3c';
    ctx.fillRect(e.x, e.y, 2.5, 2.5);
  }
  ctx.globalAlpha = 1;
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    ctx.restore();
  }
}

export function burst(particles, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: 0.5 + Math.random() * 0.4, max: 0.9, size: 3 + Math.random() * 4, color,
    });
  }
}
