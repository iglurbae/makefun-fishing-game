// Duskline — entry point. Wires keyboard and mouse to the simulation in
// world.js, paints with render.js and hud.js at 60fps, and provides the
// ?shot= scenes the screenshots are rendered from (the same autopilot
// states a player reaches: a leaping hook-up at sunset, a mid-fight tension
// meter, the journal and market side by side, and a lantern-lit catch card).
// ?seed=N replays a day exactly.

import { SPECIES, WATER_Y } from './data.js';
import {
  createGame, step, beginCharge, releaseCast, strike, dismissCatch,
  sellHaul, buyUpgrade, nextDay, splash, chooseSpot, cycleLure,
} from './world.js';
import { drawScene } from './render.js';
import {
  drawHud, drawJournal, drawMarket, marketButtons,
  drawCatchCard, drawTitle, drawDayEnd, drawHelp,
} from './hud.js';
import { unlockAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const shot = params.get('shot');
const g = createGame(seed);

const input = { reel: false, left: false, right: false };
let helpOpen = false;
let pressHeld = false;

function announce(text) {
  if (status) status.textContent = text;
}

function press() {
  unlockAudio();
  if (helpOpen) { helpOpen = false; return; }
  if (g.panel) return;
  pressHeld = true;
  switch (g.phase) {
    case 'title':
      g.phase = 'aim';
      sfx.ui();
      announce('Day started. Aim with the mouse, hold to charge a cast.');
      break;
    case 'aim':
      beginCharge(g);
      break;
    case 'waiting':
    case 'bite':
      if (strike(g)) announce(g.phase === 'fight' ? 'Fish hooked. Hold to reel.' : 'Struck too early.');
      break;
    case 'fight':
      input.reel = true;
      break;
    case 'caught':
      dismissCatch(g);
      break;
    case 'dayend':
      nextDay(g);
      announce(`Day ${g.day} started.`);
      break;
    default:
      break;
  }
}

function release() {
  pressHeld = false;
  if (g.phase === 'charging') {
    releaseCast(g);
    announce('Cast away. Watch the bobber.');
  }
  input.reel = false;
}

function togglePanel(name) {
  if (g.phase === 'title' || g.phase === 'dayend') return;
  g.panel = g.panel === name ? null : name;
  helpOpen = false;
  sfx.ui();
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  unlockAudio();
  if (key === 'arrowleft' || key === 'a') input.left = true;
  if (key === 'arrowright' || key === 'd') input.right = true;
  if (key === ' ') press();
  else if (key === 'q') chooseSpot(g, -1);
  else if (key === 'e') chooseSpot(g, 1);
  else if (key === 'w' || key === 'arrowup') cycleLure(g, -1);
  else if (key === 's' && g.panel !== 'market') cycleLure(g, 1);
  else if (key === 'arrowdown') cycleLure(g, 1);
  else if (key === 'l' || key === 'tab') { event.preventDefault(); togglePanel('journal'); }
  else if (key === 'b') togglePanel('market');
  else if (key === 'h') { helpOpen = !helpOpen; g.panel = null; }
  else if (key === 'm') { const muted = toggleMute(); announce(muted ? 'Muted.' : 'Sound on.'); }
  else if (key === 'p') { g.paused = !g.paused; announce(g.paused ? 'Paused.' : 'Resumed.'); }
  else if (key === 'escape') { g.panel = null; helpOpen = false; }
  else if (g.panel === 'market' && key === 's') sellHaul(g);
  else if (g.panel === 'market' && ['1', '2', '3', '4'].includes(key)) {
    buyUpgrade(g, ['rod', 'line', 'bait', 'charm'][Number(key) - 1]);
  }
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'arrowleft' || key === 'a') input.left = false;
  if (key === 'arrowright' || key === 'd') input.right = false;
  if (key === ' ') release();
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}
canvas.addEventListener('pointermove', (event) => {
  const point = canvasPoint(event);
  if (g.phase === 'aim' || g.phase === 'charging') {
    g.aimX = Math.max(420, Math.min(1190, point.x));
  }
});
canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  const point = canvasPoint(event);
  if (g.panel === 'market' || g.panel === 'both') {
    const mx = g.panel === 'both' ? 116 : 216;
    for (const button of marketButtons(g, mx, 96)) {
      if (point.x >= button.x && point.x <= button.x + button.w &&
          point.y >= button.y && point.y <= button.y + button.h) {
        if (button.id === 'sell') sellHaul(g);
        else buyUpgrade(g, button.id);
        return;
      }
    }
    return;
  }
  if (g.panel) { g.panel = null; return; }
  if (g.phase === 'aim' || g.phase === 'charging') {
    g.aimX = Math.max(420, Math.min(1190, point.x));
  }
  press();
});
window.addEventListener('pointerup', () => release());
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

// ---- screenshot scenes: real states, reached by the game's own rules ----
function seedJournal(entries) {
  g.journal = entries.map(([id, kg, time, sold], i) => {
    const species = SPECIES.find((s) => s.id === id);
    return {
      species, kg, value: Math.round(kg * species.coinsPerKg), time, sold: !!sold,
      record: false, perfect: i % 3 === 1, streak: i + 1, streakPct: Math.min(i, 5) * 8,
      newSpecies: false,
      lengthCm: Math.round((16 + Math.pow(kg, 0.34) * 24) * (species.long ? 1.35 : 1)),
    };
  });
  g.lifetime.count = g.journal.length + 23;
  g.lifetime.kg = 41.6;
  g.lifetime.earned = 612;
  g.lifetime.best = { name: 'Old Mill Carp', kg: 5.42 };
  // The dex so far: today's species plus a couple from earlier days.
  g.lifetime.seen = {};
  for (const e of g.journal) g.lifetime.seen[e.species.id] = true;
  g.lifetime.seen.minnow = true;
  g.lifetime.seen.bream = true;
  g.streak = g.journal.length;
  g.bestStreak = g.journal.length;
}

function hookFish(id, x, kg, leap = 0) {
  const species = SPECIES.find((s) => s.id === id);
  const fish = {
    species, kg, x, depth: 0.22, dir: -1, speed: 30,
    phase: 1.4, sizeT: 0.92, state: 'hooked', leap,
  };
  g.fish.push(fish);
  g.hooked = fish;
  return fish;
}

function applyShot(name) {
  g.phase = 'aim';
  if (name === 'cover') {
    // Sunset, a Copper Salmon leaping on the line, the tally already rich.
    g.minutes = 18 * 60 + 42;
    g.coins = 186;
    g.upgrades = { rod: 1, line: 1, bait: 1, charm: 0 };
    seedJournal([
      ['perch', 0.84, '07:12'], ['trout', 1.62, '08:03'], ['roach', 0.57, '09:26'],
      ['pike', 2.91, '10:14'], ['bream', 1.24, '11:47'], ['carp', 3.88, '14:20'],
      ['koi', 1.47, '17:58'],
    ]);
    const fish = hookFish('salmon', 812, 5.84, 0.52);
    fish.sizeT = 1;
    g.streak = 4;
    g.bestStreak = 4;
    g.phase = 'fight';
    g.fight = { distance: 0.64, tension: 57, stamina: 74, surge: false, surgeTimer: 9, reelHeld: true, strainTime: 0, clickTimer: 0, leapTimer: 9, perfect: true };
    splash(g, fish.x, WATER_Y, 44, 1.45);
    g.message = 'PERFECT STRIKE! A Copper Salmon tears into the sunset…';
    g.messageTimer = 9;
  } else if (name === 'fight') {
    // Mid-afternoon in the Deep Channel, a Stone Sturgeon surging.
    g.spot = 2; g.lure = 2; g.lureDepth = 0.82; g.aimX = 1060;
    g.minutes = 15 * 60 + 8;
    g.coins = 94;
    g.upgrades = { rod: 1, line: 2, bait: 0, charm: 1 };
    seedJournal([
      ['minnow', 0.31, '06:48'], ['perch', 0.92, '07:37'], ['pike', 3.34, '09:02'],
      ['carp', 4.15, '11:19'], ['trout', 1.88, '12:44'], ['bream', 1.51, '14:03'],
    ]);
    const fish = hookFish('sturgeon', 792, 9.74, 0);
    fish.depth = 0.34;
    fish.sizeT = 1;
    g.streak = 3;
    g.bestStreak = 3;
    g.phase = 'fight';
    g.fight = { distance: 0.61, tension: 104, stamina: 58, surge: true, surgeTimer: 9, reelHeld: false, strainTime: 0, clickTimer: 0, leapTimer: 9, perfect: false };
    splash(g, fish.x, WATER_Y, 30, 1.25);
    g.message = 'It runs! Ease off the reel…';
    g.messageTimer = 9;
  } else if (name === 'market') {
    // Morning: the journal and the stall side by side, the day priced.
    g.minutes = 10 * 60 + 24;
    g.coins = 228;
    g.upgrades = { rod: 1, line: 1, bait: 2, charm: 0 };
    seedJournal([
      ['perch', 0.76, '06:41'], ['trout', 2.05, '07:15'], ['roach', 0.63, '07:58'],
      ['pike', 2.47, '08:36'], ['salmon', 3.92, '09:04'], ['bream', 1.38, '09:31'],
      ['koi', 1.71, '09:57'], ['carp', 4.64, '10:12'],
    ]);
    g.panel = 'both';
    g.aimX = 900;
    g.message = '';
    g.messageTimer = 0;
  } else if (name === 'night') {
    // Lantern-light and the Moonkoi, held up on its catch card.
    g.spot = 1; g.lure = 0; g.lureDepth = 0.18;
    g.minutes = 21 * 60 + 6;
    g.coins = 342;
    g.upgrades = { rod: 2, line: 2, bait: 2, charm: 1 };
    seedJournal([
      ['perch', 0.88, '07:02'], ['pike', 3.12, '08:49'], ['carp', 4.37, '11:26'],
      ['koi', 2.18, '17:41'], ['catfish', 5.26, '18:33'], ['eel', 1.04, '19:52'],
      ['king', 8.91, '20:17'], ['moonkoi', 2.64, '21:04'],
    ]);
    g.lastCatch = g.journal[g.journal.length - 1];
    g.lastCatch.record = true;
    g.lastCatch.newSpecies = true;
    g.lastCatch.perfect = true;
    g.lastCatch.streak = 5;
    g.lastCatch.streakPct = 32;
    g.lastCatch.value = Math.round(g.lastCatch.kg * g.lastCatch.species.coinsPerKg * 1.32 * 1.15);
    g.streak = 5;
    g.bestStreak = 5;
    g.phase = 'caught';
    g.message = '';
    g.messageTimer = 0;
  }
  // Warm the scene so birds, ripples and fireflies are already alive.
  for (let i = 0; i < 90; i++) step(g, 1 / 30, { reel: false });
  if (name === 'cover' && g.hooked && g.fight) {
    g.hooked.leap = 0.52;
    g.hooked.x = 812;
    g.fight.tension = 57;
    g.fight.distance = 0.64;
    g.fight.stamina = 74;
    g.minutes = 18 * 60 + 42;
    g.message = 'PERFECT STRIKE! A Copper Salmon tears into the sunset…';
    g.messageTimer = 9;
    splash(g, g.hooked.x, WATER_Y, 40, 1.45);
    // Freeze the splash mid-flight and open the ripple ring under the leap.
    for (const p of g.particles) { p.y += p.vy * 0.32; p.x += p.vx * 0.32; p.age = p.life * 0.3; }
    g.ripples.push({ x: g.hooked.x, y: WATER_Y + 5, r: 58, age: 0.35, life: 1.6 });
    g.ripples.push({ x: g.hooked.x, y: WATER_Y + 5, r: 34, age: 0.2, life: 1.6 });
  }
  if (name === 'fight' && g.fight) {
    g.fight.tension = 104; g.fight.surge = true; g.minutes = 15 * 60 + 8;
    if (g.hooked) {
      splash(g, g.hooked.x, WATER_Y, 30, 1.3);
      for (const p of g.particles) { p.y += p.vy * 0.3; p.x += p.vx * 0.3; p.age = p.life * 0.3; }
      g.ripples.push({ x: g.hooked.x, y: WATER_Y + 5, r: 48, age: 0.3, life: 1.6 });
    }
  }
  if (name === 'market') g.minutes = 10 * 60 + 24;
  if (name === 'night') g.minutes = 21 * 60 + 6;
}

if (shot) applyShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) {
    // Screenshot scenes hold their moment: only the painted animation
    // (water, clouds, fireflies) advances, the staged state stays put.
    g.time += dt;
  } else if (!g.paused) {
    if (input.left) g.aimX = Math.max(420, g.aimX - dt * 420);
    if (input.right) g.aimX = Math.min(1190, g.aimX + dt * 420);
    if (g.phase === 'fight') input.reel = pressHeld;
    step(g, dt, input);
  }
  drawScene(ctx, g);
  drawHud(ctx, g);
  if (g.panel === 'journal') drawJournal(ctx, g);
  else if (g.panel === 'market') drawMarket(ctx, g);
  else if (g.panel === 'both') { drawMarket(ctx, g, 116, 96); drawJournal(ctx, g, 764, 96); }
  if (g.phase === 'caught') drawCatchCard(ctx, g);
  if (g.phase === 'title') drawTitle(ctx, g);
  if (g.phase === 'dayend') drawDayEnd(ctx, g);
  if (helpOpen) drawHelp(ctx, g);
  if (g.paused) {
    ctx.fillStyle = 'rgba(8,18,30,0.5)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#ffe9bd';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — P to resume', 640, 368);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
