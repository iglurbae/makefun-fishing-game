// Duskline — the simulation. A seeded lake: fourteen species cruise at their
// own depths and feed at their own hours; the angler aims, charges a cast,
// watches the bobber, strikes on the bite and then fights the fish in on a
// tension meter that can snap the line. The day runs 06:00 to 22:00, the
// journal counts every catch, and the market stall turns the haul into
// coins and upgrades. Pure state and stepping — render.js only paints it.

import { SPECIES, UPGRADES, QUESTS, SPOTS, LURE_DEPTHS, DAY_START, DAY_END, WATER_Y, DOCK_X } from './data.js';
import { sfx } from './audio.js';

// Deterministic RNG (mulberry32) so ?seed=N replays a day exactly.
export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function clockText(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const g = {
    seed, rng,
    phase: 'title',           // title | aim | charging | casting | waiting | bite | fight | caught | dayend
    panel: null,              // null | journal | market | both
    day: 1,
    minutes: DAY_START,
    coins: 40,
    upgrades: { rod: 0, line: 0, bait: 0, charm: 0 },
    journal: [],              // today's catches, newest last
    lifetime: { count: 0, kg: 0, earned: 0, best: null, seen: {} },
    streak: 0,                // consecutive landed fish; pays a value bonus
    bestStreak: 0,
    quest: null,
    questDone: false,
    wind: 0,                  // -1..1, pushes the cast
    weather: 'Clear',
    aimX: 760,
    power: 0, powerDir: 1,
    bobber: null,             // {x, y, vx, vy, landed, dip}
    spot: 1,                  // index into SPOTS: reeds | open | deep
    lure: 1,                  // index into LURE_DEPTHS: surface | mid | bottom
    lureDepth: LURE_DEPTHS[1].depth,
    biteTimer: 0, biteWindow: 0, nibbleTimer: 0,
    hooked: null,             // the fish on the line during a fight
    fight: null,              // {distance, tension, stamina, surge, surgeTimer, reelHeld, strainTime}
    lastCatch: null,
    message: '', messageTimer: 0,
    particles: [], ripples: [], birds: [], fireflies: [],
    fish: [],
    time: 0,
    paused: false,
    grade: null,
  };
  startDay(g, true);
  spawnLake(g);
  return g;
}

function startDay(g, first = false) {
  g.minutes = DAY_START;
  g.journal = [];
  g.streak = 0;
  g.questDone = false;
  g.quest = QUESTS[Math.floor(g.rng() * QUESTS.length)];
  g.wind = Math.round((g.rng() * 2 - 1) * 10) / 10;
  g.weather = g.wind > 0.55 ? 'Fresh breeze' : g.wind < -0.55 ? 'Headwind' : g.rng() < 0.3 ? 'Soft drizzle' : 'Clear';
  g.phase = first ? 'title' : 'aim';
  g.bobber = null;
  g.hooked = null;
  g.fight = null;
  g.panel = null;
  g.grade = null;
  say(g, `Day ${g.day} on Embermere Lake. Quest: ${g.quest.text} (+${g.quest.bonus}c).`, 5);
}

export function nextDay(g) {
  g.day += 1;
  startDay(g);
  spawnLake(g);
}

function say(g, text, seconds = 3.5) {
  g.message = text;
  g.messageTimer = seconds;
}

// The visible shoal: each fish is a species instance cruising the lake so
// the player can read the water before casting. Rare fish keep deeper and
// further out; the hooked fish is always one of these, never conjured.
function spawnLake(g) {
  g.fish = [];
  for (let i = 0; i < 19; i++) g.fish.push(newFish(g, true));
}

function pickSpecies(g, nearX = null) {
  const hour = g.minutes / 60;
  const baitBonus = g.upgrades.bait * 0.55;
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = s.weight;
    if (hour >= s.hours[0] && hour <= s.hours[1]) w *= 2.4; else w *= 0.35;
    if (s.rarity >= 2) w *= 1 + baitBonus;
    if (nearX !== null) {
      // Far water and deep water favour the big, wary species.
      const far = clamp((nearX - 420) / 760, 0, 1);
      if (s.rarity >= 1) w *= 0.55 + far * 1.15;
      if (s.depth > 0.6) w *= 0.6 + far * 0.9;
      // The chosen spot holds its own fish; the lure depth must match
      // where a species cruises or it barely looks at the bait.
      if (SPOTS[g.spot].fish.includes(s.id)) w *= 3.2;
      const depthMatch = 1 - Math.abs(s.depth - g.lureDepth);
      w *= 0.35 + depthMatch * depthMatch * 1.5;
    }
    total += w;
    return w;
  });
  let roll = g.rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

function rollWeight(g, species) {
  const charm = 1 + g.upgrades.charm * 0.09;
  const t = Math.pow(g.rng(), 1.6); // most fish modest, a few whoppers
  return Math.round(lerp(species.kg[0], species.kg[1], t) * charm * 100) / 100;
}

function newFish(g, anywhere = false) {
  const species = pickSpecies(g);
  const sizeT = g.rng();
  return {
    species,
    kg: rollWeight(g, species),
    x: anywhere ? 380 + g.rng() * 840 : 1240 + g.rng() * 60,
    depth: clamp(species.depth + (g.rng() - 0.5) * 0.22, 0.06, 0.95),
    dir: g.rng() < 0.5 ? -1 : 1,
    speed: 14 + g.rng() * 26 + species.fight * 10,
    phase: g.rng() * Math.PI * 2,
    sizeT,
    state: 'cruise', // cruise | approach | hooked | flee
    leap: 0,
  };
}

export function fishY(fish) {
  return WATER_Y + 46 + fish.depth * 196;
}
export function fishLength(fish) {
  const base = fish.species.long ? 92 : 62;
  return base * (0.55 + fish.sizeT * 0.75) * (0.7 + Math.min(1.4, fish.kg / 4) * 0.35);
}

// ---- derived numbers the HUD and panels show ----
export function haulValue(g) {
  return g.journal.filter((c) => !c.sold).reduce((sum, c) => sum + c.value, 0);
}
export function haulKg(g) {
  return Math.round(g.journal.reduce((sum, c) => sum + c.kg, 0) * 100) / 100;
}
// How many of the fourteen species the angler has ever landed (the Lake Dex).
export function dexCount(g) {
  return Object.keys(g.lifetime.seen).length;
}

// The water is read in three zones; the aim ring names the one under it.
export function zoneName(x) {
  return x < 640 ? 'SHALLOWS' : x < 920 ? 'MIDWATER' : 'THE DEEP';
}
export function zoneHint(x) {
  return x < 640 ? 'minnows & perch' : x < 920 ? 'pike, trout, carp' : 'sturgeon & legends';
}

// What the rod hand can feel before the fish is seen: a size class.
export function sizeClass(kg) {
  return kg < 0.8 ? 'a light tug' : kg < 2 ? 'a lively fish' : kg < 4.5 ? 'something heavy' : kg < 8 ? 'a real weight' : 'a lake monster';
}

export function questProgress(g) {
  const q = g.quest;
  if (!q) return 0;
  switch (q.metric) {
    case 'count': return g.journal.length;
    case 'kg': return haulKg(g);
    case 'worth': return g.journal.reduce((s, c) => s + c.value, 0);
    case 'rare': return g.journal.filter((c) => c.species.rarity >= 2).length;
    case 'best': return g.journal.reduce((s, c) => Math.max(s, c.kg), 0);
    default: return 0;
  }
}

// ---- player actions, called from main.js input ----
// Q/E walks the bank between spots; the aim ring follows to that water.
export function chooseSpot(g, dir) {
  if (g.panel || !['aim', 'charging'].includes(g.phase)) return;
  g.spot = clamp(g.spot + dir, 0, SPOTS.length - 1);
  g.aimX = SPOTS[g.spot].x;
  say(g, `${SPOTS[g.spot].name} — ${SPOTS[g.spot].hint}.`, 2.4);
  sfx.ui();
}
// W/S sets how deep the lure fishes; match it to the fish you can see.
export function cycleLure(g, dir) {
  if (g.panel || !['aim', 'charging', 'waiting'].includes(g.phase)) return;
  g.lure = clamp(g.lure + dir, 0, LURE_DEPTHS.length - 1);
  g.lureDepth = LURE_DEPTHS[g.lure].depth;
  say(g, `${LURE_DEPTHS[g.lure].name} — fishing ${g.lure === 0 ? 'just under the surface' : g.lure === 1 ? 'mid-water' : 'on the lake bed'}.`, 2.4);
  sfx.ui();
}

export function beginCharge(g) {
  if (g.phase !== 'aim' || g.panel) return;
  g.phase = 'charging';
  g.power = 0;
  g.powerDir = 1;
}

export function releaseCast(g) {
  if (g.phase !== 'charging') return;
  const rodReach = 1 + g.upgrades.rod * 0.1;
  const target = clamp(DOCK_X + 190 + (g.power / 100) * 700 * rodReach + g.wind * 46, 400, 1215);
  // Blend the charged distance toward the aim ring so aiming still matters.
  const landX = clamp(lerp(target, g.aimX, 0.45), 400, 1215);
  const from = rodTip(g);
  const flight = 0.85 + g.power / 160;
  g.bobber = {
    x: from.x, y: from.y,
    vx: (landX - from.x) / flight,
    vy: (WATER_Y - from.y) / flight - 0.5 * 620 * flight,
    landed: false, dip: 0, landX,
  };
  g.phase = 'casting';
  sfx.cast();
}

export function rodTip(g) {
  const bend = g.phase === 'fight' && g.fight ? g.fight.tension / 100 : g.phase === 'charging' ? g.power / 220 : 0.08;
  return { x: DOCK_X + 118 - bend * 26, y: 300 + bend * 44 };
}

export function strike(g) {
  if (g.phase === 'bite' && g.hooked) {
    const fish = g.hooked;
    // A strike in the first third of the dive is a PERFECT STRIKE: the hook
    // sets deep, the fish tires faster and the market pays a premium.
    const perfect = g.biteWindow > 0.6;
    fish.state = 'hooked';
    g.phase = 'fight';
    const dist = clamp((fish.x - DOCK_X) / 900, 0.25, 1);
    g.fight = {
      distance: dist,
      tension: 34,
      stamina: (46 + fish.species.fight * 74 + Math.min(30, fish.kg * 2.2)) * (perfect ? 0.8 : 1),
      surge: false, surgeTimer: 1.6 + g.rng() * 1.6,
      reelHeld: false, strainTime: 0, clickTimer: 0, leapTimer: 2.2,
      perfect,
    };
    splash(g, fish.x, WATER_Y, perfect ? 40 : 26, perfect ? 1.3 : 1);
    sfx.hook();
    sfx.splash(true);
    say(g, perfect
      ? `PERFECT STRIKE! ${sizeClass(fish.kg)} — hooked clean…`
      : `Hooked! ${sizeClass(fish.kg)} is on the line…`, 2.6);
    return true;
  }
  if (g.phase === 'waiting') {
    // Struck too early: the shoal bolts, the streak dies, the bobber returns.
    for (const f of g.fish) if (Math.abs(f.x - g.bobber.x) < 190) f.state = 'flee';
    g.streak = 0;
    reelInEmpty(g, 'Too soon — you snatched the bait away. Streak lost.');
    return true;
  }
  return false;
}

function reelInEmpty(g, text) {
  g.phase = 'aim';
  g.bobber = null;
  g.hooked = null;
  say(g, text, 3);
}

export function dismissCatch(g) {
  if (g.phase !== 'caught') return;
  g.phase = g.minutes >= DAY_END ? 'dayend' : 'aim';
  g.lastCatch = null;
  if (g.phase === 'dayend') finishDay(g);
}

export function sellHaul(g) {
  const value = haulValue(g);
  if (value <= 0) { sfx.denied(); return 0; }
  for (const c of g.journal) c.sold = true;
  g.coins += value;
  g.lifetime.earned += value;
  sfx.coin();
  say(g, `Sold the haul for ${value} coins.`, 3);
  return value;
}

export function buyUpgrade(g, id) {
  const track = UPGRADES.find((u) => u.id === id);
  const level = g.upgrades[id];
  if (!track || level >= 3) { sfx.denied(); return false; }
  const price = track.prices[level];
  if (g.coins < price) { sfx.denied(); say(g, `Not enough coins — ${track.steps[level + 1]} costs ${price}c.`, 3); return false; }
  g.coins -= price;
  g.upgrades[id] = level + 1;
  sfx.buy();
  say(g, `Bought the ${track.steps[level + 1]}.`, 3);
  return true;
}

function finishDay(g) {
  if (g.grade) return;
  const worth = g.journal.reduce((s, c) => s + c.value, 0);
  const done = questProgress(g) >= g.quest.target;
  if (done && !g.questDone) {
    g.questDone = true;
    g.coins += g.quest.bonus;
    sfx.quest();
  }
  const score = worth + (done ? 150 : 0) + g.journal.length * 12 + dexCount(g) * 18 + g.bestStreak * 14;
  g.grade =
    score >= 950 ? { letter: 'S', title: 'Keeper of the Lanterns' } :
    score >= 650 ? { letter: 'A', title: 'Master of Embermere' } :
    score >= 420 ? { letter: 'B', title: 'Steady Hand' } :
    score >= 240 ? { letter: 'C', title: 'Dockside Regular' } :
    score >= 110 ? { letter: 'D', title: 'Patient Beginner' } :
                   { letter: 'E', title: 'The Fish Send Regards' };
  g.grade.worth = worth;
  g.grade.questDone = done;
}

// ---- particles & ripples (visual state, stepped here, painted in render) ----
export function splash(g, x, y, count = 16, spread = 1) {
  for (let i = 0; i < count; i++) {
    g.particles.push({
      x: x + (g.rng() - 0.5) * 26 * spread, y,
      vx: (g.rng() - 0.5) * 190 * spread,
      vy: -(90 + g.rng() * 230) * spread,
      life: 0.55 + g.rng() * 0.5, age: 0,
      r: 1.6 + g.rng() * 2.6,
    });
  }
  g.ripples.push({ x, y: WATER_Y + 4, r: 6, age: 0, life: 1.5 });
}

// ---- the step ----
export function step(g, dt, input) {
  g.time += dt;
  if (g.messageTimer > 0) g.messageTimer -= dt;

  // The clock: a full day in about nine minutes of play.
  if (g.phase !== 'title' && g.phase !== 'dayend' && !g.panel) {
    g.minutes += dt * 1.8;
    if (g.minutes >= DAY_END) {
      g.minutes = DAY_END;
      if (g.phase === 'aim' || g.phase === 'charging') { g.phase = 'dayend'; finishDay(g); }
      else if (g.phase !== 'caught') say(g, 'Lanterns out soon — land this one!', 3);
    }
  }

  stepFish(g, dt);
  stepParticles(g, dt);
  stepBirds(g, dt);

  switch (g.phase) {
    case 'charging': {
      g.power += g.powerDir * dt * 118;
      if (g.power >= 100) { g.power = 100; g.powerDir = -1; }
      if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
      break;
    }
    case 'casting': {
      const b = g.bobber;
      b.vy += 620 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y >= WATER_Y && b.vy > 0) {
        b.y = WATER_Y;
        b.landed = true;
        g.phase = 'waiting';
        const baitSpeed = 1 - g.upgrades.bait * 0.16;
        g.biteTimer = (2.6 + g.rng() * 5.2) * baitSpeed;
        g.nibbleTimer = 1 + g.rng() * 1.6;
        // A fresh fish, chosen for this water, comes to inspect the bait.
        const visitor = newFish(g);
        visitor.species = pickSpecies(g, b.x);
        visitor.kg = rollWeight(g, visitor.species);
        visitor.depth = clamp(visitor.species.depth + (g.rng() - 0.5) * 0.18, 0.06, 0.95);
        visitor.x = clamp(b.x + (g.rng() < 0.5 ? -1 : 1) * (230 + g.rng() * 160), 360, 1240);
        visitor.dir = visitor.x < b.x ? 1 : -1;
        visitor.state = 'approach';
        // A lure at the fish's own depth is taken fast; the wrong depth
        // means a long, nibbling wait — reading the water pays.
        const match = 1 - Math.abs(visitor.species.depth - g.lureDepth);
        g.biteTimer *= 1.45 - match * 0.75;
        g.fish.push(visitor);
        g.hooked = visitor;
        splash(g, b.x, WATER_Y, 14);
        sfx.plip();
      }
      break;
    }
    case 'waiting': {
      const b = g.bobber;
      b.dip = Math.max(0, b.dip - dt * 3);
      g.nibbleTimer -= dt;
      if (g.nibbleTimer <= 0 && g.biteTimer > 0.7) {
        g.nibbleTimer = 0.9 + g.rng() * 1.8;
        b.dip = 0.45;
        g.ripples.push({ x: b.x, y: WATER_Y + 4, r: 4, age: 0, life: 1.1 });
        sfx.nibble();
      }
      g.biteTimer -= dt;
      if (g.biteTimer <= 0 && g.hooked) {
        g.phase = 'bite';
        g.biteWindow = 0.95;
        b.dip = 1;
        splash(g, b.x, WATER_Y, 18);
        sfx.bite();
      }
      break;
    }
    case 'bite': {
      g.bobber.dip = 1;
      g.biteWindow -= dt;
      if (g.biteWindow <= 0) {
        if (g.hooked) { g.hooked.state = 'flee'; }
        g.streak = 0;
        sfx.escape();
        reelInEmpty(g, 'It spat the hook. Strike the moment the bobber dives!');
      }
      break;
    }
    case 'fight': {
      stepFight(g, dt, input);
      break;
    }
    default:
      break;
  }
}

function stepFight(g, dt, input) {
  const f = g.fight;
  const fish = g.hooked;
  if (!f || !fish) return;
  const strength = fish.species.fight;
  const tensionCap = 100 + g.upgrades.line * 16;
  const reelPower = 0.16 + g.upgrades.rod * 0.035;

  // Surges: the fish telegraphs, then runs. Reeling through a surge is how
  // lines snap; easing off lets it take line but keeps the hook.
  f.surgeTimer -= dt;
  if (f.surgeTimer <= 0) {
    f.surge = !f.surge;
    f.surgeTimer = f.surge ? 0.9 + g.rng() * 1.1 : 1.5 + g.rng() * 1.9 - strength * 0.5;
    if (f.surge) { splash(g, fish.x, WATER_Y, 12); sfx.splash(); }
  }

  f.reelHeld = !!input.reel;
  if (f.reelHeld) {
    const gain = reelPower * (f.surge ? 0.32 : 1) * (1 - strength * 0.34);
    f.distance -= gain * dt;
    f.tension += (f.surge ? 52 : 27) * (0.6 + strength * 0.75) * dt;
    f.stamina -= (f.tension > 38 && f.tension < 86 ? 15 : 8) * dt;
    f.clickTimer -= dt;
    if (f.clickTimer <= 0) { f.clickTimer = 0.09; sfx.reelClick(clamp(f.tension / tensionCap, 0, 1)); }
    if (f.tension > 82 && g.rng() < dt * 2.2) sfx.creak();
  } else {
    f.tension -= 46 * dt;
    f.distance += (f.surge ? 0.075 : 0.02) * (0.5 + strength) * dt;
    f.stamina += 2.4 * dt;
  }
  f.tension = clamp(f.tension, 4, tensionCap + 30);
  f.distance = clamp(f.distance, 0, 1.12);
  f.stamina = clamp(f.stamina, 0, 130);

  // The fish's place in the water follows the line; it thrashes near the
  // surface as it tires and leaps when it still has fight in it.
  fish.x = lerp(DOCK_X + 128, 1180, f.distance);
  fish.depth = clamp(0.12 + f.stamina / 260 + Math.sin(g.time * 2.6) * 0.05, 0.05, 0.8);
  fish.dir = f.surge ? 1 : -1;
  f.leapTimer -= dt;
  if (f.leapTimer <= 0 && f.stamina > 26) {
    f.leapTimer = 2.4 + g.rng() * 2.4;
    fish.leap = 1;
    splash(g, fish.x, WATER_Y, 22, 1.2);
    sfx.splash(true);
  }
  if (fish.leap > 0) fish.leap = Math.max(0, fish.leap - dt * 1.5);

  if (f.tension > tensionCap) {
    f.strainTime += dt;
    if (f.strainTime > 0.55) {
      fish.state = 'flee';
      splash(g, fish.x, WATER_Y, 30, 1.3);
      sfx.snap();
      const name = fish.species.name;
      g.fight = null;
      g.streak = 0;
      reelInEmpty(g, `The line snapped! The ${name} is gone. Ease off during surges.`);
      return;
    }
  } else {
    f.strainTime = Math.max(0, f.strainTime - dt * 2);
  }

  if (f.distance >= 1.1) {
    fish.state = 'flee';
    sfx.escape();
    g.fight = null;
    g.streak = 0;
    reelInEmpty(g, 'It ran the spool dry and shook free. Keep some pressure on.');
    return;
  }

  if (f.distance <= 0.045 || f.stamina <= 0) landFish(g);
}

function landFish(g) {
  const fish = g.hooked;
  const perfect = !!(g.fight && g.fight.perfect);
  // The streak pays: each consecutive landed fish adds +8% market value
  // (capped at +40%), and a perfect strike adds a further +15%.
  g.streak += 1;
  g.bestStreak = Math.max(g.bestStreak, g.streak);
  const streakPct = Math.min(g.streak - 1, 5) * 8;
  const priceBonus = (1 + g.upgrades.charm * 0.08) * (1 + streakPct / 100) * (perfect ? 1.15 : 1);
  const value = Math.max(2, Math.round(fish.kg * fish.species.coinsPerKg * priceBonus));
  const newSpecies = !g.lifetime.seen[fish.species.id];
  g.lifetime.seen[fish.species.id] = true;
  const entry = {
    species: fish.species, kg: fish.kg, value,
    time: clockText(g.minutes), sold: false,
    record: fish.kg > (g.lifetime.best?.kg ?? 0),
    perfect, streak: g.streak, streakPct, newSpecies,
    lengthCm: Math.round((16 + Math.pow(fish.kg, 0.34) * 24) * (fish.species.long ? 1.35 : 1)),
  };
  g.journal.push(entry);
  g.lifetime.count += 1;
  g.lifetime.kg = Math.round((g.lifetime.kg + fish.kg) * 100) / 100;
  if (entry.record) g.lifetime.best = { name: fish.species.name, kg: fish.kg };
  g.lastCatch = entry;
  g.phase = 'caught';
  g.bobber = null;
  g.fight = null;
  g.fish = g.fish.filter((f) => f !== fish);
  g.hooked = null;
  splash(g, DOCK_X + 150, WATER_Y, 30, 1.25);
  sfx.caught(fish.species.rarity);
  if (questProgress(g) >= g.quest.target && !g.questDone) {
    say(g, `Quest complete: ${g.quest.text}. Bonus lands at day’s end.`, 4);
  }
  // Keep the lake stocked.
  g.fish.push(newFish(g));
}

function stepFish(g, dt) {
  for (const fish of g.fish) {
    fish.phase += dt * (2 + fish.speed / 18);
    if (fish.state === 'hooked') continue;
    if (fish.state === 'approach' && g.bobber) {
      const targetX = g.bobber.x + Math.sin(g.time * 1.7 + fish.phase) * 26;
      const dx = targetX - fish.x;
      fish.dir = dx >= 0 ? 1 : -1;
      fish.x += clamp(dx, -1, 1) * Math.min(Math.abs(dx), 62 * dt);
      fish.depth += ((g.lureDepth) - fish.depth) * dt * 0.7;
      continue;
    }
    const speed = fish.state === 'flee' ? fish.speed * 4.2 : fish.speed;
    fish.x += fish.dir * speed * dt;
    if (fish.state === 'flee' && (fish.x < 330 || fish.x > 1260)) fish.state = 'cruise';
    if (fish.x > 1252) fish.dir = -1;
    if (fish.x < 356) fish.dir = 1;
  }
}

function stepParticles(g, dt) {
  for (const p of g.particles) {
    p.age += dt;
    p.vy += 720 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  g.particles = g.particles.filter((p) => p.age < p.life && p.y < WATER_Y + 26);
  for (const r of g.ripples) { r.age += dt; r.r += dt * 46; }
  g.ripples = g.ripples.filter((r) => r.age < r.life);
}

function stepBirds(g, dt) {
  if (g.rng() < dt * 0.05 && g.minutes < 20 * 60) {
    g.birds.push({ x: -40, y: 60 + g.rng() * 130, vx: 34 + g.rng() * 26, phase: g.rng() * 6 });
  }
  for (const b of g.birds) { b.x += b.vx * dt; b.phase += dt * 7; }
  g.birds = g.birds.filter((b) => b.x < 1340);
  // Fireflies gather once the light goes.
  const dusk = clamp((g.minutes / 60 - 19.4) / 1.4, 0, 1);
  while (g.fireflies.length < Math.floor(dusk * 42)) {
    g.fireflies.push({ x: 60 + g.rng() * 1160, y: 300 + g.rng() * 190, phase: g.rng() * 6.28, drift: 0.4 + g.rng() });
  }
  if (dusk <= 0) g.fireflies = [];
  for (const f of g.fireflies) {
    f.phase += dt * f.drift;
    f.x += Math.sin(f.phase * 1.7) * dt * 14;
    f.y += Math.cos(f.phase * 2.3) * dt * 9;
  }
}
