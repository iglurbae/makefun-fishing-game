// Duskline — the painter. One canvas, no images: a sky that walks from dawn
// to lantern-light, layered hills and pines, a plank dock with the angler,
// animated water you can see the shoal through, and every fish drawn from
// its species colours and pattern. HUD and panels live in hud.js.

import { SKY_STOPS, WATER_Y, DOCK_X, RARITY_COLOURS } from './data.js';
import { rodTip, fishY, fishLength } from './world.js';

const W = 1280;
const H = 720;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const A = hexRgb(a);
  const B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}

// The palette for the current hour, interpolated between the day's stops.
export function palette(minutes) {
  const hour = minutes / 60;
  let a = SKY_STOPS[0];
  let b = SKY_STOPS[SKY_STOPS.length - 1];
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    if (hour >= SKY_STOPS[i][0] && hour <= SKY_STOPS[i + 1][0]) { a = SKY_STOPS[i]; b = SKY_STOPS[i + 1]; break; }
  }
  const t = clamp((hour - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1);
  return {
    skyTop: mix(a[1], b[1], t), skyLow: mix(a[2], b[2], t), sun: mix(a[3], b[3], t),
    waterTop: mix(a[4], b[4], t), waterDeep: mix(a[5], b[5], t),
    hillFar: mix(a[6], b[6], t), hillNear: mix(a[7], b[7], t),
    night: clamp((hour - 20.1) / 1.3, 0, 1),
    dusk: clamp(1 - Math.abs(hour - 19.2) / 2.6, 0, 1),
  };
}

// A tiny deterministic scatter so trees, reeds and stars stay put per frame.
function scatter(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function drawScene(ctx, g) {
  const pal = palette(g.minutes);
  drawSky(ctx, g, pal);
  drawHills(ctx, g, pal);
  drawWater(ctx, g, pal);
  drawUnderwater(ctx, g, pal);
  drawSurfaceLife(ctx, g, pal);
  drawDockAndAngler(ctx, g, pal);
  drawLineAndBobber(ctx, g, pal);
  drawParticles(ctx, g);
  if (pal.night > 0.05) drawNightGlow(ctx, g, pal);
}

function drawSky(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);

  // Stars fade in with the night.
  if (pal.night > 0.03) {
    const rng = scatter(777);
    for (let i = 0; i < 150; i++) {
      const x = rng() * W;
      const y = rng() * (WATER_Y - 90);
      const tw = 0.5 + 0.5 * Math.sin(g.time * 1.6 + i * 1.7);
      ctx.fillStyle = `rgba(255,250,230,${(0.25 + tw * 0.65) * pal.night})`;
      const r = rng() < 0.08 ? 2 : 1.15;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
    }
  }

  // The sun arcs west and sinks; the moon takes its place.
  const dayT = clamp((g.minutes - 360) / (22 * 60 - 360), 0, 1);
  const sunX = lerp(240, 1060, dayT);
  const sunY = 330 - Math.sin(dayT * Math.PI) * 252 + dayT * dayT * 96;
  if (pal.night < 0.92) {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)');
    glow.addColorStop(0.25, 'rgba(255,180,100,0.35)');
    glow.addColorStop(1, 'rgba(255,160,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 6.29); ctx.fill();
  }
  if (pal.night > 0.1) {
    const mx = 1052;
    const my = 108;
    const glow = ctx.createRadialGradient(mx, my, 6, mx, my, 120);
    glow.addColorStop(0, `rgba(230,238,255,${0.5 * pal.night})`);
    glow.addColorStop(1, 'rgba(230,238,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 130, my - 130, 260, 260);
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath(); ctx.arc(mx, my, 27, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(190,198,215,0.55)';
    for (const [dx, dy, r] of [[-9, -6, 6], [8, 8, 4.5], [11, -11, 3.4]]) {
      ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 6.29); ctx.fill();
    }
  }

  // Slow clouds, tinted by the hour.
  const rng = scatter(4242);
  for (let i = 0; i < 7; i++) {
    const baseX = rng() * 1400;
    const y = 42 + rng() * 150;
    const scale = 0.7 + rng() * 1.1;
    const x = ((baseX + g.time * (3 + i)) % 1500) - 110;
    ctx.fillStyle = pal.night > 0.4 ? 'rgba(40,48,80,0.55)' : `rgba(255,${244 - pal.dusk * 60},${228 - pal.dusk * 80},0.72)`;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -13, 24]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * scale, y + dy * scale, r * scale * 1.5, r * scale * 0.55, 0, 0, 6.29);
      ctx.fill();
    }
  }

  // Birds crossing the light.
  ctx.strokeStyle = `rgba(30,40,58,${0.75 - pal.night * 0.5})`;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const b of g.birds) {
    const flap = Math.sin(b.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(b.x - 11, b.y + flap);
    ctx.quadraticCurveTo(b.x - 4, b.y - 3, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4, b.y - 3, b.x + 11, b.y + flap);
    ctx.stroke();
  }
}

function ridge(ctx, baseY, amp, seed, colour) {
  const rng = scatter(seed);
  const points = [];
  for (let x = -40; x <= W + 40; x += 80) points.push([x, baseY - rng() * amp]);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-40, WATER_Y + 2);
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineTo(W + 40, WATER_Y + 2);
  ctx.closePath();
  ctx.fill();
  return points;
}

function pine(ctx, x, y, h, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x - 2, y - h * 0.18, 4, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const wHalf = h * (0.30 - i * 0.075);
    const topY = y - h * (0.32 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - wHalf, y - h * (0.12 + i * 0.24));
    ctx.lineTo(x, topY - h * 0.16);
    ctx.lineTo(x + wHalf, y - h * (0.12 + i * 0.24));
    ctx.closePath();
    ctx.fill();
  }
}

function drawHills(ctx, g, pal) {
  ridge(ctx, 372, 120, 111, pal.hillFar);
  const near = ridge(ctx, 424, 74, 222, pal.hillNear);
  // Pines along the near shore.
  const rng = scatter(999);
  for (let i = 0; i < 46; i++) {
    const x = rng() * W;
    if (x < 330) continue; // keep the dock's shore clear
    const seg = near[Math.min(near.length - 1, Math.max(0, Math.floor((x + 40) / 80)))];
    const y = seg ? seg[1] + 26 + rng() * 30 : 420;
    pine(ctx, x, Math.min(y, WATER_Y + 4), 34 + rng() * 46, pal.hillNear);
  }
  // A far shore lantern or two as the light goes.
  if (pal.dusk > 0.25 || pal.night > 0.05) {
    for (const x of [512, 884, 1168]) {
      const flicker = 0.75 + 0.25 * Math.sin(g.time * 7 + x);
      const glow = ctx.createRadialGradient(x, WATER_Y - 16, 2, x, WATER_Y - 16, 44);
      glow.addColorStop(0, `rgba(255,190,100,${0.75 * flicker})`);
      glow.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 46, WATER_Y - 62, 92, 92);
      ctx.fillStyle = '#ffd9a0';
      ctx.beginPath(); ctx.arc(x, WATER_Y - 16, 3.4, 0, 6.29); ctx.fill();
    }
  }
}

function drawWater(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, mix(pal.waterTop, pal.waterDeep, 0.55));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // The sun or moon's glitter path.
  const dayT = clamp((g.minutes - 360) / (22 * 60 - 360), 0, 1);
  const pathX = pal.night > 0.55 ? 1052 : lerp(240, 1060, dayT);
  const rng = scatter(31337);
  for (let i = 0; i < 130; i++) {
    const t = rng();
    const y = WATER_Y + 6 + t * (H - WATER_Y - 20);
    const spread = 26 + t * 150;
    const x = pathX + (rng() - 0.5) * spread * 2 + Math.sin(g.time * 1.8 + i * 2.4) * 9;
    const wHalf = 5 + rng() * (10 + t * 26);
    ctx.fillStyle = pal.night > 0.55
      ? `rgba(220,232,255,${0.16 * (1 - t * 0.6)})`
      : `rgba(255,${205 - pal.dusk * 40},${140 - pal.dusk * 30},${0.30 * (1 - t * 0.55)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, wHalf, 1.7, 0, 0, 6.29);
    ctx.fill();
  }

  // Moving wave strokes across the surface.
  ctx.lineCap = 'round';
  for (let row = 0; row < 9; row++) {
    const y = WATER_Y + 14 + row * 30;
    ctx.strokeStyle = `rgba(255,255,255,${0.13 - row * 0.011})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 300; x <= W; x += 26) {
      const yy = y + Math.sin(x / 68 + g.time * 1.5 + row * 1.9) * 3.2;
      if (x === 300) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Lake-bed stones and weed shadows.
  const bed = scatter(555);
  for (let i = 0; i < 40; i++) {
    const x = 330 + bed() * 930;
    const y = H - 8 - bed() * 46;
    ctx.fillStyle = 'rgba(10,30,44,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, 12 + bed() * 30, 5 + bed() * 7, 0, 0, 6.29);
    ctx.fill();
  }
}

function drawUnderwater(ctx, g, pal) {
  // Weed beds swaying.
  const rng = scatter(808);
  ctx.strokeStyle = 'rgba(46,110,84,0.5)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 350 + rng() * 900;
    const hgt = 40 + rng() * 86;
    const sway = Math.sin(g.time * 1.1 + i * 1.3) * 9;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt);
    ctx.stroke();
  }

  // The shoal, seen through the water. The hooked fish is drawn last, lit.
  const sorted = [...g.fish].sort((a, b) => a.depth - b.depth);
  for (const fish of sorted) {
    if (fish.state === 'hooked') continue;
    const y = fishY(fish) + Math.sin(fish.phase) * 4;
    const alpha = 0.52 + (1 - fish.depth) * 0.34;
    drawFish(ctx, fish, fish.x, y, fishLength(fish), fish.dir, g.time, alpha, pal);
  }
  const hooked = g.hooked;
  if (hooked && hooked.state === 'hooked') {
    const leapT = hooked.leap > 0 ? Math.sin((1 - hooked.leap) * Math.PI) : 0;
    const y = leapT > 0.02
      ? WATER_Y - leapT * 118
      : fishY(hooked) + Math.sin(g.time * 9) * 5;
    const angle = leapT > 0.02 ? (hooked.leap - 0.5) * -1.15 : Math.sin(g.time * 7) * 0.16;
    drawFish(ctx, hooked, hooked.x, y, fishLength(hooked) * 1.12, hooked.dir, g.time * 2.2, 1, pal, angle);
  } else if (hooked && (g.phase === 'waiting' || g.phase === 'bite')) {
    // The visitor circling the bait, close enough to read its species.
    drawFish(ctx, hooked, hooked.x, fishY(hooked), fishLength(hooked) * 1.05, hooked.dir, g.time, 0.95, pal);
  }
}

// One fish, painted from its species: body, belly, tail, fins, eye and the
// pattern that names it — bars, speckles, patches, plates, a crown.
export function drawFish(ctx, fish, x, y, len, dir, time, alpha, pal, angle = 0) {
  const s = fish.species;
  const hgt = len * (s.long ? 0.24 : 0.4);
  const wag = Math.sin(time * 6 + fish.phase * 3) * 0.32;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle * dir);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;

  // Tail.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.62, -hgt * (0.75 + wag), -len * 0.66, -hgt * 0.95 + wag * hgt);
  ctx.quadraticCurveTo(-len * 0.55, 0, -len * 0.66, hgt * 0.95 + wag * hgt);
  ctx.quadraticCurveTo(-len * 0.62, hgt * (0.75 - wag), -len * 0.42, 0);
  ctx.fill();

  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  bodyGrad.addColorStop(0, s.body);
  bodyGrad.addColorStop(0.62, s.body);
  bodyGrad.addColorStop(1, s.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.62, len * 0.28, -hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -hgt * 0.08, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, hgt * 0.14, len * 0.26, hgt * 0.38);
  ctx.quadraticCurveTo(-len * 0.12, hgt * 0.6, -len * 0.46, 0);
  ctx.fill();

  // Pattern, clipped to the body.
  ctx.save();
  ctx.clip();
  if (s.pattern === 'bars') {
    ctx.fillStyle = 'rgba(70,44,16,0.5)';
    for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.3 + i * len * 0.19, -hgt * 0.6, len * 0.075, hgt * 1.2);
  } else if (s.pattern === 'speckle') {
    const rng = scatter(fish.species.id.length * 131 + Math.floor(fish.phase * 100));
    ctx.fillStyle = 'rgba(40,36,28,0.55)';
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.arc((rng() - 0.45) * len * 0.9, (rng() - 0.5) * hgt * 0.9, 1.6 + rng() * 2.2, 0, 6.29);
      ctx.fill();
    }
  } else if (s.pattern === 'spots') {
    const rng = scatter(2468);
    ctx.fillStyle = 'rgba(230,240,200,0.5)';
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.ellipse((rng() - 0.45) * len * 0.9, (rng() - 0.5) * hgt * 0.8, 4.5, 2.4, 0, 0, 6.29);
      ctx.fill();
    }
  } else if (s.pattern === 'patches') {
    ctx.fillStyle = s.fin;
    for (const [px, py, r] of [[-0.22, -0.16, 0.17], [0.12, 0.14, 0.14], [0.34, -0.2, 0.11]]) {
      ctx.beginPath();
      ctx.ellipse(px * len, py * hgt, r * len, r * hgt * 1.5, 0.4, 0, 6.29);
      ctx.fill();
    }
  } else if (s.pattern === 'scales' || s.pattern === 'plates') {
    ctx.strokeStyle = s.pattern === 'plates' ? 'rgba(30,34,38,0.6)' : 'rgba(60,44,24,0.4)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.34 + i * len * 0.15, 0, hgt * 0.34, -1.1, 1.1);
      ctx.stroke();
    }
  } else if (s.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.62);
    glow.addColorStop(0, 'rgba(190,240,255,0.5)');
    glow.addColorStop(1, 'rgba(190,240,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-len * 0.7, -hgt, len * 1.4, hgt * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.3 + i * len * 0.16, Math.sin(i * 2.1) * hgt * 0.18, 2.2, 0, 6.29);
      ctx.fill();
    }
  } else if (s.pattern === 'crown') {
    ctx.fillStyle = 'rgba(246,193,119,0.85)';
    for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.28 + i * len * 0.2, -hgt * 0.62, len * 0.09, hgt * 1.24);
  }
  ctx.restore();

  // Dorsal and pectoral fins.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.16, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.86, len * 0.2, -hgt * 0.36);
  ctx.quadraticCurveTo(0, -hgt * 0.3, -len * 0.16, -hgt * 0.42);
  ctx.fill();
  const finFlap = Math.sin(time * 8 + fish.phase) * 0.3;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, hgt * 0.16);
  ctx.quadraticCurveTo(len * 0.02, hgt * (0.52 + finFlap * 0.2), -len * 0.08, hgt * 0.44);
  ctx.quadraticCurveTo(len * 0.06, hgt * 0.2, len * 0.16, hgt * 0.16);
  ctx.fill();

  if (s.pattern === 'crown') {
    // The Ember King's crest.
    ctx.fillStyle = '#ffc857';
    ctx.beginPath();
    const cx = len * 0.34;
    const cy = -hgt * 0.42;
    ctx.moveTo(cx - 13, cy);
    ctx.lineTo(cx - 13, cy - 13); ctx.lineTo(cx - 6, cy - 5);
    ctx.lineTo(cx, cy - 16); ctx.lineTo(cx + 6, cy - 5);
    ctx.lineTo(cx + 13, cy - 13); ctx.lineTo(cx + 13, cy);
    ctx.closePath();
    ctx.fill();
  }
  if (s.whiskers) {
    ctx.strokeStyle = s.belly;
    ctx.lineWidth = 1.8;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, side * hgt * 0.1);
      ctx.quadraticCurveTo(len * 0.66, side * hgt * 0.3, len * 0.72, side * hgt * 0.52);
      ctx.stroke();
    }
  }

  // Gill line and eye.
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, hgt * 0.36, -1.15, 1.15);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.4, -hgt * 0.14, Math.max(2.6, hgt * 0.11), 0, 6.29); ctx.fill();
  ctx.fillStyle = '#16222e';
  ctx.beginPath(); ctx.arc(len * 0.42, -hgt * 0.14, Math.max(1.5, hgt * 0.06), 0, 6.29); ctx.fill();

  // A rarity glint so the eye can pick the good ones out of the shoal.
  if (s.rarity >= 2) {
    ctx.fillStyle = RARITY_COLOURS[s.rarity];
    const gx = len * 0.05;
    const gy = -hgt * 0.72 + Math.sin(time * 3 + fish.phase) * 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy - 6); ctx.lineTo(gx + 2, gy - 2); ctx.lineTo(gx + 6, gy);
    ctx.lineTo(gx + 2, gy + 2); ctx.lineTo(gx, gy + 6); ctx.lineTo(gx - 2, gy + 2);
    ctx.lineTo(gx - 6, gy); ctx.lineTo(gx - 2, gy - 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSurfaceLife(ctx, g, pal) {
  // Ripples.
  for (const r of g.ripples) {
    const t = r.age / r.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, 6.29);
    ctx.stroke();
  }
  // Lily pads with one pink flower.
  const rng = scatter(606);
  for (let i = 0; i < 9; i++) {
    const x = 420 + rng() * 800;
    const y = WATER_Y + 16 + rng() * 66;
    const bob = Math.sin(g.time * 1.3 + i * 2.2) * 1.6;
    ctx.fillStyle = pal.night > 0.5 ? '#2c5a46' : '#3e7d55';
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 17 + rng() * 12, 5.5, 0, 0.35, 5.9);
    ctx.fill();
    if (i === 3) {
      ctx.fillStyle = '#f2a7c3';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * 6.28;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 5, y + bob - 4 + Math.sin(a) * 2.4, 5, 3, a, 0, 6.29);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(x, y + bob - 4, 2.6, 0, 6.29); ctx.fill();
    }
  }
  // Reeds at the right bank.
  ctx.strokeStyle = pal.night > 0.5 ? '#2e4a3e' : '#4a7a52';
  ctx.lineCap = 'round';
  const reeds = scatter(707);
  for (let i = 0; i < 30; i++) {
    const x = 1150 + reeds() * 124;
    const hgt = 52 + reeds() * 74;
    const sway = Math.sin(g.time * 1.2 + i) * 4;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 26 - hgt * 0.6, x + sway, WATER_Y + 26 - hgt);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#6e4f30';
      ctx.beginPath();
      ctx.ellipse(x + sway, WATER_Y + 22 - hgt, 3.4, 10, sway * 0.02, 0, 6.29);
      ctx.fill();
    }
  }
}

function drawDockAndAngler(ctx, g, pal) {
  const deckY = WATER_Y + 14;
  // Shore grass behind the dock.
  ctx.fillStyle = pal.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 30);
  ctx.quadraticCurveTo(120, WATER_Y - 26, 330, WATER_Y + 18);
  ctx.lineTo(330, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  // A pine and the market stall's striped awning at the shore.
  pine(ctx, 52, WATER_Y + 6, 168, pal.hillNear);
  pine(ctx, 104, WATER_Y + 14, 118, pal.hillNear);
  drawStall(ctx, g, pal);

  // Dock planks and posts.
  ctx.fillStyle = '#7a5a3c';
  ctx.fillRect(96, deckY, 268, 13);
  ctx.fillStyle = '#8d6b47';
  for (let x = 100; x < 360; x += 26) ctx.fillRect(x, deckY, 22, 5);
  ctx.fillStyle = '#5f452c';
  for (const x of [118, 196, 274, 344]) ctx.fillRect(x, deckY + 10, 11, 74);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  for (const x of [124, 202, 280, 350]) {
    ctx.beginPath();
    ctx.ellipse(x, WATER_Y + 30 + Math.sin(g.time * 1.6 + x) * 1.5, 17, 3.6, 0, 0, 6.29);
    ctx.stroke();
  }

  // Bucket of the day's catch beside the angler, filling as the journal does.
  const bucketX = DOCK_X - 58;
  ctx.fillStyle = '#54626e';
  ctx.beginPath();
  ctx.moveTo(bucketX - 17, deckY - 26);
  ctx.lineTo(bucketX + 17, deckY - 26);
  ctx.lineTo(bucketX + 13, deckY);
  ctx.lineTo(bucketX - 13, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#71808c';
  ctx.fillRect(bucketX - 18, deckY - 30, 36, 6);
  const inBucket = Math.min(5, g.journal.filter((c) => !c.sold).length);
  for (let i = 0; i < inBucket; i++) {
    const entry = g.journal[g.journal.length - 1 - i];
    if (!entry) break;
    drawFish(ctx, { species: entry.species, phase: i * 1.7 }, bucketX - 8 + i * 5, deckY - 32 - (i % 2) * 5, 40, i % 2 ? -1 : 1, g.time, 1, pal, -0.5);
  }

  drawAngler(ctx, g, pal, deckY);

  // The dock lantern, lit from dusk.
  const lx = 338;
  const ly = deckY - 64;
  ctx.strokeStyle = '#4a3a28';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(lx, deckY); ctx.lineTo(lx, ly - 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx, ly - 12); ctx.lineTo(lx - 16, ly - 12); ctx.stroke();
  const lit = clamp(pal.dusk + pal.night, 0, 1);
  if (lit > 0.04) {
    const flicker = 0.82 + 0.18 * Math.sin(g.time * 9.3);
    const glow = ctx.createRadialGradient(lx - 16, ly, 4, lx - 16, ly, 150);
    glow.addColorStop(0, `rgba(255,196,110,${0.55 * lit * flicker})`);
    glow.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 170, ly - 160, 310, 310);
  }
  ctx.fillStyle = '#33302c';
  ctx.fillRect(lx - 24, ly - 13, 16, 24);
  ctx.fillStyle = lit > 0.04 ? '#ffd9a0' : '#9aa4ae';
  ctx.fillRect(lx - 21, ly - 9, 10, 15);
}

function drawStall(ctx, g, pal) {
  // The market stall at the shore: crates, a striped awning, a hanging sign.
  const x = 8;
  const y = WATER_Y - 6;
  ctx.fillStyle = '#6e5136';
  ctx.fillRect(x + 6, y - 52, 86, 52);
  ctx.fillStyle = '#7f6040';
  for (let i = 0; i < 3; i++) ctx.fillRect(x + 10, y - 48 + i * 16, 78, 3);
  // Crates of fish on ice.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#dcebf2';
    ctx.fillRect(x + 12 + i * 27, y - 60, 24, 9);
    ctx.fillStyle = ['#b9d6e2', '#d99a3d', '#c96f4a'][i];
    ctx.beginPath();
    ctx.ellipse(x + 24 + i * 27, y - 58, 9, 3.4, 0, 0, 6.29);
    ctx.fill();
  }
  // Awning.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f2e6d4' : '#c2503e';
    ctx.beginPath();
    ctx.moveTo(x - 2 + i * 17, y - 96);
    ctx.lineTo(x + 15 + i * 17, y - 96);
    ctx.lineTo(x + 19 + i * 17, y - 72);
    ctx.lineTo(x + 2 + i * 17, y - 72);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#4a3a28';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x + 4, y - 72); ctx.lineTo(x + 4, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 96, y - 72); ctx.lineTo(x + 96, y); ctx.stroke();
  // Sign.
  ctx.fillStyle = '#f6ecd8';
  ctx.beginPath();
  ctx.roundRect(x + 18, y - 126, 66, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#7a4a2a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MARKET', x + 51, y - 109);
}

function drawAngler(ctx, g, pal, deckY) {
  const x = DOCK_X;
  const feetY = deckY;
  const lean = g.phase === 'fight' && g.fight ? -g.fight.tension / 900 : g.phase === 'charging' ? -g.power / 1600 : 0;
  const bob = Math.sin(g.time * 1.8) * 1.4;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.rotate(lean);

  // Legs and boots.
  ctx.strokeStyle = '#3d4a5c';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3, -64 + bob); ctx.lineTo(-9, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -64 + bob); ctx.lineTo(13, -6); ctx.stroke();
  ctx.fillStyle = '#2e2620';
  ctx.fillRect(-18, -8, 19, 8);
  ctx.fillRect(6, -8, 20, 8);

  // Coat.
  const coat = ctx.createLinearGradient(0, -128, 0, -56);
  coat.addColorStop(0, '#c95f3d');
  coat.addColorStop(1, '#a34a2e');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-15, -58 + bob);
  ctx.quadraticCurveTo(-19, -104 + bob, -9, -122 + bob);
  ctx.lineTo(13, -122 + bob);
  ctx.quadraticCurveTo(20, -96 + bob, 16, -58 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2d8a8';
  ctx.fillRect(-2, -120 + bob, 6, 58);

  // Head, hat and scarf.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(3, -136 + bob, 13.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5d7a52';
  ctx.beginPath(); ctx.ellipse(3, -146 + bob, 24, 6, -0.06, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1, -152 + bob, 14, 9, 0, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.fillRect(-11, -128 + bob, 27, 8);
  ctx.beginPath();
  ctx.moveTo(-10, -122 + bob);
  ctx.quadraticCurveTo(-24 - Math.sin(g.time * 2.4) * 3, -104 + bob, -18, -88 + bob);
  ctx.lineTo(-6, -92 + bob);
  ctx.closePath();
  ctx.fill();

  // Arms to the rod handle.
  const handX = 34;
  const handY = -96 + bob;
  ctx.strokeStyle = '#b35436';
  ctx.lineWidth = 9.5;
  ctx.beginPath(); ctx.moveTo(9, -114 + bob); ctx.quadraticCurveTo(26, -106 + bob, handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -108 + bob); ctx.quadraticCurveTo(20, -92 + bob, handX - 7, handY + 9); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(handX, handY, 5.5, 0, 6.29); ctx.fill();
  ctx.restore();

  // The rod itself, bending with the strain.
  const tip = rodTip(g);
  const handle = { x: x + 30, y: feetY - 92 + bob };
  const bend = g.phase === 'fight' && g.fight ? g.fight.tension / 100 : g.phase === 'charging' ? g.power / 200 : 0.1;
  const mid = { x: lerp(handle.x, tip.x, 0.55), y: lerp(handle.y, tip.y, 0.55) - 16 + bend * 30 };
  ctx.strokeStyle = '#4a3524';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(handle.x - 16, handle.y + 13);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8d6b47';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(handle.x - 16, handle.y + 13);
  ctx.quadraticCurveTo(mid.x, mid.y - 1.5, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c8a24a';
  ctx.beginPath(); ctx.arc(handle.x - 2, handle.y + 8, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7a5f24';
  ctx.beginPath(); ctx.arc(handle.x - 2, handle.y + 8, 3.4, 0, 6.29); ctx.fill();
  if (g.phase === 'fight' && g.fight && g.fight.reelHeld) {
    const a = g.time * 14;
    ctx.strokeStyle = '#7a5f24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(handle.x - 2, handle.y + 8);
    ctx.lineTo(handle.x - 2 + Math.cos(a) * 11, handle.y + 8 + Math.sin(a) * 11);
    ctx.stroke();
  }
}

function drawLineAndBobber(ctx, g, pal) {
  const tip = rodTip(g);
  // Aim ring while choosing a cast.
  if (g.phase === 'aim' || g.phase === 'charging') {
    const pulse = 1 + Math.sin(g.time * 3.4) * 0.12;
    ctx.strokeStyle = 'rgba(255,236,180,0.9)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.ellipse(g.aimX, WATER_Y + 8, 44 * pulse, 11 * pulse, 0, 0, 6.29);
    ctx.stroke();
    ctx.setLineDash([]);
    // Dotted preview of the cast arc.
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 1; i < 12; i++) {
      const t = i / 12;
      const x = lerp(tip.x, g.aimX, t);
      const y = lerp(tip.y, WATER_Y, t) - Math.sin(t * Math.PI) * 120;
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.29); ctx.fill();
    }
  }

  const b = g.bobber;
  const hooked = g.hooked;
  let lineEnd = null;
  if (b && (g.phase === 'casting' || g.phase === 'waiting' || g.phase === 'bite')) {
    const dipY = b.landed ? Math.sin(g.time * 2.6) * 2.4 + b.dip * 13 : 0;
    lineEnd = { x: b.x, y: b.y + dipY };
  } else if (hooked && hooked.state === 'hooked') {
    const leapT = hooked.leap > 0 ? Math.sin((1 - hooked.leap) * Math.PI) : 0;
    lineEnd = {
      x: hooked.x - hooked.dir * fishLength(hooked) * 0.42,
      y: leapT > 0.02 ? WATER_Y - leapT * 118 : fishY(hooked),
    };
  }
  if (!lineEnd) {
    // Idle line hanging from the tip with a tiny lure.
    const sway = Math.sin(g.time * 1.6) * 5;
    ctx.strokeStyle = 'rgba(240,246,250,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 8 + sway, tip.y + 44, tip.x + 14 + sway, tip.y + 82);
    ctx.stroke();
    ctx.fillStyle = '#e8c85a';
    ctx.beginPath(); ctx.ellipse(tip.x + 14 + sway, tip.y + 86, 4, 7, 0.4, 0, 6.29); ctx.fill();
    return;
  }

  // The line: taut and singing in a fight, slack and curved at rest.
  const tension = g.phase === 'fight' && g.fight ? g.fight.tension : 12;
  const sag = clamp(70 - tension * 0.62, 4, 70);
  const midX = (tip.x + lineEnd.x) / 2;
  const midY = (tip.y + lineEnd.y) / 2 + sag;
  ctx.strokeStyle = tension > 82 ? 'rgba(255,120,90,0.95)' : 'rgba(245,250,252,0.92)';
  ctx.lineWidth = tension > 60 ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, lineEnd.x, lineEnd.y);
  ctx.stroke();

  if (b && b.landed) {
    // Red-and-white bobber.
    const dipY = Math.sin(g.time * 2.6) * 2.4 + b.dip * 13;
    ctx.save();
    ctx.translate(b.x, WATER_Y + dipY);
    ctx.rotate(Math.sin(g.time * 2.2) * 0.14);
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d23c2e';
    ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 6.29); ctx.fill();
    ctx.fillRect(-1.6, -19, 3.2, 12);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(0, -20, 3.4, 0, 6.29); ctx.fill();
    ctx.restore();
    if (g.phase === 'bite') {
      // The strike signal.
      const bounce = Math.abs(Math.sin(g.time * 10)) * 9;
      ctx.font = 'bold 52px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(90,20,10,0.9)';
      ctx.strokeText('!', b.x, WATER_Y - 52 - bounce);
      ctx.fillStyle = '#ffd23e';
      ctx.fillText('!', b.x, WATER_Y - 52 - bounce);
    }
  }
}

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    const t = 1 - p.age / p.life;
    ctx.fillStyle = `rgba(225,244,252,${0.85 * t})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (0.6 + t * 0.6), 0, 6.29);
    ctx.fill();
  }
}

function drawNightGlow(ctx, g, pal) {
  for (const f of g.fireflies) {
    const glow = 0.35 + 0.65 * Math.abs(Math.sin(f.phase * 2.2));
    const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 15);
    grad.addColorStop(0, `rgba(255,236,150,${0.8 * glow * pal.night})`);
    grad.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(f.x - 16, f.y - 16, 32, 32);
    ctx.fillStyle = `rgba(255,246,190,${glow})`;
    ctx.beginPath(); ctx.arc(f.x, f.y, 1.9, 0, 6.29); ctx.fill();
  }
}
