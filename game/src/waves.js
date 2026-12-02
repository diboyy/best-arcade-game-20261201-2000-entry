// Waves: the clock that escalates the forge, and the banners that say so.
import { WAVE_SECONDS } from './config.js';

export function createWaveState() {
  return { wave: 1, waveT: 0, banner: '', bannerT: 0 };
}

export function updateWaves(ws, dt) {
  ws.waveT += dt;
  if (ws.bannerT > 0) ws.bannerT -= dt;
  if (ws.waveT >= WAVE_SECONDS) {
    ws.waveT = 0;
    ws.wave += 1;
    ws.banner = `WAVE ${ws.wave}`;
    ws.bannerT = 2.2;
    return true; // wave advanced
  }
  return false;
}

export function waveBanner(ws) {
  return ws.bannerT > 0 ? ws.banner : '';
}

// Bonus for surviving a wave: the deeper the wave, the fatter the pay.
export function waveClearBonus(wave) {
  return 50 + wave * 25;
}
