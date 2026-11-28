// Turkey Run: the dangers between the turkey and the forest — the oven, the
// falling carving knife, the fence, the hay bale and the washing line.
// Each one telegraphs itself and has exactly one fair way past it.
import { GROUND_Y } from './config.js';

export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_LINE = 'line';

export function makeHazard(kind, x, seed) {
  const base = { kind, x, seed, passed: false, hit: false };
  if (kind === KIND_OVEN) return { ...base, width: 96, height: 110, glow: seed % 100 };
  if (kind === KIND_KNIFE) return { ...base, width: 70, height: 130, state: 'warn', timer: 0.55, fell: false };
  if (kind === KIND_FENCE) return { ...base, width: 84, height: 58 };
  if (kind === KIND_BALE) return { ...base, width: 92, height: 80 };
  return { ...base, width: 120, height: 96 }; // washing line: slide under the sheet
}

export function hazardHitbox(hazard) {
  const y = GROUND_Y - hazard.height;
  if (hazard.kind === KIND_KNIFE) {
    // Only dangerous once the blade has dropped to the ground.
    if (hazard.state !== 'down') return null;
    return { x: hazard.x + 18, y: GROUND_Y - 46, width: 34, height: 46 };
  }
  if (hazard.kind === KIND_LINE) {
    // The sheet hangs low: a standing turkey walks into it, a sliding one ducks under.
    // Only the sheet's middle counts, so a well-timed slide always clears it.
    return { x: hazard.x + 30, y: y + 8, width: 60, height: 44 };
  }
  return { x: hazard.x + 4, y, width: hazard.width - 8, height: hazard.height };
}

export function updateHazard(hazard, dt) {
  if (hazard.kind === KIND_KNIFE) {
    hazard.timer -= dt;
    if (hazard.state === 'warn' && hazard.timer <= 0) {
      hazard.state = 'fall';
      hazard.timer = 0.16;
    } else if (hazard.state === 'fall' && hazard.timer <= 0) {
      hazard.state = 'down';
      hazard.timer = 1.1;
      hazard.fell = true;
    } else if (hazard.state === 'down' && hazard.timer <= 0) {
      hazard.state = 'gone';
    }
  }
}

function drawOven(ctx, hazard, time) {
  const x = hazard.x;
  const y = GROUND_Y - hazard.height;
  ctx.fillStyle = '#26262b';
  ctx.beginPath();
  ctx.roundRect(x, y, 96, 150, 8);
  ctx.fill();
  ctx.fillStyle = '#3a3a41';
  ctx.fillRect(x + 8, y + 8, 80, 10);
  // Glowing oven door: the heat is the warning.
  const glow = 0.6 + Math.sin(time * 5 + hazard.glow) * 0.25;
  ctx.fillStyle = `rgba(255, ${Math.floor(120 + 60 * glow)}, 30, ${glow})`;
  ctx.beginPath();
  ctx.roundRect(x + 18, y + 52, 60, 62, 6);
  ctx.fill();
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 83);
  ctx.lineTo(x + 78, y + 83);
  ctx.stroke();
  // Chimney with drifting smoke.
  ctx.fillStyle = '#1c1c20';
  ctx.fillRect(x + 60, y - 34, 22, 36);
  ctx.fillStyle = 'rgba(220,220,220,0.5)';
  for (let i = 0; i < 3; i += 1) {
    const t = ((time * 0.5 + i / 3 + hazard.glow / 100) % 1);
    ctx.beginPath();
    ctx.arc(x + 71 + Math.sin(t * 9) * 8, y - 40 - t * 46, 5 + t * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // "HOT" sign.
  ctx.fillStyle = '#ffdf3d';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', x + 48, y + 34);
}

function drawKnife(ctx, hazard, time) {
  const x = hazard.x;
  const y = GROUND_Y - hazard.height;
  if (hazard.state === 'gone') return;
  // Warning shadow and glint before the drop.
  if (hazard.state === 'warn') {
    const pulse = 0.35 + Math.sin(time * 14) * 0.2;
    ctx.fillStyle = `rgba(255, 60, 40, ${pulse})`;
    ctx.beginPath();
    ctx.ellipse(x + 35, GROUND_Y + 4, 40, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${pulse})`;
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x + 35, y - 8);
  }
  const drop = hazard.state === 'warn' ? -150 : hazard.state === 'fall' ? -40 : 0;
  ctx.save();
  ctx.translate(x + 35, y + 20 + drop);
  ctx.rotate(hazard.state === 'down' ? 0.5 : 0);
  // Handle.
  ctx.fillStyle = '#5d3717';
  ctx.beginPath();
  ctx.roundRect(-8, -34, 16, 40, 6);
  ctx.fill();
  // Blade, catching the light.
  ctx.fillStyle = '#dfe6ea';
  ctx.beginPath();
  ctx.moveTo(-7, 6);
  ctx.lineTo(7, 6);
  ctx.lineTo(2, 78);
  ctx.lineTo(-2, 86);
  ctx.lineTo(-7, 78);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-4, 10, 2, 60);
  ctx.restore();
}

function drawFence(ctx, hazard) {
  const x = hazard.x;
  const y = GROUND_Y - hazard.height;
  ctx.fillStyle = '#8a6b3a';
  ctx.fillRect(x + 6, y + 6, 10, 52);
  ctx.fillRect(x + 68, y + 6, 10, 52);
  ctx.fillStyle = '#a87f45';
  ctx.fillRect(x, y + 12, 84, 10);
  ctx.fillRect(x, y + 36, 84, 10);
  ctx.fillStyle = '#6e4a1f';
  ctx.beginPath();
  ctx.moveTo(x + 11, y + 6);
  ctx.lineTo(x + 16, y - 4);
  ctx.lineTo(x + 21, y + 6);
  ctx.closePath();
  ctx.fill();
}

function drawBale(ctx, hazard) {
  const x = hazard.x;
  const y = GROUND_Y - hazard.height;
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(x + 46, y + 46, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b5852f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x + 46, y + 46, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 46, y + 46, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#8a6b1f';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + 46 + Math.cos(angle) * 24, y + 46 + Math.sin(angle) * 24);
    ctx.lineTo(x + 46 + Math.cos(angle) * 44, y + 46 + Math.sin(angle) * 44);
    ctx.stroke();
  }
}

function drawLine(ctx, hazard, time) {
  const x = hazard.x;
  const y = GROUND_Y - hazard.height;
  ctx.strokeStyle = '#6e4a1f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 96);
  ctx.lineTo(x + 4, y);
  ctx.moveTo(x + 116, y + 96);
  ctx.lineTo(x + 116, y);
  ctx.stroke();
  ctx.strokeStyle = '#3a2c14';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 8);
  ctx.lineTo(x + 116, y + 8);
  ctx.stroke();
  // The sheet, flapping gently: slide under it.
  const flap = Math.sin(time * 3 + hazard.seed) * 4;
  ctx.fillStyle = '#f7f3e6';
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 8);
  ctx.lineTo(x + 98, y + 8);
  ctx.lineTo(x + 98 + flap, y + 64);
  ctx.lineTo(x + 22 + flap, y + 64);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8873a';
  ctx.beginPath();
  ctx.arc(x + 60 + flap * 0.5, y + 38, 11, 0, Math.PI * 2);
  ctx.fill();
}

export function drawHazard(ctx, hazard, time) {
  if (hazard.kind === KIND_OVEN) drawOven(ctx, hazard, time);
  else if (hazard.kind === KIND_KNIFE) drawKnife(ctx, hazard, time);
  else if (hazard.kind === KIND_FENCE) drawFence(ctx, hazard);
  else if (hazard.kind === KIND_BALE) drawBale(ctx, hazard);
  else drawLine(ctx, hazard, time);
}
