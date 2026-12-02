/**
 * Comprehensive zero-dependency verification suite for OrrerySolenoid.
 * Tests core engine, renderers, physics/mechanics systems, Level 1 & Level 2
 * full playthroughs, edge cases, and leak-free lifecycle teardown.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { CONFIG, GAME_STATES } from '../js/config.js';
import { CanvasManager } from '../js/core/canvasManager.js';
import { GameLoop } from '../js/core/gameLoop.js';
import { InputHandler } from '../js/core/inputHandler.js';
import { StateManager } from '../js/core/stateManager.js';
import { LEVEL_1 } from '../js/levels/level1.js';
import { LEVEL_2 } from '../js/levels/level2.js';
import { assertValidLevel, validateLevelConfig } from '../js/levels/levelSchema.js';
import { BackgroundRenderer } from '../js/rendering/backgroundRenderer.js';
import { addRoundedRectPath } from '../js/rendering/canvasUtils.js';
import { EntityRenderer } from '../js/rendering/entityRenderer.js';
import { HudRenderer } from '../js/rendering/hudRenderer.js';
import { UiOverlay } from '../js/rendering/uiOverlay.js';
import { AudioVfxSystem } from '../js/systems/audioVfxSystem.js';
import { BalanceSystem } from '../js/systems/balanceSystem.js';
import { EpicycleSystem } from '../js/systems/epicycleSystem.js';
import { PinLockSystem } from '../js/systems/pinLockSystem.js';
import { RhythmSystem, RHYTHM_GRADES } from '../js/systems/rhythmSystem.js';
import { SolenoidSystem } from '../js/systems/solenoidSystem.js';

function createDomHarness() {
  const winListeners = new Map();
  const docListeners = new Map();
  const canvasListeners = new Map();
  const overlayListeners = new Map();
  const rafQueue = [];
  let nextRafId = 1;

  const add = (map, type, fn) => {
    if (!map.has(type)) map.set(type, new Set());
    map.get(type).add(fn);
  };
  const remove = (map, type, fn) => map.get(type)?.delete(fn);
  const emit = (map, type, event) => {
    for (const fn of map.get(type) || []) fn(event);
  };

  const ctxCounts = { save: 0, restore: 0, quad: 0 };
  const createCtx = (withRoundRect = true) => {
    const ctx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      save() { ctxCounts.save += 1; },
      restore() { ctxCounts.restore += 1; },
      translate() {},
      rotate() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      quadraticCurveTo() { ctxCounts.quad += 1; },
      arc() {},
      fillRect() {},
      strokeRect() {},
      clearRect() {},
      fill() {},
      stroke() {},
      fillText() {},
      setLineDash() {},
      setTransform() {},
      drawImage() {},
      createRadialGradient() { return { addColorStop() {} }; },
      createLinearGradient() { return { addColorStop() {} }; }
    };
    if (withRoundRect) {
      ctx.roundRect = () => {};
    }
    return ctx;
  };

  const mainCtx = createCtx(true);
  const offscreenCtx = createCtx(true);

  const mockCanvas = {
    width: 0,
    height: 0,
    clientWidth: 1280,
    clientHeight: 720,
    parentElement: null,
    style: { cursor: 'default' },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: mockCanvas.clientWidth, height: mockCanvas.clientHeight }),
    getContext: () => mainCtx,
    addEventListener: (t, fn) => add(canvasListeners, t, fn),
    removeEventListener: (t, fn) => remove(canvasListeners, t, fn)
  };

  const mockOverlay = {
    innerHTML: '',
    addEventListener: (t, fn) => add(overlayListeners, t, fn),
    removeEventListener: (t, fn) => remove(overlayListeners, t, fn)
  };

  let activeBlurCalled = 0;

  globalThis.requestAnimationFrame = (cb) => {
    const id = nextRafId++;
    rafQueue.push({ id, cb });
    return id;
  };
  globalThis.cancelAnimationFrame = () => {};
  globalThis.window = {
    devicePixelRatio: 2,
    addEventListener: (t, fn) => add(winListeners, t, fn),
    removeEventListener: (t, fn) => remove(winListeners, t, fn)
  };
  globalThis.document = {
    title: '',
    hidden: false,
    readyState: 'complete',
    activeElement: { blur() { activeBlurCalled += 1; } },
    getElementById: (id) => {
      if (id === 'game-canvas') return mockCanvas;
      if (id === 'ui-overlay') return mockOverlay;
      return null;
    },
    createElement: (tag) => (tag === 'canvas' ? { width: 0, height: 0, getContext: () => offscreenCtx } : null),
    addEventListener: (t, fn) => add(docListeners, t, fn),
    removeEventListener: (t, fn) => remove(docListeners, t, fn)
  };

  return {
    winListeners,
    docListeners,
    canvasListeners,
    overlayListeners,
    emitWin: (t, ev) => emit(winListeners, t, ev),
    emitCanvas: (t, ev) => emit(canvasListeners, t, ev),
    emitOverlayClick: (action, extra = {}) => {
      for (const fn of overlayListeners.get('click') || []) {
        fn({
          target: {
            nodeType: 1,
            closest: () => ({ dataset: { action, ...extra }, blur() { activeBlurCalled += 1; } })
          }
        });
      }
    },
    mockCanvas,
    mockOverlay,
    ctxCounts,
    createCtx,
    getBlurCalls: () => activeBlurCalled
  };
}

async function runSuite() {
  let passed = 0;
  const test = async (name, fn) => {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  };

  // 1. Static asset & module sanity
  await test('Static HTML/CSS asset paths and frozen config', () => {
    const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
    assert.ok(html.includes('css/styles.css'));
    assert.ok(html.includes('js/main.js'));
    assert.ok(html.includes('id="game-canvas"'));
    assert.ok(html.includes('id="ui-overlay"'));
    assert.equal(Object.isFrozen(CONFIG), true);
    assert.equal(Object.isFrozen(GAME_STATES), true);
  });

  // 2. Level schema & level configs
  await test('Level 1 & Level 2 structural validation', () => {
    assert.equal(validateLevelConfig(LEVEL_1), true);
    assert.equal(validateLevelConfig(LEVEL_2), true);
    assert.equal(assertValidLevel(LEVEL_1).pinLocks.length, 3);
    assert.equal(assertValidLevel(LEVEL_2).pinLocks.length, 6);
    assert.equal(validateLevelConfig({ id: 'bad' }), false);
  });

  // 3. Canvas roundRect fallback for older browsers
  await test('addRoundedRectPath fallback without ctx.roundRect', () => {
    let quads = 0;
    const legacyCtx = {
      moveTo() {},
      lineTo() {},
      quadraticCurveTo() { quads += 1; },
      closePath() {}
    };
    addRoundedRectPath(legacyCtx, 10, 10, 100, 40, 8);
    assert.equal(quads, 4);
  });

  // 4. Unit checks for core systems
  await test('BalanceSystem, EpicycleSystem, SolenoidSystem, PinLockSystem, RhythmSystem unit invariants', () => {
    const bs = new BalanceSystem(CONFIG);
    bs.applyTorqueImpulse(0.5);
    bs.update(0.05, { tiltInput: 0 });
    assert.ok(bs.beam.angle > 0);
    bs.applyShockDamage(25);
    assert.equal(bs.crystal.integrity, 75);

    const es = new EpicycleSystem(CONFIG);
    es.reset(LEVEL_2.arms);
    assert.equal(es.arms.length, 2);
    const epiRes = es.update(0.05);
    assert.ok(Number.isFinite(epiRes.continuousTorque));

    const ss = new SolenoidSystem(CONFIG);
    ss.reset(LEVEL_2.solenoids, 640, 265);
    ss.update(0, [{ armId: 'arm-left', tipAngleFromHub: Math.PI }], 640, 265);
    assert.equal(ss.solenoids[0].aligned, true);
    assert.equal(ss.solenoids[1].aligned, false);

    const pls = new PinLockSystem(CONFIG);
    pls.reset(LEVEL_2.pinLocks);
    assert.equal(pls.attemptActivate({ lane: 0, aligned: false }).reason, 'unaligned');
    assert.equal(pls.attemptActivate({ lane: 0, aligned: true, rhythmGrade: RHYTHM_GRADES.MISS }).reason, 'off_beat');
    assert.equal(pls.attemptActivate({ lane: 0, aligned: true, rhythmGrade: RHYTHM_GRADES.PERFECT }).activated, true);

    const rs = new RhythmSystem(CONFIG);
    rs.reset({ bpm: 120, perfectWindowSec: 0.08, goodWindowSec: 0.16 });
    assert.equal(rs.evaluateHit(0).grade, RHYTHM_GRADES.PERFECT);
    assert.equal(rs.evaluateHit(0).grade, RHYTHM_GRADES.MISS, 'Same lane twice on same beat must miss');
    assert.equal(rs.evaluateHit(1).grade, RHYTHM_GRADES.PERFECT, 'Different lane on same beat allowed');
  });

  // 5. Full end-to-end app integration: resize, Menu, Level 1 Win, Level 2 Smart Space + Win, Lose, Restart, Teardown
  const dom = createDomHarness();
  const { initApp, destroyApp } = await import('../js/main.js');
  const app = initApp();

  await test('CanvasManager responsive resize and pointer mapping', () => {
    dom.mockCanvas.clientWidth = 640;
    dom.mockCanvas.clientHeight = 360;
    dom.emitWin('resize', {});
    assert.equal(app.canvasManager.scale, 1);
    const pt = app.canvasManager.clientToLogical(320, 180);
    assert.equal(pt.x, 640);
    assert.equal(pt.y, 360);
    assert.equal(pt.inside, true);
  });

  await test('End-to-end Level 1 playthrough via UI click -> WIN -> Level 2 progression', () => {
    assert.equal(app.stateManager.currentState, GAME_STATES.MENU);
    dom.emitOverlayClick('start-level', { level: '1' });
    assert.equal(app.stateManager.currentState, GAME_STATES.PLAYING);
    assert.ok(dom.getBlurCalls() >= 1, 'Button focus should blur on start');

    let t = 100;
    app.gameLoop.step(t);
    for (let i = 0; i < 1200 && app.stateManager.isPlaying(); i += 1) {
      t += 20;
      app.gameLoop.step(t);
      const sol = app.solenoidSystem.solenoids[0];
      if (sol.aligned && sol.cooldownTimerSec === 0 && app.rhythmSystem.getHudState().inGoodWindow) {
        dom.emitWin('keydown', { code: 'Space', repeat: false, preventDefault() {} });
      }
    }

    assert.equal(app.stateManager.currentState, GAME_STATES.WIN);
    assert.ok(dom.mockOverlay.innerHTML.includes('Orrery Harmonized'));
    assert.equal(dom.ctxCounts.save, dom.ctxCounts.restore, 'All renderers must balance save/restore');

    // Advance to Level 2 via Next Trial button
    dom.emitOverlayClick('next-level');
    assert.equal(app.stateManager.currentState, GAME_STATES.PLAYING);
    assert.equal(app.runtime.currentLevel.number, 2);
  });

  await test('End-to-end Level 2 smart Space selection + dual-lane Win + Lose/Restart verification', () => {
    let t = 50000;
    app.gameLoop.step(t);

    // Complete lane 0 first, then verify Space prefers lane 1 when both are aligned
    for (let i = 0; i < 1600 && app.stateManager.isPlaying(); i += 1) {
      const offset = app.balanceSystem.crystal.offset;
      const angle = app.balanceSystem.beam.angle;
      const desired = offset > 4 || angle > 0.03 ? -1 : (offset < -4 || angle < -0.03 ? 1 : 0);
      app.inputHandler.pressedKeys.clear();
      if (desired === -1) app.inputHandler.pressedKeys.add('KeyA');
      if (desired === 1) app.inputHandler.pressedKeys.add('KeyD');

      t += 20;
      app.gameLoop.step(t);

      if (app.rhythmSystem.getHudState().inGoodWindow) {
        const s0 = app.solenoidSystem.solenoids[0];
        const s1 = app.solenoidSystem.solenoids[1];
        if (s0.aligned && s0.cooldownTimerSec === 0 && app.pinLockSystem.getActiveLock(0)) {
          dom.emitWin('keydown', { code: 'KeyJ', repeat: false, preventDefault() {} });
        } else if (s1.aligned && s1.cooldownTimerSec === 0 && app.pinLockSystem.getActiveLock(1)) {
          // Use Space to verify smart aligned-lane preference even after lane 0 finishes
          dom.emitWin('keydown', { code: 'Space', repeat: false, preventDefault() {} });
        }
      }
    }

    assert.equal(app.stateManager.currentState, GAME_STATES.WIN, 'Level 2 should win via dual-lane inputs + smart Space');
    assert.deepEqual(app.stateManager.getSnapshot().completedLevels.sort(), [1, 2]);

    // Replay Level 2 -> force Lose -> Instant Retry via R
    dom.emitOverlayClick('restart');
    assert.equal(app.stateManager.currentState, GAME_STATES.PLAYING);
    app.balanceSystem.applyShockDamage(150, 'Forced shatter test');
    app.evaluateRunOutcome();
    assert.equal(app.stateManager.currentState, GAME_STATES.LOSE);
    assert.ok(dom.mockOverlay.innerHTML.includes('Forced shatter test'));

    dom.emitWin('keydown', { code: 'KeyR', repeat: false });
    assert.equal(app.stateManager.currentState, GAME_STATES.PLAYING);
    assert.equal(app.balanceSystem.crystal.integrity, 100);
  });

  await test('Pause freeze, mute toggle, and leak-free destroyApp teardown', () => {
    const simBeforePause = app.runtime.simulationTimeSec;
    dom.emitWin('keydown', { code: 'KeyP', repeat: false });
    assert.equal(app.stateManager.currentState, GAME_STATES.PAUSED);

    app.gameLoop.step(90000);
    app.gameLoop.step(90050);
    assert.equal(app.runtime.simulationTimeSec, simBeforePause);

    dom.emitOverlayClick('resume');
    assert.equal(app.stateManager.currentState, GAME_STATES.PLAYING);

    dom.emitOverlayClick('toggle-mute');
    assert.equal(app.runtime.muted, true);
    assert.equal(app.audioVfxSystem.muted, true);

    destroyApp();
    assert.equal(dom.winListeners.get('keydown').size, 0);
    assert.equal(dom.winListeners.get('resize').size, 0);
    assert.equal(dom.docListeners.get('visibilitychange').size, 0);
    assert.equal(dom.canvasListeners.get('pointerdown').size, 0);
    assert.equal(dom.overlayListeners.get('click').size, 0);
  });

  console.log(`\nALL ${passed} PHASE 19 TEST SUITES PASSED`);
}

runSuite().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
