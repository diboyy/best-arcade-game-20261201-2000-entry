// Deterministic staged scenes for screenshots (?shot=title|play|wave|over).
// Each one sets the game up as if it were mid-run, then main.js renders
// one frame and raises window.__shotReady.
import { VIEW } from './config.js';
import { spawnOne } from './entities.js';

function place(ents, rng, wave, kind, x, y) {
  const e = spawnOne(rng, wave, x);
  e.kind = kind;
  e.x = x;
  e.y = y;
  e.vy = 0;
  ents.list.push(e);
  return e;
}

export function stageShot(g, name, rng) {
  g.resetRun();
  if (name === 'title') {
    g.state = 'title';
    g.best = 1250;
    g.player.x = 640;
    place(g.ents, rng, 1, 'shard', 420, 220);
    place(g.ents, rng, 1, 'shard', 640, 150);
    place(g.ents, rng, 1, 'shard', 860, 240);
    place(g.ents, rng, 1, 'mine', 300, 330);
    place(g.ents, rng, 1, 'mine', 980, 320);
    place(g.ents, rng, 1, 'shield', 760, 130);
    place(g.ents, rng, 1, 'flare', 540, 300);
    return;
  }
  if (name === 'play') {
    g.state = 'playing';
    g.score = 1250;
    g.waveState.wave = 3;
    g.chain = 5;
    g.bestChain = 5;
    g.caught = 31;
    g.player.x = 620;
    place(g.ents, rng, 3, 'shard', 560, 180);
    place(g.ents, rng, 3, 'shard', 620, 260);
    place(g.ents, rng, 3, 'shard', 700, 140);
    place(g.ents, rng, 3, 'shard', 480, 320);
    place(g.ents, rng, 3, 'mine', 780, 240);
    place(g.ents, rng, 3, 'mine', 420, 120);
    place(g.ents, rng, 3, 'flare', 900, 180);
    place(g.ents, rng, 3, 'shield', 300, 200);
    g.floaters.push({ x: 620, y: 470, text: '+20', color: '#ffd65a', life: 0.8, max: 0.8 });
    return;
  }
  if (name === 'wave') {
    g.state = 'playing';
    g.score = 4860;
    g.waveState.wave = 7;
    g.waveState.banner = 'WAVE 7';
    g.waveState.bannerT = 2;
    g.chain = 8;
    g.bestChain = 11;
    g.caught = 104;
    g.hull = 2;
    g.player.x = 640;
    // A mine wall with a gap, a shard stream through it, a live flare.
    for (let x = 90; x < VIEW.w - 40; x += 92) {
      if (Math.abs(x - 640) < 70) continue;
      place(g.ents, rng, 7, 'mine', x, 150 + (x % 3) * 40);
    }
    place(g.ents, rng, 7, 'shard', 600, 120);
    place(g.ents, rng, 7, 'shard', 640, 190);
    place(g.ents, rng, 7, 'shard', 680, 260);
    place(g.ents, rng, 7, 'shard', 640, 330);
    place(g.ents, rng, 7, 'flare', 880, 260);
    place(g.ents, rng, 7, 'flare', 380, 300);
    place(g.ents, rng, 7, 'mine', 1020, 180);
    g.floaters.push({ x: 640, y: 470, text: 'NEAR MISS +25', color: '#ff9de2', life: 0.8, max: 0.8 });
    return;
  }
  // 'over' (and any unknown name): the game-over screen with a final score.
  g.state = 'over';
  g.score = 3420;
  g.waveState.wave = 5;
  g.caught = 87;
  g.bestChain = 14;
  g.hull = 0;
  g.best = 3420;
  g.deathCause = 'Hull breached by a void-mine';
  g.player.x = 640;
  place(g.ents, rng, 5, 'mine', 640, 520);
  place(g.ents, rng, 5, 'shard', 500, 200);
  place(g.ents, rng, 5, 'shard', 800, 160);
}
