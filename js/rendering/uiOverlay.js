/**
 * DOM Overlay controller for OrrerySolenoid.
 * Manages the Main Menu, in-game quick brass controls, Pause, Win, and Lose screens
 * with single delegated click handling and zero duplicate listeners.
 */

import { GAME_STATES } from '../config.js';

const LOCK_ICON_SVG = '<svg class="status-icon" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5 7V5a3 3 0 0 1 6 0v2h1a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 12 15H4a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 4 7h1Zm1.5 0h3V5a1.5 1.5 0 0 0-3 0v2Z"/></svg>';
const CHECK_ICON_SVG = '<svg class="status-icon" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M13.4 4.1a1 1 0 0 1 .1 1.4l-6 6.8a1 1 0 0 1-1.46.04L2.6 8.9a1 1 0 1 1 1.4-1.42l2.7 2.66 5.3-6.02a1 1 0 0 1 1.4-.02Z"/></svg>';
const ORB_ICON_SVG = '<svg class="status-icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="2" fill="currentColor"/></svg>';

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
        this.container.innerHTML = this._renderMenu(levels, completedLevels, unlockedLevels, muted);
        break;
      case GAME_STATES.PLAYING:
        this.container.innerHTML = this._renderPlayingBar(muted, currentLevel);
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

  _renderProgressTrack(levels, completedSet, unlockedSet, currentTargetNumber) {
    const completedCount = levels.filter((lvl) => completedSet.has(lvl.number)).length;
    const nodesHtml = levels.map((lvl, index) => {
      const done = completedSet.has(lvl.number);
      const unlocked = unlockedSet.has(lvl.number) || done;
      const isCurrent = lvl.number === currentTargetNumber;
      const stateClass = done
        ? 'is-done'
        : isCurrent
          ? 'is-current'
          : unlocked
            ? 'is-unlocked'
            : 'is-locked';
      const icon = done ? CHECK_ICON_SVG : unlocked ? ORB_ICON_SVG : LOCK_ICON_SVG;
      const connector = index < levels.length - 1
        ? `<span class="track-connector ${done ? 'is-active' : ''}" aria-hidden="true"></span>`
        : '';

      return `
        <div class="track-node ${stateClass}" title="Trial ${lvl.number}: ${escapeHtml(lvl.name)}">
          <span class="track-medallion">${icon}<span>0${lvl.number}</span></span>
        </div>
        ${connector}
      `;
    }).join('');

    return `
      <div class="progression-strip" aria-label="Five-level completion progress">
        <div class="progression-track">${nodesHtml}</div>
        <span class="progression-summary">${completedCount} / ${levels.length} Harmonized</span>
      </div>
    `;
  }

  _renderMenu(levels, completedLevels, unlockedLevels = [1], muted = false) {
    const completedSet = new Set(completedLevels);
    const unlockedSet = new Set(unlockedLevels);
    const currentTarget = levels.find((lvl) => unlockedSet.has(lvl.number) && !completedSet.has(lvl.number))?.number
      ?? levels[levels.length - 1]?.number
      ?? 1;

    const cardsHtml = levels.map((lvl) => {
      const done = completedSet.has(lvl.number);
      const unlocked = unlockedSet.has(lvl.number) || done;
      const isCurrent = unlocked && !done && lvl.number === currentTarget;

      const cardStateClass = done
        ? 'level-card-done'
        : isCurrent
          ? 'level-card-current'
          : unlocked
            ? 'level-card-unlocked'
            : 'level-card-locked';

      const badge = done
        ? `<span class="crest-badge crest-done">${CHECK_ICON_SVG}Harmonized</span>`
        : unlocked
          ? `<span class="crest-badge crest-unlocked">${ORB_ICON_SVG}${isCurrent ? 'Active Trial' : 'Unlocked'}</span>`
          : `<span class="crest-badge crest-locked">${LOCK_ICON_SVG}Locked</span>`;

      const laneCount = new Set((lvl.pinLocks || []).map((l) => l.lane)).size || 1;
      const pinCount = (lvl.pinLocks || []).length;
      const meta = lvl.meta || `${laneCount} ${laneCount === 1 ? 'Lane' : 'Lanes'} · ${lvl.rhythm?.bpm || 84} BPM · ${pinCount} Pin-Locks`;
      const difficultyBadge = lvl.difficulty
        ? `<span class="level-difficulty">${escapeHtml(lvl.difficulty)}</span>`
        : '';

      const actionBtn = done
        ? `<button type="button" class="brass-btn" data-action="start-level" data-level="${lvl.number}">Replay Trial ${lvl.number}</button>`
        : unlocked
          ? `<button type="button" class="brass-btn brass-btn-primary" data-action="start-level" data-level="${lvl.number}">Engage Trial ${lvl.number}</button>`
          : `<button type="button" class="brass-btn brass-btn-ghost" disabled aria-disabled="true">${LOCK_ICON_SVG}Complete Trial ${lvl.number - 1}</button>`;

      return `
        <article class="level-card ${cardStateClass}" data-level-card="${lvl.number}">
          <div class="level-card-header">
            <span class="level-kicker">Trial ${String(lvl.number).padStart(2, '0')} ${difficultyBadge}</span>
            ${badge}
          </div>
          <div class="level-heading">
            <h2 class="level-title">${escapeHtml(lvl.name)}</h2>
            ${lvl.subtitle ? `<p class="level-subtitle">${escapeHtml(lvl.subtitle)}</p>` : ''}
          </div>
          <p class="level-desc">${escapeHtml(lvl.description || '')}</p>
          <p class="level-meta">${escapeHtml(meta)}</p>
          ${actionBtn}
        </article>
      `;
    }).join('');

    return `
      <section class="overlay-backdrop">
        <div class="brass-modal menu-modal">
          <div class="menu-top-bar">
            <p class="modal-eyebrow">Celestial Clockwork · Five-Trial Array</p>
            <button type="button" class="brass-pill" data-action="toggle-mute" title="Toggle Audio">
              ${muted ? 'Sound: Off' : 'Sound: On'}
            </button>
          </div>
          <header class="modal-header">
            <h1 class="game-title">OrrerySolenoid</h1>
            <p class="modal-subtitle">
              Synchronize brass epicycles, pulse solenoids on the celestial beat, and keep the crystal balanced across five escalating trials.
            </p>
            ${this._renderProgressTrack(levels, completedSet, unlockedSet, currentTarget)}
          </header>

          <div class="level-grid">
            ${cardsHtml}
          </div>

          <footer class="controls-legend">
            <span><strong>A / D</strong> or <strong>← / →</strong> Balance Beam</span>
            <span><strong>Space / 1–4 / J K L U</strong> or <strong>Click</strong> Pulse Solenoid</span>
            <span><strong>P / Esc</strong> Pause</span>
            <span><strong>R</strong> Instant Restart</span>
          </footer>
        </div>
      </section>
    `;
  }

  _renderPlayingBar(muted, currentLevel) {
    const trialLabel = currentLevel ? `Trial ${currentLevel.number}/5` : 'Active Trial';
    return `
      <div class="hud-quick-controls">
        <span class="hud-trial-badge" title="${escapeHtml(currentLevel?.name || '')}">${escapeHtml(trialLabel)}</span>
        <button type="button" class="brass-pill" data-action="toggle-mute" title="Toggle Audio">
          ${muted ? 'Sound: Off' : 'Sound: On'}
        </button>
        <button type="button" class="brass-pill" data-action="restart" title="Restart Level (R)">
          Restart [R]
        </button>
        <button type="button" class="brass-pill" data-action="pause" title="Pause (P)">
          Pause [P]
        </button>
        <button type="button" class="brass-pill" data-action="menu" title="Return to Level Select">
          Levels
        </button>
      </div>
    `;
  }

  _renderPauseModal(currentLevel) {
    const title = currentLevel ? `Trial ${currentLevel.number}: ${currentLevel.name}` : 'Chronometer Paused';
    const objective = currentLevel?.objective || 'The brass gears rest suspended in celestial time.';
    return `
      <section class="overlay-backdrop">
        <div class="brass-modal compact-modal">
          <p class="modal-eyebrow">Chronometer Halted${currentLevel?.difficulty ? ` · ${escapeHtml(currentLevel.difficulty)}` : ''}</p>
          <h2 class="modal-title">${escapeHtml(title)}</h2>
          <p class="modal-subtitle">${escapeHtml(objective)}</p>
          <div class="modal-actions">
            <button type="button" class="brass-btn brass-btn-primary" data-action="resume">Resume</button>
            <button type="button" class="brass-btn" data-action="restart">Restart Trial</button>
            <button type="button" class="brass-btn brass-btn-ghost" data-action="menu">Level Select</button>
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
    const unlockBanner = d.hasNextLevel
      ? `<p class="win-unlock-banner">${ORB_ICON_SVG}Unlocked: Trial ${(d.levelNumber || 1) + 1} — ${escapeHtml(d.nextLevelName || 'Next Trial')}</p>`
      : `<p class="win-unlock-banner win-unlock-master">${CHECK_ICON_SVG}All 5 Celestial Trials Harmonized</p>`;

    return `
      <section class="overlay-backdrop">
        <div class="brass-modal compact-modal modal-win">
          <p class="modal-eyebrow">${eyebrow}</p>
          <h2 class="modal-title">Orrery Harmonized</h2>
          <p class="modal-subtitle">${escapeHtml(outcome?.reason || 'All pin-locks harmonized')}</p>
          ${unlockBanner}

          <div class="stats-grid">
            <div class="stat-cell"><span class="stat-label">Time</span><strong>${d.elapsedSec ?? 0}s</strong></div>
            <div class="stat-cell"><span class="stat-label">Crystal</span><strong>${d.integrity ?? 100}%</strong></div>
            <div class="stat-cell"><span class="stat-label">Best Streak</span><strong>x${d.bestStreak ?? 0}</strong></div>
            <div class="stat-cell"><span class="stat-label">Timing</span><strong>${stats.perfect}P / ${stats.good}G</strong></div>
          </div>

          <div class="modal-actions">
            ${nextBtn}
            <button type="button" class="brass-btn ${d.hasNextLevel ? '' : 'brass-btn-primary'}" data-action="restart">Replay Trial</button>
            <button type="button" class="brass-btn brass-btn-ghost" data-action="menu">Level Select</button>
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
          <p class="modal-eyebrow">Equilibrium Lost${d.levelNumber ? ` · Trial ${d.levelNumber}` : ''}</p>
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
            <button type="button" class="brass-btn brass-btn-ghost" data-action="menu">Level Select</button>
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
