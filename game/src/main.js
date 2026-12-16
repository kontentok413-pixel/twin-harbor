import { SoundEngine } from './audio.js';
import { createHudController } from './hud.js';
import { bindInput } from './input.js';
import { renderLoupe, renderPanel } from './renderer.js';
import { PANEL_HEIGHT, PANEL_WIDTH } from './scenes.js';
import {
  activateHint,
  applyShotPreset,
  createInitialState,
  getCurrentScene,
  inspectCoordinates,
  startScene,
  stepSimulation,
  togglePause,
} from './state.js';

const canvasLeft = document.getElementById('canvas-left');
const canvasRight = document.getElementById('canvas-right');
const ctxLeft = canvasLeft.getContext('2d');
const ctxRight = canvasRight.getContext('2d');

const state = createInitialState();
const audio = new SoundEngine();

function ensureCanvasResolution(canvas, ctx) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const targetW = Math.round(PANEL_WIDTH * dpr);
  const targetH = Math.round(PANEL_HEIGHT * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const actions = {
  inspect(x, y) {
    audio.unlock();
    const res = inspectCoordinates(state, x, y);
    if (res.outcome === 'found') {
      audio.playFind(state.streak);
    } else if (res.outcome === 'completed') {
      audio.playComplete();
    } else if (res.outcome === 'miss' || res.outcome === 'timeUp') {
      audio.playMistake();
    }
    renderFrame();
  },
  hint() {
    audio.unlock();
    const target = activateHint(state);
    if (target) audio.playHint();
    renderFrame();
  },
  pause() {
    togglePause(state);
    renderFrame();
  },
  restart() {
    audio.unlock();
    startScene(state, state.sceneIndex);
    renderFrame();
  },
  selectScene(idx) {
    audio.unlock();
    startScene(state, idx);
    renderFrame();
  },
  mute() {
    state.muted = audio.toggleMute();
    renderFrame();
  },
  menu() {
    if (state.mode === 'menu') {
      state.mode = 'playing';
    } else {
      state.mode = 'menu';
    }
    renderFrame();
  },
};

const hud = createHudController(actions);
const updateKeyboardReticle = bindInput({
  canvasLeft,
  canvasRight,
  state,
  actions,
});

function renderFrame() {
  ensureCanvasResolution(canvasLeft, ctxLeft);
  ensureCanvasResolution(canvasRight, ctxRight);

  const scene = getCurrentScene(state);
  renderPanel(ctxLeft, scene, state, false);
  renderPanel(ctxRight, scene, state, true);

  if (state.pointer.active) {
    if (state.pointer.panel === 'left') {
      renderLoupe(ctxLeft, canvasLeft, state.pointer, PANEL_WIDTH, PANEL_HEIGHT);
    } else {
      renderLoupe(ctxRight, canvasRight, state.pointer, PANEL_WIDTH, PANEL_HEIGHT);
    }
  }

  hud.update(state);
}

// Parse query parameters for deterministic screenshot states or direct scene launch
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
if (shotParam) {
  applyShotPreset(state, shotParam);
} else {
  const sceneParam = Number(params.get('scene'));
  if (Number.isInteger(sceneParam) && sceneParam >= 1 && sceneParam <= 3) {
    startScene(state, sceneParam - 1);
  }
}

renderFrame();

let lastTimestamp = performance.now();
function loop(now) {
  const dt = Math.min(0.1, Math.max(0, (now - lastTimestamp) / 1000));
  lastTimestamp = now;

  updateKeyboardReticle(dt);
  stepSimulation(state, dt);
  renderFrame();

  if (!state.shotMode) {
    requestAnimationFrame(loop);
  }
}

if (!state.shotMode) {
  requestAnimationFrame(loop);
}
window.addEventListener('resize', renderFrame);
