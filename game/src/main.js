// Nine Ripples at the Reed Gate — the day's loop and its controls.
// Mouse aims and holds; Space does the same from the keyboard. A/D or
// the arrows walk the cast marker, 1/2/3 change spot, B opens the shop.

import { VIEW, speciesById, spotById } from './config.js';
import {
  buyGear, carryOver, createDay, dayIsOver, recordCatch, stockShadows,
} from './world.js';
import {
  beginCharge, reelInEmpty, releaseCast, say, strikeHook,
  updateBiteRing, updateCast, updateCharge, updateFight, updateParticles, updateWaiting,
} from './fishing.js';
import { updateShadows } from './world.js';
import {
  drawBobberAndAim, drawDockAndAngler, drawFightFish, drawLagoon, drawParticles, drawShadows,
} from './render.js';
import {
  drawBannerAndMeter, drawDayEnd, drawLandedCard, drawLedger, drawPause,
  drawShop, drawTitle, drawTopBar, hudButtons,
} from './hud.js';
import { isMuted, refreshAmbience, sfx, toggleMute, wakeAudio } from './audio.js';
import { seedFromUrl } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const statusLine = document.getElementById('status');

const seed = seedFromUrl();
let state = createDay(seed);
let holding = false;
let lastMessage = '';
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) setupShot(shotName);
window.__game = state;

// --- Screenshot stagings: real game states, arranged at their best moment ---
function prefillBasket(entries) {
  for (const [id, kg] of entries) recordCatch(state, speciesById(id), kg);
}
function setupShot(name) {
  if (name === 'cover') {
    state.spotId = 'mangrove';
    state.hour = 17.15;
    state.castsLeft = 6;
    state.gear = { rod: 1, line: 1, lure: 1 };
    prefillBasket([['perch', 1.1], ['tilapia', 1.5], ['snapper', 2.4], ['pompano', 1.8], ['catfish', 3.1], ['koi', 2.2], ['mackerel', 1.6]]);
    state.coins = 486;
    state.screen = 'fight';
    state.fight = {
      fish: speciesById('gold'), kg: 5.4, distance: 0.36, tension: 0.58,
      stamina: 0.52, mood: 'rest', moodTimer: 2, perfect: true, perfectTime: 2.4,
      leap: 0.78, x: 582, reelTick: 0,
    };
    say(state, 'FISH ON! A Golden Gatefish — hold to reel, release when it runs!', 'bite');
  } else if (name === 'cast') {
    state.spotId = 'channel';
    state.hour = 12.6;
    state.castsLeft = 9;
    state.gear = { rod: 1, line: 0, lure: 1 };
    prefillBasket([['dace', 0.5], ['perch', 0.9], ['mackerel', 1.7], ['pompano', 2.1]]);
    state.coins = 342;
    state.screen = 'aim';
    state.charging = true;
    state.power = 0.64;
    state.aimX = 704;
    say(state, 'Midday in the Deep Channel — aim at the long shadow, release to throw.');
  } else if (name === 'shop') {
    state.spotId = 'reed';
    state.hour = 10.2;
    state.castsLeft = 8;
    state.gear = { rod: 1, line: 1, lure: 0 };
    prefillBasket([['dace', 0.6], ['perch', 1.2], ['tilapia', 1.6], ['koi', 2.6], ['snapper', 1.9]]);
    state.coins = 618;
    state.screen = 'shop';
    say(state, 'The dockside shop prices the day and sells a better cast.');
  } else if (name === 'landed') {
    state.spotId = 'reed';
    state.hour = 8.35;
    state.castsLeft = 10;
    state.gear = { rod: 0, line: 1, lure: 1 };
    prefillBasket([['dace', 0.5], ['perch', 1.0], ['tilapia', 1.4], ['dace', 0.7], ['perch', 1.3]]);
    const entry = recordCatch(state, speciesById('koi'), 1.9);
    state.coins = 428;
    state.landed = { ...entry, species: speciesById('koi'), perfect: true, perfectTime: 3.1 };
    state.screen = 'landed';
    say(state, 'Nine-Ripple Koi landed! 1.9 kg · 646 coins in the basket.', 'good');
  }
  stockShadows(state);
  if (name === 'cover') { // keep the hooked fish clear of the cruising shadows
    state.shadows = state.shadows.filter((sh) => Math.abs(sh.x - 582) > 130);
  }
}

// --- Actions ------------------------------------------------------------------
function startDay() {
  if (state.screen === 'title') {
    state.screen = 'aim';
    say(state, 'Dawn at the Reed Gate. Aim at a shadow and hold to cast.');
  }
}
function castAgain() {
  state.landed = null;
  if (dayIsOver(state)) { endDay(); return; }
  state.screen = 'aim';
  say(state, 'The shadows are moving again. Choose the next cast.');
}
function endDay() {
  state.screen = 'dayend';
  say(state, 'The light goes amber and the market bell rings.', 'good');
  sfx.dayEnd();
}
function nextDay() {
  const carried = carryOver(state);
  state = createDay(seed + carried.dayNumber * 7919, carried);
  state.screen = 'aim';
  window.__game = state;
  say(state, `Day ${state.dayNumber}. A fresh ledger, a higher market target.`);
}
function changeSpot(spotId) {
  if (!['aim', 'title', 'landed'].includes(state.screen)) return;
  if (state.spotId === spotId) return;
  state.spotId = spotId;
  state.hour = Math.min(18, state.hour + 0.2);
  stockShadows(state);
  const spot = spotById(spotId);
  say(state, `${spot.name} — ${spot.hint.toLowerCase()}.`);
  sfx.plop();
}
function toggleShop(force) {
  if (state.screen === 'shop' || force === false) {
    state.screen = state.shopReturn === 'landed' && state.landed ? 'landed' : 'aim';
    if (dayIsOver(state) && state.screen === 'aim') endDay();
    return;
  }
  if (['aim', 'landed', 'title'].includes(state.screen)) {
    state.shopReturn = state.screen === 'title' ? 'aim' : state.screen;
    state.screen = 'shop';
  }
}
function pressAction() {
  wakeAudio();
  if (state.screen === 'title') startDay();
  else if (state.screen === 'aim') beginCharge(state);
  else if (state.screen === 'bite') strikeHook(state);
  else if (state.screen === 'fight') holding = true;
  else if (state.screen === 'landed') castAgain();
  else if (state.screen === 'dayend') nextDay();
}
function releaseAction() {
  if (state.screen === 'aim' && state.charging) releaseCast(state);
  holding = false;
}
function runButton(id) {
  wakeAudio();
  if (id.startsWith('spot:')) changeSpot(id.slice(5));
  else if (id === 'start') startDay();
  else if (id === 'again') castAgain();
  else if (id === 'shop') toggleShop(true);
  else if (id === 'close-shop') toggleShop(false);
  else if (id === 'next-day') nextDay();
  else if (id.startsWith('buy:')) {
    const result = buyGear(state, id.slice(4));
    say(state, result.reason, result.ok ? 'good' : 'bad');
    if (result.ok) sfx.buy(); else sfx.denied();
  }
}

// --- Input ----------------------------------------------------------------------
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}
canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  if (state.screen === 'aim' && p.x < VIEW.panelX) {
    state.aimX = Math.max(392, Math.min(892, p.x));
  }
});
canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  const buttons = hudButtons(state);
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      runButton(b.id);
      return;
    }
  }
  if (p.x < VIEW.panelX) pressAction();
});
window.addEventListener('pointerup', releaseAction);

const keysDown = new Set();
window.addEventListener('keydown', (event) => {
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  if (event.repeat) return;
  keysDown.add(event.code);
  wakeAudio();
  if (event.code === 'Space' || event.code === 'Enter') pressAction();
  else if (event.code === 'Digit1') changeSpot('reed');
  else if (event.code === 'Digit2') changeSpot('channel');
  else if (event.code === 'Digit3') changeSpot('mangrove');
  else if (event.code === 'KeyB') toggleShop();
  else if (event.code === 'KeyR') reelInEmpty(state);
  else if (event.code === 'KeyM') {
    const nowMuted = toggleMute();
    refreshAmbience();
    say(state, nowMuted ? 'Sound off. The lagoon keeps its own counsel.' : 'Sound on — water, bells and coins.');
  } else if (event.code === 'KeyP' || event.code === 'Escape') {
    if (state.screen === 'shop') toggleShop(false);
    else if (state.screen === 'pause') state.screen = state.pausedFrom || 'aim';
    else if (!['title', 'dayend'].includes(state.screen)) {
      state.pausedFrom = state.screen;
      state.screen = 'pause';
      holding = false;
      state.charging = false;
    }
  }
});
window.addEventListener('keyup', (event) => {
  keysDown.delete(event.code);
  if (event.code === 'Space') releaseAction();
});

// --- Loop -------------------------------------------------------------------------
function update(dt) {
  state.time += dt;
  updateParticles(state, dt);
  if (shotName) { updateShadows(state, dt * 0.35); return; }
  if (state.screen === 'pause' || state.screen === 'shop') return;
  updateShadows(state, dt);
  if (state.screen === 'aim') {
    const speed = 330 * dt;
    if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) state.aimX = Math.max(392, state.aimX - speed);
    if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) state.aimX = Math.min(892, state.aimX + speed);
    updateCharge(state, dt);
  } else if (state.screen === 'casting') updateCast(state, dt);
  else if (state.screen === 'waiting') updateWaiting(state, dt);
  else if (state.screen === 'bite') updateBiteRing(state, dt);
  else if (state.screen === 'fight') updateFight(state, dt, holding);
  if (state.screen === 'aim' && dayIsOver(state)) endDay();
  if (state.message !== lastMessage) {
    lastMessage = state.message;
    statusLine.textContent = state.message;
  }
}

function draw() {
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 7;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawLagoon(ctx, state);
  drawShadows(ctx, state);
  drawDockAndAngler(ctx, state);
  drawFightFish(ctx, state);
  drawBobberAndAim(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
  drawTopBar(ctx, state);
  drawLedger(ctx, state);
  drawBannerAndMeter(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'landed') drawLandedCard(ctx, state);
  else if (state.screen === 'shop') drawShop(ctx, state);
  else if (state.screen === 'dayend') drawDayEnd(ctx, state);
  else if (state.screen === 'pause') drawPause(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,240,190,${state.flash * 0.35})`;
    ctx.fillRect(0, 0, VIEW.panelX, VIEW.height);
  }
  void isMuted;
}

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  frames += 1;
  if (shotName && frames >= 4) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
