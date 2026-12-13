// Drawing the lagoon: sky and sun, mangrove silhouettes, reeds, water
// with its shadows, the dock and angler, the bent rod and its line, and
// every fish from its own colours and markings. All art is code.

import { VIEW, speciesById, spotById } from './config.js';
import { ROD_TIP, castLandingX, moodInfo } from './fishing.js';

const W = VIEW.panelX; // the play water ends where the ledger begins

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

// --- Sky, far shore, water -------------------------------------------------
export function drawLagoon(ctx, state) {
  const spot = spotById(state.spotId);
  const dusk = Math.max(0, (state.hour - 15.5) / 3);
  ctx.fillStyle = gradient(ctx, 0, 0, 0, VIEW.waterY, [
    [0, spot.sky[0]], [0.55, spot.sky[1]], [1, spot.sky[2]],
  ]);
  ctx.fillRect(0, 0, W, VIEW.waterY);
  if (dusk > 0.25) {
    ctx.fillStyle = `rgba(38,32,86,${(dusk - 0.25) * 0.45})`;
    ctx.fillRect(0, 0, W, VIEW.waterY);
  }
  drawSun(ctx, spot, state);
  drawClouds(ctx, state);
  drawFarShore(ctx, spot, state);
  drawWater(ctx, spot, state);
  drawReeds(ctx, spot, state, 0);
}

function drawSun(ctx, spot, state) {
  const sink = Math.max(0, (state.hour - 16) / 2.5) * 120;
  const rise = Math.max(0, (8 - state.hour)) * 26;
  const x = spot.sunX, y = spot.sunY + sink + rise;
  const glow = ctx.createRadialGradient(x, y, 8, x, y, 190);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(0.25, 'rgba(255,196,110,0.55)');
  glow.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 200, y - 200, 400, 400);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(x, y, 27, 0, Math.PI * 2); ctx.fill();
  // The sun's road on the water.
  ctx.fillStyle = 'rgba(255,214,130,0.35)';
  for (let i = 0; i < 9; i++) {
    const yy = VIEW.waterY + 14 + i * 26;
    const ww = 46 + i * 17 + Math.sin(state.time * 1.7 + i * 2.1) * 12;
    ctx.beginPath(); ctx.ellipse(x, yy, ww, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawClouds(ctx, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 230 + state.time * (4 + i)) % (W + 220)) - 110;
    const y = 56 + i * 34;
    ctx.beginPath();
    ctx.ellipse(x, y, 62, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 38, y + 5, 44, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 42, y + 6, 40, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Two far birds, always.
  ctx.strokeStyle = 'rgba(40,60,80,0.65)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    const x = 180 + i * 210 + Math.sin(state.time * 0.4 + i) * 26;
    const y = 96 + i * 26 + Math.cos(state.time * 0.9 + i * 2) * 6;
    const flap = Math.sin(state.time * 6 + i * 2) * 6;
    ctx.beginPath();
    ctx.moveTo(x - 13, y + flap); ctx.quadraticCurveTo(x, y - 5, x + 13, y + flap);
    ctx.stroke();
  }
}

function drawFarShore(ctx, spot, state) {
  // Layered mangrove hills.
  const layers = [
    { base: 392, amp: 46, colour: 'rgba(64,110,104,0.55)', seed: 3 },
    { base: 424, amp: 34, colour: 'rgba(38,84,74,0.8)', seed: 7 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.colour;
    ctx.beginPath();
    ctx.moveTo(0, VIEW.waterY);
    for (let x = 0; x <= W; x += 24) {
      const y = layer.base - Math.abs(Math.sin(x * 0.011 + layer.seed)) * layer.amp
        - Math.sin(x * 0.031 + layer.seed * 2) * 9;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, VIEW.waterY);
    ctx.closePath(); ctx.fill();
  }
  // Mangrove crowns and root arches on the near shore.
  ctx.fillStyle = spot.reed;
  for (let i = 0; i < 8; i++) {
    const x = 430 + i * 66 + Math.sin(i * 7.3) * 14;
    const crownY = 386 + Math.sin(i * 3.1) * 14;
    ctx.beginPath(); ctx.ellipse(x, crownY, 44, 25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 26, crownY + 10, 30, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(52,38,28,0.9)';
    ctx.lineWidth = 4;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * 0.4, crownY + 18);
      ctx.quadraticCurveTo(x + dx, 428, x + dx * 1.5, VIEW.waterY + 4);
      ctx.stroke();
    }
  }
  void state;
}

function drawWater(ctx, spot, state) {
  ctx.fillStyle = gradient(ctx, 0, VIEW.waterY, 0, VIEW.height, [
    [0, spot.water[0]], [0.35, spot.water[0]], [1, spot.water[1]],
  ]);
  ctx.fillRect(0, VIEW.waterY, W, VIEW.height - VIEW.waterY);
  // Light shafts under the surface.
  ctx.fillStyle = 'rgba(255,255,220,0.07)';
  for (let i = 0; i < 6; i++) {
    const x = 120 + i * 140 + Math.sin(state.time * 0.5 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY); ctx.lineTo(x + 34, VIEW.waterY);
    ctx.lineTo(x + 96, VIEW.height); ctx.lineTo(x + 30, VIEW.height);
    ctx.closePath(); ctx.fill();
  }
  // Surface sparkle lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = VIEW.waterY + 8 + (i % 6) * 15 + Math.sin(state.time * 2 + i * 1.7) * 2;
    const x = (i * 137 + Math.sin(state.time * 0.8 + i) * 18) % W;
    const len = 18 + (i % 4) * 13;
    ctx.globalAlpha = 0.16 + (i % 5) * 0.07;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // The bright waterline itself.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(0, VIEW.waterY - 1.5, W, 3);
  // Sandy shallows and stones near the dock.
  ctx.fillStyle = 'rgba(238,214,160,0.5)';
  ctx.beginPath(); ctx.ellipse(180, 692, 260, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(90,110,110,0.55)';
  for (const [x, y, r] of [[520, 678, 20], [700, 696, 26], [836, 672, 17], [430, 700, 14]]) {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawReeds(ctx, spot, state, _layer) {
  ctx.strokeStyle = spot.reed;
  ctx.lineCap = 'round';
  const clumps = [18, 52, 880, 902];
  for (const baseX of clumps) {
    for (let i = 0; i < 7; i++) {
      const x = baseX + i * 7 - 20;
      const h = 92 + ((i * 37) % 64);
      const sway = Math.sin(state.time * 1.3 + x * 0.05) * 7 + state.wind * 3;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(x, VIEW.height);
      ctx.quadraticCurveTo(x + sway * 0.4, VIEW.height - h * 0.6, x + sway, VIEW.height - h);
      ctx.stroke();
      if (i % 3 === 0) { // a cattail head
        ctx.fillStyle = '#7a4a2b';
        ctx.beginPath(); ctx.ellipse(x + sway, VIEW.height - h + 12, 4.5, 13, sway * 0.02, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Lily pads with one flower.
  for (const [x, y, r] of [[612, 486, 26], [668, 500, 19], [428, 492, 21], [806, 484, 23]]) {
    ctx.fillStyle = '#3f8f5f';
    ctx.beginPath(); ctx.ellipse(x, y + Math.sin(state.time * 1.6 + x) * 2, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.35); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(x, y, r + 5, (r + 5) * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#ffb7d5';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath(); ctx.ellipse(612 + Math.cos(a) * 7, 478 + Math.sin(a) * 3.4, 6.5, 4, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.arc(612, 478, 4, 0, Math.PI * 2); ctx.fill();
}

// --- Fish -------------------------------------------------------------------
// One painter for every species: body shape, tail, fins, eye, and the
// markings its name promises — stripes, whiskers, a golden crown, moons.
export function drawFish(ctx, species, x, y, size, dir = 1, opts = {}) {
  const { alpha = 1, silhouette = false, wiggle = 0, angle = 0 } = opts;
  const L = 92 * size;                       // body length
  const deep = species.shape === 'deep' ? 0.44 : species.shape === 'ray' ? 0.3 : species.shape === 'eel' ? 0.2 : 0.36;
  const H = L * deep;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const body = silhouette ? 'rgba(10,38,52,0.85)' : species.body;
  const fin = silhouette ? 'rgba(10,38,52,0.85)' : species.fin;
  const belly = silhouette ? 'rgba(10,38,52,0.6)' : species.belly;
  const tailSwing = Math.sin(wiggle) * L * 0.1;

  if (species.shape === 'ray') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(L * 0.55, 0);
    ctx.quadraticCurveTo(0, -H * 1.5, -L * 0.42, -H * 0.4 + tailSwing * 0.4);
    ctx.quadraticCurveTo(-L * 0.1, 0, -L * 0.42, H * 0.9);
    ctx.quadraticCurveTo(0, H * 1.1, L * 0.55, 0);
    ctx.fill();
    ctx.strokeStyle = fin; ctx.lineWidth = 3.4 * size;
    ctx.beginPath(); ctx.moveTo(-L * 0.4, 0);
    ctx.quadraticCurveTo(-L * 0.85, tailSwing, -L * 1.15, tailSwing * 1.6); ctx.stroke();
  } else if (species.shape === 'eel') {
    ctx.strokeStyle = body; ctx.lineCap = 'round';
    ctx.lineWidth = H * 1.15;
    ctx.beginPath();
    ctx.moveTo(L * 0.55, 0);
    for (let i = 1; i <= 5; i++) {
      ctx.lineTo(L * 0.55 - i * L * 0.24, Math.sin(wiggle - i * 0.9) * H * 0.85);
    }
    ctx.stroke();
    ctx.fillStyle = fin;
    ctx.beginPath(); ctx.ellipse(L * 0.52, -H * 0.5, L * 0.1, H * 0.42, -0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Tail fin.
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-L * 0.4, 0);
    ctx.lineTo(-L * 0.68, -H * 0.72 + tailSwing);
    ctx.quadraticCurveTo(-L * 0.56, tailSwing * 0.5, -L * 0.68, H * 0.72 + tailSwing);
    ctx.closePath(); ctx.fill();
    // Dorsal fin.
    ctx.beginPath();
    ctx.moveTo(-L * 0.18, -H * 0.42);
    ctx.quadraticCurveTo(L * 0.02, -H * 0.95, L * 0.24, -H * 0.4);
    ctx.quadraticCurveTo(0, -H * 0.3, -L * 0.18, -H * 0.42);
    ctx.fill();
    // Body.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(L * 0.56, 0);
    ctx.quadraticCurveTo(L * 0.3, -H * 0.58, -L * 0.12, -H * 0.5);
    ctx.quadraticCurveTo(-L * 0.46, -H * 0.34, -L * 0.46, 0);
    ctx.quadraticCurveTo(-L * 0.46, H * 0.34, -L * 0.12, H * 0.5);
    ctx.quadraticCurveTo(L * 0.3, H * 0.58, L * 0.56, 0);
    ctx.fill();
    if (!silhouette) {
      ctx.strokeStyle = 'rgba(20,36,46,0.45)';
      ctx.lineWidth = Math.max(1.6, L * 0.02);
      ctx.stroke();
    }
    // Belly light.
    ctx.fillStyle = belly;
    ctx.globalAlpha = alpha * 0.85;
    ctx.beginPath();
    ctx.moveTo(L * 0.5, H * 0.1);
    ctx.quadraticCurveTo(L * 0.1, H * 0.56, -L * 0.34, H * 0.3);
    ctx.quadraticCurveTo(L * 0.05, H * 0.16, L * 0.5, H * 0.1);
    ctx.fill();
    ctx.globalAlpha = alpha;
    // Pectoral fin.
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.ellipse(L * 0.12, H * 0.3, L * 0.15, H * 0.2, 0.7 + Math.sin(wiggle * 1.4) * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!silhouette) drawMarkings(ctx, species, L, H, wiggle);
  // Eye and mouth.
  if (!silhouette) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(L * 0.38, -H * 0.14, Math.max(2.6, L * 0.045), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14242e';
    ctx.beginPath(); ctx.arc(L * 0.4, -H * 0.14, Math.max(1.5, L * 0.026), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,36,46,0.75)'; ctx.lineWidth = Math.max(1.4, L * 0.018);
    ctx.beginPath(); ctx.arc(L * 0.52, H * 0.06, L * 0.05, -0.5, 1.5); ctx.stroke();
    // Gill curve.
    ctx.strokeStyle = 'rgba(20,36,46,0.35)';
    ctx.beginPath(); ctx.arc(L * 0.24, 0, H * 0.42, -1.1, 1.1); ctx.stroke();
  }
  ctx.restore();
}

function drawMarkings(ctx, species, L, H, wiggle) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(L * 0.56, 0);
  ctx.quadraticCurveTo(L * 0.3, -H * 0.58, -L * 0.12, -H * 0.5);
  ctx.quadraticCurveTo(-L * 0.46, -H * 0.34, -L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.46, H * 0.34, -L * 0.12, H * 0.5);
  ctx.quadraticCurveTo(L * 0.3, H * 0.58, L * 0.56, 0);
  ctx.clip();
  const ink = species.fin;
  if (species.mark === 'stripes' || species.mark === 'bands') {
    ctx.fillStyle = ink; ctx.globalAlpha = 0.55;
    for (let i = 0; i < 4; i++) ctx.fillRect(L * (0.14 - i * 0.16), -H * 0.6, L * 0.07, H * 1.2);
  } else if (species.mark === 'scales' || species.mark === 'sheen') {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
      ctx.beginPath(); ctx.arc(L * (0.3 - c * 0.15), -H * 0.28 + r * H * 0.28, L * 0.07, 0.2, Math.PI - 0.2); ctx.stroke();
    }
  } else if (species.mark === 'spot') {
    ctx.fillStyle = '#2b1a22';
    ctx.beginPath(); ctx.arc(-L * 0.28, -H * 0.08, L * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(L * (0.25 - i * 0.1), Math.sin(i * 2.4) * H * 0.3, 2.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (species.mark === 'blotches' || species.mark === 'patches') {
    ctx.fillStyle = species.mark === 'patches' ? '#e86a4a' : 'rgba(80,36,20,0.65)';
    for (const [fx, fy, fr] of [[0.28, -0.2, 0.13], [-0.02, 0.12, 0.16], [-0.3, -0.16, 0.11], [0.05, -0.34, 0.09]]) {
      ctx.beginPath(); ctx.ellipse(L * fx, H * fy, L * fr, H * fr * 1.5, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.mark === 'waves') {
    ctx.strokeStyle = 'rgba(16,52,84,0.7)'; ctx.lineWidth = 3.4;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      for (let x = -L * 0.44; x <= L * 0.4; x += 6) {
        const y = -H * 0.3 + r * H * 0.3 + Math.sin(x * 0.09 + r) * 3.4;
        x === -L * 0.44 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (species.mark === 'crown') {
    ctx.strokeStyle = 'rgba(224,123,30,0.8)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(L * (0.12 - i * 0.16), 0, H * 0.4, -1.2, 1.2); ctx.stroke(); }
  } else if (species.mark === 'moons') {
    ctx.fillStyle = 'rgba(240,246,255,0.9)';
    for (const [fx, fy] of [[0.2, -0.16], [-0.08, 0.1], [-0.3, -0.2]]) {
      ctx.beginPath(); ctx.arc(L * fx, H * fy * 2, L * 0.055, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = species.body;
      ctx.beginPath(); ctx.arc(L * fx + L * 0.03, H * fy * 2 - 2, L * 0.048, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(240,246,255,0.9)';
    }
  } else if (species.mark === 'glow') {
    ctx.fillStyle = 'rgba(200,255,255,0.95)';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(L * (0.34 - i * 0.15), Math.sin(wiggle - i * 0.9) * H * 0.5, 3, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  if (species.mark === 'crown') {
    // The gatefish's crown sits above the body, so it draws unclipped.
    ctx.fillStyle = '#e07b1e';
    ctx.strokeStyle = 'rgba(122,66,10,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath();
    const cx = L * 0.3, cy = -H * 0.46;
    ctx.moveTo(cx - L * 0.11, cy); ctx.lineTo(cx - L * 0.11, cy - H * 0.34);
    ctx.lineTo(cx - L * 0.04, cy - H * 0.13); ctx.lineTo(cx, cy - H * 0.44);
    ctx.lineTo(cx + L * 0.05, cy - H * 0.13); ctx.lineTo(cx + L * 0.11, cy - H * 0.34);
    ctx.lineTo(cx + L * 0.11, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff0b8';
    ctx.beginPath(); ctx.arc(cx, cy - H * 0.16, Math.max(2.4, L * 0.03), 0, Math.PI * 2); ctx.fill();
  }
  if (species.mark === 'whiskers') {
    ctx.strokeStyle = 'rgba(240,248,250,0.95)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(L * 0.54, H * 0.08 * s);
      ctx.quadraticCurveTo(L * 0.78, H * 0.3 * s, L * 0.92, H * 0.12 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(L * 0.52, H * 0.16 * s);
      ctx.quadraticCurveTo(L * 0.72, H * 0.48 * s, L * 0.84, H * 0.4 * s); ctx.stroke();
    }
  }
}

// The cruising shadows you aim by: dark shapes, sized by the fish itself.
export function drawShadows(ctx, state) {
  for (const sh of state.shadows) {
    const sp = speciesById(sh.speciesId);
    const bob = Math.sin(state.time * 1.4 + sh.phase) * 5;
    drawFish(ctx, sp, sh.x, sh.y + bob, sh.size, sh.dir, {
      alpha: 0.34 + sh.depth * 0.3, silhouette: true, wiggle: sh.phase * 2,
    });
    // A faint wake at the surface above a shallow shadow.
    if (sh.depth > 0.62) {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sh.x, VIEW.waterY + 7, 26 * sh.size + Math.sin(state.time * 3 + sh.phase) * 4, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// --- Dock, angler, rod, line -------------------------------------------------
export function drawDockAndAngler(ctx, state) {
  // Dock planks.
  ctx.fillStyle = '#8a5a36';
  ctx.fillRect(0, 470, 356, 18);
  ctx.fillStyle = '#a06a3e';
  for (let x = 6; x < 350; x += 44) ctx.fillRect(x, 470, 38, 15);
  ctx.fillStyle = 'rgba(60,36,18,0.55)';
  for (let x = 42; x < 356; x += 44) ctx.fillRect(x, 470, 3, 18);
  ctx.fillStyle = '#6e4525';
  for (const x of [36, 168, 316]) ctx.fillRect(x, 486, 16, 96);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (const x of [36, 168, 316]) ctx.fillRect(x - 6, 578, 28, 4);
  // A bucket and the day's basket beside the angler.
  drawBucket(ctx, 96, 438, state.basket.length);
  drawLanternPost(ctx, 44, state);

  const bend = state.screen === 'fight'
    ? 26 + state.fight.tension * 74
    : state.charging ? 18 + state.power * 30 : 8 + Math.sin(state.time * 1.8) * 3;
  drawAngler(ctx, state, bend);
  drawRodAndLine(ctx, state, bend);
}

function drawBucket(ctx, x, y, fishCount) {
  ctx.fillStyle = '#3d6e8e';
  ctx.beginPath();
  ctx.moveTo(x - 24, y); ctx.lineTo(x + 24, y); ctx.lineTo(x + 18, y + 34); ctx.lineTo(x - 18, y + 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c546e'; ctx.fillRect(x - 25, y - 4, 50, 7);
  ctx.strokeStyle = '#9fc6da'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y - 2, 22, Math.PI, Math.PI * 2); ctx.stroke();
  if (fishCount > 0) { // tails sticking out of the catch bucket
    ctx.fillStyle = '#f2c14e';
    for (let i = 0; i < Math.min(3, fishCount); i++) {
      const tx = x - 12 + i * 12;
      ctx.beginPath();
      ctx.moveTo(tx, y - 4); ctx.lineTo(tx - 7, y - 20 - i * 3); ctx.lineTo(tx + 8, y - 18 - i * 2);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(fishCount), x, y + 24);
}

function drawLanternPost(ctx, x, state) {
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(x, 330, 9, 142);
  ctx.fillRect(x, 330, 34, 8);
  const lit = state.hour > 16.4 || state.hour < 7;
  if (lit) {
    const glow = ctx.createRadialGradient(x + 30, 366, 4, x + 30, 366, 86);
    glow.addColorStop(0, 'rgba(255,205,110,0.85)');
    glow.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 60, 276, 180, 180);
  }
  ctx.fillStyle = '#33424e';
  roundRect(ctx, x + 18, 338, 25, 34, 5); ctx.fill();
  ctx.fillStyle = lit ? '#ffd98a' : '#b9cdd6';
  roundRect(ctx, x + 22, 344, 17, 22, 4); ctx.fill();
}

function drawAngler(ctx, state, bend) {
  const x = 252, feetY = 470;
  const lean = state.screen === 'fight' ? -state.fight.tension * 12 : state.charging ? -state.power * 9 : Math.sin(state.time * 1.6) * 2;
  ctx.save();
  ctx.translate(x, feetY);
  // Legs and boots.
  ctx.strokeStyle = '#3c4a5a'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -74); ctx.lineTo(-16, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -74); ctx.lineTo(26, -8); ctx.stroke();
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(-30, -12, 30, 11); ctx.fillRect(14, -12, 32, 11);
  // Torso: a teal fishing vest over a cream shirt.
  ctx.save();
  ctx.translate(0, -74); ctx.rotate(lean * 0.006);
  ctx.fillStyle = '#f4e3c2';
  roundRect(ctx, -24, -72, 52, 78, 16); ctx.fill();
  ctx.fillStyle = '#1f7a6d';
  roundRect(ctx, -24, -72, 52, 78, 16); ctx.fill();
  ctx.fillStyle = '#f4e3c2';
  ctx.beginPath(); ctx.moveTo(-6, -72); ctx.lineTo(14, -72); ctx.lineTo(4, -20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#17635a';
  roundRect(ctx, -20, -34, 17, 15, 3); ctx.fill();
  roundRect(ctx, 10, -34, 17, 15, 3); ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.arc(4, -58, 4.5, 0, Math.PI * 2); ctx.fill();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#e8b08a'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(16, -58); ctx.quadraticCurveTo(48, -46, 66, -58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -44); ctx.quadraticCurveTo(40, -30, 56, -40); ctx.stroke();
  // Head, hair, and the wide reed hat.
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(4, -92, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath(); ctx.arc(0, -100, 20, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#14242e';
  ctx.beginPath(); ctx.arc(14, -92, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(12, -82, 6, 0.25, 1.9); ctx.stroke();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(2, -108, 40, 9, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, -112, 22, 13, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f38';
  ctx.fillRect(-19, -114, 43, 6);
  ctx.restore();
  ctx.restore();
  void bend;
}

function rodTipFor(state, bend) {
  return { x: ROD_TIP.x + bend * 0.55, y: ROD_TIP.y + bend * 0.72 };
}

function drawRodAndLine(ctx, state, bend) {
  const grip = { x: 316, y: 366 };
  const tip = rodTipFor(state, bend);
  const mid = { x: (grip.x + tip.x) / 2 + 16, y: (grip.y + tip.y) / 2 - 26 - bend * 0.2 };
  ctx.strokeStyle = '#7a4a24'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 22, grip.y + 20);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#a06a3e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  // Reel.
  ctx.fillStyle = '#33424e';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 13, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#cfdbe8';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 13, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#cfdbe8'; ctx.lineWidth = 3;
  const spin = state.screen === 'fight' ? state.time * 14 : 0.6;
  ctx.beginPath();
  ctx.moveTo(grip.x + 4, grip.y + 13);
  ctx.lineTo(grip.x + 4 + Math.cos(spin) * 15, grip.y + 13 + Math.sin(spin) * 15);
  ctx.stroke();

  const target = lineTarget(state);
  if (!target) return;
  const tension = state.screen === 'fight' ? state.fight.tension : 0.12;
  const sag = (1 - tension) * 66;
  ctx.strokeStyle = state.screen === 'fight' && tension > 0.78 ? '#ff8a76' : 'rgba(255,255,255,0.92)';
  ctx.lineWidth = state.screen === 'fight' ? 2.6 : 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag - 30, target.x, target.y);
  ctx.stroke();
}

function lineTarget(state) {
  if (state.screen === 'fight' && state.fight) {
    const f = state.fight;
    return { x: f.x + 34 * fishScale(f), y: fightFishY(state) - 4 };
  }
  if (state.bobber) return { x: state.bobber.x, y: state.bobber.y };
  if (state.screen === 'aim' || state.screen === 'title') {
    return { x: 392, y: VIEW.waterY + 4 };
  }
  return null;
}

export function fishScale(fight) {
  return 0.72 + Math.min(1.15, fight.kg / 6);
}
export function fightFishY(state) {
  const f = state.fight;
  const leapY = Math.sin(Math.min(1, f.leap) * Math.PI) * 118;
  const base = VIEW.waterY - 16 - (1 - f.distance) * 26;
  return base - leapY + Math.sin(state.time * 7) * 5;
}

// The hooked fish, on the end of the line, fighting where you can see it.
export function drawFightFish(ctx, state) {
  const f = state.fight;
  if (!f) return;
  const y = fightFishY(state);
  const angle = -0.5 + f.leap * 0.85 + Math.sin(state.time * 9) * 0.14;
  // Its shadow and the churned water beneath.
  ctx.fillStyle = 'rgba(8,40,56,0.4)';
  ctx.beginPath(); ctx.ellipse(f.x, VIEW.waterY + 26, 66 * fishScale(f), 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(f.x, VIEW.waterY + 8, 34 + i * 26 + Math.sin(state.time * 6 + i) * 6, 7 + i * 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawFish(ctx, f.fish, f.x, y, fishScale(f), -1, { wiggle: state.time * 13, angle });
  if (f.mood === 'run') {
    ctx.fillStyle = '#ff7a6b';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💨 RUNNING!', f.x, y - 74 * fishScale(f));
  }
}

// --- Bobber, aim marker, particles -------------------------------------------
export function drawBobberAndAim(ctx, state) {
  if (state.screen === 'aim') {
    const x = state.charging ? castLandingX(state) : state.aimX;
    const pulse = 1 + Math.sin(state.time * 5) * 0.12;
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(x, VIEW.waterY + 12, 40 * pulse, 11 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, VIEW.waterY + 12, 24 * pulse, 7 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY - 34 + Math.sin(state.time * 5) * 4);
    ctx.lineTo(x - 9, VIEW.waterY - 50 + Math.sin(state.time * 5) * 4);
    ctx.lineTo(x + 9, VIEW.waterY - 50 + Math.sin(state.time * 5) * 4);
    ctx.closePath(); ctx.fill();
    if (state.charging) drawCastArc(ctx, state, x);
  }
  const b = state.bobber;
  if (b && state.screen !== 'fight') {
    const dip = state.screen === 'bite' ? 9 : Math.sin(state.time * 3.2) * 2.6;
    ctx.fillStyle = '#e84a38';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 9, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#33424e'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(b.x, b.y + dip - 8); ctx.lineTo(b.x, b.y + dip - 24); ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip - 27, 4.4, 0, Math.PI * 2); ctx.fill();
    if (state.screen === 'bite' && state.bite) drawBiteRing(ctx, state, b.x, b.y + dip);
  }
}

function drawCastArc(ctx, state, landingX) {
  for (let i = 1; i < 14; i++) {
    const t = i / 14;
    const x = ROD_TIP.x + (landingX - ROD_TIP.x) * t;
    const y = ROD_TIP.y + (VIEW.waterY + 6 - ROD_TIP.y) * t - Math.sin(t * Math.PI) * (150 + state.power * 90);
    ctx.fillStyle = '#ffd34d'; ctx.strokeStyle = 'rgba(10,44,60,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

function drawBiteRing(ctx, state, x, y) {
  const ring = Math.max(0, state.bite.ring);
  const r = 16 + ring * 92;
  const inGreen = ring >= 0.1 && ring <= 0.52;
  ctx.strokeStyle = inGreen ? '#7be382' : '#ffd34d';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(x, y - 8, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(123,227,130,0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y - 8, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(10,40,56,0.8)'; ctx.lineWidth = 5;
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeText('!', x, y - 64);
  ctx.fillText('!', x, y - 64);
}

export function drawParticles(ctx, state) {
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  for (const r of state.ripples) {
    ctx.globalAlpha = r.alpha;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(230,248,255,0.95)';
  for (const p of state.splashes) {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.font = '900 27px system-ui, sans-serif';
    ctx.strokeStyle = 'rgba(10,40,56,0.85)'; ctx.lineWidth = 5;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

export { moodInfo };
