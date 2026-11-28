// Turkey Run: Farmer Gus — the chase. He starts behind the turkey and closes in
// whenever it stumbles; corn streaks and dashes push him back. Touch him and dinner is served.
import { FARMER, GROUND_Y, TURKEY } from './config.js';

export function createFarmer() {
  return {
    x: TURKEY.x - FARMER.startGap - FARMER.width,
    y: GROUND_Y - FARMER.height,
    width: FARMER.width,
    height: FARMER.height,
    runCycle: 0,
    grinning: false,
  };
}

/** Gap in pixels between the farmer's front and the turkey's tail. */
export function farmerGap(farmer, turkey) {
  return turkey.x - (farmer.x + farmer.width);
}

export function updateFarmer(farmer, turkey, worldSpeed, dt, stumbling) {
  // Gus runs in place beside the turkey, like the turkey himself: the world
  // scrolls past both of them. Only the gap changes — Gus gains a little
  // every second, a lot while the turkey stumbles, and loses ground when
  // the turkey dashes.
  void worldSpeed;
  let closing = 5;
  if (stumbling) closing += 60;
  if (turkey.dashing > 0) closing -= 120;
  farmer.x += closing * dt;
  // Gus never falls too far behind: he keeps pace just off screen, so the
  // chase is always on and the player always sees him closing in.
  const gap = farmerGap(farmer, turkey);
  if (gap > 260) farmer.x = turkey.x - farmer.width - 260;
  farmer.runCycle += dt * 12;
  farmer.grinning = farmerGap(farmer, turkey) < 120;
}

/** Draw Gus: straw hat, red shirt, blue overalls, pitchfork, determined face. */
export function drawFarmer(ctx, farmer, time) {
  const x = farmer.x;
  const y = farmer.y;
  const w = farmer.width;
  const h = farmer.height;
  const legSwing = Math.sin(farmer.runCycle) * 12;
  const bob = Math.abs(Math.sin(farmer.runCycle)) * -3;

  ctx.save();
  ctx.translate(x + w / 2, y + h + bob);

  // Legs in overalls.
  ctx.strokeStyle = '#2f5d8a';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -34);
  ctx.lineTo(-8 + legSwing, 0);
  ctx.moveTo(8, -34);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();

  // Red shirt torso.
  ctx.fillStyle = '#b03a2e';
  ctx.beginPath();
  ctx.roundRect(-22, -78, 44, 48, 8);
  ctx.fill();
  // Overall straps.
  ctx.fillStyle = '#2f5d8a';
  ctx.fillRect(-14, -78, 7, 26);
  ctx.fillRect(7, -78, 7, 26);
  // Buttons.
  ctx.fillStyle = '#f7d774';
  ctx.beginPath();
  ctx.arc(-10, -50, 3, 0, Math.PI * 2);
  ctx.arc(11, -50, 3, 0, Math.PI * 2);
  ctx.fill();

  // Arms: one pumping, one holding the pitchfork.
  ctx.strokeStyle = '#b03a2e';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-20, -70);
  ctx.lineTo(-30, -52 + legSwing * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, -70);
  ctx.lineTo(34, -58);
  ctx.stroke();

  // Pitchfork.
  ctx.strokeStyle = '#8a6b3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(34, -58);
  ctx.lineTo(52, -118);
  ctx.stroke();
  ctx.strokeStyle = '#c8c8c8';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(52 + i * 6, -118);
    ctx.lineTo(52 + i * 6, -132);
    ctx.stroke();
  }

  // Head.
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath();
  ctx.arc(0, -92, 15, 0, Math.PI * 2);
  ctx.fill();
  // Moustache and grin (wider when close).
  ctx.fillStyle = '#6e4a1f';
  ctx.fillRect(-10, -88, 20, 4);
  ctx.fillStyle = '#3a1c0d';
  ctx.beginPath();
  ctx.ellipse(0, -82, farmer.grinning ? 7 : 4, 3, 0, 0, Math.PI);
  ctx.fill();
  // Eyes, fixed ahead on the turkey.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(6, -96, 2, 0, Math.PI * 2);
  ctx.arc(-4, -96, 2, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(0, -104, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -108, 14, 8, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#b03a2e';
  ctx.fillRect(-14, -108, 28, 4);

  // "!" when he is about to grab the turkey.
  if (farmer.grinning) {
    ctx.fillStyle = '#ffdf3d';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -140 - Math.sin(time * 8) * 4);
  }
  ctx.restore();
}
