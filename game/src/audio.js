// Synthesised sound effects — WebAudio only, no audio files, no network.
export function createSfx() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      if (c.state === 'suspended') void c.resume();
      const t0 = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol || 0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* sound is decoration; never break the game */ }
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    click() { tone(660, 0.06, 'square', 0.05); },
    catchShard(chain) { tone(520 + Math.min(chain, 12) * 36, 0.12, 'sine', 0.12, 940 + chain * 30); },
    nearMiss() { tone(1180, 0.09, 'triangle', 0.08, 1560); },
    shield() { tone(340, 0.25, 'sine', 0.12, 880); },
    shieldBreak() { tone(220, 0.3, 'sawtooth', 0.14, 60); },
    hullHit() { tone(160, 0.4, 'sawtooth', 0.18, 40); tone(90, 0.5, 'square', 0.1, 30); },
    waveHorn() { tone(196, 0.35, 'triangle', 0.12, 392); },
    gameOver() { tone(392, 0.25, 'triangle', 0.12, 196); tone(196, 0.6, 'triangle', 0.12, 98); },
    flareWarn() { tone(880, 0.08, 'square', 0.05, 880); },
  };
}
