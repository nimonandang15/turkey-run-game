// Turkey Run: the game loop and the screens. Title -> run -> caught or escaped,
// with a pause and a mute, playable with keyboard or mouse, and a ?shot= mode
// that stages one frozen frame for the screenshots.
import { VIEW } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import {
  SCREEN_CAUGHT,
  SCREEN_ESCAPED,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  drawEnd,
  drawHUD,
  drawPaused,
  drawSpottedWarning,
  drawTitle,
  drawWorld,
  endButton,
  titleButton,
} from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const sounds = new SoundBank();
const input = new Input(canvas);

const query = new URLSearchParams(window.location.search);
const shotName = query.get('shot');
const seed = Number(query.get('seed') ?? '1') || 1;

const world = createWorld(seed);
let screen = SCREEN_TITLE;
let paused = false;
let best = 0;
let overSoundPlayed = false;

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}

function startRun() {
  resetWorld(world);
  world.best = best;
  screen = SCREEN_PLAY;
  paused = false;
  overSoundPlayed = false;
  sounds.ensure();
  sounds.gobble();
  status.textContent = 'Running! Jump the fences and ovens, slide under the washing line, dodge the carving knife.';
}

function draw() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
  } else if (screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) {
    drawEnd(ctx, world);
  } else {
    drawWorld(ctx, world);
    drawHUD(ctx, world);
    drawSpottedWarning(ctx, world);
    if (paused) drawPaused(ctx);
  }
}

function handleMenuClicks() {
  const clicks = input.takeClicks();
  if (clicks.length === 0) return;
  for (const click of clicks) {
    if (screen === SCREEN_TITLE && inside(click, titleButton())) {
      startRun();
      return;
    }
    if ((screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) && inside(click, endButton())) {
      startRun();
      return;
    }
  }
}

function handleKeys() {
  if (input.wasPressed('Enter', 'Space')) {
    if (screen === SCREEN_TITLE) startRun();
    else if (screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) startRun();
  }
  if (input.wasPressed('KeyM')) {
    sounds.ensure();
    const muted = sounds.toggleMute();
    status.textContent = muted ? 'Sound off.' : 'Sound on.';
  }
  if (input.wasPressed('KeyP') && screen === SCREEN_PLAY) {
    paused = !paused;
    status.textContent = paused ? 'Paused.' : 'Running!';
  }
  if (input.wasPressed('Escape') && screen === SCREEN_PLAY) {
    paused = true;
  }
}

// Screenshot mode: stage one frozen frame and keep drawing it.
if (shotName) {
  const staged = stageShot(shotName, world);
  world.best = staged.best > 0 ? Math.floor(staged.best) : 0;
  best = world.best;
  screen = staged.screen;
  if (screen === SCREEN_TITLE) world.best = 0;
  const drawShot = () => {
    draw();
    requestAnimationFrame(drawShot);
  };
  drawShot();
} else {
  let last = performance.now();
  let accumulator = 0;
  const STEP = 1 / 60;
  const loop = (now) => {
    requestAnimationFrame(loop);
    let frame = (now - last) / 1000;
    last = now;
    if (frame > 0.25) frame = 0.25;
    sounds.ensure();
    handleKeys();
    if (screen === SCREEN_TITLE || screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) {
      handleMenuClicks();
      // The farmyard idles behind the menus: leaves drift, smoke rises.
      world.time += frame;
      for (const leaf of world.leaves) {
        leaf.x -= 8 * frame;
        leaf.y += 12 * frame;
        if (leaf.y > VIEW.height) leaf.y = -10;
        if (leaf.x < -10) leaf.x = VIEW.width + 10;
      }
    } else if (!paused) {
      accumulator += frame;
      while (accumulator >= STEP) {
        stepWorld(world, input, sounds, STEP);
        accumulator -= STEP;
        if (world.over) {
          best = Math.max(best, Math.floor(world.score));
          screen = world.over === 'escaped' ? SCREEN_ESCAPED : SCREEN_CAUGHT;
          if (!overSoundPlayed) {
            overSoundPlayed = true;
            if (world.over === 'escaped') sounds.escaped();
            else sounds.caught();
            status.textContent = world.overReason;
          }
          break;
        }
      }
    }
    draw();
    input.endFrame();
  };
  requestAnimationFrame(loop);
}
