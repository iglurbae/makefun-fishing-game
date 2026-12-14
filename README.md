# Duskline

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/iglurbae/makefun-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/iglurbae/makefun-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original fishing game built for the [make.fun “best fishing game” competition](https://make.fun/bounty/best-fishing-game-20261213-1200). It plays offline in a desktop browser from static files — no build step, no network requests, no libraries.

![Duskline — a perfect strike hooks a Copper Salmon leaping at sunset, streak ×4, seven fish and eight species already counted](screenshots/1-cover.jpg)

## The game

You have one day on Embermere Lake, from first light at 06:00 until the lanterns come out at 22:00. The sky walks from dawn gold through noon blue to a firefly dusk, and the fourteen species of the lake feed at their own hours in their own water — Silver Minnows in the shallows at breakfast, Dusk Catfish and Glass Eels after dark, and somewhere out in the deep water, the Ember King.

- **Read the water, pick your spot.** The shoal is visible through the surface, cruising at species depth under shafts of light, each fish shadowed on the water below. Walk the bank with **Q/E** between three spots — Reed Shallows (pike, perch), Open Water (trout, salmon) and the Deep Channel (sturgeon, catfish, legends) — and set the lure depth with **W/S**: surface, mid-water or lake bed. Spot and depth together decide which fish even look at the bait, and a lure at a fish's own depth is taken fast while the wrong depth means a long nibbling wait.
- **Aim and cast.** Move the ring with mouse or arrow keys, hold to charge the cast power, release to throw. Wind pushes the cast.
- **Strike on the dive — perfectly.** A visitor circles the bait, nibbles, then takes it — the bobber plunges and the “!” flies. Strike in the first instant for a **PERFECT STRIKE**: the hook sets deep, the fish tires faster and the market pays +15%. Strike early and you snatch the bait away.
- **Fight on the tension meter.** Hold to reel inside the green band while the fish's stamina drains; the meter names what the rod hand feels (“a lake monster · ~9.7 kg”) before you ever see it. When it surges, ease off or the line sings into the red and snaps. Big fish leap, run the spool, and can shake free.
- **Streaks pay.** Every consecutive landed fish adds +8% to its market value, up to +40% — and one snap, escape or early strike kills the streak. The flame badge counts it where everyone can see.
- **Every catch is counted.** The tally bar never leaves the screen: fish caught, total kilos, haul worth, coins, and species landed out of fourteen. The catch card weighs, measures and prices each fish under its rarity stars; the journal (**L**) lists the day line by line and tracks the **Lake Dex** — all fourteen species, pip by pip.
- **Sell and upgrade.** The market stall (**B**) buys the haul and sells four upgrade tracks — rod, line, bait and charm — three steps each, from Willow Wand to the Master's Rod, with the exact numbers each step buys.
- **A quest a day.** Land ten fish, haul 25 kg, catch 900 coins' worth, take a Rare, and so on, for a bonus at dusk, its progress bar filling under the tally. The day ends with a grade from E to **S — Keeper of the Lanterns**, then the next morning begins.

All art is painted on canvas and all sound is synthesised with WebAudio — cast whoosh, bobber plip, bite alarm, straining reel clicks, catch jingles, lapping water and distant birds. There are no image or audio files. Every day is seeded (`?seed=N`), so a day can be replayed exactly.

## How to play

| Input | Action |
| --- | --- |
| Q / E | Walk the bank: Reed Shallows, Open Water, Deep Channel |
| W / S | Lure depth: surface, mid-water, lake bed |
| Mouse move / ← → (or A/D) | Aim the cast ring |
| Hold Space or mouse, release | Charge and cast |
| Space / click on the dive | Strike and hook |
| Hold / release Space or mouse | Reel / ease off during the fight |
| L | Catch journal |
| B | Market stall (S sells, 1–4 buy upgrades) |
| H | Help |
| P | Pause |
| M | Mute / unmute |

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. The entry program hands the game in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

## Layout

- `game/index.html` — the page; everything it loads is under `game/`
- `game/src/data.js` — the fourteen species, upgrades, quests and sky stops
- `game/src/world.js` — the simulation: shoal, cast, bite, fight, journal, market, day cycle
- `game/src/render.js` — the canvas painter: sky, hills, water, dock, angler, fish
- `game/src/hud.js` — tally bar, meters, journal and market panels, catch card
- `game/src/audio.js` — synthesised WebAudio sound and lake ambience
- `game/src/main.js` — input, the frame loop and the `?shot=` screenshot scenes
- `screenshots/` — real renders of the game (`shots.json` lists the scenes)
- `main.ts`, `vendor/makefun-game.ts` — the make.fun entry program and its vendored library

## License

MIT — see [LICENSE](LICENSE).
