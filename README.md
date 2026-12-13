# Duskline

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/iglurbae/makefun-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/iglurbae/makefun-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original fishing game built for the [make.fun “best fishing game” competition](https://make.fun/bounty/best-fishing-game-20261213-1200). It plays offline in a desktop browser from static files — no build step, no network requests, no libraries.

![Duskline — a Copper Salmon leaping on the line at sunset, seven fish already counted](screenshots/1-cover.jpg)

## The game

You have one day on Embermere Lake, from first light at 06:00 until the lanterns come out at 22:00. The sky walks from dawn gold through noon blue to a firefly dusk, and the fourteen species of the lake feed at their own hours in their own water — Silver Minnows in the shallows at breakfast, Dusk Catfish and Glass Eels after dark, and somewhere out in the deep water, the Ember King.

- **Read the water.** The shoal is visible through the surface, cruising at species depth. Rare fish carry a glint. Far, deep casts reach warier fish.
- **Aim and cast.** Move the ring with mouse or arrow keys, hold to charge the cast power, release to throw. Wind pushes the cast.
- **Strike on the dive.** A visitor circles the bait, nibbles, then takes it — the bobber plunges and the “!” flies. Strike in that instant or lose it; strike early and you snatch the bait away.
- **Fight on the tension meter.** Hold to reel inside the green band while the fish's stamina drains; when it surges, ease off or the line sings into the red and snaps. Big fish leap, run the spool, and can shake free.
- **Every catch is counted.** The tally bar never leaves the screen: fish caught, total kilos, haul worth, coins. The catch card weighs and prices each fish; the journal (**L**) lists the day line by line.
- **Sell and upgrade.** The market stall (**B**) buys the haul and sells four upgrade tracks — rod, line, bait and charm — three steps each, from Willow Wand to the Master's Rod.
- **A quest a day.** Land eight fish, haul 15 kg, take a Rare, and so on, for a bonus at dusk. The day ends with a grade from E to **S — Keeper of the Lanterns**, then the next morning begins.

All art is painted on canvas and all sound is synthesised with WebAudio — cast whoosh, bobber plip, bite alarm, straining reel clicks, catch jingles, lapping water and distant birds. There are no image or audio files. Every day is seeded (`?seed=N`), so a day can be replayed exactly.

## How to play

| Input | Action |
| --- | --- |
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
