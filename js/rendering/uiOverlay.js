/**
 * DOM Overlay controller for OrrerySolenoid.
 * Manages the Main Menu, in-game quick brass controls, Pause, Win, and Lose screens
 * with single delegated click handling and zero duplicate listeners.
 */

import { GAME_STATES } from '../config.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class UiOverlay {
  /**
   * @param {HTMLElement} containerElement
   * @param {object} handlers
   * @param {Function} handlers.onStartLevel
   * @param {Function} handlers.onResume
   * @param {Function} handlers.onPause
   * @param {Function} handlers.onRestart
   * @param {Function} handlers.onNextLevel
   * @param {Function} handlers.onReturnMenu
   * @param {Function} [handlers.onToggleMute]
   */
  constructor(containerElement, handlers = {}) {
    if (!containerElement) {
      throw new Error('UiOverlay requires a valid #ui-overlay container element.');
    }

    this.container = containerElement;
    this.handlers = handlers;
    this._attached = false;
    this._lastSignature = '';

    this._boundClick = (event) => this._handleClick(event);
  }

  init() {
    if (this._attached) {
      return this;
    }
    if (typeof this.container.addEventListener === 'function') {
      this.container.addEventListener('click', this._boundClick);
    }
    this._attached = true;
    return this;
  }

  _handleClick(event) {
    const rawTarget = event?.target?.nodeType === 3 ? event.target.parentElement : event?.target;
    const target = rawTarget?.closest ? rawTarget.closest('[data-action]') : rawTarget;
    const action = target?.dataset?.action;
    if (!action) {
      return;
    }

    if (typeof target.blur === 'function') {
      target.blur();
    }

    switch (action) {
      case 'start-level': {
        const levelNum = Number(target.dataset.level || 1);
        this.handlers.onStartLevel?.(levelNum);
        break;
      }
      case 'resume':
        this.handlers.onResume?.();
        break;
      case 'pause':
        this.handlers.onPause?.();
        break;
      case 'restart':
        this.handlers.onRestart?.();
        break;
      case 'next-level':
        this.handlers.onNextLevel?.();
        break;
      case 'menu':
        this.handlers.onReturnMenu?.();
        break;
      case 'toggle-mute':
        this.handlers.onToggleMute?.();
        break;
      default:
        break;
    }
  }

  /**
   * Updates overlay markup only when state or displayed summary changes.
   * @param {object} viewModel
   */
  render(viewModel) {
    const {
      state,
      levels = [],
      unlockedLevels = [1],
      completedLevels = [],
      outcome = { reason: '', details: null },
      currentLevel = null,
      attemptCount = 0,
      muted = false
    } = viewModel;

    const signature = JSON.stringify({
      state,
      unlocked: unlockedLevels,
      completed: completedLevels,
      reason: outcome?.reason || '',
      level: currentLevel?.number || 1,
      elapsed: outcome?.details?.elapsedSec ?? null,
      attemptCount,
      muted
    });

    if (signature === this._lastSignature) {
      return;
    }
    this._lastSignature = signature;

    switch (state) {
      case GAME_STATES.MENU:
        this.container.innerHTML = this._renderMenu(levels, completedLevels, unlockedLevels);
        break;
      case GAME_STATES.PLAYING:
        this.container.innerHTML = this._renderPlayingBar(muted);
        break;
      case GAME_STATES.PAUSED:
        this.container.innerHTML = this._renderPauseModal(currentLevel);
        break;
      case GAME_STATES.WIN:
        this.container.innerHTML = this._renderWinModal(outcome);
        break;
      case GAME_STATES.LOSE:
        this.container.innerHTML = this._renderLoseModal(outcome);
        break;
      default:
        this.container.innerHTML = '';
        break;
    }
  }

  _renderMenu(levels, completedLevels, unlockedLevels = [1]) {
    const completedSet = new Set(completedLevels);
    const unlockedSet = new Set(unlockedLevels);
    const cardsHtml = levels.map((lvl) => {
      const done = completedSet.has(lvl.number);
      const unlocked = unlockedSet.has(lvl.number) || done;
      const badge = done
        ? '<span class="crest-badge crest-done">Harmonized ✓</span>'
        : unlocked
          ? '<span class="crest-badge">Unlocked</span>'
          : '<span class="crest-badge crest-locked">Locked</span>';
      const laneCount = new Set((lvl.pinLocks || []).map((l) => l.lane)).size || 1;
      const meta = lvl.meta || `${laneCount} ${laneCount === 1 ? 'Lane' : 'Lanes'} · ${lvl.rhythm?.bpm || 84} BPM · ${lvl.subtitle || ''}`;
      const actionBtn = unlocked
        ? `<button type="button" class="brass-btn brass-btn-primary" data-action="start-level" data-level="${lvl.number}">Engage Trial ${lvl.number}</button>`
        : `<button type="button" class="brass-btn brass-btn-ghost" disabled>Complete Trial ${lvl.number - 1}</button>`;
      return `
        <article class="level-card ${unlocked ? '' : 'level-card-locked'}">
          <div class="level-card-header">
            <span class="level-kicker">Astrolabe Trial ${String(lvl.number).padStart(2, '0')}</span>
            ${badge}
          </div>
          <h2 class="level-title">${escapeHtml(lvl.name)}</h2>
          <p class="level-desc">${escapeHtml(lvl.description || '')}</p>
          <p class="level-meta">${meta}</p>
          ${actionBtn}
        </article>
      `;
    }).join('');

    return `
      <section class="overlay-backdrop">
        <div class="brass-modal menu-modal">
          <header class="modal-header">
            <p class="modal-eyebrow">Celestial Clockwork Puzzle</p>
            <h1 class="game-title">OrrerySolenoid</h1>
            <p class="modal-subtitle">
              Synchronize rotating brass epicycles, pulse solenoids on the celestial beat,
              and steady the fragile crystal across the tilting beam.
            </p>
          </header>

          <div class="level-grid">
            ${cardsHtml}
          </div>

          <footer class="controls-legend">
            <span><strong>A / D</strong> or <strong>← / →</strong> Balance Beam</span>
            <span><strong>Space / J / K</strong> or <strong>Click</strong> Pulse Solenoid</span>
            <span><strong>P / Esc</strong> Pause</span>
            <span><strong>R</strong> Instant Restart</span>
          </footer>
        </div>
      </section>
    `;
  }

  _renderPlayingBar(muted) {
    return `
      <div class="hud-quick-controls">
        <button type="button" class="brass-pill" data-action="toggle-mute" title="Toggle Audio">
          ${muted ? 'Sound: Off' : 'Sound: On'}
        </button>
        <button type="button" class="brass-pill" data-action="restart" title="Restart Level (R)">
          Restart [R]
        </button>
        <button type="button" class="brass-pill" data-action="pause" title="Pause (P)">
          Pause [P]
        </button>
      </div>
    `;
  }

  _renderPauseModal(currentLevel) {
    const title = currentLevel ? `Trial ${currentLevel.number}: ${currentLevel.name}` : 'Chronometer Paused';
    return `
      <section class="overlay-backdrop">
        <div class="brass-modal compact-modal">
          <p class="modal-eyebrow">Chronometer Halted</p>
          <h2 class="modal-title">${escapeHtml(title)}</h2>
          <p class="modal-subtitle">The brass gears rest suspended in celestial time.</p>
          <div class="modal-actions">
            <button type="button" class="brass-btn brass-btn-primary" data-action="resume">Resume</button>
            <button type="button" class="brass-btn" data-action="restart">Restart Trial</button>
            <button type="button" class="brass-btn brass-btn-ghost" data-action="menu">Main Menu</button>
          </div>
        </div>
      </section>
    `;
  }

  _renderWinModal(outcome) {
    const d = outcome?.details || {};
    const stats = d.rhythmStats || { perfect: 0, good: 0, miss: 0 };
    const nextLabel = d.nextLevelName
      ? `Next: Trial ${(d.levelNumber || 1) + 1} — ${escapeHtml(d.nextLevelName)}`
      : 'Next Trial →';
    const nextBtn = d.hasNextLevel
      ? `<button type="button" class="brass-btn brass-btn-primary" data-action="next-level">${nextLabel}</button>`
      : '';
    const eyebrow = d.difficulty
      ? `Trial ${d.levelNumber ?? ''} Complete · ${escapeHtml(d.difficulty)}`
      : 'Resonance Achieved';

    return `
      <section class="overlay-backdrop">
        <div class="brass-modal compact-modal modal-win">
          <p class="modal-eyebrow">${eyebrow}</p>
          <h2 class="modal-title">Orrery Harmonized</h2>
          <p class="modal-subtitle">${escapeHtml(outcome?.reason || 'All pin-locks harmonized')}</p>

          <div class="stats-grid">
            <div class="stat-cell"><span class="stat-label">Time</span><strong>${d.elapsedSec ?? 0}s</strong></div>
            <div class="stat-cell"><span class="stat-label">Crystal</span><strong>${d.integrity ?? 100}%</strong></div>
            <div class="stat-cell"><span class="stat-label">Best Streak</span><strong>x${d.bestStreak ?? 0}</strong></div>
            <div class="stat-cell"><span class="stat-label">Timing</span><strong>${stats.perfect}P / ${stats.good}G</strong></div>
          </div>

          <div class="modal-actions">
            ${nextBtn}
            <button type="button" class="brass-btn ${d.hasNextLevel ? '' : 'brass-btn-primary'}" data-action="restart">Replay Trial</button>
            <button type="button" class="brass-btn brass-btn-ghost" data-action="menu">Main Menu</button>
          </div>
        </div>
      </section>
    `;
  }

  _renderLoseModal(outcome) {
    const d = outcome?.details || {};
    return `
      <section class="overlay-backdrop">
        <div class="brass-modal compact-modal modal-lose">
          <p class="modal-eyebrow">Equilibrium Lost</p>
          <h2 class="modal-title">Resonance Shattered</h2>
          <p class="modal-subtitle">${escapeHtml(outcome?.reason || 'Crystal stability lost')}</p>

          <div class="stats-grid">
            <div class="stat-cell"><span class="stat-label">Locks</span><strong>${d.unlockedCount ?? 0} / ${d.totalCount ?? 0}</strong></div>
            <div class="stat-cell"><span class="stat-label">Time</span><strong>${d.elapsedSec ?? 0}s</strong></div>
            <div class="stat-cell"><span class="stat-label">Best Streak</span><strong>x${d.bestStreak ?? 0}</strong></div>
            <div class="stat-cell"><span class="stat-label">Crystal</span><strong>${d.integrity ?? 0}%</strong></div>
          </div>

          <div class="modal-actions">
            <button type="button" class="brass-btn brass-btn-primary" data-action="restart">Instant Retry [R]</button>
            <button type="button" class="brass-btn brass-btn-ghost" data-action="menu">Main Menu</button>
          </div>
        </div>
      </section>
    `;
  }

  destroy() {
    if (!this._attached) {
      return;
    }
    if (typeof this.container.removeEventListener === 'function') {
      this.container.removeEventListener('click', this._boundClick);
    }
    this.container.innerHTML = '';
    this._lastSignature = '';
    this._attached = false;
  }
}
