// Keyboard, swipe and on-screen D-pad input for Lantern Labyrinth.
// Holding a direction repeats the move, so the keeper glides instead
// of needing one key press per cell.

const KEY_DIRS = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  a: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
  W: { x: 0, y: -1 },
  S: { x: 0, y: 1 },
  A: { x: -1, y: 0 },
  D: { x: 1, y: 0 },
};

export function attachInput(handlers) {
  const held = new Set();
  let repeatTimer = null;

  function currentDir() {
    const keys = [...held];
    if (keys.length === 0) return null;
    return KEY_DIRS[keys[keys.length - 1]];
  }

  function startRepeat() {
    if (repeatTimer) return;
    repeatTimer = setInterval(() => {
      const dir = currentDir();
      if (dir) handlers.onMove(dir.x, dir.y);
    }, 112);
  }

  function stopRepeatIfIdle() {
    if (held.size === 0 && repeatTimer) {
      clearInterval(repeatTimer);
      repeatTimer = null;
    }
  }

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      handlers.onConfirm();
      event.preventDefault();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      handlers.onRestart();
      return;
    }
    const dir = KEY_DIRS[event.key];
    if (!dir) return;
    event.preventDefault();
    if (!held.has(event.key)) {
      held.add(event.key);
      handlers.onMove(dir.x, dir.y);
      startRepeat();
    }
  });

  window.addEventListener('keyup', (event) => {
    held.delete(event.key);
    stopRepeatIfIdle();
  });

  // Swipe on the canvas moves one cell per swipe.
  let touchStart = null;
  const canvas = handlers.canvas;
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  canvas.addEventListener('touchend', (event) => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) {
      handlers.onConfirm();
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) handlers.onMove(Math.sign(dx), 0);
    else handlers.onMove(0, Math.sign(dy));
  }, { passive: true });

  // D-pad buttons: press and hold to keep moving, the active button
  // lights up so the direction is obvious in a screenshot.
  document.querySelectorAll('[data-dir]').forEach((button) => {
    const [dx, dy] = button.dataset.dir.split(',').map(Number);
    const press = (event) => {
      event.preventDefault();
      button.classList.add('active');
      handlers.onMove(dx, dy);
      held.add('pad' + dx + ',' + dy);
      KEY_DIRS['pad' + dx + ',' + dy] = { x: dx, y: dy };
      startRepeat();
    };
    const release = () => {
      button.classList.remove('active');
      held.delete('pad' + dx + ',' + dy);
      stopRepeatIfIdle();
    };
    button.addEventListener('pointerdown', press);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointerleave', release);
    button.addEventListener('pointercancel', release);
  });
}
