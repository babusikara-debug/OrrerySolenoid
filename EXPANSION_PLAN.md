# OrrerySolenoid — Five-Level Expansion Plan (Phases 21–30)

## 1. Phase 21 Audit Summary

### 1.1 Existing Codebase Baseline (Phase 20 `8830f97`)
All 23 Phase 20 files in `/Users/sikara/Orrery_Solenoid` were audited and verified intact (`node tests/verifyAll.mjs`: 8/8 suites passing; byte-for-byte match against commit `8830f97`):

- **Core Engine (`js/core/`):**
  - `CanvasManager` (`canvasManager.js`): High-DPI (`MAX_DPR: 2`), `1280x720` logical scaling, resize handling, `clientToLogical()` pointer mapping.
  - `GameLoop` (`gameLoop.js`): Single-instance `requestAnimationFrame` loop with `0.05s` delta clamping and visibility timestamp reset.
  - `StateManager` (`stateManager.js`): `MENU`, `PLAYING`, `PAUSED`, `WIN`, `LOSE` transitions and completion tracking. **Audit gap:** `supportedLevels` is hard-coded to `Set([1, 2])` and there is no unlock state or `localStorage` persistence.
  - `InputHandler` (`inputHandler.js`): Unified keyboard + mouse controls. **Audit gap:** `CONFIG.INPUT` only maps two trigger lanes (`TRIGGER_PRIMARY` `Space`/`J`/`1`, `TRIGGER_SECONDARY` `K`/`2`); needs `TRIGGER_TERTIARY` (`L`/`3`) and optional 4th lane (`U`/`4`) for 3+ solenoid networks.
- **Gameplay Systems (`js/systems/`):**
  - `BalanceSystem` (`balanceSystem.js`): Tilting beam torque, crystal sliding, edge danger drain, shatter/fall-off checks; already accepts per-level `balance` overrides.
  - `EpicycleSystem` (`epicycleSystem.js`): Supports N arms with independent radii, speeds, prograde/retrograde durations, phase offsets, and torque jolts. **Audit extension:** Add optional multi-stage / chaotic retrograde phase cycling for Level 4 without altering Levels 1–2.
  - `SolenoidSystem` (`solenoidSystem.js`): Supports N solenoids with `armId` and `lane` bindings and pointer hit-testing. **Audit extension:** Support optional multi-arm triggers (`armIds`) or interconnected sync/cascade metadata for Levels 3 and 5.
  - `PinLockSystem` (`pinLockSystem.js`): Supports N lanes and sequential lock ordering (`order`). **Audit extension:** Support optional synchronized multi-lane windows or timed resonance locks for Levels 3 and 5.
  - `RhythmSystem` (`rhythmSystem.js`): BPM beat clock, `[1, 0, ...]` pattern arrays, `PERFECT`/`GOOD`/`MISS` grading, and per-lane beat consumption. Ready for syncopated patterns in Levels 3–5.
  - `AudioVfxSystem` (`audioVfxSystem.js`): Pooled particles, rings, quadratic solenoid-to-lock arcs, camera shake, and procedural Web Audio synth. Ready for level-specific visual polish in Phase 28.
- **Rendering & Interface (`js/rendering/`, `css/styles.css`):**
  - `BackgroundRenderer`, `EntityRenderer`, `HudRenderer`: Already support variable arms, solenoids, and pin-lock lanes; `HudRenderer` displays level number/name, lock pips, crystal resonance, retrograde banners, and BPM rhythm rail.
  - `UiOverlay` (`uiOverlay.js`) & `styles.css`: `.level-grid` uses a 2-column layout tailored for 2 cards. Must expand in Phase 27 to a responsive 5-trial selection layout with locked/unlocked/completed states.
- **Levels (`js/levels/`):**
  - `levelSchema.js`: Validates arms, solenoids, pin-lock lane matching, BPM, and balance config.
  - `level1.js` (`LEVEL_1`, 78 BPM, 1 arm, 1 solenoid, 3 locks) and `level2.js` (`LEVEL_2`, 108 BPM, 2 arms, 2 solenoids, 6 locks) remain preserved.

### 1.2 Git Repository Audit Finding (Action Required Before Pushing Phase 21)
Inspection of `.git` and remotes revealed an environment contamination issue from an unrelated project (`-Pollinator-Path`):
- Active branch is `pollinator-path` (`042cb31`) and `origin` currently points to `https://github.com/babusikara-debug/-Pollinator-Path.git`.
- Local `main` (`e7f4325`) and remote `https://github.com/babusikara-debug/OrrerySolenoid.git` (`8633428`) have unrelated Pollinator Path commits (`8633428`, `e7f4325`) stacked on top of OrrerySolenoid Phase 20 (`8830f97`).
- Per Section 4 (*Never force-push or rewrite previous commits* and *Preserve existing uncommitted changes*), Phase 21 does **not** alter `pollinator-path`, rewrite history, or push to `-Pollinator-Path.git`. Repository remote/branch restoration must be confirmed before pushing Phase 21 to `OrrerySolenoid.git`.

---

## 2. Five-Level Expansion Architecture

### 2.1 Core Architectural Principles
1. **Preserve Existing Stack & Behavior:** Keep HTML5, CSS3, Vanilla ES Modules, HTML5 Canvas 2D, and Web Audio API with zero external libraries. Keep `LEVEL_1` and `LEVEL_2` mechanics intact.
2. **Data-Driven Level Modules:** Add `js/levels/level3.js`, `js/levels/level4.js`, and `js/levels/level5.js`, validated by an extended `levelSchema.js` and registered in a shared `LEVELS` registry (`[1..5]`).
3. **Extended Control Mapping (Backward-Compatible):**
   - `A`/`D` or `ArrowLeft`/`ArrowRight`: Tilt balancing beam (plus pointer hold on beam).
   - `J`/`Digit1`: Lane 0 solenoid; `K`/`Digit2`: Lane 1 solenoid; `L`/`Digit3`: Lane 2 solenoid; `U`/`Digit4`: Lane 3 solenoid (when present).
   - `Space`: Context-smart trigger prioritizing any aligned solenoid whose lane has an active locked pin on an active beat.
   - Mouse click: Direct click on any solenoid coil on canvas.
4. **Local Progression & Unlocking (Zero Backend):**
   - Store unlocked/completed progression in `localStorage` under a versioned key (e.g., `orrery_solenoid_progress_v1`) with graceful in-memory fallback when `localStorage` is unavailable (e.g., headless tests or restricted storage).
   - Level 1 is unlocked initially; winning Level $N$ unlocks Level $N+1$ (`1 -> 2 -> 3 -> 4 -> 5`) and marks Level $N$ completed.

---

## 3. Detailed Level Design (Levels 3, 4, and 5)

### Level 3 – Triple Synchronization (Phase 22)
- **Theme & Objective:** Coordinate three interconnected solenoid coils arranged in a celestial triad around the central hub while maintaining beam equilibrium.
- **Arm & Solenoid Topology:**
  - **3 Solenoids:** Left (`lane: 0`, `1 / J`), Top-Center (`lane: 2`, `3 / L`), Right (`lane: 1`, `2 / K`) wired to **2 coupled epicycle arms** (or 3 phase-spaced epicycle sweeps) so alignment windows cascade around the triangle.
  - **Triple Synchronization Mechanic:** `9` pin-locks (`3` per lane across 3 arcs) where completing a synchronization tier requires pulsing the active triad in sequence, with optional `syncWindow` bonus stability when lanes harmonize cleanly within consecutive beats.
- **Rhythm & Balance:**
  - Tempo: `114 BPM` with syncopated `[1, 1, 1, 0]` or `[1, 1, 1, 1]` phrasing, `0.07s` Perfect / `0.135s` Good windows.
  - Balance: Moderate-tight (`GRAVITY_SLIDE_ACCEL: 545`, `CRYSTAL_FRICTION: 2.05`, `SAFE_ZONE_RATIO: 0.83`), moderate triad recoil impulses (`±0.22`).

### Level 4 – Retrograde Chaos (Phase 23)
- **Theme & Objective:** Survive erratic, overlapping planetary reversals and changing rotation directions while locking down dynamic celestial targets.
- **Arm & Solenoid Topology:**
  - **3 Epicycle Arms** with contrasting speeds, opposing initial rotations, and rapid, staggered retrograde cycles (`progradeDurationSec: 3.4–4.2s`, `retrogradeDurationSec: 2.2–3.0s`, higher `retrogradeMultiplier: -1.35`).
  - **3 Solenoids** (`lanes 0, 1, 2`) fed by arms whose direction flips change which solenoid aligns next, creating shifting alignment order.
  - **Dynamic Pin-Lock Challenge:** `9` pin-locks across 3 lanes, with stronger retrograde torque jolts (`±0.34`) and dynamic continuous lateral torque during multi-arm retrograde overlap.
- **Rhythm & Balance:**
  - Tempo: `120 BPM` with `[1, 1, 0, 1]` rhythmic cadence, `0.068s` Perfect / `0.13s` Good windows.
  - Balance: Advanced crystal sensitivity (`GRAVITY_SLIDE_ACCEL: 575`, `CRYSTAL_FRICTION: 1.95`, `CRYSTAL_WEIGHT_TORQUE: 1.15`, `SAFE_ZONE_RATIO: 0.81`).

### Level 5 – Celestial Master Challenge (Phase 24)
- **Theme & Objective:** The grand clockwork finale combining interconnected solenoid networks, simultaneous multi-lane targets, complex rhythm, and tight crystal mastery.
- **Arm & Solenoid Topology:**
  - **4 Interconnected Solenoids** (`lanes 0, 1, 2, 3` in a cardinal/quadrant astrolabe ring: `1/J`, `2/K`, `3/L`, `4/U` + `Space` + Mouse Click) driven by **3 multi-speed epicycle arms** (shared outer arm feeding opposing nodes + inner counter-rotating arms).
  - **12 Pin-Locks** (`3` per lane across 4 arcs) with simultaneous active targets across opposing lanes and coupled retrograde transitions.
- **Rhythm & Balance:**
  - Tempo: `126 BPM` with `[1, 1, 1, 0, 1, 1, 0, 1]` master phrase, `0.065s` Perfect / `0.125s` Good windows.
  - Balance: Master tuning (`GRAVITY_SLIDE_ACCEL: 600`, `CRYSTAL_FRICTION: 1.85`, `CRYSTAL_WEIGHT_TORQUE: 1.22`, `EDGE_DRAIN_RATE: 38`, `SAFE_ZONE_RATIO: 0.80`) balanced so skilled counter-tilting and `PERFECT` crystal stabilization keep completion fair.

---

## 4. Phase 21–30 Continuation Roadmap

| Phase | Title | Planned Scope & Key Files |
| :--- | :--- | :--- |
| **21** | Five-level expansion architecture | Audit Phase 20 codebase & Git state; author `EXPANSION_PLAN.md` (no gameplay edits). |
| **22** | Level 3 - Triple Synchronization | Extend `CONFIG.INPUT`/`InputHandler` (`L`/`3`), add triad sync support if needed, create `js/levels/level3.js`, register Level 3. |
| **23** | Level 4 - Retrograde Chaos | Enhance `EpicycleSystem` multi-arm chaotic reversal support, create `js/levels/level4.js`, register Level 4. |
| **24** | Level 5 - Celestial Master Challenge | Extend `CONFIG.INPUT` (`U`/`4`) & interconnected multi-arm solenoid network, create `js/levels/level5.js`, register Level 5. |
| **25** | Five-level progression and difficulty balancing | Tune progression curve across Levels 1–5, level-specific objective telemetry, difficulty badges, and verified playthrough durations. |
| **26** | Level unlocking system | Implement `StateManager` 5-level unlock rules (`1` unlocked initially; `N` unlocks `N+1`) with safe `localStorage` persistence and reset/guard logic. |
| **27** | Five-level selection interface | Upgrade `UiOverlay` and `css/styles.css` to a 5-trial celestial selection screen with locked/unlocked/completed indicators and seamless navigation. |
| **28** | Advanced gameplay and visual polish | Add level-themed visual effects, sync/retrograde animations, transition polish, enriched procedural Web Audio cues, and render performance checks. |
| **29** | Five-level testing and bug fixing | Expand `tests/verifyAll.mjs` to test all 5 levels independently (loading, controls, unlocking, win/lose/restart, resize) and resolve all defects. |
| **30** | Final integration and release | Final 5-level regression verification, code cleanup, update `README.md` & roadmap, and release commit on `OrrerySolenoid.git`. |
