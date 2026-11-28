// Turkey Run: tuning constants and stage definitions.
// One job: every number the game balances on, in one place.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const GOAL_METERS = 1500;
export const PX_PER_METER = 50;
export const STEP = 1 / 60;

export const TURKEY = {
  x: 300,
  minX: 170,
  maxX: 560,
  width: 62,
  height: 74,
  runSpeed: 300,
  jumpVelocity: -1200,
  gravity: 2700,
  slideSeconds: 0.9,
  dashSeconds: 0.22,
  dashCooldown: 1.6,
  dashBoost: 340,
};

export const FARMER = {
  width: 80,
  height: 112,
  startGap: 210,
  catchGap: 30,
  strollSpeed: 250,
};

export const LIVES_START = 3;
export const SCORE_CORN = 50;
export const SCORE_PIE = 150;
export const SCORE_FEATHER = 200;
export const SCORE_METER = 2;

// Farmyard (morning) -> Barnyard (golden dusk) -> Kitchen Yard (blue night).
// Each stage is faster, denser and adds a new danger.
export const STAGES = [
  {
    name: 'FARMYARD',
    fromMeters: 0,
    speed: 330,
    gapMin: 430,
    gapMax: 720,
    skyTop: '#ffd98a',
    skyBottom: '#fff3cf',
    hillFar: '#e8b96a',
    hillNear: '#c98f3d',
    ground: '#a9712f',
    grass: '#7fae4e',
    sun: '#fff2b0',
    hazards: ['fence', 'bale', 'line'],
    pickups: ['corn', 'corn', 'corn', 'pie'],
  },
  {
    name: 'BARNYARD',
    fromMeters: 500,
    speed: 390,
    gapMin: 380,
    gapMax: 640,
    skyTop: '#f7a55c',
    skyBottom: '#ffe3a1',
    hillFar: '#d98a4e',
    hillNear: '#a8642f',
    ground: '#8a5a28',
    grass: '#6f9a3e',
    sun: '#ffdf7e',
    hazards: ['fence', 'bale', 'line', 'oven'],
    pickups: ['corn', 'corn', 'pie', 'corn'],
  },
  {
    name: 'KITCHEN YARD',
    fromMeters: 1000,
    speed: 450,
    gapMin: 340,
    gapMax: 580,
    skyTop: '#3d4a7a',
    skyBottom: '#e08a5a',
    hillFar: '#5a4a6e',
    hillNear: '#46385a',
    ground: '#5d4632',
    grass: '#4e7038',
    sun: '#f5ead0',
    hazards: ['fence', 'bale', 'line', 'oven', 'knife'],
    pickups: ['corn', 'pie', 'corn', 'feather'],
  },
];

export function stageFor(meters) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (meters >= candidate.fromMeters) stage = candidate;
  }
  return stage;
}
