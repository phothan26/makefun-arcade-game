// PEARL CURRENT — Reef Courier: game loop and screen wiring.
// Keyboard + mouse steering, dash, pause, mute, restart, wave flow,
// and the ?shot= staging hook for the screenshots.

import { VIEW, BOOST } from './config.js';
import { createWorld, seedReef, startDive, step } from './world.js';
import { render } from './render.js';
import { createInput, held, wasPressed, endFrame } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  // The canvas keeps the game's own 1280x480 resolution and scales to fit.
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const input = createInput(canvas);
const audio = createAudio();

let world;
let staged = false;

if (shotName) {
  // Staged screenshot: render one deterministic frame through the real code path.
  const stagedWorld = stageShot(shotName, seed);
  if (stagedWorld) {
    world = stagedWorld;
    staged = true;
    render(ctx, world);
    statusLine.textContent = `PEARL CURRENT staged shot ${shotName}.`;
  }
}

if (!staged) {
  world = createWorld(seed);
  seedReef(world);
  runLoop();
}

// A small handle for automated play-testing (read-only state plus the
// restart the game itself uses); it changes nothing about how the game plays.
window.__pearlCurrent = {
  get world() {
    return world;
  },
  get staged() {
    return staged;
  },
  get mouse() {
    return input.mouse;
  },
};

function drainEvents() {
  for (const event of world.events) {
    if (event === 'pickup') audio.pickup(Math.max(world.combo, 1));
    else if (event === 'golden') audio.golden();
    else if (event === 'damage') audio.damage();
    else if (event === 'dash') audio.dash();
    else if (event === 'waveclear') audio.waveClear();
    else if (event === 'gameover') audio.gameOver();
  }
  world.events.length = 0;
}

function announce() {
  if (world.state === 'title') statusLine.textContent = 'PEARL CURRENT, Reef Courier. Press Enter to dive.';
  else if (world.state === 'playing') statusLine.textContent = `Score ${world.score}, wave ${world.wave}, hull ${world.hull} of 3.`;
  else if (world.state === 'waveclear') statusLine.textContent = `Wave ${world.wave - 1} cleared. Bonus ${250}.`;
  else if (world.state === 'paused') statusLine.textContent = 'Paused. Press P to keep diving.';
  else if (world.state === 'gameover') statusLine.textContent = `Game over. Final score ${world.score}. Press R to dive again.`;
}

function runLoop() {
  let last = performance.now();
  let lastAnnounced = '';
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    audio.unlock();

    if (wasPressed(input, 'KeyM')) {
      const muted = audio.toggleMute();
      world.muted = muted;
    }

    if (world.state === 'title') {
      if (wasPressed(input, 'Enter', 'Space') || input.clicked) startDive(world);
    } else if (world.state === 'playing') {
      if (wasPressed(input, 'KeyP')) world.state = 'paused';
      else if ((wasPressed(input, 'Space', 'ShiftLeft', 'ShiftRight')) && world.boost >= BOOST.dashCost && world.dashTimer <= 0) {
        world.boost -= BOOST.dashCost;
        world.dashTimer = BOOST.dashTime;
        world.events.push('dash');
      }
    } else if (world.state === 'paused') {
      if (wasPressed(input, 'KeyP') || wasPressed(input, 'Enter')) world.state = 'playing';
    } else if (world.state === 'gameover') {
      if (wasPressed(input, 'KeyR', 'Enter') || input.clicked) startDive(world);
    }
    // R restarts instantly from anywhere once the run is over; anywhere else it does nothing.
    if (world.state === 'gameover' && held(input, 'KeyR')) startDive(world);

    step(world, input, dt);
    drainEvents();
    render(ctx, world);

    const line = `${world.state}|${world.score}|${world.wave}|${world.hull}`;
    if (line !== lastAnnounced) {
      lastAnnounced = line;
      announce();
    }

    endFrame(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
