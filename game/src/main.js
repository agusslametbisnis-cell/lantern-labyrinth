// Lantern Labyrinth: collect three keys, dodge the hunting sentinels,
// and escape through the gate before your lantern burns down.
// Five themed levels, a fog-of-war map that fills as you explore,
// a timed and counted run, and a star rating at the gate.

import { generateMaze, canMove, neighbours, shortestPath, placeObjectives, compassWord } from './maze.js';
import { themeForLevel, levelSpec } from './themes.js';
import { drawMaze, drawMinimap } from './render.js';
import { attachInput } from './input.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const els = {
  title: document.getElementById('screen-title'),
  win: document.getElementById('screen-win'),
  hudLevel: document.getElementById('hud-level'),
  hudKeys: document.getElementById('hud-keys'),
  hudSteps: document.getElementById('hud-steps'),
  hudTime: document.getElementById('hud-time'),
  objective: document.getElementById('objective'),
  banner: document.getElementById('level-banner'),
  winStats: document.getElementById('win-stats'),
  winStars: document.getElementById('win-stars'),
};

const params = new URLSearchParams(location.search);
const baseSeed = Number(params.get('seed') || 7);
const shotState = params.get('shot') || '';

let game = null;
let audioCtx = null;

function beep(freq, ms, type) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + ms / 1000);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + ms / 1000);
  } catch (err) {
    // Sound is decoration; never let it break the game.
  }
}

function newGame(levelIndex) {
  const spec = levelSpec(levelIndex);
  const maze = generateMaze(spec.cols, spec.rows, baseSeed * 1000 + levelIndex * 77);
  const { gate, keys, par } = placeObjectives(maze, maze.rng);
  const sentinels = [];
  for (let i = 0; i < spec.sentinels; i++) {
    sentinels.push({
      x: Math.floor(spec.cols * (0.55 + 0.13 * i)),
      y: Math.floor(spec.rows * (0.3 + 0.18 * i)),
      cooldown: 0,
    });
  }
  return {
    levelIndex,
    spec,
    theme: themeForLevel(levelIndex),
    maze,
    gate,
    keys,
    par,
    sentinels,
    keeper: { x: 0, y: 0 },
    keysHeld: 0,
    steps: 0,
    catches: 0,
    startedAt: performance.now(),
    elapsedMs: 0,
    tick: 0,
    trail: [],
    explored: new Set(['0,0']),
    objective: null,
    state: 'title',
    message: '',
  };
}

function refreshObjective() {
  const remaining = game.keys.filter((k) => !k.taken);
  if (remaining.length === 0) {
    game.objective = game.gate;
    return;
  }
  let best = remaining[0];
  let bestLen = Infinity;
  for (const key of remaining) {
    const len = shortestPath(game.maze, game.keeper.x, game.keeper.y, key.x, key.y).length;
    if (len < bestLen) {
      bestLen = len;
      best = key;
    }
  }
  game.objective = best;
}

function markExplored() {
  const radius = 2;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const x = game.keeper.x + dx;
      const y = game.keeper.y + dy;
      if (x >= 0 && y >= 0 && x < game.maze.cols && y < game.maze.rows) {
        game.explored.add(x + ',' + y);
      }
    }
  }
}

function startLevel(levelIndex) {
  game = newGame(levelIndex);
  game.state = 'playing';
  game.startedAt = performance.now();
  refreshObjective();
  markExplored();
  els.title.classList.add('hidden');
  els.win.classList.add('hidden');
  showBanner();
  updateHud();
}

function showBanner() {
  const spec = game.spec;
  els.banner.textContent =
    game.theme.icon + ' Level ' + (game.levelIndex + 1) + ' · ' + game.theme.name +
    ' · ' + spec.cols + '×' + spec.rows + ' maze · ' + spec.sentinels +
    (spec.sentinels === 1 ? ' sentinel' : ' sentinels') +
    (spec.hunting ? ' · they hunt you' : ' · it only watches');
  els.banner.classList.remove('hidden');
  setTimeout(() => els.banner.classList.add('hidden'), 2600);
}

function moveKeeper(dx, dy) {
  if (!game || game.state !== 'playing') return;
  const { keeper, maze } = game;
  if (!canMove(maze, keeper.x, keeper.y, dx, dy)) {
    beep(140, 70, 'square');
    return;
  }
  keeper.x += dx;
  keeper.y += dy;
  game.steps += 1;
  game.trail.push({ x: keeper.x, y: keeper.y });
  if (game.trail.length > 220) game.trail.shift();
  markExplored();
  beep(320 + (game.steps % 5) * 30, 45);

  for (const key of game.keys) {
    if (!key.taken && key.x === keeper.x && key.y === keeper.y) {
      key.taken = true;
      game.keysHeld += 1;
      beep(880, 160, 'triangle');
      game.message = 'Key ' + game.keysHeld + ' of ' + game.keys.length + ' collected!';
    }
  }
  refreshObjective();
  moveSentinels();
  checkCatch();
  if (keeper.x === game.gate.x && keeper.y === game.gate.y) {
    if (game.keysHeld >= game.keys.length) {
      winLevel();
    } else {
      game.message = 'The gate is locked — ' + (game.keys.length - game.keysHeld) + ' key(s) still missing.';
      beep(180, 180, 'sawtooth');
    }
  }
  updateHud();
}

// Hunting sentinels pathfind toward the keeper every other keeper
// step; watchers drift along open corridors instead.
function moveSentinels() {
  for (const sentinel of game.sentinels) {
    sentinel.cooldown += 1;
    if (sentinel.cooldown < 2) continue;
    sentinel.cooldown = 0;
    if (game.spec.hunting) {
      const path = shortestPath(game.maze, sentinel.x, sentinel.y, game.keeper.x, game.keeper.y);
      if (path.length > 1) {
        sentinel.x = path[0].x;
        sentinel.y = path[0].y;
      }
    } else {
      const options = neighbours(game.maze, sentinel.x, sentinel.y);
      if (options.length > 0) {
        const pick = options[(game.tick + sentinel.x) % options.length];
        sentinel.x = pick.x;
        sentinel.y = pick.y;
      }
    }
  }
}

function checkCatch() {
  for (const sentinel of game.sentinels) {
    if (sentinel.x === game.keeper.x && sentinel.y === game.keeper.y) {
      game.catches += 1;
      game.steps += 10;
      game.keeper = { x: 0, y: 0 };
      game.message = 'Caught by a sentinel! Back to the entrance, +10 steps.';
      beep(110, 320, 'sawtooth');
      refreshObjective();
      return;
    }
  }
}

function starRating() {
  if (game.steps <= game.par && game.catches === 0) return 3;
  if (game.steps <= game.par * 1.6) return 2;
  return 1;
}

function winLevel() {
  game.state = 'won';
  game.elapsedMs = performance.now() - game.startedAt;
  beep(660, 200, 'triangle');
  setTimeout(() => beep(990, 280, 'triangle'), 160);
  const stars = starRating();
  els.winStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  els.winStats.textContent =
    'Level ' + (game.levelIndex + 1) + ' cleared in ' + formatTime(game.elapsedMs) +
    ' · ' + game.steps + ' steps (par ' + game.par + ')' +
    ' · caught ' + game.catches + (game.catches === 1 ? ' time' : ' times');
  els.win.classList.remove('hidden');
}

function formatTime(ms) {
  const total = Math.floor(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return minutes + ':' + String(seconds).padStart(2, '0');
}

function updateHud() {
  if (!game) return;
  els.hudLevel.textContent = game.theme.icon + ' Lv ' + (game.levelIndex + 1) + ' ' + game.theme.name;
  els.hudKeys.textContent =
    '🔑'.repeat(game.keysHeld) + '⬜'.repeat(game.keys.length - game.keysHeld) +
    ' ' + game.keysHeld + '/' + game.keys.length;
  els.hudSteps.textContent = '👣 ' + game.steps + ' / par ' + game.par;
  const target = game.objective || game.gate;
  const pathLen = shortestPath(game.maze, game.keeper.x, game.keeper.y, target.x, target.y).length;
  const direction = compassWord(target.x - game.keeper.x, target.y - game.keeper.y);
  const gateWord = game.keysHeld >= game.keys.length ? '🚪 GATE OPEN' : '🔒 EXIT LOCKED';
  const targetWord = game.keysHeld >= game.keys.length ? 'gate' : 'nearest key';
  els.objective.textContent =
    '🧭 ' + direction + ' · ' + pathLen + ' steps to ' + targetWord + ' · ' + gateWord +
    (game.message ? ' · ' + game.message : '');
}

function viewGeometry() {
  const width = canvas.width;
  const height = canvas.height;
  const cell = Math.min((width - 24) / game.maze.cols, (height - 24) / game.maze.rows);
  return {
    width,
    height,
    cell,
    ox: (width - cell * game.maze.cols) / 2,
    oy: (height - cell * game.maze.rows) / 2,
  };
}

function frame() {
  if (game) {
    game.tick += 1;
    if (game.state === 'playing') {
      els.hudTime.textContent = '⏱ ' + formatTime(performance.now() - game.startedAt);
    }
    drawMaze(ctx, viewGeometry(), game);
    const mapW = 176;
    const mapH = Math.round(mapW * game.maze.rows / game.maze.cols);
    drawMinimap(ctx, { x: canvas.width - mapW - 18, y: 18, w: mapW, h: mapH }, game);
  }
  requestAnimationFrame(frame);
}

// Deterministic screenshot states: ?shot=start|play|end&seed=7
function applyShotState() {
  if (shotState === 'start') {
    game = newGame(0);
    game.state = 'title';
    refreshObjective();
    markExplored();
    updateHud();
    return;
  }
  if (shotState === 'play') {
    startLevel(1);
    // Walk the keeper along the true path to the first key so the
    // screenshot shows trail, explored map and a key already held.
    const key = game.keys[0];
    const path = shortestPath(game.maze, 0, 0, key.x, key.y);
    for (const step of path.slice(0, Math.max(6, path.length - 2))) {
      game.keeper = { x: step.x, y: step.y };
      game.steps += 1;
      game.trail.push({ x: step.x, y: step.y });
      markExplored();
    }
    key.taken = true;
    game.keysHeld = 1;
    refreshObjective();
    updateHud();
    return;
  }
  if (shotState === 'end') {
    startLevel(0);
    for (const key of game.keys) key.taken = true;
    game.keysHeld = game.keys.length;
    game.keeper = { x: game.gate.x, y: game.gate.y };
    game.steps = game.par - 6;
    refreshObjective();
    markExplored();
    winLevel();
    updateHud();
    return;
  }
  game = newGame(0);
  game.state = 'title';
  refreshObjective();
  markExplored();
  updateHud();
}

attachInput({
  canvas,
  onMove: moveKeeper,
  onConfirm: () => {
    if (!game) return;
    if (game.state === 'title') startLevel(0);
    else if (game.state === 'won') startLevel(game.levelIndex + 1);
  },
  onRestart: () => {
    if (game) startLevel(game.levelIndex);
  },
});

document.getElementById('btn-start').addEventListener('click', () => startLevel(0));
document.getElementById('btn-next').addEventListener('click', () => {
  if (game) startLevel(game.levelIndex + 1);
});

applyShotState();
requestAnimationFrame(frame);
