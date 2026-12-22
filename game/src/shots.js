// Brake-Bank GP — deterministic screenshot scenes (?shot=cover|grid|action|finish).
// Each scene stages karts on the real track, then steps the real engine with
// scripted inputs (braking to bank charge, drifting, firing a rocket), so
// every pixel is the game's own simulation, never a pasted picture.

import { botInput, createRace, placeKart, stepRace, useItem } from './engine.js';

const DT = 1 / 60;

function step(state, seconds, playerInput) {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) {
    const input = typeof playerInput === 'function' ? playerInput(state, i) : playerInput;
    stepRace(state, input, DT);
  }
}

const DRIVE = { steer: 0, throttle: 1, brake: false, drift: false, useItem: false };
const BRAKE = { steer: 0, throttle: 0, brake: true, drift: false, useItem: false };

// Cover: lap 2, pack bunched at the finish line, player P3 braking into the
// corner with a fat Brake-Bank, item boxes waiting just past the line.
function coverScene() {
  const state = createRace({ trackIndex: 0, mode: 'grand-prix', seed: 11 });
  state.phase = 'race';
  state.time = 31.4;
  const L = state.track.length;
  // s offsets relative to the finish line (negative = still approaching)
  const spots = [
    { s: -218, lat: -34, speed: 428 },  // player, will brake-bank
    { s: -96, lat: 30, speed: 392 },    // P1 about to cross
    { s: -158, lat: -52, speed: 398 },  // P2
    { s: -332, lat: 44, speed: 388 },
    { s: -356, lat: -20, speed: 382 },
    { s: -412, lat: 52, speed: 376 },
    { s: -468, lat: -46, speed: 370 },
    { s: -526, lat: 18, speed: 364 },
  ];
  spots.forEach((spot, i) => placeKart(state, i, L + spot.s, spot.lat, spot.speed, 2));
  state.karts[0].item = 'rocket';
  state.karts[1].item = 'shield';
  state.karts[2].shieldTime = 6;
  // Player holds the brake: charge banks up while the pack closes in.
  step(state, 0.55, BRAKE);
  return { state, ui: { screen: 'race', selectedTrack: 0, selectedMode: 0, paused: false, muted: false } };
}

// Grid + menu: title, the brake-bank rule, 3 track cards, 8 karts on the grid.
function gridScene() {
  const state = createRace({ trackIndex: 0, mode: 'grand-prix', seed: 5 });
  state.phase = 'countdown';
  state.countdown = 3;
  return { state, ui: { screen: 'menu', selectedTrack: 0, selectedMode: 0, paused: false, muted: false } };
}

// Action: canyon drift with sparks, a seeker rocket in flight, oil behind,
// shield bubble up, boost flame lit.
function actionScene() {
  const state = createRace({ trackIndex: 1, mode: 'grand-prix', seed: 23 });
  state.phase = 'race';
  state.time = 18.2;
  const L = state.track.length;
  const base = L * 0.328;
  const spots = [
    { s: base, lat: -26, speed: 415 },
    { s: base + 530, lat: 22, speed: 432 },
    { s: base + 690, lat: -30, speed: 428 },
    { s: base - 118, lat: 38, speed: 402 },
    { s: base - 226, lat: -44, speed: 394 },
    { s: base - 336, lat: 16, speed: 386 },
    { s: base - 448, lat: -18, speed: 378 },
    { s: base - 500, lat: 42, speed: 372 },
  ];
  spots.forEach((spot, i) => placeKart(state, i, spot.s, spot.lat, spot.speed, 1));
  state.karts[0].item = 'rocket';
  state.karts[5].item = 'oil';
  state.karts[1].shieldTime = 7;
  state.karts[2].shieldTime = 7;
  // Player drifts the bend (sparks + tier), rival drops oil, then rocket away.
  const driftInput = (st) => {
    const bot = botInput(st, st.karts[0]);
    return { ...bot, steer: Math.max(-1, Math.min(1, bot.steer * 1.55 + 0.45)), drift: true, throttle: 1, brake: false };
  };
  step(state, 1.1, driftInput);
  useItem(state, state.karts[0]); // seeker rocket at the kart ahead
  state.karts[0].item = 'turbo';
  state.karts[4].item = 'turbo';
  useItem(state, state.karts[4]); // rival lights a turbo boost
  state.karts[5].item = 'oil';
  useItem(state, state.karts[5]); // oil slick dropped behind the pack
  step(state, 0.2, driftInput);
  const p = state.karts[0];
  return {
    state,
    ui: {
      screen: 'race', selectedTrack: 1, selectedMode: 0, paused: false, muted: false,
      camera: { x: p.x + 130, y: p.y + 105, zoom: 0.87, screenX: 640, screenY: 360 },
    },
  };
}

// Finish: player crosses first on the final lap, podium + classification up.
function finishScene() {
  const state = createRace({ trackIndex: 2, mode: 'grand-prix', seed: 31 });
  state.phase = 'race';
  state.time = 96.8;
  const L = state.track.length;
  const spots = [
    { s: L - 150, lat: -18, speed: 438 },
    { s: L - 330, lat: 30, speed: 404 },
    { s: L - 470, lat: -40, speed: 396 },
    { s: L - 610, lat: 24, speed: 388 },
    { s: L - 760, lat: -28, speed: 380 },
    { s: L - 920, lat: 44, speed: 372 },
    { s: L - 1080, lat: -14, speed: 366 },
    { s: L - 1240, lat: 34, speed: 358 },
  ];
  spots.forEach((spot, i) => {
    placeKart(state, i, spot.s, spot.lat, spot.speed, 3);
    state.karts[i].lapTimes = [33.1, 32.4];
    state.karts[i].bestLap = 32.4;
  });
  state.karts[0].boostTime = 0.8;
  state.karts[0].boostPower = 1;
  // Drive the last metres and cross the line for real.
  step(state, 0.85, (st) => botInput(st, st.karts[0]));
  if (!state.karts[0].finished) step(state, 0.6, DRIVE);
  state.message = ''; state.messageTime = 0;
  // Confetti burst over the winner.
  const p = state.karts[0];
  for (let i = 0; i < 90; i++) {
    const a = state.rng() * Math.PI * 2, v = 60 + state.rng() * 240;
    state.particles.push({
      x: p.x, y: p.y - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
      life: 0.9 + state.rng(), maxLife: 1.6,
      color: ['#ffd23f', '#69f0ae', '#40c4ff', '#ff4081', '#ffffff'][i % 5],
      size: 4 + state.rng() * 4,
    });
  }
  return { state, ui: { screen: 'results', selectedTrack: 2, selectedMode: 0, paused: false, muted: false } };
}

export function buildShotScene(name) {
  switch (name) {
    case 'cover': return coverScene();
    case 'grid': return gridScene();
    case 'action': return actionScene();
    case 'finish': return finishScene();
    default: return null;
  }
}
