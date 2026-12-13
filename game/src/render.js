// Canvas rendering for Lantern Labyrinth: the maze, the lantern glow,
// the actors, and the fog-of-war minimap that fills in as you explore.

export function drawMaze(ctx, view, game) {
  const { maze, theme } = game;
  const cell = view.cell;
  ctx.fillStyle = theme.sky;
  ctx.fillRect(0, 0, view.width, view.height);

  // Pale checkerboard floor so corridors read at a glance.
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? theme.floor : theme.floorAlt;
      ctx.fillRect(view.ox + x * cell, view.oy + y * cell, cell, cell);
    }
  }

  drawTrail(ctx, view, game);
  drawGate(ctx, view, game);
  drawKeys(ctx, view, game);
  drawWalls(ctx, view, game);
  drawSentinels(ctx, view, game);
  drawKeeper(ctx, view, game);
  drawLanternGlow(ctx, view, game);
  drawObjectiveArrow(ctx, view, game);
}

function cellCentre(view, x, y) {
  return {
    px: view.ox + (x + 0.5) * view.cell,
    py: view.oy + (y + 0.5) * view.cell,
  };
}

// Breadcrumb trail: where the keeper has already walked.
function drawTrail(ctx, view, game) {
  ctx.fillStyle = 'rgba(255,183,3,0.55)';
  for (const step of game.trail) {
    const { px, py } = cellCentre(view, step.x, step.y);
    ctx.beginPath();
    ctx.arc(px, py, view.cell * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGate(ctx, view, game) {
  const { px, py } = cellCentre(view, game.gate.x, game.gate.y);
  const open = game.keysHeld >= game.keys.length;
  const r = view.cell * 0.46;
  ctx.fillStyle = open ? '#2fbf71' : '#3a3a4a';
  roundRect(ctx, px - r, py - r, r * 2, r * 2, 6);
  ctx.fill();
  ctx.strokeStyle = open ? '#0f5c30' : '#11111a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold ' + Math.round(view.cell * 0.52) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(open ? '🚪' : '🔒', px, py - 2);
  ctx.font = 'bold ' + Math.max(10, Math.round(view.cell * 0.3)) + 'px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 3;
  const labelY = game.gate.y >= game.maze.rows - 1 ? py - r - 10 : py + r + 10;
  const labelX = game.gate.x >= game.maze.cols - 1 ? px - view.cell * 0.55 : px;
  ctx.strokeText(open ? 'EXIT OPEN' : 'EXIT LOCKED', labelX, labelY);
  ctx.fillText(open ? 'EXIT OPEN' : 'EXIT LOCKED', labelX, labelY);
}

function drawKeys(ctx, view, game) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const key of game.keys) {
    if (key.taken) continue;
    const { px, py } = cellCentre(view, key.x, key.y);
    const bob = Math.sin(game.tick / 9 + key.x) * view.cell * 0.06;
    ctx.fillStyle = 'rgba(58,58,74,0.85)';
    ctx.beginPath();
    ctx.arc(px, py + bob, view.cell * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = Math.round(view.cell * 0.5) + 'px sans-serif';
    ctx.fillText('🔑', px, py + bob);
  }
}

function drawWalls(ctx, view, game) {
  const { maze, theme } = game;
  const cell = view.cell;
  const thick = Math.max(4, cell * 0.16);
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? theme.wallEdge : theme.wall;
    ctx.lineWidth = pass === 0 ? thick + 3 : thick;
    ctx.beginPath();
    for (let y = 0; y < maze.rows; y++) {
      for (let x = 0; x <= maze.cols; x++) {
        if (!maze.verticalWalls[y][x]) continue;
        const px = view.ox + x * cell;
        ctx.moveTo(px, view.oy + y * cell);
        ctx.lineTo(px, view.oy + (y + 1) * cell);
      }
    }
    for (let y = 0; y <= maze.rows; y++) {
      for (let x = 0; x < maze.cols; x++) {
        if (!maze.horizontalWalls[y][x]) continue;
        const py = view.oy + y * cell;
        ctx.moveTo(view.ox + x * cell, py);
        ctx.lineTo(view.ox + (x + 1) * cell, py);
      }
    }
    ctx.stroke();
  }
}

function drawSentinels(ctx, view, game) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const sentinel of game.sentinels) {
    const { px, py } = cellCentre(view, sentinel.x, sentinel.y);
    const pulse = 1 + Math.sin(game.tick / 6 + sentinel.x * 2) * 0.08;
    ctx.fillStyle = '#c92a2a';
    ctx.beginPath();
    ctx.arc(px, py, view.cell * 0.36 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5f0f0f';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Hand-drawn eye so the sentinel reads even where emoji fonts differ.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(px, py, view.cell * 0.22, view.cell * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(px, py, view.cell * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKeeper(ctx, view, game) {
  const { px, py } = cellCentre(view, game.keeper.x, game.keeper.y);
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(px, py, view.cell * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = Math.round(view.cell * 0.52) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🏮', px, py);
}

// A soft lantern vignette: bright at the keeper, gently darker at the
// edges, never so dark that the maze disappears in a screenshot.
function drawLanternGlow(ctx, view, game) {
  const { px, py } = cellCentre(view, game.keeper.x, game.keeper.y);
  const radius = view.cell * game.spec.lantern;
  const gradient = ctx.createRadialGradient(px, py, radius * 0.25, px, py, radius);
  gradient.addColorStop(0, 'rgba(255,220,120,0.16)');
  gradient.addColorStop(0.7, 'rgba(30,20,60,0.02)');
  gradient.addColorStop(1, 'rgba(20,14,50,0.13)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, view.width, view.height);
}

// Gold arrow above the keeper pointing at the current objective:
// the nearest untaken key, or the gate once every key is held.
function drawObjectiveArrow(ctx, view, game) {
  const target = game.objective;
  if (!target) return;
  const { px, py } = cellCentre(view, game.keeper.x, game.keeper.y);
  const angle = Math.atan2(target.y - game.keeper.y, target.x - game.keeper.x);
  const dist = view.cell * 0.72;
  const ax = px + Math.cos(angle) * dist;
  const ay = py + Math.sin(angle) * dist;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = '#ffb703';
  ctx.strokeStyle = '#7a4d00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(view.cell * 0.3, 0);
  ctx.lineTo(-view.cell * 0.18, view.cell * 0.2);
  ctx.lineTo(-view.cell * 0.18, -view.cell * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// Fog-of-war minimap: explored cells fill in, the rest stay dim.
export function drawMinimap(ctx, box, game) {
  const { maze, theme } = game;
  const cw = box.w / maze.cols;
  const ch = box.h / maze.rows;
  ctx.fillStyle = '#20202e';
  roundRect(ctx, box.x - 6, box.y - 6, box.w + 12, box.h + 12, 10);
  ctx.fill();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const seen = game.explored.has(x + ',' + y);
      ctx.fillStyle = seen ? theme.floor : '#3d3d52';
      ctx.fillRect(box.x + x * cw, box.y + y * ch, cw - 0.5, ch - 0.5);
    }
  }
  const dot = (x, y, colour, r) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(box.x + (x + 0.5) * cw, box.y + (y + 0.5) * ch, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const key of game.keys) {
    if (!key.taken && game.explored.has(key.x + ',' + key.y)) {
      dot(key.x, key.y, '#ffb703', Math.max(2.5, cw * 0.32));
    }
  }
  dot(game.gate.x, game.gate.y, game.keysHeld >= game.keys.length ? '#2fbf71' : '#e03131', Math.max(3, cw * 0.4));
  for (const sentinel of game.sentinels) {
    dot(sentinel.x, sentinel.y, '#ff6b6b', Math.max(2.5, cw * 0.3));
  }
  dot(game.keeper.x, game.keeper.y, '#ffd43b', Math.max(3.5, cw * 0.45));
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
