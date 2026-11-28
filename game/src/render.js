// Turkey Run: everything the player sees — the farm, the HUD, the title and end screens.
// All art is drawn in code; no image files, no network.
import { GOAL_METERS, GROUND_Y, PX_PER_METER, VIEW } from './config.js';
import { drawFarmer } from './farmer.js';
import { drawHazard } from './hazards.js';
import { drawTurkey } from './turkey.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';
export const SCREEN_PAUSED = 'paused';

export function titleButton() {
  return { id: 'start', x: VIEW.width / 2 - 170, y: 540, width: 340, height: 72 };
}

export function endButton() {
  return { id: 'again', x: VIEW.width / 2 - 170, y: 548, width: 340, height: 72 };
}

function roundPanel(ctx, x, y, width, height, radius, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawSky(ctx, world) {
  const stage = world.stage;
  const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  gradient.addColorStop(0, stage.skyTop);
  gradient.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  // Sun or moon.
  ctx.fillStyle = stage.sun;
  ctx.beginPath();
  ctx.arc(1080, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(1080, 110, 66, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + 120 - world.distancePx * 0.05) % (VIEW.width + 260) + VIEW.width + 260) % (VIEW.width + 260) - 130;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 8, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx, world) {
  const stage = world.stage;
  ctx.fillStyle = stage.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW.width; x += 40) {
    ctx.lineTo(x, GROUND_Y - 90 - Math.sin((x + world.distancePx * 0.15) * 0.004) * 46);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Barn on the far hill.
  const barnX = 240 - (world.distancePx * 0.15 % 1600);
  ctx.fillStyle = '#a33b2a';
  ctx.fillRect(barnX, GROUND_Y - 190, 150, 100);
  ctx.fillStyle = '#7e2a1e';
  ctx.beginPath();
  ctx.moveTo(barnX - 12, GROUND_Y - 190);
  ctx.lineTo(barnX + 75, GROUND_Y - 240);
  ctx.lineTo(barnX + 162, GROUND_Y - 190);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f7e3b0';
  ctx.fillRect(barnX + 58, GROUND_Y - 150, 34, 60);
  // Autumn trees.
  for (let i = 0; i < 5; i += 1) {
    const tx = ((i * 300 + 60 - world.distancePx * 0.3) % (VIEW.width + 200) + VIEW.width + 200) % (VIEW.width + 200) - 100;
    ctx.fillStyle = '#6e4a1f';
    ctx.fillRect(tx - 5, GROUND_Y - 130, 10, 44);
    ctx.fillStyle = ['#d97b29', '#c9541e', '#e8a13c'][i % 3];
    ctx.beginPath();
    ctx.arc(tx, GROUND_Y - 150, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = stage.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW.width; x += 40) {
    ctx.lineTo(x, GROUND_Y - 34 - Math.sin((x + world.distancePx * 0.3) * 0.006) * 18);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, world) {
  const stage = world.stage;
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 14);
  // Fence posts scrolling past.
  ctx.fillStyle = '#8a6b3a';
  const spacing = 130;
  const offset = -(world.distancePx % spacing);
  for (let x = offset; x < VIEW.width; x += spacing) {
    ctx.fillRect(x, GROUND_Y - 44, 8, 44);
  }
  ctx.fillRect(0, GROUND_Y - 34, VIEW.width, 6);
  // Pumpkins by the roadside.
  for (let i = 0; i < 3; i += 1) {
    const px = ((i * 520 + 300 - world.distancePx) % (VIEW.width + 400) + VIEW.width + 400) % (VIEW.width + 400) - 200;
    ctx.fillStyle = '#e8873a';
    ctx.beginPath();
    ctx.ellipse(px, GROUND_Y + 58, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6e4a1f';
    ctx.fillRect(px - 3, GROUND_Y + 34, 6, 10);
  }
  // Falling leaves.
  for (const leaf of world.leaves) {
    ctx.fillStyle = 'rgba(217,123,41,0.85)';
    ctx.beginPath();
    ctx.ellipse(leaf.x, leaf.y, leaf.s, leaf.s * 0.6, leaf.x * 0.01, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPickup(ctx, pickup) {
  const bob = Math.sin(pickup.bob) * 5;
  const x = pickup.x;
  const y = pickup.y + bob;
  if (pickup.kind === 'corn') {
    ctx.fillStyle = '#f7d774';
    ctx.beginPath();
    ctx.ellipse(x, y, 12, 18, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13c';
    for (let i = -1; i <= 1; i += 1) {
      ctx.fillRect(x - 8 + i * 6, y - 12, 2, 24);
    }
    ctx.fillStyle = '#7fae4e';
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 14);
    ctx.lineTo(x + 10, y + 14);
    ctx.lineTo(x, y + 26);
    ctx.closePath();
    ctx.fill();
  } else if (pickup.kind === 'pie') {
    ctx.fillStyle = '#e8873a';
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 10);
    ctx.lineTo(x + 16, y + 10);
    ctx.lineTo(x + 8, y - 12);
    ctx.lineTo(x - 8, y - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7e3b0';
    ctx.fillRect(x - 16, y + 8, 32, 5);
  } else {
    // Golden feather: worth a life.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.ellipse(x, y, 8, 18, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b5852f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 14);
    ctx.lineTo(x + 8, y - 16);
    ctx.stroke();
  }
}

function drawParticles(ctx, world) {
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life * 1.4);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawGoalGate(ctx, world) {
  // The forest gate appears in the last stretch: run through it to escape.
  const remaining = GOAL_METERS - world.meters;
  if (remaining > 30) return;
  const gateX = 300 + remaining * PX_PER_METER;
  if (gateX < -160 || gateX > VIEW.width + 40) return;
  ctx.fillStyle = '#4e7038';
  ctx.fillRect(gateX, GROUND_Y - 210, 16, 210);
  ctx.fillRect(gateX + 120, GROUND_Y - 210, 16, 210);
  ctx.fillStyle = '#7fae4e';
  ctx.fillRect(gateX, GROUND_Y - 210, 136, 20);
  ctx.fillStyle = '#f7e3b0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST', gateX + 68, GROUND_Y - 222);
}

function drawHearts(ctx, lives) {
  for (let i = 0; i < 3; i += 1) {
    const x = 1120 + i * 44;
    const y = 40;
    ctx.fillStyle = i < lives ? '#e63946' : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.bezierCurveTo(x - 14, y - 4, x - 6, y - 14, x, y - 5);
    ctx.bezierCurveTo(x + 6, y - 14, x + 14, y - 4, x, y + 10);
    ctx.fill();
  }
}

export function drawHUD(ctx, world) {
  // Score panel.
  roundPanel(ctx, 20, 16, 250, 64, 14, 'rgba(30,20,10,0.55)');
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 36, 38);
  ctx.font = 'bold 26px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(Math.floor(world.score)).padStart(6, '0'), 36, 66);
  // Distance bar: turkey vs farmer on the road to the forest.
  const progress = Math.min(1, world.meters / GOAL_METERS);
  roundPanel(ctx, 300, 16, 560, 64, 14, 'rgba(30,20,10,0.55)');
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.fillText('TO THE FOREST', 316, 38);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.max(0, Math.ceil(GOAL_METERS - world.meters))} m left`, 844, 38);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.roundRect(316, 48, 528, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7fae4e';
  ctx.beginPath();
  ctx.roundRect(316, 48, 528 * progress, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(316 + 528 * progress - 12, 66);
  ctx.lineTo(316 + 528 * progress + 12, 66);
  ctx.lineTo(316 + 528 * progress, 46);
  ctx.closePath();
  ctx.fill();
  // Stage + lives.
  roundPanel(ctx, 880, 16, 380, 64, 14, 'rgba(30,20,10,0.55)');
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.fillText(world.stage.name, 896, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px Trebuchet MS, sans-serif';
  ctx.fillText(`CORN ${world.corn}`, 896, 66);
  drawHearts(ctx, world.lives);
  // Dash meter.
  const dashReady = world.turkey.dashCooldown <= 0;
  ctx.fillStyle = dashReady ? '#ffd94d' : 'rgba(255,255,255,0.35)';
  ctx.font = 'bold 14px Trebuchet MS, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(dashReady ? 'DASH READY  [SHIFT]' : 'DASH…', 1244, 108);
  ctx.textAlign = 'left';
}

export function drawWorld(ctx, world) {
  drawSky(ctx, world);
  drawHills(ctx, world);
  drawGround(ctx, world);
  drawGoalGate(ctx, world);
  for (const pickup of world.pickups) drawPickup(ctx, pickup);
  for (const hazard of world.hazards) drawHazard(ctx, hazard, world.time);
  drawParticles(ctx, world);
  drawFarmer(ctx, world.farmer, world.time);
  drawTurkey(ctx, world.turkey, world.time);
}

function drawButton(ctx, button, label, sublabel) {
  roundPanel(ctx, button.x, button.y, button.width, button.height, 16, '#e63946', '#8c1d26');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, button.x + button.width / 2, button.y + (sublabel ? 34 : 46));
  if (sublabel) {
    ctx.font = '15px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(sublabel, button.x + button.width / 2, button.y + 56);
  }
  ctx.textAlign = 'left';
}

function drawControlsHint(ctx, y) {
  ctx.fillStyle = 'rgba(30,20,10,0.6)';
  ctx.beginPath();
  ctx.roundRect(300, y, 680, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('↑ / SPACE jump      ↓ slide      SHIFT dash      ← → steer      CLICK jump', 640, y + 24);
  ctx.fillText('Dodge the oven and the carving knife — don\'t let Farmer Gus catch you!', 640, y + 46);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, world) {
  drawWorld(ctx, world);
  ctx.fillStyle = 'rgba(40,20,5,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffdf7e';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillText('TURKEY RUN', VIEW.width / 2, 170);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic bold 30px Georgia, serif';
  ctx.fillText('Escape Thanksgiving Dinner!', VIEW.width / 2, 218);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('Giblet the turkey is on the menu. Outrun Farmer Gus, dodge the oven', VIEW.width / 2, 268);
  ctx.fillText('and the carving knife, and reach the forest 1,500 metres away.', VIEW.width / 2, 296);
  drawButton(ctx, titleButton(), '▶  START RUN', 'or press Enter');
  drawControlsHint(ctx, 636);
  if (world.best > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Trebuchet MS, sans-serif';
    ctx.fillText(`Best score: ${world.best}`, VIEW.width / 2, 520);
  }
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, world) {
  drawWorld(ctx, world);
  ctx.fillStyle = 'rgba(20,10,5,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const escaped = world.over === 'escaped';
  roundPanel(ctx, 290, 110, 700, 400, 22, 'rgba(255,248,230,0.96)', '#b5852f');
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#2e7d32' : '#b03a2e';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW.width / 2, 190);
  ctx.fillStyle = '#3a2c14';
  ctx.font = '21px Georgia, serif';
  ctx.fillText(world.overReason, VIEW.width / 2, 232);
  ctx.font = 'bold 24px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#7a4a21';
  ctx.fillText(`Score  ${Math.floor(world.score)}      Distance  ${Math.floor(world.meters)} m      Corn  ${world.corn}`, VIEW.width / 2, 300);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#5d4a2a';
  if (escaped) {
    ctx.fillText('The forest is safe, the table is set for someone else,', VIEW.width / 2, 348);
    ctx.fillText('and Giblet lives to gobble another day.', VIEW.width / 2, 376);
  } else {
    ctx.fillText('The oven was already warm. But every turkey deserves', VIEW.width / 2, 348);
    ctx.fillText('a second chance — run again!', VIEW.width / 2, 376);
  }
  if (world.best > 0) {
    ctx.font = 'bold 18px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#b03a2e';
    ctx.fillText(`Best score: ${world.best}`, VIEW.width / 2, 420);
  }
  drawButton(ctx, endButton(), '↻  RUN AGAIN', 'or press Enter');
  ctx.textAlign = 'left';
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,10,5,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.font = '20px Trebuchet MS, sans-serif';
  ctx.fillText('Press P to keep running', VIEW.width / 2, 372);
  ctx.textAlign = 'left';
}

export function drawSpottedWarning(ctx, world) {
  const gap = world.turkey.x - (world.farmer.x + world.farmer.width);
  if (gap > 130 || world.over) return;
  const pulse = 0.25 + Math.sin(world.time * 8) * 0.12;
  ctx.fillStyle = `rgba(230,57,70,${pulse})`;
  ctx.fillRect(0, 0, 14, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 8;
  ctx.fillText("HE'S RIGHT BEHIND YOU!", VIEW.width / 2, 140);
  ctx.shadowBlur = 0;
  ctx.textAlign = 'left';
}
