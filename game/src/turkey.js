// Turkey Run: Giblet the turkey — physics, running animation and drawing.
// The turkey auto-runs to the right; the player steers, jumps, slides and dashes.
import { GROUND_Y, TURKEY } from './config.js';

export function createTurkey() {
  return {
    x: TURKEY.x,
    y: GROUND_Y - TURKEY.height,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    grounded: true,
    sliding: 0,
    dashing: 0,
    dashCooldown: 0,
    stumble: 0,
    runCycle: 0,
    facing: 1,
  };
}

export function updateTurkey(turkey, input, dt, sounds) {
  if (turkey.stumble > 0) turkey.stumble -= dt;
  if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
  if (turkey.dashing > 0) turkey.dashing -= dt;
  if (turkey.sliding > 0) turkey.sliding -= dt;

  const stunned = turkey.stumble > 0;
  let move = 0;
  if (!stunned) {
    if (input.down('ArrowLeft', 'KeyA')) move -= 1;
    if (input.down('ArrowRight', 'KeyD')) move += 1;
  }
  const speed = TURKEY.runSpeed + (turkey.dashing > 0 ? TURKEY.dashBoost : 0);
  turkey.x += move * speed * dt;
  if (turkey.x < TURKEY.minX) turkey.x = TURKEY.minX;
  if (turkey.x > TURKEY.maxX) turkey.x = TURKEY.maxX;
  if (move !== 0) turkey.facing = move;

  if (!stunned && input.wasPressed('ArrowUp', 'KeyW', 'Space') && turkey.grounded) {
    turkey.vy = TURKEY.jumpVelocity;
    turkey.grounded = false;
    turkey.sliding = 0;
    sounds.jump();
  }
  if (!stunned && input.wasPressed('ShiftLeft', 'ShiftRight') && turkey.dashCooldown <= 0 && turkey.grounded) {
    turkey.dashing = TURKEY.dashSeconds;
    turkey.dashCooldown = TURKEY.dashCooldown;
    sounds.dash();
  }
  if (!stunned && input.wasPressed('ArrowDown', 'KeyS') && turkey.grounded && turkey.sliding <= 0) {
    turkey.sliding = TURKEY.slideSeconds;
    sounds.slide();
  }
  // A mouse click anywhere while running is a jump, for mouse-only players.
  if (!stunned && input.takeClicks().length > 0 && turkey.grounded) {
    turkey.vy = TURKEY.jumpVelocity;
    turkey.grounded = false;
    turkey.sliding = 0;
    sounds.jump();
  }

  turkey.vy += TURKEY.gravity * dt;
  turkey.y += turkey.vy * dt;
  if (turkey.y >= GROUND_Y - turkey.height) {
    turkey.y = GROUND_Y - turkey.height;
    turkey.vy = 0;
    turkey.grounded = true;
  }
  turkey.runCycle += dt * (turkey.grounded ? 11 : 4);
}

export function turkeyHitbox(turkey) {
  if (turkey.sliding > 0) {
    return { x: turkey.x - 8, y: turkey.y + 34, width: turkey.width + 16, height: turkey.height - 34 };
  }
  return { x: turkey.x, y: turkey.y, width: turkey.width, height: turkey.height };
}

/** Draw Giblet: fanned tail, brown body, red wattle, orange beak, scrambling legs. */
export function drawTurkey(ctx, turkey, time) {
  const x = turkey.x;
  const y = turkey.y;
  const w = turkey.width;
  const h = turkey.height;
  const sliding = turkey.sliding > 0;
  const legSwing = Math.sin(turkey.runCycle) * (turkey.grounded ? 10 : 4);
  const bob = turkey.grounded ? Math.abs(Math.sin(turkey.runCycle)) * -3 : 0;
  const blink = turkey.stumble > 0 && Math.floor(time * 12) % 2 === 0;

  ctx.save();
  ctx.translate(x + w / 2, y + h + bob);
  if (blink) ctx.globalAlpha = 0.35;
  if (sliding) ctx.scale(1.25, 0.55);
  ctx.translate(0, -h);

  // Tail feathers, fanned behind.
  const tailColors = ['#b3541e', '#d97b29', '#e8a13c', '#8c3b12', '#d97b29'];
  for (let i = 0; i < 5; i += 1) {
    const angle = -0.9 + i * 0.45;
    ctx.save();
    ctx.translate(-w * 0.28, h * 0.42);
    ctx.rotate(angle);
    ctx.fillStyle = tailColors[i];
    ctx.beginPath();
    ctx.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7e3b0';
    ctx.beginPath();
    ctx.ellipse(0, -44, 4, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs, scrambling.
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, h - 6);
  ctx.lineTo(-4 + legSwing, h + 2);
  ctx.moveTo(8, h - 6);
  ctx.lineTo(8 - legSwing, h + 2);
  ctx.stroke();

  // Body.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(6, h * 0.52, 26, 30, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#96602e';
  ctx.beginPath();
  ctx.ellipse(10, h * 0.56, 18, 21, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Wing, flapping a little when airborne.
  const flap = turkey.grounded ? 0.15 : -0.5;
  ctx.save();
  ctx.translate(2, h * 0.45);
  ctx.rotate(flap);
  ctx.fillStyle = '#5d3717';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 9, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck and head.
  ctx.fillStyle = '#8c5a2b';
  ctx.fillRect(20, 2, 12, 22);
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath();
  ctx.arc(28, 6, 11, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#f59e1b';
  ctx.beginPath();
  ctx.moveTo(36, 4);
  ctx.lineTo(50, 8);
  ctx.lineTo(36, 12);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.ellipse(38, 14, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Eye: wide with panic when the farmer is close.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(30, 2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(31, 2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
