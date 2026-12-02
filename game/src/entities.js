// Falling things: star-shards to catch, void-mines and flares to dodge,
// shield cells to grab. Spawning, movement, collisions, near-misses.
import { VIEW, waveTuning } from './config.js';
import { range as rngRange, chance } from './random.js';
import { beamRect, hullRect, hasShield } from './player.js';

export function createEntities() {
  return { list: [], spawnT: 0.6, streamLeft: 0, streamX: 0 };
}

// One falling object. kind: 'shard' | 'mine' | 'flare' | 'shield'.
export function spawnOne(rng, wave, x) {
  const t = waveTuning(wave);
  const roll = rng();
  let kind = 'shard';
  if (roll < t.flareChance) kind = 'flare';
  else if (roll < t.flareChance + t.mineChance) kind = 'mine';
  else if (roll < t.flareChance + t.mineChance + t.shieldChance) kind = 'shield';
  const speed = rngRange(rng, t.fallMin, t.fallMax) * (kind === 'mine' ? 0.9 : 1);
  return {
    kind,
    x: x ?? rngRange(rng, 30, VIEW.w - 30),
    y: -30,
    vy: speed,
    vx: rngRange(rng, -24, 24),
    r: kind === 'mine' ? 20 : kind === 'flare' ? 17 : kind === 'shield' ? 16 : 14,
    rot: rng() * Math.PI * 2,
    vr: rngRange(rng, -2.4, 2.4),
    age: 0,
    burstT: kind === 'flare' ? rngRange(rng, 1.5, 2.6) : 0, // flares detonate mid-air
    burstR: 0,
    countedNearMiss: false,
    warned: false,
    dead: false,
  };
}

// Waves spawn in readable patterns: single drops, shard streams, or a
// mine wall with one safe gap. Returns nothing; mutates the entity list.
export function updateSpawner(ents, rng, wave, dt) {
  const t = waveTuning(wave);
  ents.spawnT -= dt;
  if (ents.streamLeft > 0) {
    if (ents.spawnT <= 0) {
      ents.list.push(spawnOne(rng, wave, ents.streamX + rngRange(rng, -14, 14)));
      ents.list[ents.list.length - 1].kind = 'shard';
      ents.streamLeft -= 1;
      ents.spawnT = 0.12;
    }
    return;
  }
  if (ents.spawnT > 0) return;
  ents.spawnT = t.spawnEvery * rngRange(rng, 0.75, 1.3);
  if (chance(rng, t.streamChance)) {
    ents.streamLeft = 4 + Math.floor(rng() * 4);
    ents.streamX = rngRange(rng, 80, VIEW.w - 80);
    return;
  }
  if (wave >= 3 && chance(rng, 0.16)) {
    // Mine wall: a row of mines with one gap wide enough for the skiff.
    const gapX = rngRange(rng, 120, VIEW.w - 120);
    for (let x = 50; x < VIEW.w - 40; x += 92) {
      if (Math.abs(x - gapX) < 70) continue;
      const m = spawnOne(rng, wave, x);
      m.kind = 'mine';
      m.y = -30 - rngRange(rng, 0, 40);
      ents.list.push(m);
    }
    const s = spawnOne(rng, wave, gapX);
    s.kind = 'shard';
    ents.list.push(s);
    return;
  }
  ents.list.push(spawnOne(rng, wave));
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Step all entities one frame. Returns events for the main loop to score:
// { caught, missedShard, hits: [{kind, cause}], nearMiss, shieldGot }.
export function updateEntities(ents, rng, player, dt, now) {
  const ev = { caught: 0, missedShard: 0, hits: [], nearMiss: 0, shieldGot: false };
  const beam = beamRect(player);
  const hull = hullRect(player);
  for (const e of ents.list) {
    e.age += dt;
    e.rot += e.vr * dt;
    if (e.kind === 'flare' && e.burstT > 0) {
      e.burstT -= dt;
      if (e.burstT <= 0.35 && !e.warned) { e.warned = true; }
      if (e.burstT <= 0) {
        // Detonation: expanding ring; the skiff inside it when it pops is hit.
        e.burstR = 1;
        const dx = e.x - player.x;
        const dy = e.y - player.y;
        if (Math.hypot(dx, dy) < 120 && !hasShield(player, now)) {
          ev.hits.push({ kind: 'flare', cause: 'Caught in a flare burst' });
        }
        e.dead = true;
        continue;
      }
    }
    e.y += e.vy * dt;
    e.x += e.vx * dt + Math.sin(e.age * 1.6 + e.rot) * 12 * dt;
    if (e.x < 16) { e.x = 16; e.vx = Math.abs(e.vx); }
    if (e.x > VIEW.w - 16) { e.x = VIEW.w - 16; e.vx = -Math.abs(e.vx); }

    const box = { x: e.x - e.r, y: e.y - e.r, w: e.r * 2, h: e.r * 2 };
    if (e.kind === 'shard' || e.kind === 'shield') {
      if (overlaps(box, beam)) {
        e.dead = true;
        if (e.kind === 'shard') ev.caught += 1;
        else ev.shieldGot = true;
        continue;
      }
    } else if (overlaps(box, hull)) {
      e.dead = true;
      if (e.kind === 'mine') ev.hits.push({ kind: 'mine', cause: 'Hull breached by a void-mine' });
      continue;
    }
    // Near-miss: a mine slides past the skiff within a hair and is scored once.
    if (e.kind === 'mine' && !e.countedNearMiss && e.y > player.y - 90 && e.y < player.y + 60) {
      const gap = Math.abs(e.x - player.x);
      if (gap > 70 && gap < 150) {
        e.countedNearMiss = true;
        ev.nearMiss += 1;
      }
    }
    if (e.y > VIEW.h + 60) {
      e.dead = true;
      if (e.kind === 'shard') ev.missedShard += 1;
    }
  }
  ents.list = ents.list.filter((e) => !e.dead);
  return ev;
}

export function drawEntities(ctx, ents, time) {
  for (const e of ents.list) {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.kind === 'shard') {
      ctx.rotate(e.rot);
      ctx.fillStyle = '#ffd65a';
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -15); ctx.lineTo(10, 0); ctx.lineTo(0, 15); ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(4, 0); ctx.lineTo(0, 7); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill();
    } else if (e.kind === 'mine') {
      ctx.rotate(e.rot);
      ctx.fillStyle = '#e5383b';
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 2;
      const pulse = 1 + Math.sin(time * 6 + e.rot) * 0.06;
      ctx.scale(pulse, pulse);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22);
        ctx.lineTo(Math.cos(a + 0.25) * 12, Math.sin(a + 0.25) * 12);
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b0a0a';
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else if (e.kind === 'flare') {
      const warn = e.burstT < 0.7;
      const r = 14 + (warn ? Math.sin(time * 18) * 3 : Math.sin(time * 4) * 1.5);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r + 12);
      g.addColorStop(0, warn ? '#fff' : '#ffd166');
      g.addColorStop(0.5, '#ff7a1a');
      g.addColorStop(1, 'rgba(255,122,26,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r + 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else if (e.kind === 'shield') {
      ctx.rotate(e.rot);
      ctx.strokeStyle = '#7df3ff';
      ctx.fillStyle = 'rgba(125,243,255,0.25)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
        else ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7df3ff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('S', 0, 1);
    }
    ctx.restore();
  }
}
