// Maze generation and pathfinding for Lantern Labyrinth.
// A seeded generator keeps every run reproducible: the same seed always
// builds the same maze, which the screenshot states rely on.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 100000) / 100000;
  };
}

const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

// Recursive-backtracker maze on a cell grid. Walls live between cells,
// stored as two boolean grids so rendering and movement stay simple.
export function generateMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const visited = new Set();
  const verticalWalls = []; // verticalWalls[y][x]: wall left of cell (x,y)
  const horizontalWalls = []; // horizontalWalls[y][x]: wall above cell (x,y)
  for (let y = 0; y < rows; y++) {
    verticalWalls.push(new Array(cols + 1).fill(true));
    horizontalWalls.push(new Array(cols).fill(true));
  }
  horizontalWalls.push(new Array(cols).fill(true));

  const stack = [{ x: 0, y: 0 }];
  visited.add('0,0');
  while (stack.length > 0) {
    const cell = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ x: cell.x + d.x, y: cell.y + d.y, d }))
      .filter((n) => n.x >= 0 && n.y >= 0 && n.x < cols && n.y < rows)
      .filter((n) => !visited.has(n.x + ',' + n.y));
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[Math.floor(rng() * options.length)];
    if (pick.d.x === 1) verticalWalls[cell.y][cell.x + 1] = false;
    if (pick.d.x === -1) verticalWalls[cell.y][cell.x] = false;
    if (pick.d.y === 1) horizontalWalls[cell.y + 1][cell.x] = false;
    if (pick.d.y === -1) horizontalWalls[cell.y][cell.x] = false;
    visited.add(pick.x + ',' + pick.y);
    stack.push({ x: pick.x, y: pick.y });
  }

  // Knock out a few extra walls so the maze has loops: a wrong turn
  // costs time, but rarely forces a full backtrack.
  const loops = Math.floor((cols * rows) / 14);
  for (let i = 0; i < loops; i++) {
    const x = 1 + Math.floor(rng() * (cols - 1));
    const y = Math.floor(rng() * rows);
    verticalWalls[y][x] = false;
    const hx = Math.floor(rng() * cols);
    const hy = 1 + Math.floor(rng() * (rows - 1));
    horizontalWalls[hy][hx] = false;
  }

  return { cols, rows, verticalWalls, horizontalWalls, rng };
}

export function canMove(maze, x, y, dx, dy) {
  if (dx === 1) return !maze.verticalWalls[y][x + 1];
  if (dx === -1) return !maze.verticalWalls[y][x];
  if (dy === 1) return !maze.horizontalWalls[y + 1][x];
  if (dy === -1) return !maze.horizontalWalls[y][x];
  return false;
}

export function neighbours(maze, x, y) {
  return DIRS
    .filter((d) => canMove(maze, x, y, d.x, d.y))
    .map((d) => ({ x: x + d.x, y: y + d.y }));
}

// Breadth-first distances from one cell to everywhere reachable.
export function distanceField(maze, fromX, fromY) {
  const dist = new Map();
  const queue = [{ x: fromX, y: fromY }];
  dist.set(fromX + ',' + fromY, 0);
  while (queue.length > 0) {
    const cell = queue.shift();
    const d = dist.get(cell.x + ',' + cell.y);
    for (const next of neighbours(maze, cell.x, cell.y)) {
      const key = next.x + ',' + next.y;
      if (!dist.has(key)) {
        dist.set(key, d + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}

// Shortest path as a list of cells, start excluded, goal included.
export function shortestPath(maze, fromX, fromY, toX, toY) {
  const prev = new Map();
  const queue = [{ x: fromX, y: fromY }];
  prev.set(fromX + ',' + fromY, null);
  while (queue.length > 0) {
    const cell = queue.shift();
    if (cell.x === toX && cell.y === toY) break;
    for (const next of neighbours(maze, cell.x, cell.y)) {
      const key = next.x + ',' + next.y;
      if (!prev.has(key)) {
        prev.set(key, cell);
        queue.push(next);
      }
    }
  }
  const path = [];
  let cursor = { x: toX, y: toY };
  while (cursor && !(cursor.x === fromX && cursor.y === fromY)) {
    path.unshift(cursor);
    cursor = prev.get(cursor.x + ',' + cursor.y);
  }
  return path;
}

// Place the gate in the far corner, then scatter three keys on cells
// that are far from the start and far from each other, so collecting
// them means genuinely exploring the maze.
export function placeObjectives(maze, rng) {
  const gate = { x: maze.cols - 1, y: maze.rows - 1 };
  const fromStart = distanceField(maze, 0, 0);
  const candidates = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const d = fromStart.get(x + ',' + y) || 0;
      if (d > (maze.cols + maze.rows) / 3 && !(x === gate.x && y === gate.y)) {
        candidates.push({ x, y, d });
      }
    }
  }
  candidates.sort((a, b) => b.d - a.d);
  const keys = [];
  // One key at a middling distance so the first reward comes soon,
  // then two deep keys that force real exploration.
  const midPool = candidates.filter(
    (c) => c.d >= (maze.cols + maze.rows) / 3 && c.d <= (maze.cols + maze.rows) / 1.6,
  );
  if (midPool.length > 0) {
    const first = midPool[Math.floor(rng() * midPool.length)];
    keys.push({ x: first.x, y: first.y, taken: false });
  }
  for (const cand of candidates) {
    if (keys.length >= 3) break;
    const farEnough = keys.every(
      (k) => Math.abs(k.x - cand.x) + Math.abs(k.y - cand.y) >= 6,
    );
    if (farEnough && rng() > 0.25) keys.push({ x: cand.x, y: cand.y, taken: false });
  }
  while (keys.length < 3 && candidates.length > 0) {
    const cand = candidates.shift();
    if (!keys.some((k) => k.x === cand.x && k.y === cand.y)) {
      keys.push({ x: cand.x, y: cand.y, taken: false });
    }
  }
  const par = (fromStart.get(gate.x + ',' + gate.y) || 40) + keys.length * 14;
  return { gate, keys, par };
}

export function compassWord(dx, dy) {
  if (dx === 0 && dy === 0) return 'HERE';
  const ns = dy < 0 ? 'N' : dy > 0 ? 'S' : '';
  const ew = dx < 0 ? 'W' : dx > 0 ? 'E' : '';
  return ns + ew;
}
