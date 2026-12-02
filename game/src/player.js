// The salvage skiff: movement, the tractor beam, shield timer, drawing.
import { PLAYER, VIEW } from './config.js';

export function createPlayer() {
  return {
    x: VIEW.w / 2,
    y: PLAYER.y,
    w: PLAYER.w,
    h: PLAYER.h,
    vx: 0,
    tilt: 0,
    shieldUntil: 0, // game time; 0 = no shield
    beamOn: true,
    invulnUntil: 0, // brief grace after a hit
  };
}

export function updatePlayer(p, input, dt, now) {
  let dir = 0;
  if (input.left) dir -= 1;
  if (input.right) dir += 1;
  // Pointer steers the skiff too: it chases the pointer, keyboard overrides.
  if (input.pointerActive && input.pointerX !== null && dir === 0) {
    const dx = input.pointerX - p.x;
    if (Math.abs(dx) > 4) dir = Math.sign(dx) * Math.min(1, Math.abs(dx) / 120);
  }
  const target = dir * PLAYER.speed;
  p.vx += (target - p.vx) * Math.min(1, dt * 14);
  p.x += p.vx * dt;
  const half = p.w / 2;
  if (p.x < half) { p.x = half; p.vx = 0; }
  if (p.x > VIEW.w - half) { p.x = VIEW.w - half; p.vx = 0; }
  p.tilt += ((p.vx / PLAYER.speed) * 0.22 - p.tilt) * Math.min(1, dt * 10);
}

export function hasShield(p, now) {
  return p.shieldUntil > now;
}

export function isInvulnerable(p, now) {
  return p.invulnUntil > now;
}

// The tractor beam: a tall catch column above the skiff.
export function beamRect(p) {
  return { x: p.x - p.w / 2 - 6, y: p.y - PLAYER.catchH, w: p.w + 12, h: PLAYER.catchH };
}

// The skiff's hull box (smaller than the sprite, forgiving by design).
export function hullRect(p) {
  return { x: p.x - p.w / 2 + 12, y: p.y - p.h / 2 + 4, w: p.w - 24, h: p.h - 6 };
}

export function drawPlayer(ctx, p, now, time) {
  const shield = hasShield(p, now);
  const blink = isInvulnerable(p, now) && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.tilt);
  if (blink) ctx.globalAlpha = 0.35;

  // Tractor beam cone (faint when idle, bright when a shard is inside).
  const beam = beamRect(p);
  const grad = ctx.createLinearGradient(0, -PLAYER.catchH, 0, 0);
  grad.addColorStop(0, 'rgba(255,214,90,0.02)');
  grad.addColorStop(1, 'rgba(255,214,90,0.20)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-p.w / 2 - 6, 0);
  ctx.lineTo(beam.x - p.x, beam.y - p.y);
  ctx.lineTo(beam.x + beam.w - p.x, beam.y - p.y);
  ctx.lineTo(p.w / 2 + 6, 0);
  ctx.closePath();
  ctx.fill();

  // Hull: angular salvage skiff, amber plating, cyan canopy.
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath();
  ctx.moveTo(-p.w / 2, 6);
  ctx.lineTo(-p.w / 2 + 18, -p.h / 2 - 2);
  ctx.lineTo(p.w / 2 - 18, -p.h / 2 - 2);
  ctx.lineTo(p.w / 2, 6);
  ctx.lineTo(p.w / 2 - 10, p.h / 2);
  ctx.lineTo(-p.w / 2 + 10, p.h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1b2b4a';
  ctx.beginPath();
  ctx.moveTo(-26, -p.h / 2);
  ctx.lineTo(0, -p.h / 2 - 12);
  ctx.lineTo(26, -p.h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7df3ff';
  ctx.beginPath();
  ctx.moveTo(-14, -p.h / 2);
  ctx.lineTo(0, -p.h / 2 - 9);
  ctx.lineTo(14, -p.h / 2);
  ctx.closePath();
  ctx.fill();
  // Engine glow + twin thrusters.
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.ellipse(-30, p.h / 2 + 2, 9, 4 + Math.sin(time * 30) * 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(30, p.h / 2 + 2, 9, 4 + Math.cos(time * 30) * 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Claw arms reaching up into the beam.
  ctx.strokeStyle = '#ffd65a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-p.w / 2 + 8, -6); ctx.lineTo(-p.w / 2 - 2, -26);
  ctx.moveTo(p.w / 2 - 8, -6); ctx.lineTo(p.w / 2 + 2, -26);
  ctx.stroke();
  ctx.restore();

  // Shield bubble.
  if (shield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(125,243,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 62 + Math.sin(time * 5) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(125,243,255,0.08)';
    ctx.fill();
    ctx.restore();
  }
}
