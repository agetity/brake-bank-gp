// Brake-Bank GP — pure race engine: tracks, kart physics, the brake-bank rule,
// drifting, items, AI drivers, laps/positions and the finish. No DOM, no
// rendering, no network: the same module runs in the browser and in Node
// playtest bots, so every number in the title pitch is probeable from here.

export const TITLE_PITCH =
  'Brake-Bank GP: braking before corners banks charge, releasing it fires your boost — 8 karts, 3 tracks, 3 laps, 6 items, 2 shortcuts, 2 modes';

// Counted content inventory. Every figure in TITLE_PITCH comes from here and
// from the arrays below; an auditor can recount them mechanically.
export const CONTENT = {
  karts: 8,          // grid size in Grand Prix (player + 7 AI)
  tracks: 3,         // playable layouts in TRACKS
  laps: 3,           // race distance
  items: 6,          // distinct pickups in ITEMS
  shortcutsPerTrack: 2,
  modes: 2,          // Grand Prix + Time Trial
  itemBoxRowsPerTrack: 5,
  boostPadsPerTrack: 3,
};

export const MODES = [
  { id: 'grand-prix', name: 'Grand Prix', blurb: '8 karts, items on, first across the line wins' },
  { id: 'time-trial', name: 'Time Trial', blurb: 'Solo vs your own ghost, best lap counts' },
];

// Six original pickups. Roll weights shift with race position: leaders mostly
// draw defensive gear, the back of the field draws the comeback tools.
export const ITEMS = [
  { id: 'turbo',  name: 'Turbo Can',    icon: '⚡', color: '#ffd23f', blurb: 'Instant boost burst' },
  { id: 'shield', name: 'Bubble Shield', icon: '🫧', color: '#4fc3f7', blurb: 'Blocks one hit' },
  { id: 'oil',    name: 'Oil Slick',    icon: '🛢', color: '#b388ff', blurb: 'Drop a spinning trap behind you' },
  { id: 'rocket', name: 'Seeker Rocket', icon: '🚀', color: '#ff7043', blurb: 'Homes on the kart ahead, spins it once' },
  { id: 'magnet', name: 'Tow Magnet',   icon: '🧲', color: '#f06292', blurb: 'Tow yourself up to the kart ahead' },
  { id: 'cell',   name: 'Bank Cell',    icon: '🔋', color: '#69f0ae', blurb: '+60% Brake-Bank charge' },
];

// Three closed layouts. Control points are Catmull-Rom splined into a sampled
// centreline; shortcuts are narrow chords that cut a bend (shorter path, same
// progress gain, grass on both sides if you miss the line).
export const TRACKS = [
  {
    id: 'harbor-loop', name: 'Harbor Loop', width: 168,
    theme: { ground: '#3e9b4f', groundAlt: '#37914a', asphalt: '#3a3f4a', kerbA: '#e53935', kerbB: '#f5f5f5', accent: '#ffd23f', sky: '#79c7e3' },
    points: [[300, 300], [760, 180], [1240, 240], [1520, 520], [1380, 880], [980, 760], [760, 1020], [380, 980], [180, 640]],
    shortcuts: [{ from: 0.30, to: 0.42, label: 'PIER CUT' }, { from: 0.62, to: 0.74, label: 'DOCK CUT' }],
    itemRows: [0.06, 0.26, 0.47, 0.68, 0.88],
    boostPads: [0.16, 0.55, 0.80],
  },
  {
    id: 'canyon-switchbacks', name: 'Canyon Switchbacks', width: 156,
    theme: { ground: '#d9a05b', groundAlt: '#cf9450', asphalt: '#4a4038', kerbA: '#ff7043', kerbB: '#fff3e0', accent: '#ff5252', sky: '#f2c078' },
    points: [[260, 860], [300, 420], [640, 260], [900, 520], [1240, 300], [1540, 560], [1400, 940], [1000, 820], [700, 1080], [380, 1060]],
    shortcuts: [{ from: 0.24, to: 0.37, label: 'MESA CUT' }, { from: 0.70, to: 0.82, label: 'GORGE CUT' }],
    itemRows: [0.05, 0.30, 0.50, 0.72, 0.90],
    boostPads: [0.14, 0.58, 0.84],
  },
  {
    id: 'neon-docks', name: 'Neon Docks', width: 176,
    theme: { ground: '#1d2b53', groundAlt: '#1a2749', asphalt: '#2b2f3a', kerbA: '#00e5ff', kerbB: '#f5f5f5', accent: '#ff4081', sky: '#0d1530' },
    points: [[340, 260], [900, 200], [1460, 340], [1500, 820], [1080, 1000], [820, 700], [460, 1020], [200, 700]],
    shortcuts: [{ from: 0.20, to: 0.33, label: 'NEON CUT' }, { from: 0.58, to: 0.71, label: 'CRANE CUT' }],
    itemRows: [0.07, 0.28, 0.46, 0.66, 0.87],
    boostPads: [0.15, 0.52, 0.79],
  },
];

export const RACERS = [
  { name: 'YOU',   color: '#e53935', skill: 1.00 },
  { name: 'Vex',   color: '#1e88e5', skill: 0.993 },
  { name: 'Mira',  color: '#fdd835', skill: 0.988 },
  { name: 'Koda',  color: '#43a047', skill: 0.983 },
  { name: 'Pippa', color: '#fb8c00', skill: 0.978 },
  { name: 'Rune',  color: '#8e24aa', skill: 0.973 },
  { name: 'Sable', color: '#00acc1', skill: 0.968 },
  { name: 'Otto',  color: '#ec407a', skill: 0.963 },
];

const SAMPLES = 720;               // centreline samples per track
const BASE_MAX_SPEED = 430;        // px/s on asphalt
const BOOST_MAX_SPEED = 610;
const ACCEL = 300;
const BRAKE_DECEL = 340;
const TURN_RATE = 2.55;            // rad/s at full lock
export const BANK_CHARGE_RATE = 82;   // %/s while braking at speed
export const BANK_MIN_RELEASE = 15;   // % needed for a release boost

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
function angleWrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }

// ---- track geometry -------------------------------------------------------

const trackCache = new Map();

export function buildTrack(def) {
  if (trackCache.has(def.id)) return trackCache.get(def.id);
  const pts = def.points.map(([x, y]) => [x * 1.35, y * 1.35]), n = pts.length, samples = [];
  for (let i = 0; i < SAMPLES; i++) {
    const f = (i / SAMPLES) * n, seg = Math.floor(f) % n, t = f - Math.floor(f);
    const p0 = pts[(seg - 1 + n) % n], p1 = pts[seg], p2 = pts[(seg + 1) % n], p3 = pts[(seg + 2) % n];
    const cr = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    samples.push({ x: cr(p0[0], p1[0], p2[0], p3[0]), y: cr(p0[1], p1[1], p2[1], p3[1]), s: 0 });
  }
  let length = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const a = samples[i], b = samples[(i + 1) % SAMPLES];
    a.s = length;
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  for (const sm of samples) {
    const i = samples.indexOf(sm);
    const prev = samples[(i - 1 + SAMPLES) % SAMPLES], next = samples[(i + 1) % SAMPLES];
    const dx = next.x - prev.x, dy = next.y - prev.y, m = Math.hypot(dx, dy) || 1;
    sm.tx = dx / m; sm.ty = dy / m;            // tangent
    sm.nx = -sm.ty; sm.ny = sm.tx;             // left normal
    sm.angle = Math.atan2(sm.ty, sm.tx);
  }
  const shortcuts = def.shortcuts.map((sc) => {
    const a = pointAtS(samples, length, sc.from * length);
    const b = pointAtS(samples, length, sc.to * length);
    return { ...sc, ax: a.x, ay: a.y, bx: b.x, by: b.y, sA: sc.from * length, sB: sc.to * length, width: def.width * 0.52 };
  });
  const bounds = samples.reduce((b, p) => ({
    minX: Math.min(b.minX, p.x), maxX: Math.max(b.maxX, p.x),
    minY: Math.min(b.minY, p.y), maxY: Math.max(b.maxY, p.y),
  }), { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9 });
  const track = { def, samples, length, shortcuts, bounds };
  trackCache.set(def.id, track);
  return track;
}

function pointAtS(samples, length, s) {
  const wrapped = ((s % length) + length) % length;
  let lo = 0, hi = SAMPLES - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (samples[mid].s <= wrapped) lo = mid; else hi = mid - 1; }
  const a = samples[lo], b = samples[(lo + 1) % SAMPLES];
  const segLen = ((b.s - a.s) + length) % length || 1;
  const t = clamp((wrapped - a.s) / segLen, 0, 1);
  return {
    x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t),
    tx: a.tx, ty: a.ty, nx: a.nx, ny: a.ny, angle: a.angle, index: lo,
  };
}

export function trackPointAt(track, s, lateral = 0) {
  const p = pointAtS(track.samples, track.length, s);
  return { x: p.x + p.nx * lateral, y: p.y + p.ny * lateral, angle: p.angle, tx: p.tx, ty: p.ty, nx: p.nx, ny: p.ny, index: p.index };
}

// Nearest centreline sample near a hint index (karts move a few px per step).
function nearestSample(track, x, y, hint) {
  let best = hint, bestD = Infinity;
  for (let k = -48; k <= 48; k++) {
    const i = ((hint + k) % SAMPLES + SAMPLES) % SAMPLES;
    const p = track.samples[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

function distToSegment(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return { dist: Math.hypot(x - (ax + dx * t), y - (ay + dy * t)), t };
}

// ---- race state -----------------------------------------------------------

export function createRace({ trackIndex = 0, mode = 'grand-prix', seed = 1 } = {}) {
  const def = TRACKS[trackIndex % TRACKS.length];
  const track = buildTrack(def);
  const rng = mulberry32(seed);
  const kartCount = mode === 'time-trial' ? 1 : CONTENT.karts;
  const karts = [];
  for (let i = 0; i < kartCount; i++) {
    const row = Math.floor(i / 2), col = i % 2;
    const s = -46 - row * 52;                       // grid slots behind the line
    const lateral = (col === 0 ? -1 : 1) * def.width * 0.24;
    const p = trackPointAt(track, s, lateral);
    karts.push({
      index: i, name: RACERS[i].name, color: RACERS[i].color, skill: RACERS[i].skill,
      isPlayer: i === 0,
      x: p.x, y: p.y, angle: p.angle, vx: 0, vy: 0, speed: 0,
      sampleIndex: p.index, s: ((s % track.length) + track.length) % track.length,
      progress: s, lap: 1, position: i + 1, roadDist: Math.abs(lateral), offRoad: false,
      onShortcut: -1,
      item: null, shieldTime: 0, spinTime: 0, invulnTime: 0, boostTime: 0, boostPower: 0,
      brakeBank: 0, braking: false, wasBraking: false, bankBoosts: 0,
      drifting: false, driftTime: 0, driftTier: 0, steerVis: 0,
      magnetTime: 0, magnetTarget: -1, slowTime: 0,
      finished: false, finishTime: null, lapStartTime: 0, lapTimes: [], bestLap: null,
      stuckTime: 0, aiOffset: (rng() - 0.5) * def.width * 0.5, aiItemDelay: 0, aiWobble: rng() * Math.PI * 2,
      takesShortcut: rng() < 0.45,
    });
  }
  const boxes = [];
  if (mode !== 'time-trial') {
    for (const frac of def.itemRows) {
      for (const lat of [-0.3, 0, 0.3]) {
        const p = trackPointAt(track, frac * track.length, lat * def.width);
        boxes.push({ x: p.x, y: p.y, s: frac * track.length, active: true, respawn: 0, phase: rng() * Math.PI * 2 });
      }
    }
  }
  const pads = def.boostPads.map((frac) => {
    const p = trackPointAt(track, frac * track.length, 0);
    return { x: p.x, y: p.y, s: frac * track.length, angle: p.angle };
  });
  return {
    track, def, mode, seed, rng, karts, boxes, pads,
    oils: [], rockets: [], particles: [], events: [],
    phase: 'countdown', countdown: 3.0, time: 0, message: '', messageTime: 0,
    ghostBest: null, ghostLap: [], ghostClock: 0,
    stats: { pickups: 0, hits: 0, shieldBlocks: 0, bankBoosts: 0, shortcutUses: 0 },
  };
}

// Stage a kart at a track position (screenshot scenes + probes). Progress and
// lap stay consistent with the placement, then real physics takes over.
export function placeKart(state, kartIndex, s, lateral, speed, lap = 1) {
  const kart = state.karts[kartIndex];
  const p = trackPointAt(state.track, s, lateral);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
  kart.vx = Math.cos(p.angle) * speed; kart.vy = Math.sin(p.angle) * speed;
  kart.speed = speed; kart.sampleIndex = p.index;
  kart.s = ((s % state.track.length) + state.track.length) % state.track.length;
  kart.progress = (lap - 1) * state.track.length + kart.s;
  if (s < 0 && lap === 1) kart.progress = s;
  kart.lap = lap; kart.roadDist = Math.abs(lateral); kart.onShortcut = -1;
  updatePositions(state);
  return kart;
}

function updatePositions(state) {
  const sorted = [...state.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((k, i) => { k.position = i + 1; });
  state.standings = sorted;
}

export function rollItem(state, kart) {
  // Position-weighted comeback table: P1 gets defence, P8 gets rockets.
  const back = (kart.position - 1) / Math.max(1, state.karts.length - 1); // 0 leader .. 1 last
  const weights = [
    0.16 + back * 0.10,   // turbo
    0.30 - back * 0.18,   // shield
    0.24 - back * 0.10,   // oil
    0.04 + back * 0.26,   // rocket
    0.06 + back * 0.20,   // magnet
    0.20 - back * 0.08,   // bank cell
  ];
  let r = state.rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ITEMS.length; i++) { r -= weights[i]; if (r <= 0) return ITEMS[i].id; }
  return 'turbo';
}

function spawnParticles(state, x, y, color, count, speed, life, size) {
  for (let i = 0; i < count; i++) {
    const a = state.rng() * Math.PI * 2, v = speed * (0.3 + state.rng() * 0.7);
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.5 + state.rng()), maxLife: life, color, size: size * (0.6 + state.rng() * 0.8) });
  }
  if (state.particles.length > 600) state.particles.splice(0, state.particles.length - 600);
}

export function hitKart(state, kart, source) {
  if (kart.finished || kart.invulnTime > 0 || kart.spinTime > 0) return 'immune';
  if (kart.shieldTime > 0) {
    kart.shieldTime = 0; kart.invulnTime = 1.2;
    state.stats.shieldBlocks++;
    state.events.push({ type: 'shield-block', kart: kart.index, source });
    spawnParticles(state, kart.x, kart.y, '#4fc3f7', 16, 160, 0.5, 4);
    return 'blocked';
  }
  kart.spinTime = 1.15; kart.invulnTime = 1.8;
  kart.vx *= 0.22; kart.vy *= 0.22; kart.brakeBank *= 0.5;
  state.stats.hits++;
  state.events.push({ type: 'hit', kart: kart.index, source });
  spawnParticles(state, kart.x, kart.y, '#ffffff', 18, 200, 0.6, 4);
  return 'spun';
}

export function useItem(state, kart) {
  if (!kart.item || kart.finished || kart.spinTime > 0) return null;
  const id = kart.item;
  kart.item = null;
  state.events.push({ type: 'use-item', kart: kart.index, item: id });
  if (id === 'turbo') {
    kart.boostTime = Math.max(kart.boostTime, 1.5); kart.boostPower = 1;
  } else if (id === 'shield') {
    kart.shieldTime = 9;
  } else if (id === 'oil') {
    state.oils.push({
      x: kart.x - Math.cos(kart.angle) * 34, y: kart.y - Math.sin(kart.angle) * 34,
      owner: kart.index, age: 0, life: 22,
    });
  } else if (id === 'rocket') {
    const ahead = state.karts.filter((k) => k !== kart && !k.finished && k.progress > kart.progress)
      .sort((a, b) => a.progress - b.progress)[0] || null;
    state.rockets.push({
      x: kart.x + Math.cos(kart.angle) * 30, y: kart.y + Math.sin(kart.angle) * 30,
      angle: kart.angle, speed: 640, owner: kart.index,
      target: ahead ? ahead.index : -1, life: 4.5,
    });
  } else if (id === 'magnet') {
    const ahead = state.karts.filter((k) => k !== kart && !k.finished && k.progress > kart.progress)
      .sort((a, b) => a.progress - b.progress)[0] || null;
    if (ahead) { kart.magnetTime = 2.6; kart.magnetTarget = ahead.index; ahead.slowTime = Math.max(ahead.slowTime, 2.2); }
    else { kart.boostTime = Math.max(kart.boostTime, 1.1); kart.boostPower = 0.8; }
  } else if (id === 'cell') {
    kart.brakeBank = clamp(kart.brakeBank + 60, 0, 100);
    spawnParticles(state, kart.x, kart.y, '#69f0ae', 14, 130, 0.5, 4);
  }
  return id;
}

// ---- driving --------------------------------------------------------------

// AI (and the playtest bot) input: chase a lookahead point on the racing
// line, brake for curvature ahead — which also charges the brake-bank —
// drift the sharp ones, spend items, and take shortcuts sometimes.
export function botInput(state, kart) {
  const track = state.track;
  const look = 90 + kart.speed * 0.42;
  let targetS = kart.s + look;
  let lateral = kart.aiOffset + Math.sin(state.time * 0.35 + kart.aiWobble) * 16;
  let onCut = false;
  for (const sc of track.shortcuts) {
    const toEntry = ((sc.sA - kart.s) % track.length + track.length) % track.length;
    if (kart.takesShortcut && toEntry < 190 && kart.onShortcut < 0) {
      const p = { x: lerp(sc.ax, sc.bx, 0.45), y: lerp(sc.ay, sc.by, 0.45) };
      return steerToward(state, kart, p.x, p.y, false);
    }
    if (kart.onShortcut >= 0 && track.shortcuts[kart.onShortcut] === sc) onCut = true;
  }
  if (onCut) {
    const sc = track.shortcuts[kart.onShortcut];
    return steerToward(state, kart, sc.bx, sc.by, false);
  }
  const p = trackPointAt(track, targetS, lateral);
  // Curvature ahead decides braking: sample the heading change over the next
  // stretch; sharp bend + high speed = brake (and bank charge).
  const a1 = trackPointAt(track, kart.s + 60).angle;
  const a2 = trackPointAt(track, kart.s + 60 + kart.speed * 0.55).angle;
  const bend = Math.abs(angleWrap(a2 - a1));
  const wantBrake = bend > 0.85 && kart.speed > 300;
  const input = steerToward(state, kart, p.x, p.y, wantBrake);
  input.drift = bend > 0.62 && Math.abs(input.steer) > 0.55 && kart.speed > 270;
  if (kart.item && state.phase === 'race') {
    kart.aiItemDelay -= 1 / 60;
    if (kart.aiItemDelay <= 0) { input.useItem = true; kart.aiItemDelay = 1.5 + state.rng() * 2.5; }
  }
  return input;
}

function steerToward(state, kart, tx, ty, brake) {
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = angleWrap(want - kart.angle);
  if (Math.abs(diff) > 1.9) {
    return { steer: Math.sign(diff), throttle: 1, brake: false, drift: false, useItem: false };
  }
  return {
    steer: clamp(diff * 2.1, -1, 1),
    throttle: 1,
    brake: brake && kart.speed > 240,
    drift: false, useItem: false,
  };
}

function stepKart(state, kart, input, dt) {
  const track = state.track;
  kart.wasBraking = kart.braking;
  kart.braking = !!input.brake && state.phase === 'race';
  kart.steerVis = input.steer || 0;

  // --- the brake-bank rule -------------------------------------------------
  // Braking at speed banks charge; releasing the brake fires a boost sized
  // by the bank. Brake earlier/longer for a bigger exit boost, but you give
  // up entry speed to do it — the decision at every corner.
  if (kart.braking && kart.speed > 60 && kart.spinTime <= 0) {
    kart.brakeBank = clamp(kart.brakeBank + BANK_CHARGE_RATE * dt * (0.5 + kart.speed / BASE_MAX_SPEED), 0, 100);
  }
  if (kart.wasBraking && !kart.braking && state.phase === 'race') {
    if (kart.brakeBank >= BANK_MIN_RELEASE && kart.spinTime <= 0) {
      const charge = kart.brakeBank;
      kart.boostTime = Math.max(kart.boostTime, 0.45 + (charge / 100) * 1.55);
      kart.boostPower = 0.55 + (charge / 100) * 0.65;
      kart.bankBoosts++; state.stats.bankBoosts++;
      state.events.push({ type: 'bank-boost', kart: kart.index, charge: Math.round(charge) });
      spawnParticles(state, kart.x, kart.y, '#69f0ae', 12, 150, 0.45, 4);
    }
    kart.brakeBank = 0;
  }

  // --- steering, drift, grip ------------------------------------------------
  const speedFrac = clamp(Math.abs(kart.speed) / BASE_MAX_SPEED, 0, 1.3);
  const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && kart.speed > 200 && kart.spinTime <= 0;
  if (wantDrift) {
    kart.drifting = true;
    kart.driftTime += dt;
    kart.driftTier = kart.driftTime > 1.35 ? 2 : kart.driftTime > 0.65 ? 1 : 0;
    if (kart.driftTier > 0 && state.rng() < 0.85) {
      spawnParticles(state, kart.x - Math.cos(kart.angle) * 16, kart.y - Math.sin(kart.angle) * 16,
        kart.driftTier === 2 ? '#ff9100' : '#40c4ff', 2, 90, 0.35, 3.5);
    }
  } else {
    if (kart.drifting && kart.driftTier > 0 && kart.spinTime <= 0) {
      kart.boostTime = Math.max(kart.boostTime, kart.driftTier === 2 ? 1.05 : 0.6);
      kart.boostPower = Math.max(kart.boostPower, kart.driftTier === 2 ? 0.95 : 0.7);
      state.events.push({ type: 'drift-boost', kart: kart.index, tier: kart.driftTier });
    }
    kart.drifting = false; kart.driftTime = 0; kart.driftTier = 0;
  }
  if (kart.spinTime > 0) {
    kart.angle += dt * 9.5;
  } else {
    const turn = TURN_RATE * (kart.drifting ? 1.45 : 1) * clamp(speedFrac * 1.6, input.throttle ? 0.3 : 0, 1);
    kart.angle += (input.steer || 0) * turn * dt * (kart.speed < -5 ? -1 : 1);
  }

  // --- longitudinal forces --------------------------------------------------
  const hx = Math.cos(kart.angle), hy = Math.sin(kart.angle);
  let forward = kart.vx * hx + kart.vy * hy;
  let lateralV = -kart.vx * hy + kart.vy * hx;
  const grip = kart.drifting ? 2.1 : 7.5;
  lateralV *= Math.exp(-grip * dt);

  let maxSpeed = BASE_MAX_SPEED * kart.skill;
  if (kart.boostTime > 0) maxSpeed = lerp(BASE_MAX_SPEED, BOOST_MAX_SPEED, kart.boostPower) * kart.skill;
  if (kart.offRoad) maxSpeed = Math.min(maxSpeed, 185);
  if (kart.slowTime > 0) maxSpeed *= 0.82;
  // Gentle, capped rubber-banding keeps the pack honest but close.
  if (!kart.isPlayer && state.karts.length > 1) {
    const gap = state.karts[0].progress - kart.progress;
    maxSpeed *= 1 + clamp(gap / 3600, -0.06, 0.085);
  }
  if (state.phase !== 'race' || kart.finished) {
    forward = Math.max(0, forward - 260 * dt);
  } else if (kart.spinTime > 0) {
    forward *= Math.exp(-2.4 * dt);
  } else if (kart.braking) {
    forward -= BRAKE_DECEL * dt;
    if (forward < -120) forward = -120;               // reverse gear
  } else if (input.throttle) {
    forward += ACCEL * (forward < maxSpeed ? 1 : 0.25) * dt;
    if (forward > maxSpeed) forward = Math.max(maxSpeed, forward - 190 * dt);
  } else {
    forward -= 130 * dt;
    if (forward < 0) forward = 0;
  }
  if (kart.boostTime > 0 && kart.spinTime <= 0 && state.phase === 'race') {
    forward = Math.min(forward + 340 * kart.boostPower * dt, maxSpeed * 1.06);
    if (state.rng() < 0.9) {
      spawnParticles(state, kart.x - hx * 20, kart.y - hy * 20,
        kart.boostPower > 0.9 ? '#ff9100' : '#ffd23f', 2, 70, 0.3, 5);
    }
  }
  // Tow magnet: pull toward the kart ahead.
  if (kart.magnetTime > 0 && kart.magnetTarget >= 0) {
    const t = state.karts[kart.magnetTarget];
    const dx = t.x - kart.x, dy = t.y - kart.y, d = Math.hypot(dx, dy) || 1;
    if (d > 46) { kart.vx += (dx / d) * 260 * dt; kart.vy += (dy / d) * 260 * dt; }
  }
  kart.vx = hx * forward - hy * lateralV + (kart.magnetTime > 0 ? kart.vx - (hx * forward - hy * lateralV) : 0);
  kart.vy = hy * forward + hx * lateralV + (kart.magnetTime > 0 ? kart.vy - (hy * forward + hx * lateralV) : 0);
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = forward;

  // --- track position, progress, laps ---------------------------------------
  const near = nearestSample(track, kart.x, kart.y, kart.sampleIndex);
  kart.sampleIndex = near.index;
  let s = track.samples[near.index].s;
  let roadDist = near.dist;
  let onCut = -1;
  track.shortcuts.forEach((sc, i) => {
    const hit = distToSegment(kart.x, kart.y, sc.ax, sc.ay, sc.bx, sc.by);
    const stick = kart.onShortcut === i ? 26 : 0;
    if (hit.dist < sc.width / 2 + stick && (hit.dist < roadDist - 2 || kart.onShortcut === i)) {
      onCut = i; roadDist = hit.dist;
      s = lerp(sc.sA, sc.sB, hit.t);
    }
  });
  if (onCut >= 0 && kart.onShortcut < 0) state.stats.shortcutUses++;
  kart.onShortcut = onCut;
  kart.roadDist = roadDist;
  kart.offRoad = roadDist > state.def.width / 2 + 6 && onCut < 0 ||
    (onCut >= 0 && roadDist > track.shortcuts[onCut].width / 2 + 6);
  const delta = ((s - kart.s) % track.length + track.length * 1.5) % track.length - track.length / 2;
  if (Math.abs(delta) < track.length * 0.25) kart.progress += delta;
  kart.s = s;
  const newLap = clamp(Math.floor(Math.max(0, kart.progress) / track.length) + 1, 1, CONTENT.laps + 1);
  if (newLap > kart.lap && state.phase === 'race') {
    const lapTime = state.time - kart.lapStartTime;
    if (kart.progress > track.length * 0.5) {
      kart.lapTimes.push(lapTime);
      if (!kart.bestLap || lapTime < kart.bestLap) kart.bestLap = lapTime;
    }
    kart.lapStartTime = state.time;
    state.events.push({ type: 'lap', kart: kart.index, lap: Math.min(newLap, CONTENT.laps), lapTime });
    if (kart.isPlayer && newLap === CONTENT.laps) { state.message = 'FINAL LAP!'; state.messageTime = 2.2; }
    if (kart.isPlayer && newLap === 2) { state.message = 'LAP 2'; state.messageTime = 1.6; }
  }
  kart.lap = Math.min(newLap, CONTENT.laps);
  if (!kart.finished && kart.progress >= CONTENT.laps * track.length && state.phase === 'race') {
    kart.finished = true;
    kart.finishTime = state.time;
    state.events.push({ type: 'finish', kart: kart.index, time: state.time });
    if (kart.isPlayer) { state.message = 'FINISH!'; state.messageTime = 3; }
  }

  // --- boost pads -------------------------------------------------------------
  if (state.phase === 'race' && kart.spinTime <= 0) {
    for (const pad of state.pads) {
      if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 44 && kart.boostTime < 0.35) {
        kart.boostTime = 0.95; kart.boostPower = Math.max(kart.boostPower, 0.9);
        state.events.push({ type: 'pad-boost', kart: kart.index });
      }
    }
  }

  if (state.phase === 'race' && input.throttle && !kart.braking && Math.abs(kart.speed) < 34 && kart.spinTime <= 0) {
    kart.stuckTime += dt;
    if (kart.stuckTime > 2.4) {
      const p = trackPointAt(track, kart.s, 0);
      kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
      kart.vx = Math.cos(p.angle) * 120; kart.vy = Math.sin(p.angle) * 120;
      kart.stuckTime = 0; kart.invulnTime = Math.max(kart.invulnTime, 1);
      state.events.push({ type: 'recovered', kart: kart.index });
    }
  } else kart.stuckTime = 0;

  // --- timers -----------------------------------------------------------------
  kart.boostTime = Math.max(0, kart.boostTime - dt);
  if (kart.boostTime === 0) kart.boostPower = 0;
  kart.shieldTime = Math.max(0, kart.shieldTime - dt);
  kart.spinTime = Math.max(0, kart.spinTime - dt);
  kart.invulnTime = Math.max(0, kart.invulnTime - dt);
  kart.magnetTime = Math.max(0, kart.magnetTime - dt);
  kart.slowTime = Math.max(0, kart.slowTime - dt);
}

function stepItems(state, dt) {
  for (const box of state.boxes) {
    if (!box.active) {
      box.respawn -= dt;
      if (box.respawn <= 0) box.active = true;
      continue;
    }
    for (const kart of state.karts) {
      if (kart.finished || kart.item) continue;
      if (Math.hypot(kart.x - box.x, kart.y - box.y) < 40) {
        kart.item = rollItem(state, kart);
        kart.aiItemDelay = 0.8 + state.rng() * 2.2;
        box.active = false; box.respawn = 6;
        state.stats.pickups++;
        state.events.push({ type: 'pickup', kart: kart.index, item: kart.item });
        spawnParticles(state, box.x, box.y, '#ffd23f', 12, 140, 0.45, 4);
        break;
      }
    }
  }
  for (const oil of state.oils) {
    oil.age += dt;
    for (const kart of state.karts) {
      if (kart.index === oil.owner && oil.age < 1.2) continue;
      if (Math.hypot(kart.x - oil.x, kart.y - oil.y) < 30) {
        if (hitKart(state, kart, 'oil') === 'spun') oil.life = 0;
      }
    }
  }
  state.oils = state.oils.filter((o) => o.age < o.life);
  for (const rocket of state.rockets) {
    rocket.life -= dt;
    const target = rocket.target >= 0 ? state.karts[rocket.target] : null;
    if (target && !target.finished) {
      const want = Math.atan2(target.y - rocket.y, target.x - rocket.x);
      rocket.angle += clamp(angleWrap(want - rocket.angle), -3.4 * dt, 3.4 * dt);
    }
    rocket.x += Math.cos(rocket.angle) * rocket.speed * dt;
    rocket.y += Math.sin(rocket.angle) * rocket.speed * dt;
    spawnParticles(state, rocket.x, rocket.y, '#ffab91', 1, 30, 0.3, 4);
    for (const kart of state.karts) {
      if (kart.index === rocket.owner) continue;
      if (Math.hypot(kart.x - rocket.x, kart.y - rocket.y) < 30) {
        hitKart(state, kart, 'rocket');
        rocket.life = 0;
        spawnParticles(state, rocket.x, rocket.y, '#ff7043', 22, 240, 0.55, 5);
        break;
      }
    }
  }
  state.rockets = state.rockets.filter((r) => r.life > 0);
}

function stepCollisions(state) {
  for (let i = 0; i < state.karts.length; i++) {
    for (let j = i + 1; j < state.karts.length; j++) {
      const a = state.karts[i], b = state.karts[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 38) {
        const push = (38 - d) / 2, nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          a.vx += nx * rel * 0.55; a.vy += ny * rel * 0.55;
          b.vx -= nx * rel * 0.55; b.vy -= ny * rel * 0.55;
        }
      }
    }
  }
}

// One fixed simulation step. playerInput: {steer, throttle, brake, drift, useItem}
export function stepRace(state, playerInput, dt = 1 / 60) {
  state.events = [];
  if (state.messageTime > 0) state.messageTime -= dt;
  if (state.phase === 'countdown') {
    const before = Math.ceil(state.countdown);
    state.countdown -= dt;
    if (Math.ceil(state.countdown) !== before && state.countdown > 0) {
      state.events.push({ type: 'countdown', n: Math.ceil(state.countdown) });
    }
    if (state.countdown <= 0) {
      state.phase = 'race';
      state.message = 'GO!'; state.messageTime = 1.2;
      state.events.push({ type: 'go' });
      for (const k of state.karts) k.lapStartTime = 0;
    }
  } else if (state.phase === 'race') {
    state.time += dt;
  }
  for (const kart of state.karts) {
    const input = kart.isPlayer ? playerInput : botInput(state, kart);
    if (input.useItem && state.phase === 'race') useItem(state, kart);
    stepKart(state, kart, input, dt);
  }
  stepCollisions(state);
  if (state.phase === 'race') stepItems(state, dt);
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
  updatePositions(state);

  // Time Trial ghost: record the current lap, keep the fastest as the ghost.
  if (state.mode === 'time-trial' && state.phase === 'race') {
    const player = state.karts[0];
    state.ghostClock += dt;
    if (state.ghostClock >= 0.1) {
      state.ghostClock = 0;
      state.ghostLap.push({ t: state.time - player.lapStartTime, x: player.x, y: player.y, angle: player.angle });
    }
    for (const ev of state.events) {
      if (ev.type === 'lap' || ev.type === 'finish') {
        const lapTime = ev.lapTime || player.lapTimes[player.lapTimes.length - 1] || 0;
        if (lapTime > 1 && state.ghostLap.length > 10 &&
            (!state.ghostBest || lapTime < state.ghostBest.time)) {
          state.ghostBest = { time: lapTime, frames: state.ghostLap };
        }
        state.ghostLap = [];
      }
    }
  }
  if (state.phase === 'race' && state.karts[0].finished) state.phase = 'finished';
  return state;
}

export function formatTime(seconds) {
  if (seconds == null || !isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60), s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
