// Brake-Bank GP — browser shell: keyboard/mouse input, fixed-step loop,
// menu/results flow, and the ?shot= screenshot scenes. Simulation is
// engine.js, drawing is render.js, bleeps are audio.js.

import { MODES, createRace, stepRace } from './engine.js';
import { VIEW_H, VIEW_W, drawGame, menuLayout, resultsLayout } from './render.js';
import { buildShotScene } from './shots.js';
import { KartAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const audio = new KartAudio();
const ui = { screen: 'menu', selectedTrack: 0, selectedMode: 0, paused: false, muted: false };
let state = createRace({ trackIndex: 0, mode: 'grand-prix', seed: 5 });
let raceSeed = 1000;

const keys = new Set();
let itemQueued = false;

function playerInput() {
  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  const input = {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    throttle: keys.has('arrowup') || keys.has('w') ? 1 : 0,
    brake: keys.has('arrowdown') || keys.has('s'),
    drift: keys.has(' ') || keys.has('shift'),
    useItem: itemQueued,
  };
  itemQueued = false;
  return input;
}

function startRace() {
  raceSeed = (raceSeed * 1103515245 + 12345) % 2147483648;
  state = createRace({
    trackIndex: ui.selectedTrack,
    mode: MODES[ui.selectedMode].id,
    seed: raceSeed,
  });
  ui.screen = 'race';
  ui.paused = false;
  audio.ensure();
}

function toMenu() {
  state = createRace({ trackIndex: ui.selectedTrack, mode: MODES[ui.selectedMode].id, seed: 5 });
  ui.screen = 'menu';
  ui.paused = false;
}

function pickTrack(i) {
  ui.selectedTrack = i;
  if (ui.screen === 'menu') {
    state = createRace({ trackIndex: i, mode: MODES[ui.selectedMode].id, seed: 5 });
  }
}

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) ev.preventDefault();
  audio.ensure();
  if (key === 'm') { ui.muted = !ui.muted; audio.muted = ui.muted; return; }
  if (ui.screen === 'menu') {
    if (key === '1' || key === '2' || key === '3') pickTrack(Number(key) - 1);
    else if (key === 'arrowleft' || key === 'a') pickTrack((ui.selectedTrack + 2) % 3);
    else if (key === 'arrowright' || key === 'd') pickTrack((ui.selectedTrack + 1) % 3);
    else if (key === 'tab') { ev.preventDefault(); ui.selectedMode = (ui.selectedMode + 1) % 2; }
    else if (key === 'enter') startRace();
    return;
  }
  if (key === 'p') { ui.paused = !ui.paused; return; }
  if (key === 'escape') { toMenu(); return; }
  if (key === 'r' && (ui.screen === 'results' || ui.paused)) { startRace(); return; }
  if ((key === 'e' || key === 'control') && !keys.has(key)) itemQueued = true;
  keys.add(key);
});
window.addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

function canvasPoint(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * VIEW_W / rect.width,
    y: (ev.clientY - rect.top) * VIEW_H / rect.height,
  };
}
const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('click', (ev) => {
  audio.ensure();
  const p = canvasPoint(ev);
  if (ui.screen === 'menu') {
    const layout = menuLayout();
    layout.trackCards.forEach((card, i) => { if (inside(p, card)) pickTrack(i); });
    layout.modeButtons.forEach((btn, i) => { if (inside(p, btn)) ui.selectedMode = i; });
    if (inside(p, layout.start)) startRace();
  } else if (ui.screen === 'results') {
    const layout = resultsLayout();
    if (inside(p, layout.again)) startRace();
    else if (inside(p, layout.menu)) toMenu();
  }
});

if (shotName) {
  // Screenshot mode: build the staged scene, draw exactly one frame.
  const scene = buildShotScene(shotName);
  if (scene) {
    state = scene.state;
    Object.assign(ui, scene.ui);
  }
  drawGame(ctx, state, ui);
  document.title = `shot-ready:${shotName}`;
} else {
  let last = performance.now();
  let accumulator = 0;
  const STEP = 1 / 60;
  function frame(now) {
    requestAnimationFrame(frame);
    let elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (ui.screen !== 'menu' && !ui.paused) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        stepRace(state, playerInput(), STEP);
        for (const ev of state.events) {
          if (ev.kart === undefined || ev.kart === 0 || ev.type === 'go' || ev.type === 'countdown') {
            audio.play(ev.type);
          }
        }
        accumulator -= STEP;
      }
      if (state.phase === 'finished' && ui.screen === 'race') ui.screen = 'results';
    } else if (ui.screen === 'menu') {
      state.time += elapsed; // item boxes bob behind the menu
    }
    drawGame(ctx, state, ui);
  }
  requestAnimationFrame(frame);
}
