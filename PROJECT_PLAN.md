# OrrerySolenoid — Project Development Plan

## 1. Repository Inspection Summary (Phase 01 Baseline)

- **Local Workspace:** `/Users/sikara/Orrery_Solenoid` was initially empty (no existing files, directories, or `.git` metadata).
- **Remote Repository:** `https://github.com/babusikara-debug/OrrerySolenoid.git` existed on GitHub and was reachable/authenticated, with zero existing commits or branches.
- **Git Configuration:** Initialized local repository on branch `main` with `origin` pointed to `https://github.com/babusikara-debug/OrrerySolenoid.git`.
- **Phase 01 Scope Constraint:** No application code, HTML, CSS, or game modules are implemented in Phase 01.

---

## 2. Game Concept

**OrrerySolenoid** is a 2D fantasy-mechanical puzzle game set inside a celestial clockwork astrolabe. The player operates an intricate network of antique brass epicycle arms, magnetic/mechanical solenoids, and rhythmic pin-locks while stabilizing a fragile luminous crystal resting upon a tilting balancing beam.

### Core Fantasy & Loop
- **Planetary Epicycles & Retrograde Motion:** Brass celestial arms orbit central hubs and periodically reverse direction (retrograde phases), shifting solenoid alignment windows and applying torque disturbances to the mechanism.
- **Solenoid Coordination:** The player energizes and aligns solenoid coils connected to epicycle linkages so magnetic pulses reach target pin-locks at the right spatial and temporal alignment.
- **Rhythmic Pin-Lock Activation:** A celestial beat track governs optimal pulse windows. Triggering pin-locks in rhythm advances the lock sequence and stabilizes the mechanism; mistimed triggers introduce beam destabilization.
- **Fragile Crystal & Balancing Beam:** A glowing crystal payload sits on a pivoting brass beam. Tilting forces—from solenoid impulses, retrograde transitions, and missed beats—slide the crystal toward the beam edges. The player must actively counter-tilt or manage load distribution so the crystal neither slides off nor shatters from excessive impact.

### Visual & Aesthetic Direction
- **Palette:** Deep cosmic navy (`#080d1a`–`#101935`), antique brass and brushed gold (`#c89b3c`, `#e8c56d`, `#7a5920`), warm copper coils, and cyan/violet luminous crystal energy.
- **UI & Typography:** Refined serif/mechanical display styling integrated seamlessly with the celestial orrery frame—avoiding generic dashboard boxes.
- **Visual Hierarchy:** Clear contrast between interactive controls (glowing solenoids, active pin-lock rings, beam balance indicators) and atmospheric decorative gears, starfields, and orbital filigree.

---

## 3. Selected Technology Stack

Strictly constrained to standard web technologies with **zero external frameworks or build dependencies**:

- **HTML5:** Semantic document shell and `<canvas>` host surface.
- **CSS3:** Responsive full-viewport layout, fantasy-brass overlay styling, typography, and transitions.
- **Vanilla JavaScript (ES Modules):** Strictly modular ES6+ architecture (`import`/`export`), `requestAnimationFrame` delta-time loop, and clean state/input decoupling.
- **HTML5 Canvas (2D Context):** High-DPI (`devicePixelRatio`) scaled procedural rendering of starfields, brass gears, epicycle arms, solenoid coils, pin-locks, tilting beam, crystal payload, and particle effects.
- **Web Audio API (Vanilla JS, Phase 18):** Procedural metallic clicks, solenoid hums, rhythmic chimes, and crystal resonance without external binary dependencies.
- **Git & GitHub:** Incremental phase-locked version control on `babusikara-debug/OrrerySolenoid`.

---

## 4. Proposed Architecture

The codebase will separate concerns cleanly so rendering, physics/logic, input, configuration, levels, and state management never entangle:

### Planned Directory Structure (to be scaffolded in Phase 02)
```text
Orrery_Solenoid/
├── index.html                  # Entry document hosting canvas & minimal accessible overlays
├── css/
│   └── styles.css              # Fantasy brass/cosmic styling and responsive viewport rules
├── js/
│   ├── main.js                 # Bootstrap, lifecycle wiring, resize & loop initialization
│   ├── config.js               # Tunable constants, palette, physics/timing parameters
│   ├── core/
│   │   ├── stateManager.js     # Game states (MENU, PLAYING, PAUSED, WIN, LOSE) & transitions
│   │   ├── gameLoop.js         # Fixed/clamped delta-time RAF loop with single-instance guard
│   │   ├── inputHandler.js     # Unified keyboard & mouse/pointer mapping (listener-safe)
│   │   └── canvasManager.js    # High-DPI canvas sizing, logical coordinate transform, resize handling
│   ├── systems/
│   │   ├── balanceSystem.js    # Tilting beam torque, crystal sliding physics, fragility checks
│   │   ├── epicycleSystem.js   # Planetary arm kinematics, angular velocity & retrograde reversal
│   │   ├── solenoidSystem.js   # Solenoid energize/alignment logic and coil state transitions
│   │   ├── pinLockSystem.js    # Target lanes, lock progression, hit/miss validation
│   │   ├── rhythmSystem.js     # Beat clock, timing windows (Perfect/Good/Miss), pulse sync
│   │   └── audioVfxSystem.js   # Particles, glow pulses, screen shake, procedural Web Audio
│   ├── rendering/
│   │   ├── backgroundRenderer.js # Cosmic sky, starfield, subtle astrolabe rings & decorative gears
│   │   ├── entityRenderer.js   # Orrery arms, solenoids, pin-locks, tilting beam, crystal
│   │   └── hudRenderer.js      # Canvas-integrated rhythm bar, balance gauge, lock progress & prompts
│   └── levels/
│       ├── levelSchema.js      # Level validation and shared factory helpers
│       ├── level1.js           # Level 1 – Controlled Tutorial configuration
│       └── level2.js           # Level 2 – Complex Dual Target configuration
└── PROJECT_PLAN.md             # Master project plan (this document)
```

### Key Engineering Guardrails
- **Logical Coordinate Space:** Render against a fixed logical aspect ratio (e.g., `1280x720`) scaled smoothly into the viewport with `devicePixelRatio` support, ensuring consistent hitboxes and crisp rendering across window resizes.
- **Single-Instance Listeners & Loop:** Centralize `addEventListener` registration and `requestAnimationFrame` scheduling with teardown/guard flags so restarts and state transitions never stack duplicate handlers or accelerate the loop.
- **Data-Driven Configuration:** Keep timing tolerances, retrograde intervals, beam inertia, and level layouts in `config.js` and `js/levels/` for safe balancing.

---

## 5. Gameplay Requirements

1. **Main Menu:** Atmospheric title screen over animated celestial clockwork with level selection (Level 1 & Level 2) and concise control guide.
2. **Playable Levels:** Two distinct, fully playable puzzle levels with progressive mechanical complexity.
3. **Keyboard & Mouse Interaction:**
   - Mouse click / pointer interaction on solenoid nodes and UI controls.
   - Keyboard controls for beam tilt counter-balancing (e.g., `A`/`D` or `Left`/`Right`), solenoid/lane triggering (`Space`, `J`/`K` or `1`/`2`), pause (`Esc`/`P`), and instant restart (`R`).
4. **HUD Feedback:** Clear live display of crystal stability/balance, rhythm beat indicator, pin-lock completion progress, retrograde warnings, and level status.
5. **Win & Lose States:**
   - **Win:** All required pin-locks in the level are activated in sequence while the crystal remains intact on the beam.
   - **Lose:** Crystal slides off the tilting beam, shatters from excessive impact/instability, or integrity reaches zero.
6. **Instant Restart:** One-action reset from gameplay, pause, win, or lose screens cleanly restoring initial level state.

---

## 6. Two-Level Design

### Level 1 – Controlled Tutorial
- **Objective:** Introduce core mechanics one layer at a time without overwhelming the player.
- **Layout:** Single primary epicycle arm driving a single-lane pin-lock track (`3` sequential pin-locks).
- **Mechanics:**
  - Basic solenoid alignment along one orbital arc.
  - Gentle, predictable retrograde reversal cycle with clear visual warning cues.
  - Moderate tempo beat (`~80 BPM`) with forgiving timing windows.
  - Forgiving beam inertia and wide crystal safety margin so players learn counter-balancing alongside rhythmic triggers.

### Level 2 – Complex Dual Target
- **Objective:** Test simultaneous spatial-rhythmic coordination and active beam stabilization.
- **Layout:** Two split pin-lock lanes (Upper/Lower or Left/Right arcs) fed by dual coupled epicycle arms with offset phase and retrograde cycles (`6` total pin-locks across both lanes).
- **Mechanics:**
  - Multi-solenoid coordination requiring alternating or synchronized activation across both lanes.
  - Desynchronized retrograde reversals creating asymmetric torque impulses on the balancing beam.
  - Faster rhythmic cadence (`~108 BPM`) with tighter Perfect/Good timing windows.
  - Reduced crystal friction / higher beam sensitivity, demanding continuous micro-corrections between pulses.

---

## 7. Complete 20-Phase Roadmap

| Phase | Title | Primary Scope & Deliverables |
| :--- | :--- | :--- |
| **01** | Repository inspection and project planning | Inspect repo/remote, initialize Git if needed, author `PROJECT_PLAN.md`. |
| **02** | Project structure and configuration | Create directory layout, `index.html`, `css/styles.css`, `js/config.js`, and module stubs. |
| **03** | Canvas initialization | Implement `canvasManager.js` with `devicePixelRatio` scaling, resize handling, and logical coordinate mapping. |
| **04** | Game state management | Implement `stateManager.js` (`MENU`, `PLAYING`, `PAUSED`, `WIN`, `LOSE`, level selection, state transitions). |
| **05** | Main game loop | Implement `gameLoop.js` with clamped delta-time RAF loop, pause gating, and duplicate-loop protection. |
| **06** | Game environment and background | Implement `backgroundRenderer.js`: cosmic gradient, parallax starfield, astrolabe rings, decorative brass gears. |
| **07** | Game objects and entity rendering | Implement `entityRenderer.js`: epicycle arms, solenoid coils, pin-locks, tilting beam, and glowing crystal. |
| **08** | Crystal and beam balancing mechanics | Implement `balanceSystem.js`: beam tilt physics, crystal sliding, friction, restoring torque, and edge/impact loss triggers. |
| **09** | Epicycle-arm and retrograde mechanics | Implement `epicycleSystem.js`: nested orbital kinematics, phase angles, and smooth retrograde reversal cycles. |
| **10** | Solenoid interaction system | Implement `solenoidSystem.js`: coil energization, cooldowns, orbital alignment detection, and magnetic pulse firing. |
| **11** | Pin-lock activation system | Implement `pinLockSystem.js`: single/dual lane targets, lock state progression, sequential unlocking, and recoil forces. |
| **12** | Keyboard and mouse controls | Implement `inputHandler.js`: pointer hit-testing in logical coordinates, keyboard bindings, and safe listener lifecycle. |
| **13** | Rhythmic timing mechanics | Implement `rhythmSystem.js`: BPM beat clock, timing window evaluation, combo/stability modifiers, and beat cues. |
| **14** | Level 1 – Controlled Tutorial | Implement `levelSchema.js` and `level1.js` with single-lane tutorial tuning, gentle retrograde, and guided pacing. |
| **15** | Level 2 – Complex Dual Target | Implement `level2.js` with dual split lanes, coupled retrograde arms, faster BPM, and tighter balance physics. |
| **16** | Win, lose and restart conditions | Connect full win/lose evaluation, clean entity/system state reset, and instant restart across all screens. |
| **17** | HUD and game interface | Implement main menu, pause/win/lose overlays, and `hudRenderer.js` (rhythm bar, balance meter, lock counters, tooltips). |
| **18** | Visual effects, animations and audio | Implement `audioVfxSystem.js`: crystal particles, brass sparks, pulse rings, subtle camera shake, and Web Audio synth cues. |
| **19** | Complete testing and bug fixing | Perform thorough gameplay, edge-case, resize, restart, and state-transition verification; resolve all discovered defects. |
| **20** | Final integration, documentation and release | Final polish, comprehensive `README.md` documentation, full end-to-end verification, and release commit. |

---

## 8. GitHub Commit Strategy

1. **One Phase Per Turn:** Only the explicitly requested phase is implemented, verified, committed, and pushed before waiting for authorization.
2. **Pre-Change Inspection:** Always inspect `git status` before starting work; never overwrite or discard uncommitted work.
3. **Scoped Staging:** Stage only files created or modified for the current phase.
4. **Verification Gate:** Run all relevant syntax, structural, or runtime checks prior to committing. Never commit a failed phase.
5. **Commit Format:** Strictly follow `Phase XX: <Description>` (for Phase 01: `Phase 01: Project inspection and planning`).
6. **Remote Integrity:** Push to `origin main` after each verified phase. Never force-push (`--force`) and never amend or rewrite prior phase commits.
