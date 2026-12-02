// PEARL CURRENT — Reef Courier: tuning constants for the whole game.
// One place for every number the simulation and the renderer agree on,
// so a tweak here stays consistent across play, staging and the HUD.

export const VIEW = {
  width: 1280,
  height: 480,
};

export const SUB = {
  // The sub hovers near the left third of the screen while the reef scrolls past.
  homeX: 320,
  radius: 26,
  accel: 1500,
  maxSpeed: 340,
  drag: 3.2,
  // Mouse steering: the sub glides toward the pointer at this fraction of the gap per second.
  mousePull: 5.5,
};

export const BOOST = {
  max: 100,
  dashCost: 34,
  dashTime: 0.38,
  dashSpeed: 620,
  refillPerSecond: 9,
};

export const GAME = {
  hullLights: 3,
  invulnerableSeconds: 2.0,
  comboWindowSeconds: 4,
  maxCombo: 5,
  pearlPoints: 100,
  goldenPearlPoints: 500,
  goldenPearlChance: 0.12,
  waveSeconds: 45,
  waveClearPause: 3.0,
  waveBonus: 250,
  scrollBase: 95,
  scrollPerWave: 16,
};

export const SPAWN = {
  // Seconds between pearl spawns; spires and urchins scale with the wave.
  pearlEvery: 1.15,
  spireEveryBase: 2.6,
  urchinEveryBase: 3.4,
  eelEveryBase: 9.0,
};

// Colours of the reef at dusk: deep teal water fading to indigo, warm coral.
export const PALETTE = {
  waterTop: '#0e4a5e',
  waterMid: '#0a3348',
  waterDeep: '#071a33',
  ray: 'rgba(255, 236, 180, 0.10)',
  farCoral: '#3d2b5e',
  midCoral: '#7a3b63',
  nearCoral: '#c65a3c',
  coralPink: '#e07a5f',
  coralRose: '#d95d7a',
  coralViolet: '#8a5fbf',
  pearl: '#ffe9a8',
  pearlCore: '#fff7d6',
  goldPearl: '#ffcf4d',
  lamp: '#ffb347',
  hudText: '#fdf6e3',
  hudDim: 'rgba(253, 246, 227, 0.62)',
};
