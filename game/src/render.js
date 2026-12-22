// Brake-Bank GP — canvas renderer: track, karts, items, HUD, menu, results.
// Pure drawing from engine state; all simulation lives in engine.js.

import { CONTENT, ITEMS, MODES, TRACKS, buildTrack, formatTime, trackPointAt } from './engine.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const FONT = '"Segoe UI", Arial, Helvetica, sans-serif';

export function menuLayout() {
  return {
    trackCards: [0, 1, 2].map((i) => ({ x: 36, y: 252 + i * 92, w: 528, h: 80 })),
    modeButtons: [0, 1].map((i) => ({ x: 36 + i * 268, y: 540, w: 260, h: 52 })),
    start: { x: 36, y: 608, w: 528, h: 64 },
  };
}

export function resultsLayout() {
  return {
    again: { x: 440, y: 612, w: 190, h: 52 },
    menu: { x: 650, y: 612, w: 190, h: 52 },
  };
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

function panel(ctx, x, y, w, h, alpha = 0.74) {
  ctx.fillStyle = `rgba(10,14,24,${alpha})`;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2; ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#fff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, align = 'center') {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 7);
  ctx.strokeStyle = 'rgba(8,10,18,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Deterministic scenery per track: trees / rocks / tire stacks off the road.
const sceneryCache = new Map();
function sceneryFor(state) {
  const { track, def } = state;
  if (sceneryCache.has(def.id)) return sceneryCache.get(def.id);
  const items = [];
  let seed = 12345;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < track.samples.length; i += 26) {
    const sm = track.samples[i];
    for (const side of [-1, 1]) {
      if (rnd() < 0.35) continue;
      const off = def.width / 2 + 44 + rnd() * 110;
      const x = sm.x + sm.nx * side * off, y = sm.y + sm.ny * side * off;
      let clear = true;
      for (let j = 0; j < track.samples.length; j += 10) {
        const p = track.samples[j];
        if ((p.x - x) ** 2 + (p.y - y) ** 2 < (def.width / 2 + 30) ** 2) { clear = false; break; }
      }
      if (clear) items.push({ x, y, r: 16 + rnd() * 20, kind: rnd() });
    }
  }
  sceneryCache.set(def.id, items);
  return items;
}

function trackPath(ctx, track, lateral = 0) {
  ctx.beginPath();
  track.samples.forEach((p, i) => {
    const x = p.x + p.nx * lateral, y = p.y + p.ny * lateral;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function drawWorld(ctx, state, cam) {
  const { track, def } = state;
  const th = def.theme;
  ctx.fillStyle = th.ground;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(cam.screenX, cam.screenY);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  // mown stripes on the infield/outfield
  const b = track.bounds;
  ctx.fillStyle = th.groundAlt;
  for (let x = Math.floor((b.minX - 500) / 190) * 190; x < b.maxX + 500; x += 380) {
    ctx.fillRect(x, b.minY - 600, 190, (b.maxY - b.minY) + 1200);
  }

  // scenery under the road edges
  for (const s of sceneryFor(state)) {
    if (def.id === 'neon-docks') {
      ctx.fillStyle = s.kind < 0.5 ? '#24365e' : '#2c4472';
      rr(ctx, s.x - s.r, s.y - s.r * 0.7, s.r * 2, s.r * 1.4, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(0,229,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    } else if (def.id === 'canyon-switchbacks') {
      ctx.fillStyle = s.kind < 0.5 ? '#b57a3e' : '#a06a34';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,170,0.35)';
      ctx.beginPath(); ctx.arc(s.x - s.r * 0.3, s.y - s.r * 0.3, s.r * 0.45, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(s.x + 5, s.y + 7, s.r, s.r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = s.kind < 0.5 ? '#2e7d32' : '#388e3c';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.arc(s.x - s.r * 0.32, s.y - s.r * 0.32, s.r * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // shortcuts first (narrow dirt/neon chords under the main ribbon joins)
  for (const sc of track.shortcuts) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = def.id === 'neon-docks' ? '#3d2b56' : '#c9a86a';
    ctx.lineWidth = sc.width + 16;
    ctx.beginPath(); ctx.moveTo(sc.ax, sc.ay); ctx.lineTo(sc.bx, sc.by); ctx.stroke();
    ctx.strokeStyle = def.id === 'neon-docks' ? '#4a3570' : '#b8935a';
    ctx.lineWidth = sc.width;
    ctx.beginPath(); ctx.moveTo(sc.ax, sc.ay); ctx.lineTo(sc.bx, sc.by); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4; ctx.setLineDash([18, 16]);
    ctx.beginPath(); ctx.moveTo(sc.ax, sc.ay); ctx.lineTo(sc.bx, sc.by); ctx.stroke();
    ctx.setLineDash([]);
    const mx = (sc.ax + sc.bx) / 2, my = (sc.ay + sc.by) / 2;
    const ang = Math.atan2(sc.by - sc.ay, sc.bx - sc.ax);
    ctx.save(); ctx.translate(mx, my); ctx.rotate(ang);
    ctx.fillStyle = 'rgba(10,14,24,0.78)';
    rr(ctx, -86, -19, 172, 38, 10); ctx.fill();
    text(ctx, `⚠ ${sc.label}`, 0, 1, 24, '#ffd23f', 'center', 900);
    ctx.restore();
  }

  // kerbs, then asphalt, then edge + centre lines
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  trackPath(ctx, track);
  ctx.strokeStyle = th.kerbB; ctx.lineWidth = def.width + 24; ctx.stroke();
  trackPath(ctx, track);
  ctx.strokeStyle = th.kerbA; ctx.lineWidth = def.width + 24;
  ctx.setLineDash([52, 52]); ctx.stroke(); ctx.setLineDash([]);
  trackPath(ctx, track);
  ctx.strokeStyle = th.asphalt; ctx.lineWidth = def.width; ctx.stroke();
  for (const side of [-1, 1]) {
    trackPath(ctx, track, side * (def.width / 2 - 7));
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4; ctx.stroke();
  }
  trackPath(ctx, track);
  ctx.strokeStyle = 'rgba(255,255,255,0.30)'; ctx.lineWidth = 5;
  ctx.setLineDash([34, 40]); ctx.stroke(); ctx.setLineDash([]);

  // start/finish checkers across the full width
  const start = trackPointAt(track, 0, 0);
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);
  const cols = 8, rows = 2, cw = def.width / cols, ch = 22;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#111' : '#fff';
    ctx.fillRect(-ch + r * ch, -def.width / 2 + c * cw, ch, cw);
  }
  ctx.restore();
  // grid slots
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 2), col = i % 2;
    const p = trackPointAt(track, -46 - row * 52, (col === 0 ? -1 : 1) * def.width * 0.24);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.strokeRect(-24, -17, 48, 34);
    ctx.restore();
  }

  // boost pads
  for (const pad of state.pads) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === 1 ? '#ffd23f' : '#ff9100';
      ctx.beginPath();
      const ox = -26 + i * 26;
      ctx.moveTo(ox, -34); ctx.lineTo(ox + 20, 0); ctx.lineTo(ox, 34); ctx.lineTo(ox + 9, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // oil slicks
  for (const oil of state.oils) {
    ctx.fillStyle = 'rgba(24,16,40,0.88)';
    ctx.beginPath(); ctx.ellipse(oil.x, oil.y, 30, 24, oil.x * 0.01, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(179,136,255,0.5)';
    ctx.beginPath(); ctx.ellipse(oil.x - 8, oil.y - 6, 13, 8, 0.4, 0, Math.PI * 2); ctx.fill();
  }

  // item boxes: bobbing rainbow cubes with a ?
  for (const box of state.boxes) {
    if (!box.active) continue;
    const bob = Math.sin(state.time * 3.2 + box.phase) * 5;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(box.x, box.y + 16, 19, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    ctx.rotate(Math.sin(state.time * 2.1 + box.phase) * 0.35);
    const hue = (state.time * 110 + box.phase * 70) % 360;
    ctx.fillStyle = `hsl(${hue},88%,58%)`;
    rr(ctx, -19, -19, 38, 38, 8); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.stroke();
    text(ctx, '?', 0, 1, 30, '#fff', 'center', 900);
    ctx.restore();
  }

  // time-trial ghost
  if (state.mode === 'time-trial' && state.ghostBest && state.phase === 'race') {
    const lapT = state.time - state.karts[0].lapStartTime;
    const frames = state.ghostBest.frames;
    let f = frames[frames.length - 1];
    for (const fr of frames) { if (fr.t >= lapT) { f = fr; break; } }
    if (f) drawKart(ctx, { x: f.x, y: f.y, angle: f.angle, color: '#b0bec5', name: 'GHOST', position: 0, index: 99, steerVis: 0 }, 0.38, true);
  }

  // rockets
  for (const r of state.rockets) {
    ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.angle);
    ctx.fillStyle = '#ff9100';
    ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-32, 0); ctx.lineTo(-16, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eceff1';
    rr(ctx, -16, -8, 34, 16, 7); ctx.fill();
    ctx.fillStyle = '#e53935';
    ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(30, 0); ctx.lineTo(18, 8); ctx.closePath(); ctx.fill();
    ctx.fillRect(-18, -15, 9, 7); ctx.fillRect(-18, 8, 9, 7);
    ctx.restore();
  }

  // magnet beams
  for (const kart of state.karts) {
    if (kart.magnetTime > 0 && kart.magnetTarget >= 0) {
      const t = state.karts[kart.magnetTarget];
      ctx.strokeStyle = 'rgba(240,98,146,0.85)'; ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(kart.x, kart.y); ctx.lineTo(t.x, t.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // particles under karts
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.9;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  const ordered = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of ordered) drawKart(ctx, kart, 1, false);
  ctx.restore();

  // kart labels in screen space (always upright, always readable)
  for (const kart of state.karts) {
    const sx = cam.screenX + (kart.x - cam.x) * cam.zoom;
    const sy = cam.screenY + (kart.y - cam.y) * cam.zoom;
    if (sx < -80 || sx > VIEW_W + 80 || sy < -60 || sy > VIEW_H + 60) continue;
    const label = kart.isPlayer ? `P${kart.position} YOU` : `P${kart.position} ${kart.name}`;
    ctx.font = `900 ${kart.isPlayer ? 19 : 16}px ${FONT}`;
    const w = ctx.measureText(label).width + 18;
    ctx.fillStyle = kart.isPlayer ? 'rgba(183,28,28,0.92)' : 'rgba(10,14,24,0.78)';
    rr(ctx, sx - w / 2, sy - 52, w, 26, 8); ctx.fill();
    if (kart.isPlayer) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.stroke(); }
    text(ctx, label, sx, sy - 38, kart.isPlayer ? 19 : 16, '#fff', 'center', 900);
    if (kart.drifting && kart.driftTier > 0) {
      text(ctx, kart.driftTier === 2 ? 'DRIFT BOOST ×2' : 'DRIFT BOOST', sx, sy + 44, 16,
        kart.driftTier === 2 ? '#ff9100' : '#40c4ff', 'center', 900);
    }
    if (kart.spinTime > 0) text(ctx, '💫 SPIN!', sx, sy + 44, 17, '#fff', 'center', 900);
  }
}

function drawKart(ctx, kart, alpha, ghost) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(kart.x, kart.y);
  if (!ghost) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(3, 6, 27, 16, kart.angle, 0, Math.PI * 2); ctx.fill();
  }
  ctx.rotate(kart.angle);
  // wheels
  ctx.fillStyle = '#15181f';
  for (const [wx, wy] of [[13, -17], [13, 12], [-15, -18], [-15, 13]]) {
    rr(ctx, wx - 7, wy, 14, 7, 3); ctx.fill();
  }
  // body
  const grad = ctx.createLinearGradient(-22, 0, 24, 0);
  grad.addColorStop(0, kart.color);
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = kart.color;
  rr(ctx, -23, -15, 46, 30, 11); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  rr(ctx, 6, -15, 17, 30, 8); ctx.fill();
  ctx.fillStyle = kart.color;
  rr(ctx, 12, -5, 12, 10, 4); ctx.fill();
  // spoiler + seat + driver helmet
  ctx.fillStyle = '#20242e';
  rr(ctx, -27, -18, 8, 36, 3); ctx.fill();
  rr(ctx, -12, -10, 17, 20, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-3, 0, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = kart.color;
  ctx.beginPath(); ctx.arc(-3, 0, 8.5, -0.7, 0.7); ctx.fill();
  ctx.fillStyle = '#20242e';
  rr(ctx, 1, -5, 6, 10, 3); ctx.fill();
  // number roundel
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(16, 0, 7.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, String((kart.index % 8) + 1), 16, 0.5, 11, '#20242e', 'center', 900);
  ctx.restore();

  if (kart.shieldTime > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(79,195,247,0.95)'; ctx.lineWidth = 4;
    ctx.fillStyle = 'rgba(79,195,247,0.20)';
    ctx.beginPath(); ctx.arc(kart.x, kart.y, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (kart.boostTime > 0 && !ghost) {
    ctx.save();
    ctx.translate(kart.x, kart.y); ctx.rotate(kart.angle);
    const flick = 26 + Math.sin((kart.x + kart.y) * 0.11) * 7;
    ctx.fillStyle = kart.boostPower > 0.9 ? '#ff6d00' : '#ffb300';
    ctx.beginPath();
    ctx.moveTo(-24, -9); ctx.lineTo(-24 - flick, 0); ctx.lineTo(-24, 9);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff59d';
    ctx.beginPath();
    ctx.moveTo(-24, -5); ctx.lineTo(-24 - flick * 0.55, 0); ctx.lineTo(-24, 5);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawMinimap(ctx, state, x, y, w, h) {
  const { track, def } = state;
  panel(ctx, x, y, w, h, 0.68);
  const b = track.bounds, pad = 16;
  const scale = Math.min((w - pad * 2) / (b.maxX - b.minX), (h - pad * 2) / (b.maxY - b.minY));
  const ox = x + w / 2 - ((b.minX + b.maxX) / 2) * scale;
  const oy = y + h / 2 - ((b.minY + b.maxY) / 2) * scale;
  const px = (wx) => ox + wx * scale, py = (wy) => oy + wy * scale;
  ctx.beginPath();
  track.samples.forEach((p, i) => { if (i === 0) ctx.moveTo(px(p.x), py(p.y)); else ctx.lineTo(px(p.x), py(p.y)); });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = def.theme.asphalt; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
  for (const sc of track.shortcuts) {
    ctx.beginPath(); ctx.moveTo(px(sc.ax), py(sc.ay)); ctx.lineTo(px(sc.bx), py(sc.by)); ctx.stroke();
  }
  ctx.setLineDash([]);
  const st = trackPointAt(track, 0, 0);
  ctx.fillStyle = '#fff';
  ctx.fillRect(px(st.x) - 4, py(st.y) - 4, 8, 8);
  for (const kart of state.karts) {
    ctx.fillStyle = kart.color;
    ctx.beginPath(); ctx.arc(px(kart.x), py(kart.y), kart.isPlayer ? 7 : 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = kart.isPlayer ? '#fff' : 'rgba(0,0,0,0.6)';
    ctx.lineWidth = kart.isPlayer ? 3 : 1.5; ctx.stroke();
  }
}

function drawHud(ctx, state, ui) {
  const player = state.karts[0];
  // lap + clock, top-left
  panel(ctx, 18, 16, 218, 96);
  text(ctx, `LAP ${player.lap}/${CONTENT.laps}`, 36, 48, 44, '#fff', 'left', 900);
  text(ctx, `⏱ ${formatTime(state.time)}`, 36, 88, 22, '#cfe8ff', 'left', 700);
  if (player.bestLap) text(ctx, `best ${formatTime(player.bestLap)}`, 140, 88, 19, '#69f0ae', 'left', 700);

  // position, top-right
  panel(ctx, VIEW_W - 196, 16, 178, 96);
  if (state.mode === 'time-trial') {
    text(ctx, 'TIME', VIEW_W - 107, 44, 30, '#fff', 'center', 900);
    text(ctx, 'TRIAL', VIEW_W - 107, 78, 30, '#ffd23f', 'center', 900);
  } else {
    text(ctx, `P${player.position}/${state.karts.length}`, VIEW_W - 107, 56, 54, '#ffd23f', 'center', 900);
    text(ctx, state.def.name, VIEW_W - 107, 94, 17, '#cfe8ff', 'center', 700);
  }

  drawMinimap(ctx, state, VIEW_W / 2 - 132, 14, 264, 150);

  // live standings, left edge
  if (state.mode !== 'time-trial') {
    const leader = state.standings[0];
    panel(ctx, 18, 128, 196, 34 + state.karts.length * 30, 0.62);
    text(ctx, 'STANDINGS', 32, 146, 16, '#9fb7d9', 'left', 900);
    state.standings.forEach((kart, i) => {
      const y = 176 + i * 30;
      if (kart.isPlayer) { ctx.fillStyle = 'rgba(255,210,63,0.20)'; rr(ctx, 24, y - 13, 184, 26, 7); ctx.fill(); }
      ctx.fillStyle = kart.color;
      rr(ctx, 32, y - 8, 16, 16, 4); ctx.fill();
      text(ctx, `P${kart.position} ${kart.name}`, 56, y, 18, '#fff', 'left', 800);
      const gap = kart.finished ? formatTime(kart.finishTime)
        : i === 0 ? '—' : `+${Math.max(0, (leader.progress - kart.progress) / 430).toFixed(1)}s`;
      text(ctx, gap, 202, y, 15, '#cfe8ff', 'right', 700);
    });
  }

  // brake-bank meter, bottom-left: the signature rule, always readable
  const bx = 18, by = VIEW_H - 104, bw = 452;
  panel(ctx, bx, by, bw, 86, 0.8);
  const bank = Math.round(player.brakeBank);
  const boosting = player.boostTime > 0;
  text(ctx, boosting ? '🔥 BOOST!' : `BRAKE-BANK ${bank}%`, bx + 18, by + 24, 28,
    boosting ? '#ffb300' : bank >= 15 ? '#69f0ae' : '#fff', 'left', 900);
  text(ctx, 'release = BOOST', bx + bw - 16, by + 24, 17, '#69f0ae', 'right', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, bx + 16, by + 44, bw - 32, 24, 9); ctx.fill();
  if (bank > 0) {
    const grad = ctx.createLinearGradient(bx + 16, 0, bx + bw - 16, 0);
    grad.addColorStop(0, '#00c853'); grad.addColorStop(0.65, '#aeea00'); grad.addColorStop(1, '#ffd600');
    ctx.fillStyle = grad;
    rr(ctx, bx + 16, by + 44, Math.max(24, (bw - 32) * bank / 100), 24, 9); ctx.fill();
  }
  // release threshold tick at 15%
  ctx.fillStyle = '#fff';
  ctx.fillRect(bx + 16 + (bw - 32) * 0.15 - 1.5, by + 41, 3, 30);

  // item slot + speed, bottom-right
  const ix = VIEW_W - 158, iy = VIEW_H - 128;
  panel(ctx, ix, iy, 140, 110, 0.8);
  const item = ITEMS.find((i) => i.id === player.item);
  if (item) {
    text(ctx, item.icon, ix + 70, iy + 38, 46, '#fff', 'center', 400);
    text(ctx, item.name, ix + 70, iy + 76, 17, item.color, 'center', 900);
    text(ctx, 'press E', ix + 70, iy + 96, 14, '#cfe8ff', 'center', 700);
  } else {
    text(ctx, '?', ix + 70, iy + 38, 44, 'rgba(255,255,255,0.4)', 'center', 900);
    text(ctx, state.mode === 'time-trial' ? 'NO ITEMS' : 'ITEM EMPTY', ix + 70, iy + 76, 16, '#cfe8ff', 'center', 800);
    text(ctx, state.mode === 'time-trial' ? 'ghost lap on' : 'grab a ? box', ix + 70, iy + 96, 14, '#9fb7d9', 'center', 700);
  }
  text(ctx, `${Math.max(0, Math.round(player.speed * 0.32))} km/h`, ix - 18, VIEW_H - 40, 30, '#fff', 'right', 900);

  text(ctx, 'WASD / arrows drive • S or ↓ brake-bank • Space drift • E item • P pause • M mute',
    VIEW_W / 2, VIEW_H - 16, 15, 'rgba(255,255,255,0.85)', 'center', 600);

  if (state.phase === 'countdown') {
    const n = Math.max(1, Math.ceil(state.countdown));
    outlinedText(ctx, String(n), VIEW_W / 2, 300, 150, '#ffd23f');
    text(ctx, `${state.def.name} — ${CONTENT.laps} laps — brake to bank, release to boost!`,
      VIEW_W / 2, 404, 26, '#fff', 'center', 800);
  } else if (state.messageTime > 0 && state.message) {
    outlinedText(ctx, state.message, VIEW_W / 2, 250, 84,
      state.message === 'GO!' ? '#69f0ae' : '#ffd23f');
  }
  if (ui.paused) {
    ctx.fillStyle = 'rgba(5,8,16,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    outlinedText(ctx, 'PAUSED', VIEW_W / 2, 320, 76, '#fff');
    text(ctx, 'P resume • R restart • Esc menu', VIEW_W / 2, 386, 24, '#cfe8ff', 'center', 700);
  }
  if (ui.muted) text(ctx, '🔇 muted (M)', VIEW_W - 24, 132, 17, '#cfe8ff', 'right', 700);
}

function drawTrackOutline(ctx, def, x, y, w, h) {
  const track = buildTrack(def);
  const b = track.bounds, pad = 8;
  const scale = Math.min((w - pad * 2) / (b.maxX - b.minX), (h - pad * 2) / (b.maxY - b.minY));
  const ox = x + w / 2 - ((b.minX + b.maxX) / 2) * scale;
  const oy = y + h / 2 - ((b.minY + b.maxY) / 2) * scale;
  ctx.beginPath();
  track.samples.forEach((p, i) => {
    const sx = ox + p.x * scale, sy = oy + p.y * scale;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.closePath();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = def.theme.asphalt; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
  for (const sc of track.shortcuts) {
    ctx.beginPath();
    ctx.moveTo(ox + sc.ax * scale, oy + sc.ay * scale);
    ctx.lineTo(ox + sc.bx * scale, oy + sc.by * scale);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawMenu(ctx, state, ui) {
  const layout = menuLayout();
  // left control panel over the live grid scene
  const grad = ctx.createLinearGradient(0, 0, 620, 0);
  grad.addColorStop(0, 'rgba(8,12,22,0.96)');
  grad.addColorStop(0.88, 'rgba(8,12,22,0.92)');
  grad.addColorStop(1, 'rgba(8,12,22,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, VIEW_H);

  outlinedText(ctx, 'BRAKE-BANK GP', 36, 62, 63, '#ffd23f', 'left');
  ctx.fillStyle = '#00c853';
  rr(ctx, 36, 100, 528, 56, 12); ctx.fill();
  text(ctx, '🛑 Brake before corners to BANK charge —', 52, 117, 21, '#fff', 'left', 900);
  text(ctx, 'release the brake to fire your BOOST! 🚀', 52, 141, 21, '#fff', 'left', 900);
  text(ctx, '8 karts • 3 laps • 6 items • 2 shortcuts per track', 36, 182, 19, '#cfe8ff', 'left', 700);
  text(ctx, 'CHOOSE TRACK', 36, 220, 17, '#9fb7d9', 'left', 900);

  TRACKS.forEach((def, i) => {
    const card = layout.trackCards[i];
    const selected = ui.selectedTrack === i;
    ctx.fillStyle = selected ? 'rgba(255,210,63,0.20)' : 'rgba(255,255,255,0.08)';
    rr(ctx, card.x, card.y, card.w, card.h, 14); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = selected ? 3.5 : 2; ctx.stroke();
    drawTrackOutline(ctx, def, card.x + 10, card.y + 6, 128, card.h - 12);
    text(ctx, `${i + 1}. ${def.name}`, card.x + 156, card.y + 26, 26, '#fff', 'left', 900);
    text(ctx, `${def.shortcuts.map((s) => s.label).join(' + ')} • ${def.itemRows.length} item rows`,
      card.x + 156, card.y + 56, 16.5, '#cfe8ff', 'left', 600);
    if (selected) text(ctx, '✓', card.x + card.w - 30, card.y + card.h / 2, 34, '#ffd23f', 'center', 900);
  });

  MODES.forEach((mode, i) => {
    const btn = layout.modeButtons[i];
    const selected = ui.selectedMode === i;
    ctx.fillStyle = selected ? '#1565c0' : 'rgba(255,255,255,0.10)';
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
    ctx.strokeStyle = selected ? '#64b5f6' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, mode.name, btn.x + btn.w / 2, btn.y + 17, 21, '#fff', 'center', 900);
    text(ctx, i === 0 ? '8 karts, items on' : 'solo vs your ghost', btn.x + btn.w / 2, btn.y + 39, 14.5, '#cfe8ff', 'center', 600);
  });

  const start = layout.start;
  ctx.fillStyle = '#e53935';
  rr(ctx, start.x, start.y, start.w, start.h, 16); ctx.fill();
  ctx.strokeStyle = '#ffcdd2'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '🏁  START RACE  (Enter)', start.x + start.w / 2, start.y + start.h / 2 + 1, 32, '#fff', 'center', 900);

  // grid caption on the live scene side
  panel(ctx, 880, 24, 376, 64, 0.72);
  text(ctx, '🏎 8 karts on the grid', 1068, 46, 24, '#fff', 'center', 900);
  text(ctx, 'finish line ahead — cross it first!', 1068, 72, 16.5, '#cfe8ff', 'center', 700);
}

function drawResults(ctx, state, ui) {
  ctx.fillStyle = 'rgba(5,8,16,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const player = state.karts[0];
  panel(ctx, 330, 56, 620, 628, 0.9);
  const headline = state.mode === 'time-trial' ? 'TIME TRIAL DONE'
    : player.position === 1 ? '🏆 YOU WIN — P1!' : `FINISH — P${player.position}`;
  outlinedText(ctx, headline, VIEW_W / 2, 104, 52, player.position === 1 ? '#ffd23f' : '#fff');
  text(ctx, `${state.def.name} • ${CONTENT.laps} laps • your time ${formatTime(player.finishTime)} • best lap ${formatTime(player.bestLap)}`,
    VIEW_W / 2, 146, 19, '#cfe8ff', 'center', 700);

  // podium top 3
  const podium = state.standings.slice(0, 3);
  const spots = [
    { x: VIEW_W / 2, h: 92, label: '1' },
    { x: VIEW_W / 2 - 168, h: 64, label: '2' },
    { x: VIEW_W / 2 + 168, h: 44, label: '3' },
  ];
  podium.forEach((kart, i) => {
    const spot = spots[i];
    const baseY = 346;
    ctx.fillStyle = kart.color;
    ctx.beginPath(); ctx.arc(spot.x, baseY - spot.h - 34, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, String(kart.index + 1), spot.x, baseY - spot.h - 33, 22, '#fff', 'center', 900);
    text(ctx, kart.name, spot.x, baseY - spot.h - 68, 21, '#fff', 'center', 900);
    ctx.fillStyle = i === 0 ? '#ffd23f' : i === 1 ? '#cfd8dc' : '#ffab91';
    rr(ctx, spot.x - 62, baseY - spot.h, 124, spot.h, 8); ctx.fill();
    text(ctx, spot.label, spot.x, baseY - spot.h / 2, 40, '#20242e', 'center', 900);
  });

  // full classification
  const leader = state.standings[0];
  state.standings.forEach((kart, i) => {
    const y = 384 + i * 28;
    if (kart.isPlayer) { ctx.fillStyle = 'rgba(255,210,63,0.20)'; rr(ctx, 372, y - 13, 536, 26, 7); ctx.fill(); }
    ctx.fillStyle = kart.color;
    rr(ctx, 388, y - 8, 16, 16, 4); ctx.fill();
    text(ctx, `P${kart.position}  ${kart.name}`, 416, y, 19, '#fff', 'left', 800);
    const when = kart.finished ? formatTime(kart.finishTime)
      : `+${Math.max(0, (leader.progress - kart.progress) / 430).toFixed(1)}s`;
    text(ctx, when, 892, y, 18, '#cfe8ff', 'right', 700);
  });

  const layout = resultsLayout();
  ctx.fillStyle = '#e53935';
  rr(ctx, layout.again.x, layout.again.y, layout.again.w, layout.again.h, 12); ctx.fill();
  text(ctx, '↻ RACE AGAIN (R)', layout.again.x + layout.again.w / 2, layout.again.y + 27, 19, '#fff', 'center', 900);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, layout.menu.x, layout.menu.y, layout.menu.w, layout.menu.h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'MENU (Esc)', layout.menu.x + layout.menu.w / 2, layout.menu.y + 27, 19, '#fff', 'center', 900);
}

export function cameraFor(state, ui) {
  if (ui.camera) return ui.camera;
  const player = state.karts[0];
  if (ui.screen === 'menu') {
    const start = trackPointAt(state.track, 40, 0);
    return { x: start.x, y: start.y, zoom: 0.92, screenX: 940, screenY: 400 };
  }
  const lookX = player.x + player.vx * 0.32;
  const lookY = player.y + player.vy * 0.32;
  return { x: lookX, y: lookY, zoom: 1.02, screenX: VIEW_W / 2, screenY: VIEW_H / 2 };
}

export function drawGame(ctx, state, ui) {
  const cam = cameraFor(state, ui);
  drawWorld(ctx, state, cam);
  if (ui.screen === 'menu') drawMenu(ctx, state, ui);
  else if (ui.screen === 'results') { drawHud(ctx, state, ui); drawResults(ctx, state, ui); }
  else drawHud(ctx, state, ui);
}
