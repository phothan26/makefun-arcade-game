// Staged screenshot states, driven by ?shot=<name>&seed=1.
// Each stage builds a world through the real simulation state and the real
// renderer, with a seeded generator, so the four screenshots are honest
// renders of this game's own code — never edited or composited images.

import { VIEW, SUB, GAME, BOOST } from './config.js';
import { createWorld, seedReef } from './world.js';
import { range } from './random.js';

// Fill the reef dressing and a few ambient bubbles so the scene feels alive.
function dress(world) {
  seedReef(world);
  for (let i = 0; i < 12; i++) {
    world.bubbles.push({
      x: range(world.rng, 200, 900),
      y: range(world.rng, 120, 430),
      r: range(world.rng, 1.5, 4),
      speed: range(world.rng, 26, 55),
      wobble: world.rng() * Math.PI * 2,
    });
  }
}

function pearlAt(world, x, y, golden = false) {
  world.pearls.push({
    x, y,
    r: golden ? 15 : 11,
    golden,
    bobPhase: world.rng() * Math.PI * 2,
    bobAmp: 6,
    value: golden ? GAME.goldenPearlPoints : GAME.pearlPoints,
  });
}

export function stageShot(name, seed = 1) {
  const world = createWorld(seed);
  world.time = 12.4; // a settled moment, so the reef and the lamp are mid-glow
  dress(world);
  const rng = world.rng;

  if (name === 'start') {
    world.state = 'title';
    world.sub.x = SUB.homeX + 40;
    world.sub.y = VIEW.height / 2 + 18;
    pearlAt(world, 620, 300);
    pearlAt(world, 700, 240, true);
    pearlAt(world, 780, 320);
    pearlAt(world, 980, 200);
    return world;
  }

  if (name === 'play') {
    world.state = 'playing';
    world.score = 1200;
    world.combo = 2;
    world.comboTimer = 3.1;
    world.bestCombo = 2;
    world.pearlsCollected = 9;
    world.wave = 2;
    world.waveTime = 18;
    world.boost = 72;
    world.sub.x = 470;
    world.sub.y = 228;
    world.sub.tilt = -0.08;
    pearlAt(world, 560, 210);
    pearlAt(world, 640, 260);
    pearlAt(world, 730, 180, true);
    pearlAt(world, 900, 300);
    pearlAt(world, 1010, 220);
    world.spires.push({ x: 860, width: 44, topHeight: 96, bottomHeight: 40, hue: '#c65a3c', wobble: 0.4 });
    world.spires.push({ x: 1120, width: 40, topHeight: 44, bottomHeight: 120, hue: '#e07a5f', wobble: 1.9 });
    world.urchins.push({ x: 990, y: 350, r: 19, bobPhase: 0.7, bobAmp: 12, bobSpeed: 1.1, pulse: 1.2 });
    world.eels.push({
      x: 1180, creviceY: VIEW.height, fromCeiling: false, state: 'hidden',
      timer: 0, headX: 1180, headY: VIEW.height - 26, targetY: 300,
      length: 150, phase: 0.9, flashed: false,
    });
    return world;
  }

  if (name === 'action') {
    world.state = 'playing';
    world.score = 3400;
    world.combo = 3;
    world.comboTimer = 3.6;
    world.bestCombo = 4;
    world.pearlsCollected = 24;
    world.wave = 3;
    world.waveTime = 31;
    world.boost = 34;
    world.dashTimer = 0.22;
    world.sub.x = 560;
    world.sub.y = 240;
    world.sub.vx = 420;
    world.sub.tilt = -0.05;
    // A narrow coral gap the sub is dashing through.
    world.spires.push({ x: 640, width: 46, topHeight: 168, bottomHeight: 150, hue: '#d95d7a', wobble: 0.2 });
    world.spires.push({ x: 1080, width: 42, topHeight: 60, bottomHeight: 190, hue: '#c65a3c', wobble: 2.6 });
    pearlAt(world, 700, 240);
    pearlAt(world, 770, 252);
    pearlAt(world, 960, 150, true);
    // An eel mid-lunge from the floor crevice, head reaching for the sub.
    world.eels.push({
      x: 760, creviceY: VIEW.height, fromCeiling: false, state: 'lunging',
      timer: 0.3, headX: 640, headY: 330, targetY: 300,
      length: 170, phase: 1.4, flashed: false,
    });
    world.urchins.push({ x: 900, y: 120, r: 18, bobPhase: 1.1, bobAmp: 14, bobSpeed: 1.3, pulse: 2.0 });
    world.urchins.push({ x: 980, y: 400, r: 20, bobPhase: 2.2, bobAmp: 10, bobSpeed: 0.9, pulse: 0.4 });
    return world;
  }

  if (name === 'end') {
    world.state = 'gameover';
    world.score = 4850;
    world.pearlsCollected = 37;
    world.wave = 4;
    world.bestCombo = 5;
    world.gameOverStats = { score: 4850, waves: 4, pearls: 37, bestCombo: 5 };
    world.sub.x = SUB.homeX;
    world.sub.y = VIEW.height / 2 + 40;
    pearlAt(world, 620, 300);
    pearlAt(world, 900, 200);
    return world;
  }

  return null;
}

export const SHOT_NAMES = ['start', 'play', 'action', 'end'];
