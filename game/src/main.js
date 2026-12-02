// Starforge Salvage — boot, state machine, 60fps loop.
// One rule in ten seconds: catch the falling star-shards, dodge the mines.
import { VIEW, HULL_MAX, SHIELD_SECONDS, NEAR_MISS_POINTS, shardScore } from './config.js';
import { makeRng, range } from './random.js';
import { createInput } from './input.js';
import { createSfx } from './audio.js';
import { createPlayer, updatePlayer, drawPlayer, hasShield, isInvulnerable } from './player.js';
import { createEntities, updateSpawner, updateEntities, drawEntities } from './entities.js';
import { createWaveState, updateWaves, waveBanner, waveClearBonus } from './waves.js';
import { drawHud, drawTitle, drawPaused, drawGameOver } from './hud.js';
import { drawBackground, drawParticles, burst } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'starforge-salvage-best';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;
const shotName = params.get('shot');
const rng = makeRng(seed);
const input = createInput(canvas);
const sfx = createSfx();

function loadBest() {
  try {
    const v = parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10);
    return Number.isFinite(v) ? v : 0;
  } catch { return 0; }
}

function saveBest(v) {
  try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* offline-safe */ }
}

// ---- game state -----------------------------------------------------------
const g = {
  state: 'title', // title | playing | paused | over
  score: 0,
  hull: HULL_MAX,
  chain: 0,
  bestChain: 0,
  caught: 0,
  best: loadBest(),
  deathCause: '',
  floaters: [],
  particles: [],
  shake: 0,
  time: 0, // animation clock, always advances
  now: 0, // gameplay clock, advances only while playing
  banner: '',
  bannerT: 0,
  player: createPlayer(),
  ents: createEntities(),
  waveState: createWaveState(),
  muted: false,
};

function resetRun() {
  g.score = 0;
  g.hull = HULL_MAX;
  g.chain = 0;
  g.bestChain = 0;
  g.caught = 0;
  g.deathCause = '';
  g.floaters = [];
  g.particles = [];
  g.shake = 0;
  g.player = createPlayer();
  g.ents = createEntities();
  g.waveState = createWaveState();
  g.banner = '';
  g.bannerT = 0;
}
g.resetRun = resetRun;

function addFloater(x, y, text, color) {
  g.floaters.push({ x, y, text, color, life: 0.9, max: 0.9 });
}

function startGame() {
  resetRun();
  g.state = 'playing';
  g.waveState.banner = 'WAVE 1';
  g.waveState.bannerT = 2.2;
  sfx.unlock();
  sfx.click();
}

function gameOver(cause) {
  g.state = 'over';
  g.deathCause = cause;
  if (g.score > g.best) { g.best = g.score; saveBest(g.best); }
  burst(g.particles, g.player.x, g.player.y, '#ff5d5d', 42, 260);
  burst(g.particles, g.player.x, g.player.y, '#ffd65a', 24, 180);
  sfx.gameOver();
}

function applyHits(hits) {
  for (const hit of hits) {
    if (hasShield(g.player, g.now)) {
      g.player.shieldUntil = 0;
      g.player.invulnUntil = g.now + 1.5;
      addFloater(g.player.x, g.player.y - 130, 'SHIELD DOWN', '#7df3ff');
      sfx.shieldBreak();
      burst(g.particles, g.player.x, g.player.y, '#7df3ff', 20, 200);
      return;
    }
    if (isInvulnerable(g.player, g.now)) return;
    g.hull -= 1;
    g.chain = 0;
    g.player.invulnUntil = g.now + 1.5;
    g.shake = 0.5;
    burst(g.particles, g.player.x, g.player.y, '#ff5d5d', 30, 240);
    sfx.hullHit();
    if (g.hull <= 0) gameOver(hit.cause);
    return; // one hit per frame is enough; invulnerability covers the rest
  }
}

function updatePlaying(dt) {
  g.now += dt;
  updatePlayer(g.player, input, dt, g.now);
  updateSpawner(g.ents, rng, g.waveState.wave, dt);
  const ev = updateEntities(g.ents, rng, g.player, dt, g.now);

  for (let i = 0; i < ev.caught; i++) {
    g.chain += 1;
    g.bestChain = Math.max(g.bestChain, g.chain);
    g.caught += 1;
    const gained = shardScore(g.chain);
    g.score += gained;
    addFloater(g.player.x + range(rng, -30, 30), g.player.y - 120, `+${gained}`, '#ffd65a');
    burst(g.particles, g.player.x, g.player.y - 60, '#ffd65a', 8, 120);
    sfx.catchShard(g.chain);
  }
  if (ev.missedShard > 0) {
    if (g.chain >= 3) addFloater(g.player.x, g.player.y - 150, 'CHAIN LOST', '#9aa7c7');
    g.chain = 0;
  }
  if (ev.nearMiss > 0) {
    const gained = NEAR_MISS_POINTS * ev.nearMiss;
    g.score += gained;
    addFloater(g.player.x, g.player.y - 150, `NEAR MISS +${gained}`, '#ff9de2');
    sfx.nearMiss();
  }
  if (ev.shieldGot) {
    g.player.shieldUntil = g.now + SHIELD_SECONDS;
    addFloater(g.player.x, g.player.y - 130, 'SHIELD UP', '#7df3ff');
    sfx.shield();
  }
  if (ev.hits.length > 0) applyHits(ev.hits);

  if (updateWaves(g.waveState, dt)) {
    const bonus = waveClearBonus(g.waveState.wave);
    g.score += bonus;
    addFloater(640, 300, `WAVE BONUS +${bonus}`, '#7df3ff');
    sfx.waveHorn();
  }
  g.banner = waveBanner(g.waveState);
  g.bannerT = g.waveState.bannerT;
}

// ---- render ---------------------------------------------------------------
function render() {
  ctx.save();
  if (g.shake > 0) {
    ctx.translate(range(rng, -6, 6) * g.shake, range(rng, -6, 6) * g.shake);
  }
  drawBackground(ctx, g.time, 1 / 60);
  drawEntities(ctx, g.ents, g.time);
  drawPlayer(ctx, g.player, g.now, g.time);
  drawParticles(ctx, g.particles);
  drawHud(ctx, g);
  if (g.state === 'title') drawTitle(ctx, g);
  else if (g.state === 'paused') drawPaused(ctx);
  else if (g.state === 'over') drawGameOver(ctx, g);
  ctx.restore();
}

// ---- loop -----------------------------------------------------------------
let last = performance.now();
let statusT = 0;
let shotReadySet = false;

function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  g.time += dt;
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 1.4);

  // Global keys.
  if (input.wasPressed('KeyM')) { g.muted = sfx.toggleMute(); }
  if (input.wasPressed('KeyR') && g.state !== 'title') startGame();
  if (input.wasPressed('KeyP') && g.state === 'playing') g.state = 'paused';
  else if (input.wasPressed('KeyP') && g.state === 'paused') g.state = 'playing';

  if (g.state === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.consumePointerDown()) startGame();
    updatePlayer(g.player, input, dt, g.now); // skiff drifts on the title screen
  } else if (g.state === 'playing') {
    updatePlaying(dt);
  } else if (g.state === 'over') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasPressed('KeyR') || input.consumePointerDown()) startGame();
  }

  // Floaters and particles always animate.
  for (const f of g.floaters) { f.life -= dt; f.y -= 34 * dt; }
  g.floaters = g.floaters.filter((f) => f.life > 0);
  for (const p of g.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt;
  }
  g.particles = g.particles.filter((p) => p.life > 0);

  render();
  input.endFrame();

  statusT += dt;
  if (statusT > 0.5) {
    statusT = 0;
    statusEl.textContent = `Starforge Salvage: score ${g.score}, wave ${g.waveState.wave}, hull ${g.hull}, ${g.state}`;
  }

  if (shotName && !shotReadySet) {
    shotReadySet = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

// Staged screenshot scenes render deterministically, then the loop continues.
if (shotName) stageShot(g, shotName, rng);
requestAnimationFrame(frame);
