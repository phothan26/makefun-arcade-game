// Canvas rendering for PEARL CURRENT: the dusk reef, the Lanternfish sub,
// pearls, hazards, the HUD and the title / pause / game-over screens.
// Everything is drawn procedurally — gradients, curves and glow, no images.

import { VIEW, SUB, BOOST, GAME, PALETTE } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function waterGradient(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, PALETTE.waterTop);
  g.addColorStop(0.55, PALETTE.waterMid);
  g.addColorStop(1, PALETTE.waterDeep);
  return g;
}

function drawWater(ctx, world) {
  ctx.fillStyle = waterGradient(ctx);
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // God rays slanting down from the surface.
  ctx.save();
  ctx.globalAlpha = 0.75;
  for (let i = 0; i < 6; i++) {
    const baseX = 120 + i * 210 + Math.sin(world.time * 0.11 + i * 1.7) * 22;
    const grad = ctx.createLinearGradient(baseX, 0, baseX + 150, VIEW.height);
    grad.addColorStop(0, 'rgba(255, 240, 190, 0.13)');
    grad.addColorStop(1, 'rgba(255, 240, 190, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(baseX, 0);
    ctx.lineTo(baseX + 55, 0);
    ctx.lineTo(baseX + 205, VIEW.height);
    ctx.lineTo(baseX + 120, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // A soft glow near the surface.
  const surface = ctx.createLinearGradient(0, 0, 0, 90);
  surface.addColorStop(0, 'rgba(190, 235, 245, 0.16)');
  surface.addColorStop(1, 'rgba(190, 235, 245, 0)');
  ctx.fillStyle = surface;
  ctx.fillRect(0, 0, VIEW.width, 90);
}

function drawCoralBranch(ctx, branch, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = branch.color;
  ctx.lineCap = 'round';
  ctx.lineWidth = branch.width;
  ctx.beginPath();
  ctx.moveTo(branch.points[0][0], branch.points[0][1]);
  for (let i = 1; i < branch.points.length; i++) {
    const [x, y] = branch.points[i];
    const [px, py] = branch.points[i - 1];
    ctx.quadraticCurveTo(px + (x - px) * 0.5, py - 14, x, y);
  }
  ctx.stroke();
  // Polyp dots along the tip for a living-coral feel.
  ctx.fillStyle = 'rgba(255, 200, 160, 0.5)';
  const tip = branch.points[branch.points.length - 1];
  const [tx, ty] = tip;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(tx - i * 4, ty + i * 7, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawReef(ctx, world) {
  // Far, mid and near coral silhouettes, each with its own depth of colour.
  for (const b of world.coralFar) drawCoralBranch(ctx, b, 0.55);
  for (const b of world.coralMid) drawCoralBranch(ctx, b, 0.8);
  // Reef floor and ceiling: dark rocky shelves the spires grow from.
  const floor = ctx.createLinearGradient(0, VIEW.height - 60, 0, VIEW.height);
  floor.addColorStop(0, 'rgba(24, 18, 44, 0.9)');
  floor.addColorStop(1, 'rgba(12, 8, 26, 0.95)');
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  ctx.lineTo(0, VIEW.height - 26);
  for (let x = 0; x <= VIEW.width; x += 64) {
    ctx.quadraticCurveTo(x + 32, VIEW.height - 44 - Math.sin(x * 0.02 + world.scrollX * 0.002) * 8, x + 64, VIEW.height - 26);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
  const ceil = ctx.createLinearGradient(0, 0, 0, 46);
  ceil.addColorStop(0, 'rgba(12, 8, 26, 0.95)');
  ceil.addColorStop(1, 'rgba(24, 18, 44, 0.0)');
  ctx.fillStyle = ceil;
  ctx.fillRect(0, 0, VIEW.width, 46);
  for (const b of world.coralNear) drawCoralBranch(ctx, b, 1);

  // Drifting plankton motes.
  ctx.save();
  for (const m of world.motes) {
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(world.time + m.phase);
    ctx.fillStyle = '#cfeef5';
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPearl(ctx, pearl, time) {
  const bob = Math.sin(time * 2 + pearl.bobPhase) * pearl.bobAmp * 0.4;
  const y = pearl.y + bob;
  const glow = ctx.createRadialGradient(pearl.x, y, 2, pearl.x, y, pearl.r * 3.2);
  const halo = pearl.golden ? 'rgba(255, 207, 77, 0.45)' : 'rgba(255, 233, 168, 0.35)';
  glow.addColorStop(0, halo);
  glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(pearl.x, y, pearl.r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(pearl.x - 3, y - 4, 1, pearl.x, y, pearl.r);
  body.addColorStop(0, PALETTE.pearlCore);
  body.addColorStop(0.7, pearl.golden ? PALETTE.goldPearl : PALETTE.pearl);
  body.addColorStop(1, pearl.golden ? '#b8860b' : '#c9a86a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(pearl.x, y, pearl.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(pearl.x - pearl.r * 0.35, y - pearl.r * 0.4, pearl.r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpire(ctx, spire, time) {
  const wob = Math.sin(time * 1.2 + spire.wobble) * 2;
  // Top spire, hanging from the ceiling.
  if (spire.topHeight > 0) {
    const g = ctx.createLinearGradient(spire.x, 0, spire.x + spire.width, 0);
    g.addColorStop(0, '#7a2f22');
    g.addColorStop(0.5, spire.hue);
    g.addColorStop(1, '#e08a5f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(spire.x, 0);
    ctx.lineTo(spire.x + spire.width, 0);
    ctx.quadraticCurveTo(spire.x + spire.width * 0.72 + wob, spire.topHeight * 0.7, spire.x + spire.width * 0.5 + wob, spire.topHeight);
    ctx.quadraticCurveTo(spire.x + spire.width * 0.28 + wob, spire.topHeight * 0.7, spire.x, 0);
    ctx.closePath();
    ctx.fill();
  }
  // Bottom spire, rising from the floor.
  if (spire.bottomHeight > 0) {
    const top = VIEW.height - spire.bottomHeight;
    const g = ctx.createLinearGradient(spire.x, top, spire.x + spire.width, VIEW.height);
    g.addColorStop(0, '#e08a5f');
    g.addColorStop(0.5, spire.hue);
    g.addColorStop(1, '#7a2f22');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(spire.x, VIEW.height);
    ctx.lineTo(spire.x + spire.width, VIEW.height);
    ctx.quadraticCurveTo(spire.x + spire.width * 0.72 - wob, top + spire.bottomHeight * 0.3, spire.x + spire.width * 0.5 - wob, top);
    ctx.quadraticCurveTo(spire.x + spire.width * 0.28 - wob, top + spire.bottomHeight * 0.3, spire.x, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  // Polyp dots on the tips.
  ctx.fillStyle = 'rgba(255, 210, 170, 0.65)';
  ctx.beginPath();
  ctx.arc(spire.x + spire.width * 0.5 + wob, spire.topHeight, 2.5, 0, Math.PI * 2);
  ctx.arc(spire.x + spire.width * 0.5 - wob, VIEW.height - spire.bottomHeight, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawUrchin(ctx, urchin, time) {
  const pulse = 1 + Math.sin(urchin.pulse) * 0.08;
  ctx.save();
  ctx.translate(urchin.x, urchin.y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = '#1c1030';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.sin(time * 0.8 + urchin.bobPhase) * 0.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * urchin.r * 0.6, Math.sin(a) * urchin.r * 0.6);
    ctx.lineTo(Math.cos(a) * (urchin.r + 9), Math.sin(a) * (urchin.r + 9));
    ctx.stroke();
  }
  const body = ctx.createRadialGradient(-4, -5, 1, 0, 0, urchin.r);
  body.addColorStop(0, '#5a3a6e');
  body.addColorStop(1, '#241335');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, urchin.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 190, 120, 0.8)';
  ctx.beginPath();
  ctx.arc(-urchin.r * 0.3, -urchin.r * 0.35, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEel(ctx, eel, time) {
  if (eel.state === 'hidden') {
    // Only the dark crevice shows.
    ctx.fillStyle = 'rgba(8, 6, 20, 0.9)';
    ctx.beginPath();
    ctx.ellipse(eel.x, eel.creviceY, 46, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const flash = eel.state === 'telegraph' && eel.flashed;
  const body = flash ? '#e8d9b0' : '#2e2138';
  const belly = flash ? '#fff3c9' : '#5c4a6e';
  // Sinuous body from the crevice to the head: one smooth tapering stroke,
  // thick at the head and thin at the tail, with a pale belly stripe.
  const segments = 14;
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const f = i / segments;
    const x = eel.x - (eel.x - eel.headX) * f;
    const y = eel.creviceY + (eel.headY - eel.creviceY) * f + Math.sin(time * 5 + eel.phase + f * 4) * (3 + f * 6);
    pts.push([x, y]);
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 1; i <= segments; i++) {
    const f = i / segments;
    ctx.strokeStyle = body;
    ctx.lineWidth = 5 + f * 11;
    ctx.beginPath();
    ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
    ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.85;
  for (let i = 1; i <= segments; i++) {
    const f = i / segments;
    ctx.strokeStyle = belly;
    ctx.lineWidth = (5 + f * 11) * 0.45;
    ctx.beginPath();
    ctx.moveTo(pts[i - 1][0], pts[i - 1][1] + 3);
    ctx.lineTo(pts[i][0], pts[i][1] + 3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Head with a pale jaw and a watchful eye.
  const [hx, hy] = pts[segments];
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(hx, hy, 24, 14, Math.atan2(eel.headY - eel.creviceY, eel.headX - eel.x), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(hx - 7, hy - 5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1024';
  ctx.beginPath();
  ctx.arc(hx - 7, hy - 5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSub(ctx, world) {
  const sub = world.sub;
  const bob = Math.sin(sub.bobPhase) * 3;
  const invulnerable = world.invulnerableTimer > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(sub.x, sub.y + bob);
  ctx.rotate(sub.tilt);
  if (invulnerable) ctx.globalAlpha = 0.35;

  // Warm headlamp glow.
  const lampGlow = ctx.createRadialGradient(14, -4, 4, 14, -4, 90);
  lampGlow.addColorStop(0, `rgba(255, 179, 71, ${0.34 + sub.lampFlicker * 0.05})`);
  lampGlow.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(14, -4, 90, 0, Math.PI * 2);
  ctx.fill();

  // Brass hull.
  const hull = ctx.createLinearGradient(0, -16, 0, 18);
  hull.addColorStop(0, '#8a6a2f');
  hull.addColorStop(0.45, '#c9973f');
  hull.addColorStop(1, '#5e451c');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.ellipse(0, 4, 30, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Glass dome.
  const dome = ctx.createRadialGradient(-6, -16, 2, 0, -10, 24);
  dome.addColorStop(0, 'rgba(220, 245, 255, 0.95)');
  dome.addColorStop(0.6, 'rgba(150, 210, 235, 0.75)');
  dome.addColorStop(1, 'rgba(90, 150, 190, 0.55)');
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.arc(2, -8, 17, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  // Brass ring around the dome.
  ctx.strokeStyle = '#7a5c22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(2, -8, 18, 5, 0, 0, Math.PI);
  ctx.stroke();
  // Dome highlight.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.ellipse(-5, -16, 5, 3, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Lamp.
  ctx.fillStyle = PALETTE.lamp;
  ctx.beginPath();
  ctx.arc(30, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff2cf';
  ctx.beginPath();
  ctx.arc(30, -2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Tail fin and propeller.
  ctx.fillStyle = '#6e5220';
  ctx.beginPath();
  ctx.moveTo(-28, 2);
  ctx.lineTo(-40, -8);
  ctx.lineTo(-40, 10);
  ctx.closePath();
  ctx.fill();
  const prop = Math.sin(world.time * 30) * 4;
  ctx.strokeStyle = 'rgba(220, 200, 140, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-40, 2 - prop);
  ctx.lineTo(-40, 2 + prop);
  ctx.stroke();
  ctx.restore();

  // Rising bubble trail behind the sub.
  for (const b of world.bubbles) {
    ctx.strokeStyle = 'rgba(200, 235, 245, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- HUD ----

function drawHud(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  // Score, top centre, with the combo multiplier beside it.
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 34px Georgia, "Times New Roman", serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 6;
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 10);
  ctx.shadowBlur = 0;
  if (world.combo > 1) {
    const comboText = `×${world.combo}`;
    ctx.font = '700 22px Georgia, serif';
    ctx.fillStyle = world.combo >= 4 ? '#ffcf4d' : '#ffd98a';
    ctx.textAlign = 'left';
    ctx.fillText(comboText, VIEW.width / 2 + 78, 16);
  }
  // Boost meter: a thin bar under the score.
  const bw = 150;
  const bx = VIEW.width / 2 - bw / 2;
  const by = 50;
  ctx.fillStyle = 'rgba(8, 12, 26, 0.55)';
  roundRect(ctx, bx - 2, by - 2, bw + 4, 10, 5);
  ctx.fill();
  const boostGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  boostGrad.addColorStop(0, '#37b6c9');
  boostGrad.addColorStop(1, '#ffd76a');
  ctx.fillStyle = boostGrad;
  roundRect(ctx, bx, by, bw * (world.boost / BOOST.max), 6, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 10px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BOOST — SPACE', VIEW.width / 2, 62);

  // Wave number, top-left, with a progress bar of the wave.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText(`WAVE ${world.wave}`, 20, 12);
  const pw = 120;
  ctx.fillStyle = 'rgba(8, 12, 26, 0.55)';
  roundRect(ctx, 20, 42, pw, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#e07a5f';
  const progress = world.state === 'waveclear' ? 1 : Math.min(world.waveTime / GAME.waveSeconds, 1);
  roundRect(ctx, 20, 42, pw * progress, 8, 4);
  ctx.fill();

  // Hull lights: three small lamps in the top-right corner.
  for (let i = 0; i < GAME.hullLights; i++) {
    const lx = VIEW.width - 30 - i * 34;
    const lit = i < world.hull;
    const glow = ctx.createRadialGradient(lx, 26, 1, lx, 26, 16);
    glow.addColorStop(0, lit ? 'rgba(255, 179, 71, 0.8)' : 'rgba(120, 120, 120, 0.25)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, 26, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lit ? PALETTE.lamp : '#4a4a52';
    ctx.beginPath();
    ctx.arc(lx, 26, 8, 0, Math.PI * 2);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = '#fff2cf';
      ctx.beginPath();
      ctx.arc(lx, 26, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 10px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('HULL', VIEW.width - 18, 42);
  ctx.restore();
}

function dimScreen(ctx, alpha) {
  ctx.fillStyle = `rgba(5, 10, 26, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawTitle(ctx, world) {
  dimScreen(ctx, 0.42);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fdf6e3';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 10;
  ctx.font = '700 64px Georgia, "Times New Roman", serif';
  ctx.fillText('PEARL CURRENT', VIEW.width / 2, 108);
  ctx.font = 'italic 400 26px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('— Reef Courier —', VIEW.width / 2, 184);
  ctx.shadowBlur = 0;
  ctx.font = '400 17px Georgia, serif';
  ctx.fillStyle = 'rgba(253, 246, 227, 0.85)';
  ctx.fillText('Pilot the Lanternfish through the coral canyon. Gather the pearls', VIEW.width / 2, 236);
  ctx.fillText('the reef sheds at dusk — and mind the urchins, the spires, the eels.', VIEW.width / 2, 260);
  const blink = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = blink;
  ctx.font = '700 22px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Press Enter to dive', VIEW.width / 2, 316);
  ctx.globalAlpha = 1;
  ctx.font = '400 14px Verdana, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Arrows / WASD or mouse to steer  ·  Space to dash  ·  P pause  ·  M mute', VIEW.width / 2, 372);
  ctx.restore();
}

function drawWaveClear(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const band = ctx.createLinearGradient(0, 190, 0, 280);
  band.addColorStop(0, 'rgba(8, 14, 30, 0)');
  band.addColorStop(0.5, 'rgba(8, 14, 30, 0.72)');
  band.addColorStop(1, 'rgba(8, 14, 30, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 190, VIEW.width, 90);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText(`WAVE ${world.wave - 1} CLEARED`, VIEW.width / 2, 206);
  ctx.font = '400 20px Georgia, serif';
  ctx.fillStyle = '#fdf6e3';
  ctx.fillText(`Wave bonus +${GAME.waveBonus}  ·  Wave ${world.wave} ahead — faster water`, VIEW.width / 2, 252);
  ctx.restore();
}

function drawPaused(ctx) {
  dimScreen(ctx, 0.55);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fdf6e3';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 200);
  ctx.font = '400 18px Georgia, serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Press P to keep diving', VIEW.width / 2, 258);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  const stats = world.gameOverStats ?? { score: world.score, waves: world.wave, pearls: world.pearlsCollected, bestCombo: world.bestCombo };
  dimScreen(ctx, 0.62);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText('THE CURRENT CLAIMS THE PEARLS', VIEW.width / 2, 84);
  ctx.fillStyle = '#fdf6e3';
  ctx.font = '400 18px Georgia, serif';
  ctx.fillText('The Lanternfish drifts home on the evening tide.', VIEW.width / 2, 142);
  ctx.font = '400 16px Verdana, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 176);
  ctx.fillStyle = '#fdf6e3';
  ctx.font = '700 58px Georgia, serif';
  ctx.fillText(String(stats.score).padStart(6, '0'), VIEW.width / 2, 198);
  ctx.font = '400 19px Georgia, serif';
  ctx.fillText(`Waves reached ${stats.waves}    ·    Pearls gathered ${stats.pearls}    ·    Best combo ×${Math.max(stats.bestCombo, 1)}`, VIEW.width / 2, 272);
  const blink = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = blink;
  ctx.font = '700 22px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Press R to dive again', VIEW.width / 2, 322);
  ctx.globalAlpha = 1;
  ctx.font = '400 14px Verdana, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('or click anywhere to dive again', VIEW.width / 2, 354);
  ctx.restore();
}

// ---- the frame ----

export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawWater(ctx, world);
  drawReef(ctx, world);
  for (const pearl of world.pearls) drawPearl(ctx, pearl, world.time);
  for (const spire of world.spires) drawSpire(ctx, spire, world.time);
  for (const urchin of world.urchins) drawUrchin(ctx, urchin, world.time);
  for (const eel of world.eels) drawEel(ctx, eel, world.time);
  drawSub(ctx, world);
  drawHud(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  else if (world.state === 'waveclear') drawWaveClear(ctx, world);
  else if (world.state === 'paused') drawPaused(ctx);
  else if (world.state === 'gameover') drawGameOver(ctx, world);
}
