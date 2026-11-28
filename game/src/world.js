// Turkey Run: the world — spawning, collisions, scoring, stages and the chase.
// One step moves everything forward by dt; the screens in render.js draw the state.
import {
  FARMER,
  GOAL_METERS,
  GROUND_Y,
  LIVES_START,
  PX_PER_METER,
  SCORE_CORN,
  SCORE_FEATHER,
  SCORE_METER,
  SCORE_PIE,
  TURKEY,
  VIEW,
  stageFor,
} from './config.js';
import { mulberry32, pick, range } from './random.js';
import { createTurkey, turkeyHitbox, updateTurkey } from './turkey.js';
import { createFarmer, farmerGap, updateFarmer } from './farmer.js';
import { hazardHitbox, makeHazard, updateHazard } from './hazards.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;

export function createWorld(seed = 1) {
  const world = {
    seed,
    rng: mulberry32(seed),
    turkey: createTurkey(),
    farmer: createFarmer(),
    hazards: [],
    pickups: [],
    particles: [],
    distancePx: 0,
    meters: 0,
    score: 0,
    lives: LIVES_START,
    corn: 0,
    stage: stageFor(0),
    speed: stageFor(0).speed,
    time: 0,
    over: null,
    overReason: '',
    invulnerable: 0,
    spawnIn: 700,
    best: 0,
    events: EVENT_NONE,
    leaves: [],
  };
  for (let i = 0; i < 26; i += 1) {
    world.leaves.push({ x: world.rng() * VIEW.width, y: world.rng() * VIEW.height, s: range(world.rng, 3, 7), v: range(world.rng, 12, 34) });
  }
  return world;
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  fresh.best = world.best;
  Object.assign(world, fresh);
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function spawnPickup(world, x, y, kind) {
  world.pickups.push({ kind, x, y, taken: false, bob: world.rng() * Math.PI * 2 });
}

function spawnPattern(world) {
  const stage = world.stage;
  const kind = pick(world.rng, stage.hazards);
  const x = VIEW.width + 120;
  world.hazards.push(makeHazard(kind, x, Math.floor(world.rng() * 100000)));
  // Corn arcs reward the jump over a low hazard; a pie hides past the oven.
  if (kind === 'fence' || kind === 'bale') {
    spawnPickup(world, x + 10, GROUND_Y - 190, 'corn');
    spawnPickup(world, x + 60, GROUND_Y - 220, 'corn');
    spawnPickup(world, x + 110, GROUND_Y - 190, 'corn');
  } else if (kind === 'oven') {
    spawnPickup(world, x + 30, GROUND_Y - 240, 'pie');
  } else if (kind === 'line') {
    spawnPickup(world, x + 40, GROUND_Y - 40, 'corn');
  }
  if (world.rng() < 0.12) {
    spawnPickup(world, x + 260, GROUND_Y - 130, pick(world.rng, stage.pickups));
  }
  world.spawnIn = range(world.rng, stage.gapMin, stage.gapMax);
}

function burstFeathers(world, x, y) {
  for (let i = 0; i < 14; i += 1) {
    world.particles.push({
      x, y,
      vx: range(world.rng, -160, 160),
      vy: range(world.rng, -260, -40),
      life: range(world.rng, 0.4, 0.9),
      size: range(world.rng, 4, 9),
      color: pick(world.rng, ['#b3541e', '#d97b29', '#e8a13c', '#f7e3b0']),
    });
  }
}

function dustPuff(world) {
  world.particles.push({
    x: world.turkey.x + 8, y: GROUND_Y - 2,
    vx: range(world.rng, -40, 10), vy: range(world.rng, -40, -10),
    life: 0.4, size: range(world.rng, 4, 8), color: 'rgba(190,160,110,0.6)',
  });
}

export function stepWorld(world, input, sounds, dt) {
  world.events = EVENT_NONE;
  if (world.over) return world.events;
  world.time += dt;

  const stage = stageFor(world.meters);
  if (stage !== world.stage) {
    world.stage = stage;
    world.speed = stage.speed;
  }
  world.speed = stage.speed + Math.min(60, world.meters * 0.02);

  updateTurkey(world.turkey, input, dt, sounds);
  updateFarmer(world.farmer, world.turkey, world.speed, dt, world.turkey.stumble > 0);
  if (world.invulnerable > 0) world.invulnerable -= dt;

  world.distancePx += world.speed * dt;
  world.meters = world.distancePx / PX_PER_METER;
  world.score += (world.speed * dt / PX_PER_METER) * SCORE_METER;

  const scroll = world.speed * dt;
  // Spawn ahead as the world scrolls.
  world.spawnIn -= scroll;
  if (world.spawnIn <= 0) spawnPattern(world);

  for (const hazard of world.hazards) {
    hazard.x -= scroll;
    updateHazard(hazard, dt);
  }
  world.hazards = world.hazards.filter((h) => h.x > -220 && h.state !== 'gone');
  for (const pickup of world.pickups) {
    pickup.x -= scroll;
    pickup.bob += dt * 4;
  }
  world.pickups = world.pickups.filter((p) => p.x > -60 && !p.taken);
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 500 * dt;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const leaf of world.leaves) {
    leaf.x -= (world.speed * 0.12 + leaf.v) * dt * 0.4;
    leaf.y += leaf.v * dt * 0.5;
    if (leaf.x < -10) { leaf.x = VIEW.width + 10; leaf.y = world.rng() * 200; }
    if (leaf.y > VIEW.height) leaf.y = -10;
  }

  // Dust while running on the ground.
  if (world.turkey.grounded && world.rng() < 0.35) dustPuff(world);

  // Collisions with hazards.
  const box = turkeyHitbox(world.turkey);
  for (const hazard of world.hazards) {
    if (hazard.hit || hazard.passed) continue;
    const hitbox = hazardHitbox(hazard);
    if (hitbox && overlaps(box, hitbox)) {
      if (world.invulnerable > 0) continue;
      hazard.hit = true;
      world.lives -= 1;
      world.turkey.stumble = 1.0;
      world.invulnerable = 1.2;
      world.farmer.x += 40;
      burstFeathers(world, world.turkey.x + 30, world.turkey.y + 30);
      sounds.hit();
      world.events |= EVENT_HIT;
      if (world.lives <= 0) {
        endRun(world, 'caught', 'The farmer caught up — Thanksgiving dinner is served.');
        return world.events;
      }
    }
    if (!hazard.passed && hazard.x + hazard.width < world.turkey.x) {
      hazard.passed = true;
      world.score += 10;
    }
  }

  // Pickups.
  for (const pickup of world.pickups) {
    if (pickup.taken) continue;
    const pickupBox = { x: pickup.x - 16, y: pickup.y - 16, width: 32, height: 32 };
    if (overlaps(box, pickupBox)) {
      pickup.taken = true;
      world.corn += pickup.kind === 'corn' ? 1 : 0;
      if (pickup.kind === 'corn') { world.score += SCORE_CORN; sounds.pickup(); }
      if (pickup.kind === 'pie') { world.score += SCORE_PIE; sounds.pickup(); }
      if (pickup.kind === 'feather') {
        world.score += SCORE_FEATHER;
        if (world.lives < LIVES_START) world.lives += 1;
        sounds.feather();
      }
      world.farmer.x -= 4;
      world.events |= EVENT_PICKUP;
    }
  }

  // The farmer catches the turkey.
  if (farmerGap(world.farmer, world.turkey) <= FARMER.catchGap) {
    endRun(world, 'caught', 'Farmer Gus grabbed Giblet by the tail feathers!');
    return world.events;
  }

  // Escape: reach the forest gate at the end of the run.
  if (world.meters >= GOAL_METERS) {
    endRun(world, 'escaped', 'Giblet slipped through the forest gate — free at last!');
    return world.events;
  }
  return world.events;
}

function endRun(world, kind, reason) {
  world.over = kind;
  world.overReason = reason;
  if (kind === 'caught') {
    // The farmer is on the turkey in the end frame.
    world.farmer.x = world.turkey.x - world.farmer.width - 6;
    world.farmer.grinning = true;
  }
  world.score = Math.floor(world.score);
  if (world.score > world.best) world.best = world.score;
  world.events |= EVENT_OVER;
}