import { DIFFERENCES_PER_SCENE, PANEL_HEIGHT, PANEL_WIDTH, SCENES } from './scenes.js';

export const HINT_BUDGET = 3;
export const MISTAKE_TIME_PENALTY = 5;
export const BASE_FIND_POINTS = 200;

export function createInitialState() {
  return {
    mode: 'menu',
    sceneIndex: 0,
    foundIds: [],
    mistakes: 0,
    streak: 0,
    hintsLeft: HINT_BUDGET,
    activeHintId: null,
    hintTimer: 0,
    score: 0,
    sceneScore: 0,
    timeLeft: SCENES[0].timeLimit,
    elapsedMs: 0,
    wrongMarks: [],
    findBursts: [],
    panelShake: 0,
    reticle: { x: PANEL_WIDTH / 2, y: PANEL_HEIGHT / 2, visible: false },
    pointer: { x: 0, y: 0, active: false, panel: 'left' },
    completedScenes: {},
    toast: { text: '', isError: false, ttl: 0 },
    muted: false,
    shotMode: null,
  };
}

export function getCurrentScene(state) {
  return SCENES[state.sceneIndex] ?? SCENES[0];
}

export function startScene(state, sceneIndex) {
  const idx = Math.max(0, Math.min(SCENES.length - 1, sceneIndex));
  const scene = SCENES[idx];
  state.sceneIndex = idx;
  state.mode = 'playing';
  state.foundIds = [];
  state.mistakes = 0;
  state.streak = 0;
  state.hintsLeft = HINT_BUDGET;
  state.activeHintId = null;
  state.hintTimer = 0;
  state.sceneScore = 0;
  state.timeLeft = scene.timeLimit;
  state.wrongMarks = [];
  state.findBursts = [];
  state.panelShake = 0;
  state.toast = { text: `${scene.title} — Find ${DIFFERENCES_PER_SCENE} differences`, isError: false, ttl: 2.2 };
}

export function computeStars(scene, timeLeft, mistakes) {
  const ratio = timeLeft / scene.timeLimit;
  if (mistakes <= 1 && ratio >= 0.45) return 3;
  if (mistakes <= 3 && ratio >= 0.2) return 2;
  return 1;
}

export function inspectCoordinates(state, x, y) {
  if (state.mode !== 'playing') return { outcome: 'ignored' };
  const scene = getCurrentScene(state);

  let bestDiff = null;
  let bestDist = Infinity;
  for (const diff of scene.differences) {
    if (state.foundIds.includes(diff.id)) continue;
    const dx = x - diff.x;
    const dy = y - diff.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= diff.r && dist < bestDist) {
      bestDist = dist;
      bestDiff = diff;
    }
  }

  if (bestDiff) {
    state.foundIds.push(bestDiff.id);
    state.streak += 1;
    const earned = BASE_FIND_POINTS + (state.streak - 1) * 50;
    state.sceneScore += earned;
    state.score += earned;
    if (state.activeHintId === bestDiff.id) {
      state.activeHintId = null;
      state.hintTimer = 0;
    }
    state.findBursts.push({ x: bestDiff.x, y: bestDiff.y, ttl: 0.75 });
    const remaining = scene.differences.length - state.foundIds.length;
    state.toast = {
      text: `Found: ${bestDiff.label} (+${earned})`,
      isError: false,
      ttl: 2.0,
    };

    if (remaining === 0) {
      const timeBonus = Math.ceil(state.timeLeft) * 8;
      state.sceneScore += timeBonus;
      state.score += timeBonus;
      const stars = computeStars(scene, state.timeLeft, state.mistakes);
      state.completedScenes[scene.id] = {
        score: state.sceneScore,
        stars,
        timeLeft: Math.ceil(state.timeLeft),
        mistakes: state.mistakes,
      };
      state.mode = state.sceneIndex >= SCENES.length - 1 ? 'victory' : 'levelComplete';
      return { outcome: 'completed', diff: bestDiff, earned, timeBonus, stars };
    }

    return { outcome: 'found', diff: bestDiff, earned, remaining };
  }

  state.mistakes += 1;
  state.streak = 0;
  state.timeLeft = Math.max(0, state.timeLeft - MISTAKE_TIME_PENALTY);
  state.score = Math.max(0, state.score - 25);
  state.wrongMarks.push({ x, y, ttl: 0.65 });
  state.panelShake = 0.28;
  state.toast = {
    text: `No difference there (-${MISTAKE_TIME_PENALTY}s)`,
    isError: true,
    ttl: 1.4,
  };

  if (state.timeLeft <= 0) {
    state.mode = 'timeUp';
    return { outcome: 'timeUp' };
  }
  return { outcome: 'miss' };
}

export function activateHint(state) {
  if (state.mode !== 'playing' || state.hintsLeft <= 0) return null;
  const scene = getCurrentScene(state);
  const unfound = scene.differences.filter((d) => !state.foundIds.includes(d.id));
  if (unfound.length === 0) return null;

  const target = unfound[0];
  state.hintsLeft -= 1;
  state.activeHintId = target.id;
  state.hintTimer = 6.0;
  state.toast = { text: `Hint: ${target.hint}`, isError: false, ttl: 3.5 };
  return target;
}

export function togglePause(state) {
  if (state.mode === 'playing') {
    state.mode = 'paused';
  } else if (state.mode === 'paused') {
    state.mode = 'playing';
  }
}

export function stepSimulation(state, dtSeconds) {
  if (state.shotMode) return;
  state.elapsedMs += dtSeconds * 1000;

  if (state.panelShake > 0) {
    state.panelShake = Math.max(0, state.panelShake - dtSeconds);
  }
  if (state.toast.ttl > 0) {
    state.toast.ttl = Math.max(0, state.toast.ttl - dtSeconds);
  }
  if (state.hintTimer > 0) {
    state.hintTimer = Math.max(0, state.hintTimer - dtSeconds);
    if (state.hintTimer === 0) state.activeHintId = null;
  }
  state.wrongMarks = state.wrongMarks
    .map((m) => ({ ...m, ttl: m.ttl - dtSeconds }))
    .filter((m) => m.ttl > 0);
  state.findBursts = state.findBursts
    .map((b) => ({ ...b, ttl: b.ttl - dtSeconds }))
    .filter((b) => b.ttl > 0);

  if (state.mode === 'playing') {
    state.timeLeft = Math.max(0, state.timeLeft - dtSeconds);
    if (state.timeLeft <= 0) {
      state.mode = 'timeUp';
    }
  }
}

export function applyShotPreset(state, shotName) {
  state.shotMode = shotName;
  state.elapsedMs = 1800;
  state.pointer.active = false;
  state.reticle.visible = false;

  if (shotName === 'menu') {
    startScene(state, 0);
    state.mode = 'menu';
    state.toast.ttl = 0;
    return;
  }

  if (shotName === 'scene2') {
    startScene(state, 1);
    state.foundIds = ['jade-lantern', 'pier-sign-number'];
    state.score = 450;
    state.sceneScore = 450;
    state.mistakes = 0;
    state.hintsLeft = 2;
    state.activeHintId = 'spice-jar';
    state.hintTimer = 4.0;
    state.timeLeft = 128;
    state.toast = { text: 'Hint: Check the middle display shelf inside the right spice shop.', isError: false, ttl: 2.0 };
    return;
  }

  if (shotName === 'complete') {
    startScene(state, 0);
    const scene = SCENES[0];
    state.foundIds = scene.differences.map((d) => d.id);
    state.timeLeft = 94;
    state.mistakes = 0;
    state.sceneScore = 2452;
    state.score = 2452;
    state.completedScenes[scene.id] = {
      score: 2452,
      stars: 3,
      timeLeft: 94,
      mistakes: 0,
    };
    state.mode = 'levelComplete';
    state.toast.ttl = 0;
    return;
  }

  // Default: 'cover' — Scene 1 Harbor at Dawn mid-game with 3 found and 4 remaining
  startScene(state, 0);
  state.foundIds = ['wharf-clock', 'lighthouse-stripe', 'crate-anchor'];
  state.timeLeft = 104;
  state.mistakes = 1;
  state.hintsLeft = 2;
  state.sceneScore = 675;
  state.score = 675;
  state.toast.ttl = 0;
}
