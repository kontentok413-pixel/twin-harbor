import { PANEL_HEIGHT, PANEL_WIDTH } from './scenes.js';

/**
 * Binds pointer and keyboard controls to the Twin Harbor canvases and actions.
 */
export function bindInput({ canvasLeft, canvasRight, state, actions }) {
  const heldKeys = new Set();

  function canvasPoint(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * PANEL_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * PANEL_HEIGHT;
    return {
      x: Math.max(0, Math.min(PANEL_WIDTH, x)),
      y: Math.max(0, Math.min(PANEL_HEIGHT, y)),
    };
  }

  function attachCanvasEvents(canvas, panelName) {
    canvas.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const pt = canvasPoint(canvas, ev.clientX, ev.clientY);
      state.reticle.visible = false;
      actions.inspect(pt.x, pt.y);
    });

    canvas.addEventListener('pointermove', (ev) => {
      const pt = canvasPoint(canvas, ev.clientX, ev.clientY);
      state.pointer.x = pt.x;
      state.pointer.y = pt.y;
      state.pointer.panel = panelName;
      state.pointer.active = ev.pointerType === 'mouse' && state.mode === 'playing' && !state.shotMode;
    });

    canvas.addEventListener('pointerleave', () => {
      if (state.pointer.panel === panelName) {
        state.pointer.active = false;
      }
    });
  }

  attachCanvasEvents(canvasLeft, 'left');
  attachCanvasEvents(canvasRight, 'right');

  window.addEventListener('keydown', (ev) => {
    const key = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      ev.preventDefault();
    }

    if (key === 'h') {
      actions.hint();
      return;
    }
    if (key === 'p') {
      actions.pause();
      return;
    }
    if (key === 'r') {
      actions.restart();
      return;
    }
    if (key === 'm') {
      actions.mute();
      return;
    }
    if (key === 'escape') {
      actions.menu();
      return;
    }
    if ((key === ' ' || key === 'enter') && state.mode === 'playing') {
      state.reticle.visible = true;
      actions.inspect(state.reticle.x, state.reticle.y);
      return;
    }

    heldKeys.add(key);
  });

  window.addEventListener('keyup', (ev) => {
    heldKeys.delete(ev.key.toLowerCase());
  });

  return function updateKeyboardReticle(dtSeconds) {
    if (state.mode !== 'playing') return;
    let dx = 0;
    let dy = 0;
    if (heldKeys.has('arrowleft') || heldKeys.has('a')) dx -= 1;
    if (heldKeys.has('arrowright') || heldKeys.has('d')) dx += 1;
    if (heldKeys.has('arrowup') || heldKeys.has('w')) dy -= 1;
    if (heldKeys.has('arrowdown') || heldKeys.has('s')) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      const speed = 240;
      state.reticle.visible = true;
      state.pointer.active = false;
      state.reticle.x = Math.max(12, Math.min(PANEL_WIDTH - 12, state.reticle.x + (dx / len) * speed * dtSeconds));
      state.reticle.y = Math.max(12, Math.min(PANEL_HEIGHT - 12, state.reticle.y + (dy / len) * speed * dtSeconds));
    }
  };
}
