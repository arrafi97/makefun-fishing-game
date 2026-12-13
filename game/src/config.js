// Nine Ripples at the Reed Gate — the lagoon's fixed facts.
// Spots, species, gear and the shape of a day live here, so the fishing
// rules, the renderer and the ledger all read the same truth.

export const VIEW = { width: 1280, height: 720, waterY: 452, panelX: 916 };
export const DAY = { startHour: 6, endHour: 18, casts: 14, targetCoins: 2200 };

// Three spots on one lagoon. Depth and cover decide which shadows pass,
// and each spot wakes up at a different hour, so moving is a real choice.
export const SPOTS = [
  {
    id: 'reed', name: 'Reed Gate', key: '1', depth: 'shallow · reed shade',
    hint: 'Small fish all day, perch at dawn', sky: ['#ffd9a0', '#ff9e7a', '#7ec8c0'],
    water: ['#2e8f86', '#14586b'], reed: '#2f6b4f', sunX: 760, sunY: 150,
  },
  {
    id: 'channel', name: 'Deep Channel', key: '2', depth: 'deep · open current',
    hint: 'Big runners at midday', sky: ['#bfe8ff', '#7ec8e8', '#3f9db8'],
    water: ['#1f7fa8', '#0b3d63'], reed: '#256b5e', sunX: 640, sunY: 92,
  },
  {
    id: 'mangrove', name: 'Mangrove Roots', key: '3', depth: 'dark · root tangles',
    hint: 'Eels and gold at dusk', sky: ['#ffb37a', '#e86a92', '#4a5aa8'],
    water: ['#276b7a', '#122f52'], reed: '#1d4a3a', sunX: 712, sunY: 176,
  },
];

// Twelve species, each drawn from its own colours and markings, each with
// a home spot, a favourite hour, a fight temperament and a market price.
export const SPECIES = [
  { id: 'dace', name: 'Sunscale Dace', spot: 'reed', hour: 7, rarity: 'common', kg: [0.2, 0.7], coinsPerKg: 90, fight: 0.35, body: '#f2c14e', fin: '#e07b39', belly: '#fff3cf', mark: 'scales', shape: 'slim' },
  { id: 'perch', name: 'Reedfin Perch', spot: 'reed', hour: 6, rarity: 'common', kg: [0.4, 1.4], coinsPerKg: 120, fight: 0.55, body: '#5da85f', fin: '#2f6b4f', belly: '#e8f2c8', mark: 'stripes', shape: 'deep' },
  { id: 'tilapia', name: 'Ember Tilapia', spot: 'reed', hour: 10, rarity: 'common', kg: [0.5, 1.8], coinsPerKg: 110, fight: 0.6, body: '#c96f4a', fin: '#8a3b2e', belly: '#ffd9b0', mark: 'bands', shape: 'deep' },
  { id: 'catfish', name: 'Mud Pearl Catfish', spot: 'mangrove', hour: 17, rarity: 'uncommon', kg: [1.2, 4.2], coinsPerKg: 150, fight: 0.95, body: '#6b7f8e', fin: '#3d4f5e', belly: '#d9e4e8', mark: 'whiskers', shape: 'long' },
  { id: 'snapper', name: 'Mangrove Snapper', spot: 'mangrove', hour: 12, rarity: 'uncommon', kg: [0.8, 3.0], coinsPerKg: 190, fight: 0.85, body: '#b84a5e', fin: '#7a2438', belly: '#ffd6c2', mark: 'spot', shape: 'deep' },
  { id: 'pompano', name: 'Silver Pompano', spot: 'channel', hour: 11, rarity: 'uncommon', kg: [0.7, 2.6], coinsPerKg: 210, fight: 0.9, body: '#cfdbe8', fin: '#7fa3bd', belly: '#ffffff', mark: 'sheen', shape: 'deep' },
  { id: 'mackerel', name: 'Blue Runner Mackerel', spot: 'channel', hour: 13, rarity: 'uncommon', kg: [0.6, 2.2], coinsPerKg: 200, fight: 1.15, body: '#2e7fb8', fin: '#174a73', belly: '#dff2ff', mark: 'waves', shape: 'slim' },
  { id: 'grouper', name: 'Coral Grouper', spot: 'channel', hour: 15, rarity: 'rare', kg: [2.0, 6.5], coinsPerKg: 260, fight: 1.25, body: '#a8573c', fin: '#6e3320', belly: '#f4cfa8', mark: 'blotches', shape: 'deep' },
  { id: 'eel', name: 'Blueglass Eel', spot: 'mangrove', hour: 18, rarity: 'rare', kg: [0.8, 3.4], coinsPerKg: 320, fight: 1.35, body: '#3fb8c9', fin: '#1c6f8e', belly: '#d8fbff', mark: 'glow', shape: 'eel' },
  { id: 'koi', name: 'Nine-Ripple Koi', spot: 'reed', hour: 8, rarity: 'rare', kg: [1.0, 3.8], coinsPerKg: 340, fight: 1.05, body: '#fff6ea', fin: '#e86a4a', belly: '#ffffff', mark: 'patches', shape: 'long' },
  { id: 'gold', name: 'Golden Gatefish', spot: 'mangrove', hour: 17, rarity: 'legend', kg: [2.5, 7.5], coinsPerKg: 520, fight: 1.6, body: '#ffc93c', fin: '#e07b1e', belly: '#fff0b8', mark: 'crown', shape: 'deep' },
  { id: 'moon', name: 'Moonshadow Ray', spot: 'channel', hour: 17, rarity: 'legend', kg: [3.0, 9.0], coinsPerKg: 560, fight: 1.5, body: '#5a6fb8', fin: '#33427a', belly: '#dbe4ff', mark: 'moons', shape: 'ray' },
];

// The dockside shop: three gear tracks, three steps each. A better rod
// casts farther and steadies tension, stronger line forgives a run, and
// brighter lures pull rarer shadows toward the bobber.
export const GEAR = [
  { id: 'rod', name: 'Bamboo Rod', icon: '🎣', steps: ['Reed rod', 'Split-bamboo rod', 'Ironwood rod', 'Nine-ripple rod'], prices: [180, 420, 900], blurb: 'farther casts, calmer tension' },
  { id: 'line', name: 'Woven Line', icon: '🧵', steps: ['Cotton line', 'Braided line', 'Silk-core line', 'Gatekeeper line'], prices: [150, 380, 820], blurb: 'forgives a hard run' },
  { id: 'lure', name: 'Glass Lure', icon: '✨', steps: ['Bread bait', 'Copper spoon', 'Glass minnow', 'Moon-glass lure'], prices: [160, 400, 880], blurb: 'rarer shadows bite' },
];

export const RARITY_STARS = { common: '★', uncommon: '★★', rare: '★★★', legend: '★★★★' };
export const RARITY_COLOUR = { common: '#9fd8a8', uncommon: '#7ec8e8', rare: '#c9a8ff', legend: '#ffd34d' };

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}
export function formatClock(hourFloat) {
  const h = Math.floor(hourFloat);
  const m = Math.floor((hourFloat - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
export function dayPhaseName(hourFloat) {
  if (hourFloat < 8) return 'dawn bite';
  if (hourFloat < 11) return 'morning';
  if (hourFloat < 15) return 'midday runners';
  if (hourFloat < 17) return 'afternoon';
  return 'dusk gold';
}
