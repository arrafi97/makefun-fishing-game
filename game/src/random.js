// A tiny seeded random source, so a day at the Reed Gate can be replayed
// exactly: the same seed grows the same shadows, bites and fights.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 20261213;
  function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  }
  return {
    next,
    range(min, max) { return min + next() * (max - min); },
    int(min, max) { return Math.floor(min + next() * (max - min + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
    // A weighted pick: entries are [value, weight] pairs.
    weighted(pairs) {
      let total = 0;
      for (const [, w] of pairs) total += w;
      let roll = next() * total;
      for (const [value, w] of pairs) {
        roll -= w;
        if (roll <= 0) return value;
      }
      return pairs[pairs.length - 1][0];
    },
  };
}

export function seedFromUrl() {
  const raw = new URLSearchParams(location.search).get('seed');
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 20261213;
}
