# 🎣 Nine Ripples at the Reed Gate

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/arrafi97/makefun-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/arrafi97/makefun-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Entry for the make.fun bounty **Make the best fishing game**:
https://make.fun/bounty/best-fishing-game-20261213-1200

One lagoon, three spots, twelve species, one market day. At **Reed Gate**,
**Deep Channel** and **Mangrove Roots** the shadows under the water tell you
what might bite — and each spot wakes at a different hour, from the dawn
perch to the dusk Golden Gatefish. Aim at a shadow, charge the cast, strike
as the bite ring closes, then read the fight: **hold to reel, release while
it runs**, and keep the line tension in the green until the fish is at the
dock. Every catch is counted in the **day ledger** that always prices the
basket, and the **dockside shop** sells a better rod, line and lure between
casts. Land 2,200 coins of fish before the light goes.

- **Mouse:** aim · hold and release to cast · click on the bite · hold to reel
- **Keyboard:** A/D or arrows aim · Space cast, strike and reel · 1/2/3 spots
  · B shop · R reel in empty · P pause · M sound
- 12 original species with their own colours and markings, a species journal,
  wind, a day clock, stars at dusk, and next days that carry your gear on.
  All art is drawn in code on one canvas; all sound is synthesised with
  WebAudio. No libraries, no network requests.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output and
writes `dossier.json` with the vendored make.fun library
(`vendor/makefun-game.ts`, copied from the kit unchanged).

MIT licensed — see [LICENSE](LICENSE).
