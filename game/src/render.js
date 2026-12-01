// All drawing: the garden beds and their crops at every growth stage, the
// season calendar, the seed and harvest inventory, the shop, the goal bar and
// the title, pause and game-over screens. One canvas, one fixed 1280x800 view.

import {
  COLORS, CROP_ORDER, CROPS, DAYS_PER_SEASON, GARDEN, GOAL_COINS,
  SEASONS, SIDEBAR, TOTAL_DAYS, VIEW,
} from './config.js';
import {
  dayInSeason, goalProgress, rankFor, seasonBonusCrop, seasonOf, sellPrice,
} from './state.js';
import { growthStage, isRipe, plotRect } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TOOLBAR_Y = 636;
const TOOLBAR_H = 58;
const MSG_Y = 716;

// ---- hit zones, shared with input.js ---------------------------------------

export function layoutZones(state) {
  const tools = [];
  const names = ['hand', ...CROP_ORDER, 'can'];
  names.forEach((id, i) => {
    tools.push({ id, rect: { x: 36 + i * 128, y: TOOLBAR_Y, w: 118, h: TOOLBAR_H } });
  });
  const shop = CROP_ORDER.map((crop, i) => ({
    crop,
    rect: { x: SIDEBAR.x + 244, y: 524 + i * 34, w: 76, h: 26 },
  }));
  return {
    tools,
    shop,
    endDay: { x: SIDEBAR.x, y: 736, w: SIDEBAR.width, h: 40 },
    pause: { x: 1120, y: 18, w: 62, h: 36 },
    mute: { x: 1188, y: 18, w: 62, h: 36 },
    start: { x: 490, y: 540, w: 300, h: 56 },
    restart: { x: 490, y: 540, w: 300, h: 56 },
  };
}

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// ---- plants -----------------------------------------------------------------

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrop(ctx, cropId, stage, cx, baseY, s) {
  const crop = CROPS[cropId];
  if (stage === 0) {
    ctx.fillStyle = '#e8dcc0';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY - 8 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    leaf(ctx, cx - 6 * s, baseY - 8 * s, 22 * s, -0.5, crop.sprout);
    leaf(ctx, cx + 6 * s, baseY - 8 * s, 22 * s, 0.5, crop.sprout);
    return;
  }
  const stemH = (stage === 2 ? 26 : stage === 3 ? 38 : 46) * s;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - stemH);
  ctx.stroke();
  leaf(ctx, cx, baseY - stemH * 0.45, 26 * s, -0.9, crop.leaf);
  leaf(ctx, cx, baseY - stemH * 0.6, 26 * s, 0.9, crop.leaf);
  if (stage === 2) return;
  if (cropId === 'lettuce') {
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy, r] of [[-12, -8, 13], [10, -12, 14], [0, -22, 15], [-2, -4, 12]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'pumpkin') {
    leaf(ctx, cx - 18 * s, baseY - 10 * s, 34 * s, -1.1, crop.leaf);
    leaf(ctx, cx + 18 * s, baseY - 10 * s, 34 * s, 1.1, crop.leaf);
    const r = (stage === 3 ? 13 : 24) * s;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx, baseY - r * 0.7, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a12';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - r * 0.7 - r);
    ctx.quadraticCurveTo(cx + 4 * s, baseY - r * 0.7 - r - 8 * s, cx + 8 * s, baseY - r * 0.7 - r - 6 * s);
    ctx.stroke();
  } else {
    // radish and tomato: round fruit hanging on the stem
    const n = stage === 3 ? 2 : 3;
    const r = (stage === 3 ? 8 : 11) * s;
    const spots = [[-16, -stemH * 0.7], [14, -stemH * 0.85], [0, -stemH * 0.55]];
    for (let i = 0; i < n; i += 1) {
      const [dx, dy] = spots[i];
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff55';
      ctx.beginPath();
      ctx.arc(cx + dx * s - r * 0.3, baseY + dy * s - r * 0.3, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    if (cropId === 'radish' && stage === 4) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 4 * s, 13 * s, 9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 4) {
    ctx.fillStyle = '#fff6b0';
    for (const [dx, dy] of [[-26, -46], [24, -52], [30, -20]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, 2.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWeed(ctx, cx, baseY, s) {
  ctx.strokeStyle = '#2f6b2a';
  ctx.lineWidth = 3 * s;
  for (const [dx, h, a] of [[-12, 30, -0.4], [0, 38, 0], [12, 28, 0.4], [-5, 24, -0.15], [6, 26, 0.2]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * s, baseY);
    ctx.quadraticCurveTo(cx + (dx + a * 20) * s, baseY - h * 0.6 * s, cx + (dx + a * 34) * s, baseY - h * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(cx + 2 * s, baseY - 42 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawWateringCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  ctx.fillStyle = '#5b8fd6';
  rr(ctx, -26, -14, 44, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#4a7cc0';
  ctx.beginPath();
  ctx.moveTo(18, -8);
  ctx.lineTo(38, -22);
  ctx.lineTo(42, -14);
  ctx.lineTo(20, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3d6aa8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-28, -2, 12, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7fb3e8';
  rr(ctx, 40, -26, 8, 8, 3);
  ctx.fill();
  ctx.restore();
}

// ---- the renderer ------------------------------------------------------------

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  function panel(x, y, w, h, title) {
    ctx.fillStyle = COLORS.panel;
    rr(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (title) text(ctx, title, x + 14, y + 18, 15, COLORS.ink, 'left', '700');
  }

  function drawSky(state, now) {
    const season = SEASONS[seasonOf(Math.min(state.day, TOTAL_DAYS))];
    ctx.fillStyle = season.sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.arc(820, 52, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffffcc';
    for (const [cx, cy, r] of [[180, 44, 26], [230, 52, 20], [620, 30, 18]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx + r, cy + 4, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.weather === 'rainy') {
      ctx.strokeStyle = '#4aa8dd88';
      ctx.lineWidth = 2;
      const t = (now / 240) % 20;
      for (let i = 0; i < 40; i += 1) {
        const x = (i * 67 + 30) % VIEW.width;
        const y = (i * 41 + t * 8) % 220;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 12);
        ctx.stroke();
      }
    }
    ctx.fillStyle = season.grass;
    ctx.fillRect(0, 72, VIEW.width, VIEW.height - 72);
  }

  function drawGarden(world, state) {
    ctx.strokeStyle = COLORS.fence;
    ctx.lineWidth = 6;
    ctx.strokeRect(GARDEN.x - 14, GARDEN.y - 14, GARDEN.cols * (GARDEN.plotW + GARDEN.gapX) - GARDEN.gapX + 28, GARDEN.rows * (GARDEN.plotH + GARDEN.gapY) - GARDEN.gapY + 28);
    world.plots.forEach((plot, i) => {
      const r = plotRect(i);
      const hover = state.hoverPlot === i;
      ctx.fillStyle = plot.wet ? COLORS.soilWet : COLORS.soilDry;
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = plot.wet ? COLORS.soilWetEdge : COLORS.soilDryEdge;
      ctx.lineWidth = hover ? 4 : 2;
      ctx.strokeStyle = hover ? '#fff3c4' : (plot.wet ? COLORS.soilWetEdge : COLORS.soilDryEdge);
      ctx.stroke();
      ctx.strokeStyle = COLORS.furrow;
      ctx.lineWidth = 3;
      for (let f = 1; f <= 3; f += 1) {
        const fy = r.y + (r.h / 4) * f;
        ctx.beginPath();
        ctx.moveTo(r.x + 12, fy);
        ctx.lineTo(r.x + r.w - 12, fy);
        ctx.stroke();
      }
      const cx = r.x + r.w / 2;
      const baseY = r.y + r.h - 18;
      if (plot.crop) {
        drawCrop(ctx, plot.crop, growthStage(plot), cx, baseY, 1);
        if (isRipe(plot)) {
          ctx.fillStyle = '#3a2a18';
          rr(ctx, cx - 34, r.y + 8, 68, 22, 11);
          ctx.fill();
          text(ctx, 'RIPE!', cx, r.y + 20, 13, '#ffe08a', 'center', '800');
        } else if (plot.wet) {
          text(ctx, '💧', cx + 78, r.y + 20, 16, '#fff', 'center');
        }
      }
      if (plot.weed) drawWeed(ctx, cx + 52, baseY, 1);
      if (plot.crop && !isRipe(plot)) {
        const crop = CROPS[plot.crop];
        const pct = Math.min(1, plot.grown / crop.days);
        ctx.fillStyle = '#00000033';
        rr(ctx, r.x + 14, r.y + r.h - 12, r.w - 28, 5, 2.5);
        ctx.fill();
        ctx.fillStyle = '#9be15d';
        rr(ctx, r.x + 14, r.y + r.h - 12, (r.w - 28) * pct, 5, 2.5);
        ctx.fill();
      }
    });
  }

  function drawTopBar(state, audio) {
    ctx.fillStyle = '#3a2a18dd';
    ctx.fillRect(0, 0, VIEW.width, 72);
    text(ctx, '🌱 Sunpatch Garden', 24, 38, 26, '#ffe9b0', 'left', '800');
    const shownDay = Math.min(state.day, TOTAL_DAYS);
    const season = SEASONS[seasonOf(shownDay)];
    const weatherIcon = { sunny: '☀', cloudy: '☁', rainy: '☂' }[state.weather];
    text(ctx, `Day ${shownDay} / ${TOTAL_DAYS}  ·  ${season.name} ${dayInSeason(shownDay)}/10  ·  ${weatherIcon} ${state.weather}`, 560, 38, 18, '#fff8e7', 'center');
    text(ctx, `🪙 ${state.coins}`, 1000, 38, 20, '#ffd76a', 'right', '800');
    const zones = layoutZones(state);
    for (const [zone, label] of [[zones.pause, 'II'], [zones.mute, audio.isMuted() ? '🔇' : '🔊']]) {
      ctx.fillStyle = '#ffffff22';
      rr(ctx, zone.x, zone.y, zone.w, zone.h, 8);
      ctx.fill();
      text(ctx, label, zone.x + zone.w / 2, zone.y + zone.h / 2 + 1, 15, '#fff8e7', 'center', '700');
    }
  }

  function drawToolbar(state) {
    const zones = layoutZones(state);
    const names = ['hand', ...CROP_ORDER, 'can'];
    const labels = { hand: 'Hand', can: 'Can' };
    zones.tools.forEach((zone, i) => {
      const id = names[i];
      const selected = state.tool === id;
      ctx.fillStyle = selected ? '#ffe08a' : COLORS.panel;
      rr(ctx, zone.rect.x, zone.rect.y, zone.rect.w, zone.rect.h, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? '#e8a91c' : COLORS.panelEdge;
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.stroke();
      if (id === 'can') {
        drawWateringCan(ctx, zone.rect.x + 30, zone.rect.y + 30, 0.8, -0.2);
        text(ctx, 'Water', zone.rect.x + 62, zone.rect.y + 30, 14, COLORS.ink, 'left', '700');
      } else if (id === 'hand') {
        text(ctx, '✋', zone.rect.x + 24, zone.rect.y + 30, 22, COLORS.ink, 'center');
        text(ctx, 'Hand', zone.rect.x + 52, zone.rect.y + 30, 14, COLORS.ink, 'left', '700');
      } else {
        const crop = CROPS[id];
        drawCrop(ctx, id, 2, zone.rect.x + 28, zone.rect.y + 48, 0.55);
        text(ctx, crop.name, zone.rect.x + 52, zone.rect.y + 22, 13, COLORS.ink, 'left', '700');
        text(ctx, `×${state.seeds[id]}`, zone.rect.x + 52, zone.rect.y + 42, 13, state.seeds[id] > 0 ? COLORS.ink : COLORS.danger, 'left');
      }
      text(ctx, `[${i === 0 ? 'H' : i === 5 ? '5' : String(i)}]`, zone.rect.x + zone.rect.w - 10, zone.rect.y + 12, 11, COLORS.softInk, 'right');
    });
  }

  function drawCalendar(state) {
    const x = SIDEBAR.x;
    const y = 84;
    panel(x, y, SIDEBAR.width, 216, '🗓 Season calendar');
    const shownDay = Math.min(state.day, TOTAL_DAYS);
    const bonus = seasonBonusCrop(shownDay);
    text(ctx, `${SEASONS[seasonOf(shownDay)].name} bonus: ${CROPS[bonus].name} sells ×2`, x + 14, y + 40, 13, COLORS.softInk);
    const cellW = 24;
    const cellH = 22;
    const gx = x + 78;
    const gy = y + 56;
    SEASONS.forEach((season, s) => {
      text(ctx, season.name.slice(0, 3), x + 14, gy + s * 30 + 11, 13, seasonOf(shownDay) === s ? COLORS.ink : COLORS.softInk, 'left', seasonOf(shownDay) === s ? '800' : '600');
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dayNum = s * DAYS_PER_SEASON + d + 1;
        const cx = gx + d * (cellW + 3);
        const cy = gy + s * 30;
        const isToday = dayNum === shownDay;
        const isPast = dayNum < shownDay;
        ctx.fillStyle = isToday ? '#e8a91c' : isPast ? '#cfe8b8' : '#ffffff';
        rr(ctx, cx, cy, cellW, cellH, 5);
        ctx.fill();
        ctx.strokeStyle = isToday ? '#b97f0e' : COLORS.panelEdge;
        ctx.lineWidth = isToday ? 2.5 : 1;
        ctx.stroke();
        text(ctx, String(d + 1), cx + cellW / 2, cy + cellH / 2 + 1, 11, isToday ? '#fff' : COLORS.ink, 'center', isToday ? '800' : '500');
      }
    });
    text(ctx, `Today: ${SEASONS[seasonOf(shownDay)].name} ${dayInSeason(shownDay)} — ${state.weather}`, x + 14, y + 196, 12, COLORS.softInk);
  }

  function drawInventory(state) {
    const x = SIDEBAR.x;
    const y = 312;
    panel(x, y, SIDEBAR.width, 146, '🎒 Seed & harvest inventory');
    text(ctx, `Coins: ${state.coins}  ·  Earned: ${state.earned}  ·  Harvested: ${state.harvested}`, x + 14, y + 40, 13, COLORS.ink);
    CROP_ORDER.forEach((id, i) => {
      const crop = CROPS[id];
      const rowY = y + 62 + i * 20;
      drawCrop(ctx, id, 2, x + 26, rowY + 12, 0.42);
      text(ctx, crop.name, x + 44, rowY + 6, 13, COLORS.ink, 'left', '600');
      text(ctx, `seeds ×${state.seeds[id]}`, x + 150, rowY + 6, 13, COLORS.softInk);
      text(ctx, `sells ${sellPrice(id, state.day)}`, x + 250, rowY + 6, 13, seasonBonusCrop(state.day) === id ? '#c96a12' : COLORS.softInk, 'left', seasonBonusCrop(state.day) === id ? '800' : '500');
    });
  }

  function drawShop(state) {
    const x = SIDEBAR.x;
    const y = 470;
    panel(x, y, SIDEBAR.width, 184, '🛒 Seed shop — click Buy, or press B');
    text(ctx, 'Tip: plant the season bonus crop — it sells double.', x + 14, y + 40, 12, COLORS.softInk);
    const zones = layoutZones(state);
    CROP_ORDER.forEach((id, i) => {
      const crop = CROPS[id];
      const z = zones.shop[i].rect;
      const rowY = z.y + z.h / 2 + 1;
      text(ctx, crop.name, x + 14, rowY, 14, COLORS.ink, 'left', '700');
      text(ctx, `${crop.seedCost} coins · ripe in ${crop.days}d`, x + 100, rowY, 13, COLORS.softInk);
      const afford = state.coins >= crop.seedCost;
      ctx.fillStyle = afford ? '#5da24a' : '#b8ab90';
      rr(ctx, z.x, z.y, z.w, z.h, 7);
      ctx.fill();
      text(ctx, 'Buy', z.x + z.w / 2, z.y + z.h / 2 + 1, 13, '#fff', 'center', '700');
    });
  }

  function drawGoal(state) {
    const x = SIDEBAR.x;
    const y = 658;
    panel(x, y, SIDEBAR.width, 70, `🏆 Goal — ${rankFor(state.earned).title}`);
    const pct = goalProgress(state);
    ctx.fillStyle = '#e5d9bd';
    rr(ctx, x + 14, y + 42, SIDEBAR.width - 28, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#e8a91c';
    rr(ctx, x + 14, y + 42, (SIDEBAR.width - 28) * pct, 12, 6);
    ctx.fill();
    text(ctx, `${state.earned} / ${GOAL_COINS} coins earned`, x + SIDEBAR.width - 14, y + 30, 12, COLORS.softInk, 'right');
    const zones = layoutZones(state);
    ctx.fillStyle = '#5da24a';
    rr(ctx, zones.endDay.x, zones.endDay.y, zones.endDay.w, zones.endDay.h, 10);
    ctx.fill();
    text(ctx, '☀ End Day  (N)', zones.endDay.x + zones.endDay.w / 2, zones.endDay.y + 21, 16, '#fff', 'center', '800');
  }

  function drawFloats(state, now) {
    for (const f of state.floats) {
      if (f.until <= now) continue;
      const age = 1 - (f.until - now) / 1400;
      ctx.globalAlpha = 1 - age * 0.6;
      text(ctx, f.text, f.x, f.y - age * 26, 15, f.color, 'center', '800');
      ctx.globalAlpha = 1;
    }
  }

  function drawMessage(state, now) {
    if (state.message && state.messageUntil > now) {
      ctx.fillStyle = '#3a2a18cc';
      rr(ctx, 36, MSG_Y - 16, 836, 32, 16);
      ctx.fill();
      text(ctx, state.message, 52, MSG_Y + 1, 14, '#ffe9b0');
    }
    if (state.seasonSummary) {
      ctx.fillStyle = '#3a2a18cc';
      rr(ctx, 300, 300, 680, 90, 14);
      ctx.fill();
      text(ctx, `${state.seasonSummary.season} is done — ${state.seasonSummary.harvested} crops harvested, ${state.seasonSummary.earned} coins earned so far.`, 640, 330, 17, '#ffe9b0', 'center', '700');
      text(ctx, 'Click anywhere to keep gardening', 640, 360, 14, '#fff8e7', 'center');
    }
  }

  function drawCursorCan(state) {
    if (state.tool !== 'can' || !state.mouse.inside || state.screen !== 'play') return;
    drawWateringCan(ctx, state.mouse.x, state.mouse.y - 6, 0.9, -0.25);
    if (state.hoverPlot >= 0) {
      ctx.fillStyle = '#4aa8dd';
      for (const [dx, dy] of [[-8, 14], [0, 20], [8, 14]]) {
        ctx.beginPath();
        ctx.arc(state.mouse.x + dx, state.mouse.y + dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function overlay(title, lines, button, buttonLabel) {
    ctx.fillStyle = '#2c2113b8';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = COLORS.panel;
    rr(ctx, 290, 130, 700, 470, 18);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, title, 640, 190, 34, COLORS.ink, 'center', '800');
    lines.forEach((line, i) => text(ctx, line, 640, 250 + i * 34, 17, COLORS.softInk, 'center'));
    if (button) {
      ctx.fillStyle = '#5da24a';
      rr(ctx, button.x, button.y, button.w, button.h, 12);
      ctx.fill();
      text(ctx, buttonLabel, button.x + button.w / 2, button.y + button.h / 2 + 1, 19, '#fff', 'center', '800');
    }
  }

  function drawTitle(state) {
    drawSky(state, 0);
    overlay('🌱 Sunpatch Garden', [
      'Grow a garden across four seasons — Spring, Summer, Autumn, Winter.',
      'Plant seeds, water them every day, pull weeds, harvest ripe crops.',
      'Each season doubles one crop: plant what the season rewards.',
      'Earn 600 coins by the end of Winter to become Master Gardener.',
      '',
      'Mouse: click beds, tools and shop   ·   1–4 seeds   ·   5 watering can',
      'H hand   ·   N end day   ·   B buy seed   ·   P pause   ·   M mute',
    ], layoutZones(state).start, '▶  Start gardening  (Enter)');
  }

  function drawOver(state) {
    const rank = rankFor(state.earned);
    const won = state.earned >= GOAL_COINS;
    overlay(won ? '🏆 Master Gardener!' : '🍂 The season is over', [
      state.overReason,
      '',
      `Coins earned: ${state.earned}   ·   Crops harvested: ${state.harvested}`,
      `Final rank: ${rank.title}`,
      won ? 'The garden paid off — what a harvest!' : 'Next spring the beds will be waiting.',
    ], layoutZones(state).restart, '↻  Play again  (R)');
  }

  function drawPaused() {
    ctx.fillStyle = '#2c2113b8';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'Paused — press P to keep gardening', 640, 400, 26, '#fff8e7', 'center', '700');
  }

  return {
    draw(state, world, audio, now) {
      ctx.clearRect(0, 0, VIEW.width, VIEW.height);
      if (state.screen === 'title') { drawTitle(state); return; }
      drawSky(state, now);
      drawGarden(world, state);
      drawTopBar(state, audio);
      drawToolbar(state);
      drawCalendar(state);
      drawInventory(state);
      drawShop(state);
      drawGoal(state);
      drawMessage(state, now);
      drawFloats(state, now);
      drawCursorCan(state);
      if (state.screen === 'paused') drawPaused();
      if (state.screen === 'over') drawOver(state);
    },
  };
}
