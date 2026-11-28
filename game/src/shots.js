// Turkey Run: screenshot scenes behind ?shot=title|play|chase|end.
// Each scene plays the real rules forward from a fresh world for a fixed time,
// steered by a simple autopilot (jump the low hazards, slide under the washing
// line, sidestep a dropping knife, chase the corn), so the frame is what a real
// game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, resetWorld, stepWorld } from './world.js';
import { SCREEN_CAUGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 75;
const CHASE_SECONDS = 150;
const END_LIMIT_SECONDS = 240;

/** A stand-in for Input that the autopilot drives one step at a time. */
function makePilotInput() {
  const held = new Set();
  const pressed = new Set();
  return {
    hold(code) {
      held.add(code);
    },
    press(code) {
      pressed.add(code);
      held.add(code);
    },
    clear() {
      held.clear();
      pressed.clear();
    },
    down(...codes) {
      return codes.some((code) => held.has(code));
    },
    wasPressed(...codes) {
      return codes.some((code) => pressed.has(code));
    },
    takeClicks() {
      return [];
    },
  };
}

const SILENT = {
  jump() {}, slide() {}, dash() {}, pickup() {}, feather() {}, hit() {},
  gobble() {}, spotted() {}, escaped() {}, caught() {}, click() {}, ensure() {},
};

/**
 * Look at the nearest danger ahead and decide the turkey's next move.
 * A small horizon makes a hurried pilot that takes hits; a wide one keeps
 * all its lives.
 */
function autopilot(world, horizon, input) {
  const turkey = world.turkey;
  let threat = null;
  for (const hazard of world.hazards) {
    if (hazard.x < turkey.x - 40 || hazard.x > turkey.x + 340) continue;
    if (threat === null || hazard.x < threat.x) threat = hazard;
  }
  // A dropping knife: step out of its landing zone.
  if (threat && threat.kind === 'knife' && threat.state !== 'down') {
    const centre = threat.x + threat.width / 2;
    if (Math.abs(turkey.x + 31 - centre) < 90) {
      input.hold(turkey.x + 31 < centre ? 'ArrowLeft' : 'ArrowRight');
      return;
    }
  }
  if (threat && turkey.grounded) {
    const gap = threat.x - (turkey.x + turkey.width);
    // Jump late, not early: the turkey must still be airborne while the
    // hazard passes under it. A downed knife is jumped over like a fence.
    // The horizon is the pilot's reaction distance: a small one is a hurried pilot.
    if (threat.kind === 'line' && gap < 140 && gap > -20) {
      input.press('ArrowDown');
      return;
    }
    if (threat.kind !== 'line' && gap < horizon && gap > -20) {
      input.press('ArrowUp');
      return;
    }
  }
  // No threat: drift toward the nearest corn, but only a short way, and
  // otherwise hold near the middle of the screen.
  let corn = null;
  for (const pickup of world.pickups) {
    if (pickup.kind === 'corn' && pickup.x > turkey.x && pickup.x < turkey.x + 180 && (corn === null || pickup.x < corn.x)) corn = pickup;
  }
  if (corn) {
    if (corn.x > turkey.x + 60) input.hold('ArrowRight');
    else if (corn.x < turkey.x + 10) input.hold('ArrowLeft');
  } else if (turkey.x > 340) {
    input.hold('ArrowLeft');
  } else if (turkey.x < 280) {
    input.hold('ArrowRight');
  }
}

function runForward(world, seconds, horizon) {
  const input = makePilotInput();
  for (let index = 0; index < seconds / STEP; index += 1) {
    input.clear();
    autopilot(world, horizon, input);
    if (stepWorld(world, input, SILENT, STEP) & EVENT_OVER) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * 'title' is the opening farmyard, 'play' a mid-run, 'chase' the farmer
 * closing in after a stumble, and 'end' the caught screen after a hurried run.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    let over = runForward(world, PLAY_SECONDS, 110);
    if (over) {
      resetWorld(world);
      over = runForward(world, 40, 110);
      if (over) {
        resetWorld(world);
        runForward(world, 22, 110);
      }
    }
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'chase') {
    let over = runForward(world, CHASE_SECONDS, 110);
    if (over) {
      resetWorld(world);
      over = runForward(world, 100, 110);
      if (over) {
        resetWorld(world);
        runForward(world, 60, 110);
      }
    }
    // One stumble brings Gus right up behind the turkey.
    world.turkey.stumble = 0.9;
    world.farmer.x += 120;
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'end') {
    let over = runForward(world, END_LIMIT_SECONDS, 45);
    if (world.over === 'escaped') {
      // A hurried pilot should never escape; retry clumsier if it did.
      resetWorld(world);
      over = runForward(world, END_LIMIT_SECONDS, 25);
    }
    if (!over) {
      // Let the farmer close in on a tired turkey.
      world.farmer.x = world.turkey.x - 60;
      stepWorld(world, makePilotInput(), SILENT, STEP);
    }
    return { screen: world.over === 'escaped' ? SCREEN_PLAY : SCREEN_CAUGHT, best: world.score };
  }
  runForward(world, 5, 110);
  if (world.over) {
    resetWorld(world);
    runForward(world, 3, 110);
  }
  world.lives = 3;
  world.turkey.stumble = 0;
  return { screen: SCREEN_TITLE, best: 0 };
}
