import { DIFFERENCES_PER_SCENE, SCENES } from './scenes.js';
import { getCurrentScene } from './state.js';

/**
 * Manages DOM HUD updates, progress pips, toast banners, and modal screens.
 */
export function createHudController(actions) {
  const el = {
    sceneName: document.getElementById('hud-scene-name'),
    sceneIndex: document.getElementById('hud-scene-index'),
    foundCount: document.getElementById('hud-found-count'),
    totalCount: document.getElementById('hud-total-count'),
    pips: document.getElementById('hud-pips'),
    remainingPill: document.getElementById('hud-remaining-pill'),
    timer: document.getElementById('hud-timer'),
    timerFill: document.getElementById('hud-timer-fill'),
    score: document.getElementById('hud-score'),
    mistakes: document.getElementById('hud-mistakes'),
    hintsLeft: document.getElementById('hud-hints-left'),
    btnHint: document.getElementById('btn-hint'),
    btnPause: document.getElementById('btn-pause'),
    btnRestart: document.getElementById('btn-restart'),
    btnMute: document.getElementById('btn-mute'),
    btnMenu: document.getElementById('btn-menu'),
    cardLeft: document.getElementById('card-left'),
    cardRight: document.getElementById('card-right'),
    toast: document.getElementById('find-toast'),
    overlay: document.getElementById('modal-overlay'),
    modalContent: document.getElementById('modal-content'),
    status: document.getElementById('status'),
  };

  let lastOverlayKey = '';

  el.btnHint.addEventListener('click', () => actions.hint());
  el.btnPause.addEventListener('click', () => actions.pause());
  el.btnRestart.addEventListener('click', () => actions.restart());
  el.btnMute.addEventListener('click', () => actions.mute());
  el.btnMenu.addEventListener('click', () => actions.menu());

  function formatTime(seconds) {
    const clamped = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function renderPips(foundCount) {
    if (el.pips.children.length !== DIFFERENCES_PER_SCENE) {
      el.pips.innerHTML = '';
      for (let i = 0; i < DIFFERENCES_PER_SCENE; i += 1) {
        const pip = document.createElement('span');
        pip.className = 'pip';
        el.pips.appendChild(pip);
      }
    }
    for (let i = 0; i < DIFFERENCES_PER_SCENE; i += 1) {
      el.pips.children[i].classList.toggle('found', i < foundCount);
    }
  }

  function announce(text) {
    if (el.status.textContent !== text) {
      el.status.textContent = text;
    }
  }

  function renderModal(state) {
    const scene = getCurrentScene(state);
    const key = `${state.mode}:${state.sceneIndex}:${state.score}:${state.mistakes}:${Math.ceil(state.timeLeft)}`;
    if (state.mode === 'playing') {
      el.overlay.classList.add('hidden');
      lastOverlayKey = '';
      return;
    }

    el.overlay.classList.remove('hidden');
    if (key === lastOverlayKey) return;
    lastOverlayKey = key;

    if (state.mode === 'menu') {
      const cardsHtml = SCENES.map((sc, idx) => {
        const record = state.completedScenes[sc.id];
        const starText = record ? `${'★'.repeat(record.stars)}${'☆'.repeat(3 - record.stars)}` : sc.difficulty;
        const selectedClass = idx === state.sceneIndex ? 'selected' : '';
        return `
          <button type="button" class="scene-option ${selectedClass}" data-scene-idx="${idx}">
            <div class="opt-num">Scene ${idx + 1} · ${starText}</div>
            <div class="opt-name">${sc.title}</div>
            <div class="opt-meta">${sc.subtitle}</div>
          </button>
        `;
      }).join('');

      el.modalContent.innerHTML = `
        <div class="modal-header">
          <div>
            <h1 class="modal-title">TWIN HARBOR</h1>
            <p class="modal-subtitle">Spot all 7 subtle differences between the twin waterfront illustrations before time runs out.</p>
          </div>
        </div>
        <div class="scene-grid">${cardsHtml}</div>
        <div class="how-to-strip">
          <span><strong>Mouse:</strong> Click either panel + hover loupe</span>
          <span><strong>Keyboard:</strong> Arrows / WASD + Space</span>
          <span><strong>Shortcuts:</strong> H Hint · P Pause · R Reset · M Sound</span>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-primary" id="modal-start-btn">Play ${scene.title}</button>
        </div>
      `;

      el.modalContent.querySelectorAll('[data-scene-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          actions.selectScene(Number(btn.dataset.sceneIdx));
        });
      });
      el.modalContent.querySelector('#modal-start-btn').addEventListener('click', () => {
        actions.selectScene(state.sceneIndex);
      });
      return;
    }

    if (state.mode === 'paused') {
      el.modalContent.innerHTML = `
        <h2 class="modal-title">Game Paused</h2>
        <p class="modal-subtitle">${scene.title} — ${DIFFERENCES_PER_SCENE - state.foundIds.length} differences remaining.</p>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" id="modal-menu-btn">Scene Menu</button>
          <button type="button" class="btn-secondary" id="modal-restart-btn">Restart Scene</button>
          <button type="button" class="btn-primary" id="modal-resume-btn">Resume Play</button>
        </div>
      `;
      el.modalContent.querySelector('#modal-menu-btn').addEventListener('click', () => actions.menu());
      el.modalContent.querySelector('#modal-restart-btn').addEventListener('click', () => actions.restart());
      el.modalContent.querySelector('#modal-resume-btn').addEventListener('click', () => actions.pause());
      return;
    }

    if (state.mode === 'timeUp') {
      el.modalContent.innerHTML = `
        <h2 class="modal-title">Time Expired</h2>
        <p class="modal-subtitle">You spotted ${state.foundIds.length} of ${DIFFERENCES_PER_SCENE} differences in ${scene.title}.</p>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" id="modal-menu-btn">Scene Menu</button>
          <button type="button" class="btn-primary" id="modal-retry-btn">Try Again</button>
        </div>
      `;
      el.modalContent.querySelector('#modal-menu-btn').addEventListener('click', () => actions.menu());
      el.modalContent.querySelector('#modal-retry-btn').addEventListener('click', () => actions.restart());
      return;
    }

    // levelComplete or victory
    const record = state.completedScenes[scene.id] ?? { stars: 3, timeLeft: Math.ceil(state.timeLeft), mistakes: state.mistakes, score: state.sceneScore };
    const starsHtml = `${'★'.repeat(record.stars)}${'☆'.repeat(3 - record.stars)}`;
    const isFinal = state.mode === 'victory';

    el.modalContent.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="modal-title">${isFinal ? 'Harbor Expedition Complete!' : `Scene Cleared: ${scene.title}`}</h2>
          <p class="modal-subtitle">${isFinal ? 'Every waterfront puzzle solved with keen eyes.' : 'All 7 differences uncovered! Ready for the next scene?'}</p>
        </div>
        <div class="stars-row" aria-label="${record.stars} out of 3 stars">${starsHtml}</div>
      </div>
      <div class="stats-grid">
        <div class="stat-box"><div class="s-label">Found</div><div class="s-val">7 / 7</div></div>
        <div class="stat-box"><div class="s-label">Time Left</div><div class="s-val">${formatTime(record.timeLeft)}</div></div>
        <div class="stat-box"><div class="s-label">Mistakes</div><div class="s-val">${record.mistakes}</div></div>
        <div class="stat-box"><div class="s-label">Total Score</div><div class="s-val">${state.score.toLocaleString('en-US')}</div></div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn-secondary" id="modal-menu-btn">Scene Menu</button>
        <button type="button" class="btn-secondary" id="modal-replay-btn">Replay Scene</button>
        ${isFinal
          ? '<button type="button" class="btn-primary" id="modal-next-btn">Play From Scene 1</button>'
          : '<button type="button" class="btn-primary" id="modal-next-btn">Next Scene &rarr;</button>'}
      </div>
    `;

    el.modalContent.querySelector('#modal-menu-btn').addEventListener('click', () => actions.menu());
    el.modalContent.querySelector('#modal-replay-btn').addEventListener('click', () => actions.restart());
    el.modalContent.querySelector('#modal-next-btn').addEventListener('click', () => {
      actions.selectScene(isFinal ? 0 : state.sceneIndex + 1);
    });
  }

  function update(state) {
    const scene = getCurrentScene(state);
    const found = state.foundIds.length;
    const remaining = DIFFERENCES_PER_SCENE - found;

    el.sceneName.textContent = scene.title;
    el.sceneIndex.textContent = `${state.sceneIndex + 1}/${SCENES.length}`;
    el.foundCount.textContent = String(found);
    el.totalCount.textContent = String(DIFFERENCES_PER_SCENE);
    renderPips(found);

    el.remainingPill.textContent = remaining === 0 ? 'ALL FOUND' : `${remaining} LEFT`;
    el.remainingPill.classList.toggle('done', remaining === 0);

    const ratio = Math.max(0, Math.min(1, state.timeLeft / scene.timeLimit));
    el.timer.textContent = formatTime(state.timeLeft);
    el.timer.classList.toggle('urgent', state.timeLeft <= 25);
    el.timerFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    el.timerFill.classList.toggle('urgent', state.timeLeft <= 25);

    el.score.textContent = state.score.toLocaleString('en-US');
    el.mistakes.textContent = String(state.mistakes);
    el.hintsLeft.textContent = String(state.hintsLeft);

    el.btnHint.disabled = state.mode !== 'playing' || state.hintsLeft <= 0 || remaining === 0;
    el.btnPause.innerHTML = state.mode === 'paused'
      ? 'Resume <span class="kbd-tag">P</span>'
      : 'Pause <span class="kbd-tag">P</span>';
    el.btnMute.textContent = state.muted ? 'Muted' : 'Sound';

    const shaking = state.panelShake > 0;
    el.cardLeft.classList.toggle('shake', shaking);
    el.cardRight.classList.toggle('shake', shaking);

    if (state.toast.ttl > 0 && state.toast.text) {
      el.toast.textContent = state.toast.text;
      el.toast.classList.toggle('error', state.toast.isError);
      el.toast.classList.add('visible');
    } else {
      el.toast.classList.remove('visible');
    }

    renderModal(state);
    announce(`${scene.title}: ${found} of ${DIFFERENCES_PER_SCENE} differences found, ${remaining} remaining.`);
  }

  return { update };
}
