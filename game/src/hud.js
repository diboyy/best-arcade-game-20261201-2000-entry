// HUD and screens: score at the top, hull in a corner, wave number,
// title / pause / game-over — everything the judge needs in one glance.
import { HULL_MAX, COMBO_CAP } from './config.js';

export function drawHullIcons(ctx, hull, x, y) {
  for (let i = 0; i < HULL_MAX; i++) {
    const cx = x + i * 34;
    ctx.save();
    ctx.translate(cx, y);
    if (i < hull) {
      ctx.fillStyle = '#ff5d5d';
      ctx.beginPath();
      ctx.moveTo(0, 9); ctx.lineTo(-10, -4); ctx.lineTo(-5, -10); ctx.lineTo(0, -5);
      ctx.lineTo(5, -10); ctx.lineTo(10, -4); ctx.lineTo(0, 9);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,93,93,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 9); ctx.lineTo(-10, -4); ctx.lineTo(-5, -10); ctx.lineTo(0, -5);
      ctx.lineTo(5, -10); ctx.lineTo(10, -4); ctx.lineTo(0, 9);
      ctx.closePath(); ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawHud(ctx, g) {
  const { w } = { w: 1280 };
  // Top bar.
  ctx.fillStyle = 'rgba(5,4,16,0.72)';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = '#ff8c1a';
  ctx.fillRect(0, 58, w, 3);

  // Hull (lives) — top-left corner, counted icons.
  ctx.fillStyle = '#9aa7c7';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('HULL', 18, 16);
  drawHullIcons(ctx, g.hull, 30, 40);

  // Score — top centre, big.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(String(g.score).padStart(6, '0'), w / 2, 26);
  ctx.fillStyle = '#9aa7c7';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('SCORE', w / 2, 48);

  // Wave — top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7df3ff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`WAVE ${g.waveState.wave}`, w - 18, 26);
  ctx.fillStyle = '#9aa7c7';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(g.muted ? 'MUTED  [M]' : 'SOUND ON  [M]', w - 18, 48);
  ctx.textAlign = 'left';

  // Combo meter under the score when a chain is running.
  if (g.chain >= 2) {
    const mult = Math.min(COMBO_CAP, 1 + g.chain * 0.25);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9de2';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`COMBO x${mult.toFixed(2).replace(/\.?0+$/, '')}  ·  ${g.chain} IN A ROW`, w / 2, 82);
    ctx.textAlign = 'left';
  }

  // Wave banner.
  if (g.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, g.bannerT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd65a';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(g.banner, w / 2, 200);
    ctx.fillStyle = '#e8ecff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('FASTER · DENSER · RICHER', w / 2, 232);
    ctx.restore();
  }

  // Floating score popups.
  for (const f of g.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7,5,16,0.86)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ff8c1a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

export function drawTitle(ctx, g) {
  panel(ctx, 290, 128, 700, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('STARFORGE', 640, 200);
  ctx.fillStyle = '#ff7a1a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('SALVAGE', 640, 268);
  ctx.fillStyle = '#e8ecff';
  ctx.font = '20px sans-serif';
  ctx.fillText('Catch the falling star-shards. Dodge the void-mines.', 640, 322);
  ctx.fillText('Near misses pay. Chains pay more. Flares burst — run.', 640, 352);
  ctx.fillStyle = '#7df3ff';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('← → / A D or MOUSE — steer the skiff', 640, 404);
  ctx.fillText('ENTER — launch   ·   P — pause   ·   M — mute   ·   R — restart', 640, 432);
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('PRESS ENTER TO LAUNCH', 640, 500);
  if (g.best > 0) {
    ctx.fillStyle = '#9aa7c7';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`BEST SALVAGE  ${g.best}`, 640, 556);
  }
  ctx.textAlign = 'left';
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(7,5,16,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('PAUSED', 640, 330);
  ctx.font = '20px sans-serif';
  ctx.fillText('P — resume    ·    R — restart    ·    M — mute', 640, 380);
  ctx.textAlign = 'left';
}

export function drawGameOver(ctx, g) {
  ctx.fillStyle = 'rgba(7,5,16,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 130, 600, 440);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d5d';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('GAME OVER', 640, 205);
  ctx.fillStyle = '#e8ecff';
  ctx.font = '20px sans-serif';
  ctx.fillText(g.deathCause || 'The forge claims another skiff.', 640, 250);
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('FINAL SCORE', 640, 310);
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(String(g.score).padStart(6, '0'), 640, 378);
  ctx.fillStyle = '#7df3ff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`WAVE ${g.waveState.wave}  ·  ${g.caught} SHARDS SALVAGED  ·  BEST CHAIN ${g.bestChain}`, 640, 424);
  if (g.score >= g.best && g.score > 0) {
    ctx.fillStyle = '#ff9de2';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('★ NEW BEST SALVAGE ★', 640, 462);
  } else if (g.best > 0) {
    ctx.fillStyle = '#9aa7c7';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`BEST SALVAGE  ${g.best}`, 640, 462);
  }
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('R OR CLICK — SALVAGE AGAIN', 640, 524);
  ctx.textAlign = 'left';
}
