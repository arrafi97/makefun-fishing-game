// The state of a fishing day: the clock, the shadows under the water,
// the basket and ledger, the gear, and which fish a spot offers when.

import { DAY, GEAR, SPECIES, SPOTS, speciesById } from './config.js';
import { makeRandom } from './random.js';

export function createDay(seed, carried = null) {
  const rng = makeRandom(seed);
  const state = {
    rng,
    screen: 'title', // title | aim | casting | waiting | bite | fight | landed | shop | dayend | pause
    spotId: 'reed',
    dayNumber: carried?.dayNumber ?? 1,
    hour: DAY.startHour + 0.4,
    castsLeft: DAY.casts,
    target: DAY.targetCoins + ((carried?.dayNumber ?? 1) - 1) * 350,
    coins: carried?.coins ?? 120,
    gear: carried?.gear ?? { rod: 0, line: 0, lure: 0 },
    basket: [],          // every fish landed today, in order
    journal: carried?.journal ?? {}, // speciesId -> best kg ever
    totalCaughtEver: carried?.totalCaughtEver ?? 0,
    shadows: [],
    aimX: 660,           // where the cast marker sits on the water
    power: 0, charging: false, chargeDir: 1,
    bobber: null,        // {x, y, vx, vy, landed}
    bite: null,          // {timer, window, fish, nibbles}
    fight: null,         // {fish, kg, distance, tension, stamina, mood, moodTimer, perfectTime}
    landed: null,        // the fish just brought in, for its card
    message: 'Choose a spot, aim at a shadow, hold to cast.',
    messageKind: 'info',
    ripples: [], splashes: [], floaters: [],
    wind: 0, time: 0, shake: 0, flash: 0,
    shopReturn: 'aim',
    pausedFrom: null,
    stats: { casts: 0, bites: 0, hooked: 0, escaped: 0, snapped: 0, perfectHooks: 0 },
  };
  state.wind = Math.round(rng.range(-2, 2));
  stockShadows(state);
  return state;
}

export function carryOver(state) {
  return {
    dayNumber: state.dayNumber + 1,
    coins: state.coins,
    gear: { ...state.gear },
    journal: { ...state.journal },
    totalCaughtEver: state.totalCaughtEver,
  };
}

// Which species a spot offers at this hour, weighted: home spot and
// favourite hour pull hard, a bright lure coaxes the rare ones closer.
export function speciesWeights(state) {
  const lureBonus = state.gear.lure * 0.55;
  return SPECIES.map((sp) => {
    let w = sp.rarity === 'common' ? 30 : sp.rarity === 'uncommon' ? 16 : sp.rarity === 'rare' ? 6 : 1.6;
    if (sp.spot === state.spotId) w *= 3.2; else w *= 0.35;
    const hourGap = Math.abs(state.hour - sp.hour);
    w *= Math.max(0.25, 1.7 - hourGap * 0.22);
    if (sp.rarity === 'rare' || sp.rarity === 'legend') w *= 1 + lureBonus;
    return [sp, w];
  });
}

export function rollSpecies(state) {
  return state.rng.weighted(speciesWeights(state));
}

// The visible shadows: six fish cruising under the surface. You choose
// your cast by them — a long dark shape is worth a longer throw.
export function stockShadows(state) {
  state.shadows = [];
  for (let i = 0; i < 6; i++) {
    const sp = rollSpecies(state);
    state.shadows.push(makeShadow(state, sp, 400 + i * 82 + state.rng.range(-24, 24)));
  }
}
function makeShadow(state, sp, x) {
  const size = 0.42 + (sp.kg[1] / 9) * 0.55 + state.rng.range(0, 0.18);
  return {
    speciesId: sp.id, x, y: state.rng.range(510, 648),
    dir: state.rng.chance(0.5) ? 1 : -1,
    speed: state.rng.range(9, 26) * (sp.fight > 1 ? 1.35 : 1),
    size, phase: state.rng.range(0, Math.PI * 2),
    depth: state.rng.range(0.35, 0.9),
  };
}

export function updateShadows(state, dt) {
  for (const sh of state.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    sh.phase += dt * (2 + sh.speed * 0.06);
    if (sh.x < 370) { sh.x = 370; sh.dir = 1; }
    if (sh.x > 895) { sh.x = 895; sh.dir = -1; }
    // A hooked fish's kin scatter; a waiting bobber draws the curious.
    if (state.screen === 'waiting' && state.bobber?.landed) {
      const dx = state.bobber.x - sh.x;
      if (Math.abs(dx) < 190 && Math.abs(dx) > 26) sh.x += Math.sign(dx) * 14 * dt;
    }
  }
}

export function nearestShadow(state, x) {
  let best = null, bestDist = Infinity;
  for (const sh of state.shadows) {
    const d = Math.abs(sh.x - x);
    if (d < bestDist) { bestDist = d; best = sh; }
  }
  return { shadow: best, distance: bestDist };
}

// A landed fish becomes a ledger line: weight, price, and the day's worth.
export function recordCatch(state, species, kg) {
  const coins = Math.round(kg * species.coinsPerKg);
  const entry = {
    speciesId: species.id, name: species.name, kg: Math.round(kg * 10) / 10,
    coins, rarity: species.rarity, spotId: state.spotId, hour: state.hour,
  };
  state.basket.push(entry);
  state.coins += coins;
  state.totalCaughtEver += 1;
  if (!state.journal[species.id] || kg > state.journal[species.id]) state.journal[species.id] = entry.kg;
  return entry;
}

export function basketWorth(state) {
  return state.basket.reduce((sum, e) => sum + e.coins, 0);
}
export function basketWeight(state) {
  return state.basket.reduce((sum, e) => sum + e.kg, 0);
}
export function bestCatch(state) {
  return state.basket.reduce((best, e) => (!best || e.coins > best.coins ? e : best), null);
}
export function speciesSeenCount(state) {
  return Object.keys(state.journal).length;
}

// Gear prices and the shop's one transaction.
export function gearPrice(state, gearId) {
  const track = GEAR.find((g) => g.id === gearId);
  const level = state.gear[gearId];
  return level >= track.prices.length ? null : track.prices[level];
}
export function buyGear(state, gearId) {
  const price = gearPrice(state, gearId);
  if (price === null) return { ok: false, reason: 'Already the finest the dock sells.' };
  if (state.coins < price) return { ok: false, reason: `Needs ${price} coins — the basket holds ${state.coins}.` };
  state.coins -= price;
  state.gear[gearId] += 1;
  const track = GEAR.find((g) => g.id === gearId);
  return { ok: true, reason: `${track.steps[state.gear[gearId]]} is yours.` };
}

export function advanceClock(state, hours) {
  state.hour = Math.min(DAY.endHour + 0.5, state.hour + hours);
}
export function dayIsOver(state) {
  return state.castsLeft <= 0 || state.hour >= DAY.endHour;
}
export function dayStars(state) {
  const worth = basketWorth(state);
  if (worth >= state.target * 1.5) return 3;
  if (worth >= state.target) return 2;
  if (worth >= state.target * 0.55) return 1;
  return 0;
}
export function spotName(id) {
  return (SPOTS.find((s) => s.id === id) || SPOTS[0]).name;
}
export { speciesById };
