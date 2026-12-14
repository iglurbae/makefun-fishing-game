// Duskline — the interface painted over the lake: the day's tally always on
// screen (clock, coins, fish counted, kilos, haul value), the quest, the
// cast power and fight tension meters, the catch journal, the market stall
// panel with its upgrades, the catch card and the title and day-end cards.

import { UPGRADES, RARITY_NAMES, RARITY_COLOURS, WATER_Y, SPECIES, SPOTS, LURE_DEPTHS } from './data.js';
import { clockText, haulValue, haulKg, questProgress, dexCount, sizeClass } from './world.js';
import { drawFish, palette } from './render.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function panelBox(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(4,12,22,0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = 'rgba(16,30,44,0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,205,130,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd9a0';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 22, y + 38);
    ctx.strokeStyle = 'rgba(255,205,130,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 50);
    ctx.lineTo(x + w - 22, y + 50);
    ctx.stroke();
  }
}

function chip(ctx, x, y, label, value, colour = '#ffffff') {
  ctx.font = '600 13px system-ui, sans-serif';
  const labelW = ctx.measureText(label).width;
  ctx.font = 'bold 21px system-ui, sans-serif';
  const valueW = ctx.measureText(value).width;
  const w = labelW + valueW + 30;
  ctx.fillStyle = 'rgba(10,24,38,0.68)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 42, 11);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(205,225,238,0.85)';
  ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.fillText(label, x + 13, y + 27);
  ctx.fillStyle = colour;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(value, x + 19 + labelW, y + 29);
  return w;
}

export function drawHud(ctx, g) {
  // Top tally bar: the catch is counted where everyone can see it.
  let x = 16;
  const y = 14;
  x += chip(ctx, x, y, 'DAY ' + g.day, clockText(g.minutes), '#ffe9bd') + 9;
  x += chip(ctx, x, y, 'FISH CAUGHT', String(g.journal.length), '#aee6b8') + 9;
  x += chip(ctx, x, y, 'TOTAL', haulKg(g).toFixed(2) + ' kg') + 9;
  x += chip(ctx, x, y, 'HAUL WORTH', haulValue(g) + 'c', '#ffd98a') + 9;
  x += chip(ctx, x, y, 'COINS', String(g.coins), '#ffd23e') + 9;
  x += chip(ctx, x, y, 'SPECIES', `${dexCount(g)}/${SPECIES.length}`, '#a8d8ff') + 9;

  // Day-progress sun track, top right.
  const trackX = 1010;
  const trackW = 252;
  ctx.fillStyle = 'rgba(10,24,38,0.68)';
  ctx.beginPath();
  ctx.roundRect(trackX, y, trackW, 42, 11);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.stroke();
  const dayT = clamp((g.minutes - 360) / (22 * 60 - 360), 0, 1);
  const grad = ctx.createLinearGradient(trackX + 14, 0, trackX + trackW - 14, 0);
  grad.addColorStop(0, '#ffd98a');
  grad.addColorStop(0.55, '#ffb35c');
  grad.addColorStop(1, '#5a6fae');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(trackX + 14, y + 17, trackW - 28, 8, 4);
  ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(trackX + 14, y + 17, (trackW - 28) * dayT, 8, 4);
  ctx.fill();
  const sunX = trackX + 14 + (trackW - 28) * dayT;
  ctx.fillStyle = dayT > 0.9 ? '#f2ead8' : '#ffe9a8';
  ctx.beginPath(); ctx.arc(sunX, y + 21, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(205,225,238,0.9)';
  ctx.font = '600 11.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('06:00', trackX + 14, y + 38);
  ctx.textAlign = 'right';
  ctx.fillText('22:00', trackX + trackW - 14, y + 38);

  // Quest card under the tally (hidden while a panel owns that corner).
  if (g.quest && g.phase !== 'title' && !g.panel) {
    const progress = questProgress(g);
    const done = progress >= g.quest.target;
    const shown = g.quest.metric === 'kg' || g.quest.metric === 'best'
      ? `${Number(progress).toFixed(1)} / ${g.quest.target} kg`
      : `${Math.floor(progress)} / ${g.quest.target}`;
    ctx.fillStyle = 'rgba(10,24,38,0.66)';
    ctx.beginPath();
    ctx.roundRect(16, 66, 348, 54, 11);
    ctx.fill();
    ctx.strokeStyle = done ? 'rgba(140,230,150,0.7)' : 'rgba(255,205,130,0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = done ? '#aee6b8' : '#ffd9a0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(done ? '★ QUEST COMPLETE' : `QUEST  ·  +${g.quest.bonus}c AT DUSK`, 30, 84);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 16.5px system-ui, sans-serif';
    ctx.fillText(`${g.quest.text}   ${shown}`, 30, 104);
    // Progress bar along the card's foot.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(30, 110, 320, 5, 2.5); ctx.fill();
    ctx.fillStyle = done ? '#8fd18a' : '#ffd23e';
    ctx.beginPath();
    ctx.roundRect(30, 110, 320 * clamp(progress / g.quest.target, 0, 1), 5, 2.5);
    ctx.fill();
  }

  // Streak badge: consecutive landed fish pay a growing value bonus.
  if (g.streak >= 2 && g.phase !== 'title' && !g.panel) {
    const pct = Math.min(g.streak, 5) * 8;
    const label = `STREAK ×${g.streak}  ·  next fish +${pct}% value`;
    ctx.font = 'bold 14.5px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 52;
    const bx = 376;
    const flicker = 0.85 + 0.15 * Math.sin(g.time * 9);
    ctx.fillStyle = `rgba(84,36,14,${0.82 * flicker})`;
    ctx.beginPath(); ctx.roundRect(bx, 66, w, 40, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255,160,80,0.85)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Flame.
    ctx.fillStyle = '#ff9d3c';
    ctx.beginPath();
    ctx.moveTo(bx + 20, 98);
    ctx.quadraticCurveTo(bx + 8, 86, bx + 17, 74);
    ctx.quadraticCurveTo(bx + 20, 82, bx + 24, 76);
    ctx.quadraticCurveTo(bx + 32, 88, bx + 26, 98);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.ellipse(bx + 20, 93, 4.4, 6, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffe9bd';
    ctx.textAlign = 'left';
    ctx.fillText(label, bx + 40, 92);
  }

  // Weather and wind, under the sun track.
  ctx.fillStyle = 'rgba(10,24,38,0.6)';
  ctx.beginPath();
  ctx.roundRect(1010, 66, 252, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#dcebf2';
  ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const windText = g.wind > 0.15 ? `wind → ${Math.abs(g.wind).toFixed(1)}` : g.wind < -0.15 ? `wind ← ${Math.abs(g.wind).toFixed(1)}` : 'still air';
  ctx.fillText(`${g.weather}  ·  ${windText}`, 1136, 88);

  drawSpotBar(ctx, g);
  drawMeters(ctx, g);
  drawMessage(ctx, g);
  drawHint(ctx, g);
}

// Where you stand and how deep you fish: Q/E walks the bank between the
// three spots, W/S sets the lure depth. Both change which fish bite.
function drawSpotBar(ctx, g) {
  if (g.phase === 'title' || g.panel) return;
  const x = 16;
  const y = 128;
  ctx.fillStyle = 'rgba(10,24,38,0.66)';
  ctx.beginPath(); ctx.roundRect(x, y, 348, 64, 11); ctx.fill();
  ctx.strokeStyle = 'rgba(140,210,255,0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a8d8ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('SPOT  Q / E', x + 14, y + 20);
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('LURE  W / S', x + 196, y + 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(SPOTS[g.spot].name, x + 14, y + 42);
  ctx.fillText(LURE_DEPTHS[g.lure].name, x + 196, y + 42);
  // Spot pips: three waters, the chosen one lit.
  SPOTS.forEach((s, i) => {
    ctx.fillStyle = i === g.spot ? '#6fb7ff' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(x + 128 + i * 16, y + 16, i === g.spot ? 5 : 3.6, 0, 6.29); ctx.fill();
  });
  ctx.fillStyle = '#9fb8c8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(SPOTS[g.spot].hint, x + 14, y + 55);
}

function drawMeters(ctx, g) {
  if (g.phase === 'charging') {
    const x = 440;
    const y = 648;
    const w = 400;
    ctx.fillStyle = 'rgba(10,24,38,0.78)';
    ctx.beginPath(); ctx.roundRect(x - 16, y - 34, w + 32, 62, 13); ctx.fill();
    ctx.fillStyle = '#ffe9bd';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAST POWER — RELEASE TO THROW', x + w / 2, y - 12);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 17, 8); ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#8fd18a');
    grad.addColorStop(0.65, '#ffd23e');
    grad.addColorStop(1, '#ff7a4d');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(x, y, w * (g.power / 100), 17, 8); ctx.fill();
  }

  if (g.phase === 'fight' && g.fight) {
    const f = g.fight;
    const cap = 100 + g.upgrades.line * 16;
    const x = 400;
    const y = 624;
    const w = 480;
    ctx.fillStyle = 'rgba(10,24,38,0.82)';
    ctx.beginPath(); ctx.roundRect(x - 18, y - 84, w + 36, 138, 14); ctx.fill();
    ctx.strokeStyle = f.surge ? 'rgba(255,110,80,0.85)' : 'rgba(255,205,130,0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // What the rod hand feels, and whether the hook set clean.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a8d8ff';
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    const onLine = g.hooked ? `ON THE LINE: ${sizeClass(g.hooked.kg).toUpperCase()} · ~${g.hooked.kg.toFixed(1)} KG` : '';
    ctx.fillText(onLine, x, y - 60);
    if (f.perfect) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd23e';
      ctx.fillText('★ PERFECT STRIKE +15%', x + w, y - 60);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = '#ffe9bd';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(f.surge ? 'IT RUNS!  EASE OFF THE REEL' : 'LINE TENSION — HOLD TO REEL', x, y - 34);
    ctx.textAlign = 'right';
    ctx.fillStyle = f.tension > cap * 0.82 ? '#ff8a70' : '#dcebf2';
    ctx.fillText(`${Math.round(f.tension)} / ${cap}`, x + w, y - 34);

    // Tension bar with the safe green band marked.
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.beginPath(); ctx.roundRect(x, y - 24, w, 19, 9); ctx.fill();
    ctx.fillStyle = 'rgba(120,220,140,0.4)';
    ctx.fillRect(x + w * (38 / cap), y - 24, w * ((86 - 38) / cap), 19);
    ctx.fillStyle = 'rgba(255,80,60,0.5)';
    ctx.fillRect(x + w * (cap / (cap + 18)), y - 24, w * (18 / (cap + 18)), 19);
    const tGrad = ctx.createLinearGradient(x, 0, x + w, 0);
    tGrad.addColorStop(0, '#7fd18a');
    tGrad.addColorStop(0.6, '#ffd23e');
    tGrad.addColorStop(1, '#ff5040');
    ctx.fillStyle = tGrad;
    ctx.beginPath(); ctx.roundRect(x, y - 24, w * clamp(f.tension / (cap + 18), 0, 1), 19, 9); ctx.fill();

    // Distance-to-dock and fish stamina.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#bcd6e4';
    ctx.font = '600 12.5px system-ui, sans-serif';
    ctx.fillText('DISTANCE TO DOCK', x, y + 16);
    ctx.fillText('FISH STAMINA', x + w / 2 + 12, y + 16);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.beginPath(); ctx.roundRect(x, y + 22, w / 2 - 12, 11, 5); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x + w / 2 + 12, y + 22, w / 2 - 12, 11, 5); ctx.fill();
    ctx.fillStyle = '#6fb7ff';
    ctx.beginPath(); ctx.roundRect(x, y + 22, (w / 2 - 12) * clamp(f.distance, 0, 1), 11, 5); ctx.fill();
    ctx.fillStyle = '#ff9d6f';
    ctx.beginPath(); ctx.roundRect(x + w / 2 + 12, y + 22, (w / 2 - 12) * clamp(f.stamina / 130, 0, 1), 11, 5); ctx.fill();
  }
}

function drawMessage(ctx, g) {
  if (g.messageTimer <= 0 || !g.message) return;
  ctx.font = '600 19px Georgia, serif';
  const w = ctx.measureText(g.message).width + 44;
  const x = (1280 - w) / 2;
  const alpha = clamp(g.messageTimer, 0, 1);
  ctx.fillStyle = `rgba(10,24,38,${0.78 * alpha})`;
  ctx.beginPath(); ctx.roundRect(x, 122, w, 42, 12); ctx.fill();
  ctx.strokeStyle = `rgba(255,205,130,${0.45 * alpha})`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = `rgba(255,240,214,${alpha})`;
  ctx.textAlign = 'center';
  ctx.fillText(g.message, 640, 150);
}

const HINTS = {
  aim: 'Q/E spot · W/S lure depth · hold SPACE to charge the cast · L journal · B market · H help',
  charging: 'Release to cast — further water, warier fish',
  casting: '…',
  waiting: 'Watch the bobber. Strike with SPACE or a click the instant it dives!',
  bite: 'STRIKE NOW!',
  fight: 'HOLD to reel in the green band · RELEASE when it surges · red tension snaps the line',
  caught: 'SPACE or click to cast again   ·   L journal   ·   B market',
};

function drawHint(ctx, g) {
  const text = HINTS[g.phase];
  if (!text || g.panel) return;
  ctx.font = '600 15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 40;
  ctx.fillStyle = 'rgba(8,20,32,0.62)';
  ctx.beginPath(); ctx.roundRect((1280 - w) / 2, 682, w, 30, 9); ctx.fill();
  ctx.fillStyle = g.phase === 'bite' ? '#ffd23e' : '#dcebf2';
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 702);
}

// ---- the catch journal: what the day was worth, line by line ----
export function drawJournal(ctx, g, x = 664, y = 96) {
  const w = 400;
  const h = 528;
  panelBox(ctx, x, y, w, h, `Catch Journal — Day ${g.day}`);
  const entries = [...g.journal].reverse();
  ctx.textAlign = 'left';
  if (entries.length === 0) {
    ctx.fillStyle = '#bcd6e4';
    ctx.font = '16px Georgia, serif';
    ctx.fillText('No fish yet. The lake is patient;', x + 24, y + 96);
    ctx.fillText('be patient back.', x + 24, y + 122);
  }
  entries.slice(0, 8).forEach((entry, i) => {
    const rowY = y + 84 + i * 42;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.beginPath(); ctx.roundRect(x + 14, rowY - 24, w - 28, 38, 8); ctx.fill();
    }
    drawFish(ctx, { species: entry.species, phase: i * 1.3 }, x + 48, rowY - 5, 52, 1, g.time, 1, palette(g.minutes));
    ctx.fillStyle = RARITY_COLOURS[entry.species.rarity];
    ctx.font = 'bold 16.5px system-ui, sans-serif';
    ctx.fillText(entry.species.name, x + 86, rowY - 4);
    ctx.fillStyle = '#9fb8c8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${RARITY_NAMES[entry.species.rarity]} · ${entry.time}${entry.sold ? ' · sold' : ''}`, x + 86, rowY + 13);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16.5px system-ui, sans-serif';
    ctx.fillText(`${entry.kg.toFixed(2)} kg`, x + w - 78, rowY - 4);
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(`${entry.value}c`, x + w - 24, rowY - 4);
    ctx.textAlign = 'left';
  });
  // The Lake Dex: every species ever landed, as a row of rarity pips.
  const dexY = y + h - 118;
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`LAKE DEX — ${dexCount(g)} OF ${SPECIES.length} SPECIES LANDED`, x + 24, dexY);
  SPECIES.forEach((s, i) => {
    const px = x + 30 + i * 26;
    const seen = !!g.lifetime.seen[s.id];
    ctx.fillStyle = seen ? RARITY_COLOURS[s.rarity] : 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(px, dexY + 18, seen ? 7 : 5.5, 0, 6.29); ctx.fill();
    if (seen) {
      ctx.fillStyle = 'rgba(10,24,38,0.85)';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', px, dexY + 21.5);
      ctx.textAlign = 'left';
    }
  });
  // The day's worth, totalled.
  const footY = y + h - 74;
  ctx.strokeStyle = 'rgba(255,205,130,0.4)';
  ctx.beginPath(); ctx.moveTo(x + 22, footY - 18); ctx.lineTo(x + w - 22, footY - 18); ctx.stroke();
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`${g.journal.length} fish · ${haulKg(g).toFixed(2)} kg`, x + 24, footY + 8);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`worth ${haulValue(g)}c unsold`, x + w - 24, footY + 8);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb8c8';
  ctx.font = '13.5px system-ui, sans-serif';
  ctx.fillText(`Lifetime: ${g.lifetime.count} fish · ${g.lifetime.kg.toFixed(1)} kg · ${g.lifetime.earned}c earned`, x + 24, footY + 34);
  if (g.lifetime.best) ctx.fillText(`Best ever: ${g.lifetime.best.name}, ${g.lifetime.best.kg.toFixed(2)} kg`, x + 24, footY + 54);
}

// ---- the market stall: sell the haul, upgrade the kit ----
export function drawMarket(ctx, g, x = 216, y = 96) {
  const w = 420;
  const h = 528;
  panelBox(ctx, x, y, w, h, 'Market Stall');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dcebf2';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('“Fresh from Embermere, weighed honest.”', x + 24, y + 80);

  // Sell button (clickable; main.js hit-tests the same rectangle).
  const sell = { x: x + 22, y: y + 96, w: w - 44, h: 52 };
  const value = haulValue(g);
  ctx.fillStyle = value > 0 ? '#3f7d4a' : 'rgba(255,255,255,0.09)';
  ctx.beginPath(); ctx.roundRect(sell.x, sell.y, sell.w, sell.h, 12); ctx.fill();
  ctx.strokeStyle = value > 0 ? '#8fd18a' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(value > 0 ? `Sell the haul — ${value} coins  [S]` : 'Nothing to sell yet', x + w / 2, sell.y + 33);
  ctx.textAlign = 'left';

  UPGRADES.forEach((track, i) => {
    const rowY = y + 176 + i * 76;
    const level = g.upgrades[track.id];
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(x + 14, rowY - 30, w - 28, 66, 10); ctx.fill();
    ctx.fillStyle = '#ffd9a0';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(track.name.toUpperCase(), x + 28, rowY - 10);
    // Level pips.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? '#ffd23e' : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(x + 96 + p * 17, rowY - 15, 5.5, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17.5px system-ui, sans-serif';
    ctx.fillText(track.steps[level], x + 28, rowY + 13);
    ctx.fillStyle = '#9fb8c8';
    ctx.font = '12.5px system-ui, sans-serif';
    // The numbers behind the blurb: what this level does, what the next adds.
    const stat = {
      rod: (l) => `reach +${l * 10}% · reel +${l * 22}%`,
      line: (l) => `tension limit ${100 + l * 16}`,
      bait: (l) => `bite −${l * 16}% · rare +${l * 55}%`,
      charm: (l) => `wt +${l * 9}% · price +${l * 8}%`,
    }[track.id];
    ctx.fillText(level >= 3 ? stat(level) : `${stat(level)}  →  ${stat(level + 1)}`, x + 28, rowY + 31);
    // Buy button.
    const btn = { x: x + w - 128, y: rowY - 20, w: 104, h: 44 };
    if (level >= 3) {
      ctx.fillStyle = 'rgba(255,210,62,0.16)';
      ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10); ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BEST', btn.x + btn.w / 2, btn.y + 28);
    } else {
      const price = track.prices[level];
      const afford = g.coins >= price;
      ctx.fillStyle = afford ? '#8a5a24' : 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10); ctx.fill();
      ctx.strokeStyle = afford ? '#ffd98a' : 'rgba(255,255,255,0.16)';
      ctx.stroke();
      ctx.fillStyle = afford ? '#ffe9bd' : '#8aa2b2';
      ctx.font = 'bold 15.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${price}c  [${i + 1}]`, btn.x + btn.w / 2, btn.y + 20);
      ctx.font = '11.5px system-ui, sans-serif';
      ctx.fillText(track.steps[level + 1], btn.x + btn.w / 2, btn.y + 37);
    }
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`Your coins: ${g.coins}c`, x + 24, y + h - 24);
  ctx.fillStyle = '#9fb8c8';
  ctx.font = '13.5px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('B or Esc to close', x + w - 24, y + h - 24);
  ctx.textAlign = 'left';
}

// Hit-test rectangles shared with main.js input.
export function marketButtons(g, x = 216, y = 96) {
  const w = 420;
  const buttons = [{ id: 'sell', x: x + 22, y: y + 96, w: w - 44, h: 52 }];
  UPGRADES.forEach((track, i) => {
    buttons.push({ id: track.id, x: x + w - 128, y: y + 176 + i * 76 - 20, w: 104, h: 44 });
  });
  return buttons;
}

// ---- the catch card: the fish, held up to the light ----
export function drawCatchCard(ctx, g) {
  const entry = g.lastCatch;
  if (!entry) return;
  const w = 540;
  const h = 392;
  const x = (1280 - w) / 2;
  const y = 138;
  const pal = palette(g.minutes);
  // Sparkle burst behind the card for rare-or-better fish.
  if (entry.species.rarity >= 2) {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283 + Math.sin(g.time * 1.4) * 0.05;
      const r = 300 + Math.sin(g.time * 2.6 + i * 2.3) * 26;
      const sx = 640 + Math.cos(a) * r;
      const sy = y + 196 + Math.sin(a) * r * 0.62;
      ctx.fillStyle = RARITY_COLOURS[entry.species.rarity];
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(g.time * 3 + i));
      ctx.beginPath();
      ctx.moveTo(sx, sy - 7); ctx.lineTo(sx + 2.2, sy - 2.2); ctx.lineTo(sx + 7, sy);
      ctx.lineTo(sx + 2.2, sy + 2.2); ctx.lineTo(sx, sy + 7); ctx.lineTo(sx - 2.2, sy + 2.2);
      ctx.lineTo(sx - 7, sy); ctx.lineTo(sx - 2.2, sy - 2.2);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  panelBox(ctx, x, y, w, h, null);
  const rarityColour = RARITY_COLOURS[entry.species.rarity];
  ctx.textAlign = 'center';
  ctx.fillStyle = rarityColour;
  ctx.font = 'bold 16px system-ui, sans-serif';
  const stars = '★'.repeat(entry.species.rarity + 1) + '☆'.repeat(3 - entry.species.rarity);
  ctx.fillText(`${stars}  ${RARITY_NAMES[entry.species.rarity].toUpperCase()} CATCH  ${stars}`, 640, y + 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(entry.species.name, 640, y + 90);
  // Achievement badges under the name.
  const badges = [];
  if (entry.newSpecies) badges.push(['NEW SPECIES · DEX ' + dexCount(g) + '/' + SPECIES.length, '#a8d8ff']);
  if (entry.record) badges.push(['PERSONAL BEST', '#ffd23e']);
  if (entry.perfect) badges.push(['PERFECT STRIKE +15%', '#ffd23e']);
  if (entry.streak >= 2) badges.push([`STREAK ×${entry.streak} +${entry.streakPct}%`, '#ffb35c']);
  ctx.font = 'bold 12.5px system-ui, sans-serif';
  const badgeWidths = badges.map(([t]) => ctx.measureText(t).width + 24);
  let bx = 640 - (badgeWidths.reduce((s, v) => s + v, 0) + Math.max(0, badges.length - 1) * 8) / 2;
  badges.forEach(([text, colour], i) => {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.roundRect(bx, y + 104, badgeWidths[i], 25, 12); ctx.fill();
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = colour;
    ctx.fillText(text, bx + badgeWidths[i] / 2, y + 121);
    bx += badgeWidths[i] + 8;
  });
  // The fish itself, large, over a painted splash of lake.
  const grad = ctx.createLinearGradient(0, y + 142, 0, y + 262);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x + 34, y + 142, w - 68, 122, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(640 + (i - 2) * 92, y + 246, 38, 6.5, 0, 0, 6.29);
    ctx.stroke();
  }
  // Splash droplets arcing off the fish.
  ctx.fillStyle = 'rgba(225,244,252,0.85)';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    const rr = 118 + Math.sin(g.time * 4 + i * 1.7) * 12;
    ctx.beginPath();
    ctx.arc(640 + Math.cos(a) * rr, y + 204 + Math.sin(a) * rr * 0.34, 2.6, 0, 6.29);
    ctx.fill();
  }
  drawFish(ctx, { species: entry.species, phase: 1.2 }, 640, y + 206, 246, 1, g.time, 1, pal, Math.sin(g.time * 2.2) * 0.05);
  // Weight, length, value, and the running count.
  const stats = [
    ['WEIGHT', `${entry.kg.toFixed(2)} kg`],
    ['LENGTH', entry.lengthCm ? `${entry.lengthCm} cm` : '—'],
    ['MARKET VALUE', `${entry.value} coins`],
    ['FISH TODAY', `${g.journal.length} caught`],
  ];
  stats.forEach(([label, value], i) => {
    const cx = x + 78 + i * 128;
    ctx.fillStyle = '#9fb8c8';
    ctx.font = 'bold 11.5px system-ui, sans-serif';
    ctx.fillText(label, cx, y + 296);
    ctx.fillStyle = i === 2 ? '#ffd23e' : '#ffffff';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(value, cx, y + 324);
  });
  ctx.fillStyle = '#bcd6e4';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Haul so far: ${haulKg(g).toFixed(2)} kg, worth ${haulValue(g)}c unsold — SPACE to cast again`, 640, y + 362);
}

// ---- title and day-end cards ----
export function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(8,18,30,0.34)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 96px Georgia, serif';
  ctx.fillText('DUSKLINE', 640, 196);
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 25px Georgia, serif';
  ctx.fillText('a day on Embermere Lake', 640, 240);
  ctx.shadowBlur = 0;

  const w = 640;
  const x = (1280 - w) / 2;
  panelBox(ctx, x, 282, w, 300, null);
  ctx.textAlign = 'left';
  const lines = [
    ['Aim', 'mouse or ← → chooses the water'],
    ['Cast', 'hold SPACE / mouse to charge, release to throw'],
    ['Strike', 'press again the instant the bobber dives'],
    ['Fight', 'hold to reel in the green band, ease off on surges'],
    ['Journal & market', 'L counts the catch, B sells it and upgrades your kit'],
  ];
  lines.forEach(([key, text], i) => {
    const ly = 332 + i * 38;
    ctx.fillStyle = '#ffd9a0';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(key, x + 42, ly);
    ctx.fillStyle = '#e8f2f8';
    ctx.font = '17.5px system-ui, sans-serif';
    ctx.fillText(text, x + 218, ly);
  });
  // The fourteen species, swimming in a row under the instructions.
  SPECIES.forEach((s, i) => {
    const fx = 640 - 13 * 21 + i * 42;
    drawFish(ctx, { species: s, phase: i * 1.1 }, fx, 512 + Math.sin(g.time * 2 + i) * 3, 40, 1, g.time, 0.95, palette(g.minutes));
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bcd6e4';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Fourteen species feed at their own hours. Perfect strikes and streaks pay. Lanterns at 22:00.', 640, 556);
  const pulse = 0.75 + 0.25 * Math.sin(g.time * 3.2);
  ctx.fillStyle = `rgba(255,210,62,${pulse})`;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press SPACE or click to start the day', 640, 640);
}

export function drawDayEnd(ctx, g) {
  ctx.fillStyle = 'rgba(6,12,24,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  const w = 620;
  const h = 470;
  const x = (1280 - w) / 2;
  const y = 118;
  panelBox(ctx, x, y, w, h, null);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(`Day ${g.day} — lanterns out`, 640, y + 58);
  if (g.grade) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 110px Georgia, serif';
    ctx.fillText(g.grade.letter, 640, y + 176);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText(g.grade.title, 640, y + 216);
  }
  const rows = [
    ['Fish caught', `${g.journal.length}`],
    ['Total weight', `${haulKg(g).toFixed(2)} kg`],
    ['Catch worth', `${g.grade ? g.grade.worth : 0} coins`],
    ['Lake Dex', `${dexCount(g)} of ${SPECIES.length} species`],
    ['Best streak', `×${g.bestStreak}`],
    ['Quest', g.grade && g.grade.questDone ? `complete (+${g.quest.bonus}c)` : 'unfinished'],
    ['Coins in pocket', `${g.coins}c${haulValue(g) > 0 ? `  (+${haulValue(g)}c still in the bucket)` : ''}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 248 + i * 31;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fb8c8';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(label, x + 70, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(value, x + w - 70, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('SPACE or click for the next morning', 640, y + h - 26);
}

export function drawHelp(ctx, g) {
  const w = 600;
  const x = (1280 - w) / 2;
  panelBox(ctx, x, 96, w, 512, 'How to fish Embermere');
  const rows = [
    ['Q / E', 'Walk the bank: Reed Shallows, Open Water, Deep Channel'],
    ['W / S', 'Lure depth: surface, mid-water, lake bed'],
    ['Mouse / ← →', 'Aim the cast ring'],
    ['Hold SPACE / mouse', 'Charge the cast, release to throw'],
    ['SPACE / click on the dive', 'Strike and hook the fish'],
    ['Hold / release', 'Reel in the green tension band; ease off surges'],
    ['L', 'Catch journal — every fish, weighed and priced'],
    ['B', 'Market stall — sell the haul, buy upgrades'],
    ['S / 1–4', 'Sell / buy, while the market is open'],
    ['P', 'Pause'],
    ['M', 'Mute'],
    ['H / Esc', 'Close this help'],
  ];
  rows.forEach(([key, text], i) => {
    const ry = 186 + i * 35;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd9a0';
    ctx.font = 'bold 16.5px system-ui, sans-serif';
    ctx.fillText(key, x + 36, ry);
    ctx.fillStyle = '#e8f2f8';
    ctx.font = '16.5px system-ui, sans-serif';
    ctx.fillText(text, x + 262, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bcd6e4';
  ctx.font = 'italic 15.5px Georgia, serif';
  ctx.fillText('Right spot, right lure depth, right hour — that is the whole craft.', 640, 584);
}
