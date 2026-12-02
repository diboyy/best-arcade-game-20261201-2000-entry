// Starforge Salvage — every tuning number in one place.
export const VIEW = { w: 1280, h: 720 };
export const FLOOR_Y = 648; // forge floor line; the skiff flies just above it
export const PLAYER = { w: 116, h: 30, speed: 620, y: 596, catchH: 92 };
export const HULL_MAX = 3;
export const COMBO_STEP = 0.25; // +25% score per chained catch
export const COMBO_CAP = 4; // multiplier caps at x4
export const NEAR_MISS_POINTS = 25;
export const SHARD_POINTS = 10;
export const WAVE_SECONDS = 28; // seconds per wave before the next one rolls in
export const SHIELD_SECONDS = 12; // how long a picked-up shield lasts

// Fall speeds (px/s) and spawn gaps per wave; waves keep escalating.
export function waveTuning(wave) {
  const w = Math.max(1, wave);
  return {
    fallMin: 150 + w * 22,
    fallMax: 230 + w * 30,
    spawnEvery: Math.max(0.34, 0.95 - w * 0.07),
    mineChance: Math.min(0.42, 0.14 + w * 0.03),
    flareChance: Math.min(0.22, 0.05 + w * 0.015),
    shieldChance: 0.045,
    streamChance: Math.min(0.5, 0.12 + w * 0.04),
  };
}

// Score for a caught shard at the current chain length.
export function shardScore(chain) {
  const mult = Math.min(COMBO_CAP, 1 + chain * COMBO_STEP);
  return Math.round(SHARD_POINTS * mult);
}
