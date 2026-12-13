// Everything the player reads: the spot tabs and clock, the day ledger
// that always prices the basket, the dockside shop, the species journal,
// and the cards for a landed fish and the end of the day.

import {
  DAY, GEAR, RARITY_COLOUR, RARITY_STARS, SPECIES, SPOTS, VIEW,
  dayPhaseName, formatClock, speciesById,
} from './config.js';
import {
  basketWeight, basketWorth, bestCatch, dayStars, gearPrice, speciesSeenCount, spotName,
} from './world.js';
import { moodInfo } from './fishing.js';
import { drawFish, roundRect } from './render.js';

const INK = '#17303c';
const PAPER = '#fff6df';
const TEAL = '#14586b';

function panel(ctx, x, y, w, h, fill, r = 16) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, r); ctx.fill();
}
function text(ctx, str, x, y, size, colour = INK, weight = '700', align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}
function bar(ctx, x, y, w, h, frac, fill, track = 'rgba(23,48,60,0.18)') {
  panel(ctx, x, y, w, h, track, h / 2);
  if (frac > 0) panel(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, fill, h / 2);
}

// Clickable regions, shared by the painter and the input handler.
export function hudButtons(state) {
  const buttons = [];
  SPOTS.forEach((spot, i) => {
    buttons.push({ id: `spot:${spot.id}`, x: 18 + i * 196, y: 14, w: 186, h: 52 });
  });
  buttons.push({ id: 'shop', x: 938, y: 556, w: 320, h: 44 });
  if (state.screen === 'title') buttons.push({ id: 'start', x: 268, y: 512, w: 380, h: 64 });
  if (state.screen === 'landed') {
    buttons.push({ id: 'again', x: 238, y: 536, w: 230, h: 56 });
    buttons.push({ id: 'shop', x: 484, y: 536, w: 190, h: 56 });
  }
  if (state.screen === 'shop') {
    GEAR.forEach((gear, i) => {
      buttons.push({ id: `buy:${gear.id}`, x: 76 + i * 272, y: 392, w: 240, h: 54 });
    });
    buttons.push({ id: 'close-shop', x: 338, y: 632, w: 240, h: 52 });
  }
  if (state.screen === 'dayend') buttons.push({ id: 'next-day', x: 288, y: 600, w: 340, h: 58 });
  return buttons;
}

export function drawTopBar(ctx, state) {
  SPOTS.forEach((spot, i) => {
    const x = 18 + i * 196;
    const active = state.spotId === spot.id;
    panel(ctx, x, 14, 186, 52, active ? '#ffd34d' : 'rgba(10,44,60,0.72)', 14);
    if (active) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; roundRect(ctx, x, 14, 186, 52, 14); ctx.stroke(); }
    text(ctx, `${spot.key} · ${spot.name}`, x + 93, 38, 18, active ? INK : '#ffffff', '900', 'center');
    text(ctx, spot.depth, x + 93, 58, 12.5, active ? '#6b4d12' : '#bfe0ea', '700', 'center');
  });
  // Clock, casts and wind, top right of the water.
  panel(ctx, 622, 14, 276, 52, 'rgba(10,44,60,0.72)', 14);
  text(ctx, `🕐 ${formatClock(state.hour)}`, 640, 38, 20, '#ffffff', '900');
  text(ctx, dayPhaseName(state.hour), 640, 58, 12.5, '#bfe0ea');
  text(ctx, `🎣 ${state.castsLeft} casts`, 760, 38, 18, '#ffd34d', '900');
  text(ctx, `wind ${state.wind > 0 ? '→'.repeat(state.wind) : state.wind < 0 ? '←'.repeat(-state.wind) : 'calm'}`, 760, 58, 12.5, '#bfe0ea');
}

// The ledger: always on screen, so every frame prices the day — the
// counted catch, what it is worth, the log lines and the shop's prices.
export function drawLedger(ctx, state) {
  const x = VIEW.panelX;
  ctx.fillStyle = gradientPaper(ctx, x);
  ctx.fillRect(x, 0, VIEW.width - x, VIEW.height);
  ctx.fillStyle = '#c94f38';
  ctx.fillRect(x, 0, 7, VIEW.height);
  // Spiral binding holes.
  ctx.fillStyle = 'rgba(23,48,60,0.25)';
  for (let y = 34; y < VIEW.height; y += 52) { ctx.beginPath(); ctx.arc(x + 20, y, 6, 0, Math.PI * 2); ctx.fill(); }

  const left = x + 42;
  text(ctx, '📒 DAY LEDGER', left, 44, 27, INK, '900');
  text(ctx, `Day ${state.dayNumber} · ${spotName(state.spotId)} · ${formatClock(state.hour)}`, left, 70, 15, '#5a6b72');

  // The counted catch and what the day is worth, big.
  panel(ctx, left, 86, 302, 104, TEAL, 16);
  text(ctx, `🐟 ${state.basket.length} caught`, left + 18, 128, 27, '#ffffff', '900');
  text(ctx, `${basketWeight(state).toFixed(1)} kg in the basket`, left + 18, 156, 15, '#bfe0ea');
  text(ctx, `${basketWorth(state)}c`, left + 284, 128, 27, '#ffd34d', '900', 'right');
  text(ctx, 'day’s worth', left + 284, 156, 15, '#bfe0ea', '700', 'right');
  bar(ctx, left + 18, 168, 266, 11, basketWorth(state) / state.target, '#ffd34d', 'rgba(255,255,255,0.25)');
  text(ctx, `target ${state.target}c`, left, 210, 14.5, '#5a6b72');
  text(ctx, `👛 ${state.coins} coins`, left + 302, 210, 15, INK, '900', 'right');

  // The log itself, newest first.
  text(ctx, 'CATCH LOG', left, 242, 15, '#c94f38', '900');
  ctx.strokeStyle = 'rgba(23,48,60,0.2)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(left, 252); ctx.lineTo(left + 302, 252); ctx.stroke();
  const lines = [...state.basket].slice(-6).reverse();
  if (lines.length === 0) {
    text(ctx, 'No fish yet — the first cast', left, 282, 16, '#8a9aa0');
    text(ctx, 'writes the first line.', left, 306, 16, '#8a9aa0');
  }
  lines.forEach((entry, i) => {
    const y = 282 + i * 34;
    const sp = speciesById(entry.speciesId);
    drawFish(ctx, sp, left + 26, y - 6, 0.42, 1, { wiggle: state.time * 4 + i });
    text(ctx, entry.name, left + 62, y, 15.5, INK, '800');
    text(ctx, `${entry.kg.toFixed(1)} kg`, left + 62, y + 17, 12.5, '#5a6b72');
    text(ctx, `+${entry.coins}c`, left + 302, y, 17, '#1f7a4d', '900', 'right');
    text(ctx, RARITY_STARS[entry.rarity], left + 302, y + 17, 12, RARITY_COLOUR[entry.rarity] === '#9fd8a8' ? '#4d9a5f' : '#b8860b', '900', 'right');
  });

  // Shop prices and gear, always priced in the frame.
  const shopY = 492;
  text(ctx, '⚓ DOCKSIDE SHOP', left, shopY, 15, '#c94f38', '900');
  GEAR.forEach((gear, i) => {
    const y = shopY + 14 + i * 15;
    const level = state.gear[gear.id];
    const price = gearPrice(state, gear.id);
    text(ctx, `${gear.icon} ${gear.steps[level]}`, left, y + 12, 13.5, INK, '700');
    text(ctx, price === null ? 'finest ★' : `next ${price}c`, left + 302, y + 12, 13.5, price !== null && state.coins >= price ? '#1f7a4d' : '#8a9aa0', '900', 'right');
  });
  const shopBtn = { x: 938, y: 556, w: 320, h: 44 };
  panel(ctx, shopBtn.x, shopBtn.y, shopBtn.w, shopBtn.h, '#c94f38', 14);
  text(ctx, 'Open shop & journal  [B]', shopBtn.x + shopBtn.w / 2, shopBtn.y + 29, 18, '#ffffff', '900', 'center');

  text(ctx, `📖 species journal ${speciesSeenCount(state)}/12`, left, 626, 15, INK, '800');
  text(ctx, 'Aim mouse/A·D · hold Space cast+reel', left, 656, 13.5, '#5a6b72');
  text(ctx, '1·2·3 spots · B shop · P pause · M sound', left, 678, 13.5, '#5a6b72');
  text(ctx, 'Nine Ripples at the Reed Gate', left, 704, 13, '#a08b62', '700');
}

function gradientPaper(ctx, x) {
  const g = ctx.createLinearGradient(x, 0, VIEW.width, 0);
  g.addColorStop(0, '#f7ead0');
  g.addColorStop(0.12, PAPER);
  g.addColorStop(1, '#fdf3da');
  return g;
}

// The message banner and the meter the moment asks for.
export function drawBannerAndMeter(ctx, state) {
  const kindColour = { info: 'rgba(10,44,60,0.82)', warn: 'rgba(122,84,10,0.9)', bite: 'rgba(178,44,32,0.92)', good: 'rgba(24,96,58,0.92)', bad: 'rgba(90,32,40,0.92)' };
  panel(ctx, 18, 648, 880, 56, kindColour[state.messageKind] || kindColour.info, 16);
  text(ctx, state.message, 458, 684, 20, '#ffffff', '900', 'center');

  if (state.screen === 'aim') {
    panel(ctx, 300, 584, 316, 52, 'rgba(10,44,60,0.78)', 14);
    text(ctx, state.charging ? 'CAST POWER — release to throw!' : 'Hold Space / mouse to charge the cast', 458, 606, 15, '#ffffff', '900', 'center');
    // Power bar with the sweet band marked.
    panel(ctx, 322, 614, 272, 14, 'rgba(255,255,255,0.22)', 7);
    panel(ctx, 322 + 272 * 0.45, 614, 272 * 0.35, 14, 'rgba(123,227,130,0.55)', 7);
    if (state.power > 0) panel(ctx, 322, 614, Math.max(14, 272 * state.power), 14, '#ffd34d', 7);
  }
  if (state.screen === 'fight' && state.fight) drawFightMeters(ctx, state);
  if (state.screen === 'waiting') {
    panel(ctx, 318, 584, 280, 52, 'rgba(10,44,60,0.72)', 14);
    text(ctx, 'Watch the bobber…  [R] reel in empty', 458, 617, 16, '#ffffff', '900', 'center');
  }
}

function drawFightMeters(ctx, state) {
  const f = state.fight;
  const mood = moodInfo(f.mood);
  panel(ctx, 168, 548, 580, 88, 'rgba(10,44,60,0.85)', 16);
  text(ctx, `${f.fish.name} · ~${f.kg.toFixed(1)} kg`, 192, 578, 19, '#ffffff', '900');
  text(ctx, mood.label, 724, 578, 17, mood.colour, '900', 'right');
  // Tension: green band in the middle, snap at the right edge.
  text(ctx, 'LINE TENSION', 192, 600, 12, '#bfe0ea', '900');
  panel(ctx, 192, 606, 340, 16, 'rgba(255,255,255,0.2)', 8);
  panel(ctx, 192 + 340 * 0.32, 606, 340 * 0.4, 16, 'rgba(123,227,130,0.75)', 8);
  panel(ctx, 192 + 340 * 0.85, 606, 340 * 0.15, 16, 'rgba(255,90,70,0.8)', 8);
  const needleX = 192 + 340 * Math.min(1, f.tension);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(needleX, 600); ctx.lineTo(needleX - 8, 588); ctx.lineTo(needleX + 8, 588);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(needleX - 2, 602, 4, 24);
  // Distance to the dock and the fish's stamina.
  text(ctx, 'TO THE DOCK', 556, 600, 12, '#bfe0ea', '900');
  bar(ctx, 556, 606, 168, 16, 1 - f.distance, '#7ec8e8', 'rgba(255,255,255,0.2)');
  text(ctx, 'fish stamina', 556, 640, 11.5, '#bfe0ea');
  bar(ctx, 636, 630, 88, 9, f.stamina, '#ffb7d5', 'rgba(255,255,255,0.2)');
  text(ctx, f.tension > 0.8 ? '⚠ THE LINE IS SINGING — RELEASE!' : 'hold = reel · release = let it run', 192, 640, 13.5, f.tension > 0.8 ? '#ff9a8a' : '#d8ecf2', '800');
}

// --- Title, landed card, shop, day end ---------------------------------------
export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,38,54,0.42)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.height);
  panel(ctx, 108, 92, 700, 392, 'rgba(255,246,223,0.96)', 26);
  text(ctx, '🎣 NINE RIPPLES', 458, 168, 54, INK, '900', 'center');
  text(ctx, 'at the Reed Gate', 458, 212, 30, '#c94f38', '900', 'center');
  text(ctx, 'One lagoon, three spots, twelve species, one market day.', 458, 250, 18, '#5a6b72', '700', 'center');
  text(ctx, `Land ${DAY.targetCoins} coins of fish before the light goes.`, 458, 278, 18, '#5a6b72', '700', 'center');
  // A parade of the lagoon's fish.
  const parade = ['koi', 'gold', 'eel', 'perch', 'moon'];
  parade.forEach((id, i) => {
    drawFish(ctx, speciesById(id), 218 + i * 122, 348 + Math.sin(state.time * 2 + i * 1.4) * 7, 0.92, 1, { wiggle: state.time * 6 + i * 2 });
  });
  text(ctx, 'Aim at a shadow · hold to cast · strike on the ring', 458, 416, 17, INK, '800', 'center');
  text(ctx, 'then hold to reel — and release while it runs.', 458, 442, 17, INK, '800', 'center');
  panel(ctx, 268, 512, 380, 64, '#c94f38', 18);
  text(ctx, '▶  Start the fishing day', 458, 554, 25, '#ffffff', '900', 'center');
  text(ctx, 'mouse + keyboard · sound on with M', 458, 612, 14.5, '#ffffff', '700', 'center');
}

export function drawLandedCard(ctx, state) {
  const landed = state.landed;
  if (!landed) return;
  ctx.fillStyle = 'rgba(8,38,54,0.38)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.height);
  panel(ctx, 168, 118, 580, 396, 'rgba(255,246,223,0.97)', 26);
  text(ctx, landed.perfect ? '✦ PERFECT HOOK — LANDED! ✦' : '🎉 LANDED!', 458, 172, 30, '#c94f38', '900', 'center');
  drawFish(ctx, landed.species, 458, 262, 1.85, 1, { wiggle: state.time * 7 });
  text(ctx, landed.name, 458, 356, 34, INK, '900', 'center');
  text(ctx, `${RARITY_STARS[landed.rarity]} ${landed.rarity} · ${spotName(landed.spotId)} · ${formatClock(landed.hour)}`, 458, 386, 16, '#5a6b72', '700', 'center');
  panel(ctx, 248, 404, 200, 62, TEAL, 14);
  text(ctx, `${landed.kg.toFixed(1)} kg`, 348, 444, 27, '#ffffff', '900', 'center');
  panel(ctx, 468, 404, 200, 62, '#1f7a4d', 14);
  text(ctx, `+${landed.coins} coins`, 568, 444, 25, '#ffffff', '900', 'center');
  text(ctx, `catch #${state.basket.length} · basket worth ${basketWorth(state)}c of ${state.target}c`, 458, 498, 16, INK, '800', 'center');
  panel(ctx, 238, 536, 230, 56, '#c94f38', 16);
  text(ctx, '🎣 Cast again', 353, 572, 21, '#ffffff', '900', 'center');
  panel(ctx, 484, 536, 190, 56, TEAL, 16);
  text(ctx, '⚓ Shop [B]', 579, 572, 21, '#ffffff', '900', 'center');
}

export function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(8,38,54,0.55)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.height);
  panel(ctx, 42, 84, 832, 616, 'rgba(255,246,223,0.98)', 26);
  text(ctx, '⚓ The Dockside Shop', 458, 140, 34, INK, '900', 'center');
  text(ctx, `👛 ${state.coins} coins · basket worth ${basketWorth(state)}c · ${state.basket.length} fish logged`, 458, 172, 17, '#5a6b72', '800', 'center');
  GEAR.forEach((gear, i) => {
    const x = 76 + i * 272;
    const level = state.gear[gear.id];
    const price = gearPrice(state, gear.id);
    panel(ctx, x, 196, 240, 250, '#ffffff', 18);
    ctx.strokeStyle = 'rgba(23,48,60,0.16)'; ctx.lineWidth = 2;
    roundRect(ctx, x, 196, 240, 250, 18); ctx.stroke();
    text(ctx, gear.icon, x + 120, 252, 42, INK, '900', 'center');
    text(ctx, gear.name, x + 120, 288, 20, INK, '900', 'center');
    text(ctx, gear.steps[level], x + 120, 316, 16, '#1f7a6d', '900', 'center');
    text(ctx, '●'.repeat(level + 1) + '○'.repeat(3 - level), x + 120, 342, 17, '#e8a13a', '900', 'center');
    text(ctx, gear.blurb, x + 120, 368, 13.5, '#5a6b72', '700', 'center');
    const afford = price !== null && state.coins >= price;
    panel(ctx, x, 392, 240, 54, price === null ? '#9db3ba' : afford ? '#1f7a4d' : '#c9b896', 14);
    text(ctx, price === null ? 'Finest owned ★' : `Buy ${gear.steps[level + 1]} · ${price}c`,
      x + 120, 427, 16.5, '#ffffff', '900', 'center');
  });
  // The species journal: who you have met, and who still hides.
  text(ctx, `📖 Species journal — ${speciesSeenCount(state)} of 12 met`, 76, 492, 19, INK, '900');
  SPECIES.forEach((sp, i) => {
    const x = 96 + (i % 6) * 134;
    const y = 536 + Math.floor(i / 6) * 64;
    const seen = state.journal[sp.id];
    drawFish(ctx, sp, x, y, 0.62, 1, seen ? { wiggle: state.time * 5 + i } : { silhouette: true, alpha: 0.4 });
    text(ctx, seen ? `${seen.toFixed(1)} kg best` : '???', x, y + 30, 12, seen ? '#1f7a4d' : '#9db3ba', '900', 'center');
  });
  panel(ctx, 338, 632, 240, 52, '#c94f38', 16);
  text(ctx, 'Back to the water', 458, 666, 19, '#ffffff', '900', 'center');
}

export function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(8,38,54,0.5)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.height);
  panel(ctx, 128, 76, 660, 504, 'rgba(255,246,223,0.98)', 26);
  const stars = dayStars(state);
  text(ctx, `🌇 Day ${state.dayNumber} at the Reed Gate`, 458, 136, 33, INK, '900', 'center');
  text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), 458, 188, 46, '#e8a13a', '900', 'center');
  text(ctx, stars >= 2 ? 'The market bell rings for you!' : stars === 1 ? 'A honest day’s fishing.' : 'The lagoon keeps its secrets today.',
    458, 224, 18, '#5a6b72', '800', 'center');
  const best = bestCatch(state);
  const rows = [
    ['Fish counted', `${state.basket.length}`],
    ['Basket weight', `${basketWeight(state).toFixed(1)} kg`],
    ['Day’s worth', `${basketWorth(state)}c  (target ${state.target}c)`],
    ['Best catch', best ? `${best.name} · ${best.kg.toFixed(1)} kg · ${best.coins}c` : '—'],
    ['Perfect hooks', `${state.stats.perfectHooks} of ${state.stats.hooked} hooked`],
    ['Species journal', `${speciesSeenCount(state)} of 12`],
    ['Coins carried on', `${state.coins}c`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 268 + i * 40;
    if (i % 2 === 0) panel(ctx, 188, y - 26, 540, 36, 'rgba(20,88,107,0.08)', 10);
    text(ctx, label, 212, y, 17, '#5a6b72', '800');
    text(ctx, value, 704, y, 17, INK, '900', 'right');
  });
  if (best) drawFish(ctx, speciesById(best.speciesId), 458, 562, 0.8, 1, { wiggle: state.time * 6 });
  panel(ctx, 288, 600, 340, 58, '#c94f38', 16);
  text(ctx, `▶  Fish day ${state.dayNumber + 1}`, 458, 638, 22, '#ffffff', '900', 'center');
}

export function drawPause(ctx, state) {
  ctx.fillStyle = 'rgba(8,38,54,0.55)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.height);
  panel(ctx, 268, 238, 380, 210, 'rgba(255,246,223,0.97)', 24);
  text(ctx, '⏸ Paused', 458, 306, 36, INK, '900', 'center');
  text(ctx, 'The lagoon waits. P to resume.', 458, 348, 17, '#5a6b72', '700', 'center');
  text(ctx, `Day ${state.dayNumber} · ${state.basket.length} caught · ${basketWorth(state)}c`, 458, 390, 17, INK, '900', 'center');
  void state;
}
