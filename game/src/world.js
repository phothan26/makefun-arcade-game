// The reef simulation: the sub, the pearls it collects, the coral spires,
// urchin mines and moray eels it must avoid, and the waves that carry them.
// Pure state plus one step() — the renderer only reads this, never mutates it.

import { VIEW, SUB, BOOST, GAME, SPAWN, PALETTE } from './config.js';
import { makeRng, range, pick } from './random.js';

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    time: 0,
    scrollX: 0,
    scrollSpeed: GAME.scrollBase,
    state: 'title', // title | playing | waveclear | paused | gameover
    score: 0,
    combo: 0,
    bestCombo: 0,
    comboTimer: 0,
    pearlsCollected: 0,
    goldenCollected: 0,
    hull: GAME.hullLights,
    wave: 1,
    waveTime: 0,
    waveClearTimer: 0,
    boost: BOOST.max,
    dashTimer: 0,
    invulnerableTimer: 0,
    muted: false,
    sub: {
      x: SUB.homeX,
      y: VIEW.height / 2,
      vx: 0,
      vy: 0,
      tilt: 0,
      bobPhase: rng() * Math.PI * 2,
      lampFlicker: 0,
    },
    pearls: [],
    spires: [],
    urchins: [],
    eels: [],
    bubbles: [],
    motes: [],
    coralFar: [],
    coralMid: [],
    coralNear: [],
    spawnTimers: {
      pearl: 0.4,
      spire: 1.6,
      urchin: 2.2,
      eel: 6.0,
    },
    events: [], // one-frame sound / banner cues the loop drains: 'pickup' | 'golden' | 'damage' | 'dash' | 'waveclear' | 'gameover'
    gameOverStats: null,
  };
}

// ---- reef dressing: seeded coral silhouettes that scroll at three depths ----

function coralBranch(rng, x, baseY, height, color, lean) {
  const points = [];
  const segments = 4 + Math.floor(rng() * 3);
  let cx = x;
  let cy = baseY;
  points.push([cx, cy]);
  for (let i = 1; i <= segments; i++) {
    cx += lean * range(rng, 6, 18) + range(rng, -4, 10);
    cy = baseY - (height * i) / segments + range(rng, -6, 6);
    points.push([cx, cy]);
  }
  return { points, color, width: range(rng, 5, 11) };
}

export function seedReef(world) {
  const { rng } = world;
  const farColors = [PALETTE.farCoral, '#33254f', '#463366'];
  const midColors = [PALETTE.midCoral, '#8a4468', '#6e3a5e'];
  const nearColors = [PALETTE.nearCoral, PALETTE.coralPink, PALETTE.coralRose, PALETTE.coralViolet];
  for (let i = 0; i < 26; i++) {
    world.coralFar.push(coralBranch(rng, i * 60 + range(rng, 0, 40), VIEW.height, range(rng, 90, 210), pick(rng, farColors), 1));
  }
  for (let i = 0; i < 20; i++) {
    world.coralMid.push(coralBranch(rng, i * 78 + range(rng, 0, 50), VIEW.height + 8, range(rng, 60, 150), pick(rng, midColors), 1));
  }
  for (let i = 0; i < 14; i++) {
    world.coralNear.push(coralBranch(rng, i * 110 + range(rng, 0, 60), VIEW.height + 14, range(rng, 40, 110), pick(rng, nearColors), 1));
  }
  for (let i = 0; i < 70; i++) {
    world.motes.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      r: range(rng, 0.8, 2.4),
      drift: range(rng, 4, 14),
      phase: rng() * Math.PI * 2,
    });
  }
}

function scrollCoral(world, dt) {
  const layers = [
    [world.coralFar, 0.25],
    [world.coralMid, 0.5],
    [world.coralNear, 0.85],
  ];
  for (const [layer, factor] of layers) {
    for (const branch of layer) {
      for (const p of branch.points) p[0] -= world.scrollSpeed * factor * dt;
      const tip = branch.points[branch.points.length - 1];
      if (tip[0] < -40) {
        const shift = VIEW.width + 120;
        for (const p of branch.points) p[0] += shift;
      }
    }
  }
  for (const mote of world.motes) {
    mote.x -= (world.scrollSpeed * 0.3 + mote.drift) * dt;
    mote.y += Math.sin(world.time * 0.7 + mote.phase) * 6 * dt;
    if (mote.x < -6) {
      mote.x = VIEW.width + 6;
      mote.y = world.rng() * VIEW.height;
    }
  }
}

// ---- spawning ----

function spawnPearl(world) {
  const golden = world.rng() < GAME.goldenPearlChance;
  world.pearls.push({
    x: VIEW.width + 30,
    y: range(world.rng, 60, VIEW.height - 60),
    r: golden ? 15 : 11,
    golden,
    bobPhase: world.rng() * Math.PI * 2,
    bobAmp: range(world.rng, 4, 9),
    value: golden ? GAME.goldenPearlPoints : GAME.pearlPoints,
  });
}

function spawnSpirePair(world) {
  // A pair of coral spires from floor and ceiling, always leaving a passable gap.
  const gap = Math.max(150 - world.wave * 6, 108);
  const gapCenter = range(world.rng, 120 + gap / 2, VIEW.height - 120 - gap / 2);
  const fromTop = world.rng() < 0.5;
  const x = VIEW.width + 40;
  const topHeight = fromTop ? gapCenter - gap / 2 : range(world.rng, 30, 90);
  const bottomHeight = fromTop ? range(world.rng, 30, 90) : VIEW.height - (gapCenter + gap / 2);
  world.spires.push({
    x,
    width: range(world.rng, 34, 52),
    topHeight: Math.max(topHeight, 24),
    bottomHeight: Math.max(bottomHeight, 24),
    hue: pick(world.rng, [PALETTE.nearCoral, PALETTE.coralPink, PALETTE.coralRose]),
    wobble: world.rng() * Math.PI * 2,
  });
}

function spawnUrchin(world) {
  world.urchins.push({
    x: VIEW.width + 30,
    y: range(world.rng, 70, VIEW.height - 70),
    r: range(world.rng, 16, 22),
    bobPhase: world.rng() * Math.PI * 2,
    bobAmp: range(world.rng, 8, 18),
    bobSpeed: range(world.rng, 0.8, 1.6),
    pulse: world.rng() * Math.PI * 2,
  });
}

function spawnEel(world) {
  // A moray waits in a dark crevice on the floor or the ceiling.
  const fromCeiling = world.rng() < 0.5;
  world.eels.push({
    x: VIEW.width + 60,
    creviceY: fromCeiling ? 0 : VIEW.height,
    fromCeiling,
    state: 'hidden', // hidden | telegraph | lunging | retreating
    timer: 0,
    headX: VIEW.width + 60,
    headY: fromCeiling ? 26 : VIEW.height - 26,
    targetY: VIEW.height / 2,
    length: range(world.rng, 130, 180),
    phase: world.rng() * Math.PI * 2,
    flashed: false,
  });
}

// ---- game flow ----

export function startDive(world) {
  world.state = 'playing';
  world.score = 0;
  world.combo = 0;
  world.bestCombo = 0;
  world.comboTimer = 0;
  world.pearlsCollected = 0;
  world.goldenCollected = 0;
  world.hull = GAME.hullLights;
  world.wave = 1;
  world.waveTime = 0;
  world.boost = BOOST.max;
  world.dashTimer = 0;
  world.invulnerableTimer = 0;
  world.pearls = [];
  world.spires = [];
  world.urchins = [];
  world.eels = [];
  world.bubbles = [];
  world.gameOverStats = null;
  world.scrollSpeed = GAME.scrollBase;
  world.spawnTimers = { pearl: 0.4, spire: 1.8, urchin: 2.4, eel: 7.0 };
  world.sub.x = SUB.homeX;
  world.sub.y = VIEW.height / 2;
  world.sub.vx = 0;
  world.sub.vy = 0;
}

function endDive(world) {
  world.state = 'gameover';
  world.gameOverStats = {
    score: world.score,
    waves: world.wave,
    pearls: world.pearlsCollected,
    bestCombo: world.bestCombo,
  };
  world.events.push('gameover');
}

function nextWave(world) {
  world.wave += 1;
  world.waveTime = 0;
  world.scrollSpeed = GAME.scrollBase + (world.wave - 1) * GAME.scrollPerWave;
  world.score += GAME.waveBonus;
  world.state = 'waveclear';
  world.waveClearTimer = GAME.waveClearPause;
  world.events.push('waveclear');
}

// ---- collisions ----

function circleHit(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy < (ar + br) * (ar + br);
}

function damageSub(world) {
  if (world.invulnerableTimer > 0 || world.state !== 'playing') return;
  world.hull -= 1;
  world.invulnerableTimer = GAME.invulnerableSeconds;
  world.combo = 0;
  world.comboTimer = 0;
  world.events.push('damage');
  if (world.hull <= 0) endDive(world);
}

// ---- one simulation step ----

export function step(world, input, dt) {
  world.time += dt;
  const sub = world.sub;
  sub.bobPhase += dt * 1.6;
  sub.lampFlicker = Math.sin(world.time * 7.3) * 0.5 + Math.sin(world.time * 13.1) * 0.5;

  // Ambient bubbles rise from the sub and the reef.
  if (world.rng() < dt * 6) {
    world.bubbles.push({
      x: sub.x - 18 + range(world.rng, -6, 6),
      y: sub.y - 8,
      r: range(world.rng, 1.5, 4),
      speed: range(world.rng, 26, 55),
      wobble: world.rng() * Math.PI * 2,
    });
  }
  for (const b of world.bubbles) {
    b.y -= b.speed * dt;
    b.x += Math.sin(world.time * 3 + b.wobble) * 8 * dt;
  }
  world.bubbles = world.bubbles.filter((b) => b.y > -8 && world.bubbles.length < 90);

  scrollCoral(world, dt);

  if (world.state === 'title' || world.state === 'gameover') {
    // The reef drifts gently behind the menus; the sub bobs in place.
    sub.y = VIEW.height / 2 + Math.sin(sub.bobPhase) * 10;
    return;
  }
  if (world.state === 'paused') return;

  if (world.state === 'waveclear') {
    world.waveClearTimer -= dt;
    if (world.waveClearTimer <= 0) world.state = 'playing';
    // Keep the reef moving during the banner.
    moveEntities(world, dt);
    return;
  }

  // --- playing ---
  world.waveTime += dt;
  if (world.waveTime >= GAME.waveSeconds) {
    nextWave(world);
    return;
  }
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.invulnerableTimer > 0) world.invulnerableTimer -= dt;
  if (world.dashTimer > 0) world.dashTimer -= dt;
  else world.boost = Math.min(BOOST.max, world.boost + BOOST.refillPerSecond * dt);

  steerSub(world, input, dt);
  spawnLogic(world, dt);
  moveEntities(world, dt);
  eelLogic(world, dt);
  collectPearls(world);
  hitHazards(world);
}

function steerSub(world, input, dt) {
  const sub = world.sub;
  let ax = 0;
  let ay = 0;
  if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) ax -= 1;
  if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) ax += 1;
  if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) ay -= 1;
  if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) ay += 1;
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    ax /= len;
    ay /= len;
    sub.vx += ax * SUB.accel * dt;
    sub.vy += ay * SUB.accel * dt;
  } else if (input.mouse.active && input.mouse.x !== null) {
    // Mouse steering: glide toward the pointer, stronger the further away it is.
    const dx = input.mouse.x - sub.x;
    const dy = input.mouse.y - sub.y;
    sub.vx += dx * SUB.mousePull * dt * 10;
    sub.vy += dy * SUB.mousePull * dt * 10;
  }
  const dashing = world.dashTimer > 0;
  const speed = dashing ? BOOST.dashSpeed : SUB.maxSpeed;
  sub.vx -= sub.vx * SUB.drag * dt;
  sub.vy -= sub.vy * SUB.drag * dt;
  const v = Math.hypot(sub.vx, sub.vy);
  if (v > speed) {
    sub.vx = (sub.vx / v) * speed;
    sub.vy = (sub.vy / v) * speed;
  }
  sub.x += sub.vx * dt;
  sub.y += sub.vy * dt;
  // The sub stays inside the water, near the left third.
  sub.x = Math.max(60, Math.min(VIEW.width * 0.62, sub.x));
  sub.y = Math.max(34, Math.min(VIEW.height - 34, sub.y));
  sub.tilt = Math.max(-0.35, Math.min(0.35, sub.vy * 0.0011));
}

function spawnLogic(world, dt) {
  const t = world.spawnTimers;
  const waveScale = 1 + (world.wave - 1) * 0.22;
  t.pearl -= dt;
  if (t.pearl <= 0) {
    spawnPearl(world);
    t.pearl = SPAWN.pearlEvery * range(world.rng, 0.8, 1.25);
  }
  t.spire -= dt;
  if (t.spire <= 0) {
    spawnSpirePair(world);
    t.spire = (SPAWN.spireEveryBase / waveScale) * range(world.rng, 0.85, 1.2);
  }
  t.urchin -= dt;
  if (t.urchin <= 0) {
    spawnUrchin(world);
    t.urchin = (SPAWN.urchinEveryBase / waveScale) * range(world.rng, 0.8, 1.3);
  }
  t.eel -= dt;
  if (t.eel <= 0) {
    spawnEel(world);
    t.eel = (SPAWN.eelEveryBase / Math.sqrt(waveScale)) * range(world.rng, 0.85, 1.25);
  }
}

function moveEntities(world, dt) {
  const drift = world.scrollSpeed * dt;
  for (const p of world.pearls) {
    p.x -= drift * 0.9;
    p.y += Math.sin(world.time * 2 + p.bobPhase) * 12 * dt;
  }
  world.pearls = world.pearls.filter((p) => p.x > -40);
  for (const s of world.spires) s.x -= drift;
  world.spires = world.spires.filter((s) => s.x + s.width > -60);
  for (const u of world.urchins) {
    u.x -= drift * 0.85;
    u.y += Math.sin(world.time * u.bobSpeed + u.bobPhase) * u.bobAmp * dt;
    u.pulse += dt * 2.4;
  }
  world.urchins = world.urchins.filter((u) => u.x > -50);
  for (const e of world.eels) {
    e.x -= drift * 0.9;
    e.headX -= drift * 0.9;
  }
  world.eels = world.eels.filter((e) => e.x > -220);
}

function eelLogic(world, dt) {
  const sub = world.sub;
  for (const eel of world.eels) {
    if (eel.state === 'hidden') {
      // Telegraph: flash pale before lunging once the sub draws close.
      if (eel.x - sub.x < 300 && eel.x > sub.x - 40) {
        eel.state = 'telegraph';
        eel.timer = 0.55;
        eel.targetY = sub.y;
      }
    } else if (eel.state === 'telegraph') {
      eel.timer -= dt;
      eel.flashed = Math.floor(world.time * 14) % 2 === 0;
      if (eel.timer <= 0) {
        eel.state = 'lunging';
        eel.timer = 0.65;
      }
    } else if (eel.state === 'lunging') {
      eel.timer -= dt;
      const progress = 1 - eel.timer / 0.65;
      const reach = 190 * Math.min(progress * 1.4, 1);
      eel.headX = eel.x - reach;
      eel.headY = eel.creviceY + (eel.targetY - eel.creviceY) * Math.min(progress * 1.6, 1) * (eel.fromCeiling ? 1 : 1);
      if (eel.fromCeiling) eel.headY = Math.min(eel.headY, eel.targetY);
      else eel.headY = Math.max(eel.headY, eel.targetY);
      if (eel.timer <= 0) {
        eel.state = 'retreating';
        eel.timer = 0.9;
      }
    } else if (eel.state === 'retreating') {
      eel.timer -= dt;
      const progress = 1 - eel.timer / 0.9;
      eel.headX = eel.x - 190 * (1 - progress);
      eel.headY = eel.creviceY + (eel.targetY - eel.creviceY) * (1 - progress);
      if (eel.timer <= 0) eel.state = 'hidden';
    }
  }
}

function collectPearls(world) {
  const sub = world.sub;
  for (const pearl of world.pearls) {
    if (circleHit(sub.x, sub.y, SUB.radius - 4, pearl.x, pearl.y, pearl.r + 6)) {
      pearl.taken = true;
      world.pearlsCollected += 1;
      if (pearl.golden) {
        world.goldenCollected += 1;
        world.score += pearl.value;
        world.events.push('golden');
      } else {
        if (world.comboTimer > 0) world.combo = Math.min(world.combo + 1, GAME.maxCombo);
        else world.combo = 1;
        world.comboTimer = GAME.comboWindowSeconds;
        world.bestCombo = Math.max(world.bestCombo, world.combo);
        world.score += pearl.value * world.combo;
        world.events.push('pickup');
      }
    }
  }
  world.pearls = world.pearls.filter((p) => !p.taken);
}

function hitHazards(world) {
  const sub = world.sub;
  if (world.invulnerableTimer > 0) return;
  // Coral spires: the sub's circle against each spire's two rectangles.
  for (const s of world.spires) {
    const inX = sub.x + SUB.radius - 6 > s.x && sub.x - SUB.radius + 6 < s.x + s.width;
    if (!inX) continue;
    const topBottom = s.topHeight;
    const bottomTop = VIEW.height - s.bottomHeight;
    if (sub.y - SUB.radius + 8 < topBottom || sub.y + SUB.radius - 8 > bottomTop) {
      damageSub(world);
      return;
    }
  }
  for (const u of world.urchins) {
    if (circleHit(sub.x, sub.y, SUB.radius - 8, u.x, u.y, u.r + 4)) {
      damageSub(world);
      return;
    }
  }
  for (const eel of world.eels) {
    if (eel.state === 'lunging' || eel.state === 'retreating') {
      if (circleHit(sub.x, sub.y, SUB.radius - 8, eel.headX, eel.headY, 20)) {
        damageSub(world);
        return;
      }
    }
  }
}
