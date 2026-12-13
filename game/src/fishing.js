// The fishing itself: aim and cast, the waiting bobber, the bite ring,
// and the fight — hold to reel, release while the fish runs, keep the
// tension needle in the green until the fish is at the dock.

import { VIEW, speciesById } from './config.js';
import { advanceClock, nearestShadow, recordCatch, rollSpecies, stockShadows } from './world.js';
import { sfx } from './audio.js';

export const ROD_TIP = { x: 336, y: 296 };
export const DOCK_EDGE_X = 352;

export function say(state, text, kind = 'info') {
  state.message = text;
  state.messageKind = kind;
}

export function addRipple(state, x, y, big = false) {
  state.ripples.push({ x, y, r: big ? 10 : 5, max: big ? 74 : 42, alpha: 0.75 });
}
export function addSplash(state, x, y, count = 22, power = 1) {
  for (let i = 0; i < count; i++) {
    state.splashes.push({
      x, y, vx: state.rng.range(-95, 95) * power, vy: state.rng.range(-230, -70) * power,
      r: state.rng.range(1.6, 4.2), life: state.rng.range(0.4, 0.85),
    });
  }
}
export function addFloater(state, x, y, text, colour = '#ffd34d') {
  state.floaters.push({ x, y, text, colour, life: 1.6 });
}

export function updateParticles(state, dt) {
  for (const r of state.ripples) { r.r += 46 * dt; r.alpha = Math.max(0, 0.75 * (1 - r.r / r.max)); }
  state.ripples = state.ripples.filter((r) => r.r < r.max);
  for (const p of state.splashes) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt; }
  state.splashes = state.splashes.filter((p) => p.life > 0);
  for (const f of state.floaters) { f.y -= 34 * dt; f.life -= dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  state.shake = Math.max(0, state.shake - dt * 2.4);
  state.flash = Math.max(0, state.flash - dt * 2);
}

// --- Casting -------------------------------------------------------------
// Aim chooses the landing point; holding charges power, and power moves
// the real landing point along the water. Wind nudges it. Landing on a
// shadow is the skill: that fish is the one that will bite.
export function beginCharge(state) {
  if (state.screen !== 'aim') return;
  state.charging = true;
  state.power = 0;
  state.chargeDir = 1;
}
export function updateCharge(state, dt) {
  if (!state.charging) return;
  state.power += state.chargeDir * dt * 0.95;
  if (state.power >= 1) { state.power = 1; state.chargeDir = -1; }
  if (state.power <= 0) { state.power = 0; state.chargeDir = 1; }
}
export function castLandingX(state) {
  const rodReach = state.gear.rod * 26;
  const x = 400 + state.power * (470 + rodReach) + state.wind * 14;
  return Math.max(386, Math.min(898, x));
}
export function releaseCast(state) {
  if (state.screen !== 'aim' || !state.charging) return;
  state.charging = false;
  state.stats.casts += 1;
  state.castsLeft -= 1;
  const targetX = castLandingX(state);
  state.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y, targetX, t: 0, landed: false,
    fromX: ROD_TIP.x, fromY: ROD_TIP.y,
  };
  state.screen = 'casting';
  say(state, 'The lure sails over the lagoon…');
  sfx.cast();
}
export function updateCast(state, dt) {
  const b = state.bobber;
  if (!b) return;
  b.t += dt * 1.55;
  const t = Math.min(1, b.t);
  b.x = b.fromX + (b.targetX - b.fromX) * t;
  const arc = Math.sin(t * Math.PI) * (150 + state.power * 90);
  b.y = b.fromY + (VIEW.waterY + 6 - b.fromY) * t - arc;
  if (t >= 1 && !b.landed) {
    b.landed = true;
    b.y = VIEW.waterY + 6;
    addRipple(state, b.x, b.y, true);
    addSplash(state, b.x, b.y, 14, 0.7);
    sfx.plop();
    startWaiting(state);
  }
}

// --- Waiting and the bite -------------------------------------------------
function startWaiting(state) {
  state.screen = 'waiting';
  const { shadow, distance } = nearestShadow(state, state.bobber.x);
  const onShadow = distance < 54;
  const nearShadow = distance < 120;
  const fish = onShadow || nearShadow ? speciesById(shadow.speciesId) : rollSpecies(state);
  const lureSpeed = 1 - state.gear.lure * 0.13;
  const wait = state.rng.range(1.6, 4.6) * lureSpeed * (onShadow ? 0.55 : nearShadow ? 0.8 : 1.25);
  state.bite = {
    fish, wait, nibbleAt: wait * state.rng.range(0.35, 0.7), nibbled: false,
    ring: 1, onShadow, shadowId: shadow?.speciesId ?? null,
  };
  say(state, onShadow
    ? 'Right on a shadow! Something big is circling the lure…'
    : nearShadow ? 'Close to a shadow — ripples gather round the bobber.'
      : 'Open water. The bobber bobs, patient as the reeds.');
  advanceClock(state, 0.22);
}
export function updateWaiting(state, dt) {
  const bite = state.bite;
  if (!bite) return;
  bite.wait -= dt;
  if (!bite.nibbled && bite.wait <= bite.nibbleAt) {
    bite.nibbled = true;
    addRipple(state, state.bobber.x, VIEW.waterY + 8);
    say(state, 'A nibble… not yet. Watch for the ring.', 'warn');
    sfx.nibble();
  }
  if (bite.wait <= 0) {
    state.screen = 'bite';
    bite.ring = 1;
    state.stats.bites += 1;
    addRipple(state, state.bobber.x, VIEW.waterY + 8, true);
    addSplash(state, state.bobber.x, VIEW.waterY + 4, 16, 0.8);
    say(state, 'BITE! Press Space or click as the ring meets the bobber!', 'bite');
    sfx.bite();
  }
}
// The ring shrinks for just over a second. Hooking inside the green band
// is a perfect hook; too early or too late and the fish is gone.
export function updateBiteRing(state, dt) {
  if (!state.bite) return;
  state.bite.ring -= dt * 0.82;
  if (state.bite.ring <= -0.22) missBite(state, 'Too slow — the ring closed and the fish slipped away.');
}
export function strikeHook(state) {
  if (state.screen !== 'bite' || !state.bite) return;
  const ring = state.bite.ring;
  if (ring > 0.52) { missBite(state, 'Too early! The lure jumped away from its mouth.'); return; }
  const perfect = ring >= 0.1 && ring <= 0.34;
  beginFight(state, state.bite.fish, perfect);
}
function missBite(state, text) {
  say(state, text, 'bad');
  sfx.escape();
  state.bite = null;
  state.bobber = null;
  state.screen = 'aim';
  stockShadows(state);
}

// --- The fight ------------------------------------------------------------
// Distance is the fish's ground to give up; tension is the line's temper.
// Holding reels distance in but winds tension up — fastest while the fish
// runs (the red mood). Releasing bleeds tension but lets it recover.
// Snap the line at full tension; lose it if it rests back to full distance.
export function beginFight(state, species, perfect) {
  const kg = state.rng.range(species.kg[0], species.kg[1]) * (perfect ? 1.12 : 1);
  state.fight = {
    fish: species, kg, distance: 0.72, tension: perfect ? 0.3 : 0.44,
    stamina: 1, mood: 'cruise', moodTimer: state.rng.range(0.9, 1.6),
    perfect, perfectTime: 0, leap: 0, x: state.bobber?.x ?? 680, reelTick: 0,
  };
  state.stats.hooked += 1;
  if (perfect) state.stats.perfectHooks += 1;
  state.screen = 'fight';
  state.shake = 0.5;
  addSplash(state, state.fight.x, VIEW.waterY, 30, 1.15);
  say(state, perfect
    ? `PERFECT HOOK! A ${species.name} — hold to reel, release when it runs!`
    : `FISH ON! A ${species.name} — hold to reel, release when it runs!`, 'bite');
  sfx.hook();
  sfx.splash(true);
}

const MOODS = {
  cruise: { label: 'cruising — reel it in', colour: '#9fd8a8' },
  run: { label: 'RUNNING! Release the line!', colour: '#ff7a6b' },
  rest: { label: 'resting — reel hard now', colour: '#ffd34d' },
  dive: { label: 'diving deep — ease off', colour: '#7ec8e8' },
};
export function moodInfo(mood) { return MOODS[mood] || MOODS.cruise; }

export function updateFight(state, dt, holding) {
  const f = state.fight;
  if (!f) return;
  const strength = f.fish.fight * (0.75 + f.kg / 9);
  f.moodTimer -= dt;
  if (f.moodTimer <= 0) {
    const tired = f.stamina < 0.35;
    f.mood = state.rng.weighted(tired
      ? [['rest', 5], ['cruise', 3], ['run', 1.2], ['dive', 1]]
      : [['run', 3.2 * strength], ['cruise', 3], ['dive', 1.6], ['rest', 1.4]]);
    f.moodTimer = state.rng.range(0.85, 1.7);
    if (f.mood === 'run') { sfx.run(); f.leap = 1; addSplash(state, f.x, VIEW.waterY, 20, 1); }
    if (f.mood === 'dive') addRipple(state, f.x, VIEW.waterY + 10, true);
  }
  f.leap = Math.max(0, f.leap - dt * 1.5);

  const rodCalm = 1 - state.gear.rod * 0.1;
  const lineForgive = 1 - state.gear.line * 0.14;
  if (holding) {
    const reelRate = f.mood === 'rest' ? 0.21 : f.mood === 'cruise' ? 0.15 : 0.055;
    f.distance -= reelRate * dt * (1.15 - strength * 0.18);
    const tensionRate = (f.mood === 'run' ? 0.62 : f.mood === 'dive' ? 0.42 : 0.2) * strength;
    f.tension += tensionRate * rodCalm * lineForgive * dt;
    f.stamina -= dt * (f.mood === 'run' ? 0.05 : 0.085);
    f.reelTick -= dt;
    if (f.reelTick <= 0) { f.reelTick = 0.14; sfx.reelClick(); }
  } else {
    f.tension -= dt * 0.55;
    f.distance += dt * (f.mood === 'run' ? 0.11 : f.mood === 'rest' ? 0.012 : 0.045) * strength;
    f.stamina = Math.min(1, f.stamina + dt * 0.03);
  }
  if (f.tension >= 0.32 && f.tension <= 0.72) f.perfectTime += dt;
  f.distance = Math.max(0, Math.min(1.08, f.distance));
  f.tension = Math.max(0, f.tension);
  f.x = DOCK_EDGE_X + 60 + f.distance * 470;

  if (f.tension >= 1) {
    state.stats.snapped += 1;
    say(state, `SNAP! The line parted — the ${f.fish.name} keeps the lure.`, 'bad');
    sfx.snap();
    endFight(state, false);
    return;
  }
  if (f.distance >= 1.05) {
    state.stats.escaped += 1;
    say(state, `It rested, turned, and was gone. The ${f.fish.name} escapes.`, 'bad');
    sfx.escape();
    endFight(state, false);
    return;
  }
  if (f.distance <= 0.02) landFish(state);
}

function landFish(state) {
  const f = state.fight;
  const entry = recordCatch(state, f.fish, f.kg);
  state.landed = { ...entry, species: f.fish, perfect: f.perfect, perfectTime: f.perfectTime };
  state.screen = 'landed';
  state.flash = 0.7;
  addSplash(state, 420, VIEW.waterY, 42, 1.3);
  addFloater(state, 470, 330, `+${entry.coins} coins`);
  addFloater(state, 470, 362, `${entry.kg.toFixed(1)} kg`, '#ffffff');
  say(state, `${entry.name} landed! ${entry.kg.toFixed(1)} kg · ${entry.coins} coins in the basket.`, 'good');
  sfx.landed();
  sfx.coins();
  state.fight = null;
  state.bobber = null;
  state.bite = null;
  advanceClock(state, 0.3);
  stockShadows(state);
}
function endFight(state, _landed) {
  state.fight = null;
  state.bobber = null;
  state.bite = null;
  state.screen = 'aim';
  advanceClock(state, 0.25);
  stockShadows(state);
}

export function reelInEmpty(state) {
  if (state.screen !== 'waiting') return;
  say(state, 'Reeled in empty. The cast still counts — choose the next shadow well.');
  state.bite = null;
  state.bobber = null;
  state.screen = 'aim';
  stockShadows(state);
}
