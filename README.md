# OrrerySolenoid

**OrrerySolenoid** (`v2.0.0`) is a 2D fantasy-mechanical puzzle game built with **HTML5, CSS3, Vanilla JavaScript (ES Modules), HTML5 Canvas 2D, and Web Audio API**—with zero external frameworks or build dependencies.

Inside a celestial brass astrolabe, you must balance a fragile glowing crystal upon a tilting beam, anticipate epicycle arms as they sweep and reverse into retrograde motion, and energize interconnected copper solenoid coils in rhythm to harmonize sequential and tiered pin-locks across **five escalating trials**.

---

## How to Play

1. **Stabilize the Crystal:** Hold `A` / `D` (`←` / `→`) or press/hold the left or right side of the brass beam to keep the luminous crystal centered within the amber safety zone.
2. **Watch Epicycle Alignment:** Brass planetary arms orbit the central sun-hub and sweep past copper solenoid coils (`1`–`4`). When an arm tip enters a solenoid's alignment tolerance arc, its conduit and coil ring glow cyan/gold.
3. **Pulse on the Celestial Beat:** Energize an aligned solenoid as the beat orbs converge on the center diamond of the bottom rhythm bar.
   - `PERFECT` timing heals `+4%` crystal integrity and scales harmonic streak pitch.
   - `GOOD` timing unlocks the active pin-lock cleanly.
   - Firing while unaligned (`MISFIRE`, `-6%`) or off-beat (`OFF BEAT`, `-8%`) jars the crystal and applies recoil torque.
4. **Master Tiered Sync & Retrograde Storms:**
   - **Sequential Trials (`01`, `02`, `04`):** Each lane unlocks its pin-locks independently in order.
   - **Tiered Sync Trials (`03`, `05`):** Every active lane must complete the current harmonic tier before all lanes advance to the next tier (`+5%` stability bonus per completed tier).
   - **Retrograde Warnings:** Amber joint rings and HUD alerts warn `1.2s` before an arm reverses spin and imparts a torque jolt.
5. **Sequential Progression:** Trial 01 starts unlocked; completing each trial unlocks the next (`01 → 02 → 03 → 04 → 05`) and saves progress locally in browser `localStorage` (`orrery_solenoid_progress_v1`).

---

## Playable Trials

### Trial 01 — Controlled Tutorial (`Initiate`)
- **Layout:** `1` primary epicycle arm and `1` solenoid (`Solenoid 1`) feeding **3 sequential pin-locks**.
- **Tempo:** `78 BPM` (`[1, 1, 1, 1]` cadence · `0.10s` Perfect / `0.20s` Good).
- **Retrograde:** Gentle, predictable cycle (`8.5s` prograde / `3.2s` retrograde).
- **Balance:** Forgiving beam damping and wide `90%` crystal safety margin.

### Trial 02 — Complex Dual Target (`Adept`)
- **Layout:** `2` coupled counter-rotating epicycle arms and `2` opposing solenoids (`Solenoid 1`, `Solenoid 2`) feeding **6 sequential pin-locks** across 2 lanes.
- **Tempo:** `108 BPM` (`[1, 1, 1, 1]` cadence · `0.075s` Perfect / `0.145s` Good).
- **Retrograde:** Out-of-phase reversals (`2.5s` phase offset) creating asymmetric torque jolts.
- **Balance:** Faster gravity slide, lower friction, and `84%` safety margin.

### Trial 03 — Triple Synchronization (`Harmonic`)
- **Layout:** `2` coupled arms and `3` interconnected solenoids (Left, Right, and shared Apex `armIds`) feeding **9 tiered pin-locks** (3 triad tiers across 3 lanes).
- **Tempo:** `114 BPM` (`[1, 1, 1, 0]` syncopated cadence · `0.072s` Perfect / `0.14s` Good).
- **Mechanics:** All 3 lanes must lock tier `k` before advancing to tier `k+1` (`+5%` resonance bonus on tier completion).

### Trial 04 — Retrograde Chaos (`Tempest`)
- **Layout:** `3` staggered planetary epicycle arms feeding `3` multi-arm solenoids across **9 sequential pin-locks**.
- **Tempo:** `120 BPM` (`[1, 1, 0, 1]` cadence · `0.068s` Perfect / `0.132s` Good).
- **Retrograde:** Rapid staggered cycles (`3.2s–4.0s` prograde / `2.3s–2.5s` retrograde) with primary and secondary direction reversals (`secondaryRetrogradeMultiplier`) shifting alignment order dynamically.

### Trial 05 — Celestial Master Challenge (`Master`)
- **Layout:** `3` counter-rotating arms and `4` interconnected cardinal solenoids (`Left`, `Right`, `Apex`, `Nadir`) driving **12 tiered pin-locks** (3 convergence tiers across 4 lanes).
- **Tempo:** `126 BPM` (`[1, 1, 1, 0, 1, 1, 0, 1]` 8-beat phrase · `0.065s` Perfect / `0.125s` Good).
- **Balance:** Master beam inertia (`595` slide acceleration, `80%` safety margin) requiring sharp counter-tilting and triad/quadrant rhythm mastery.

---

## Controls

| Action | Keyboard | Mouse / Pointer |
| :--- | :--- | :--- |
| **Tilt / Counter-Balance Beam** | `A` / `D` or `←` / `→` | Press & hold left or right side of the brass beam |
| **Pulse Best Aligned Coil** | `Space` | Click any aligned solenoid coil |
| **Pulse Solenoid 1 (Lane 0)** | `1` or `J` | Click `Solenoid 1` coil |
| **Pulse Solenoid 2 (Lane 1)** | `2` or `K` | Click `Solenoid 2` coil |
| **Pulse Solenoid 3 (Lane 2)** | `3` or `L` | Click `Solenoid 3` coil |
| **Pulse Solenoid 4 (Lane 3)** | `4` or `U` | Click `Solenoid 4` coil |
| **Pause / Resume** | `P` or `Escape` | Click `Pause [P]` / `Resume` |
| **Instant Restart** | `R` | Click `Restart [R]` or `Instant Retry [R]` |
| **Return to Level Select** | — | Click `Levels` (in-game) or `Level Select` (modals) |
| **Mute / Unmute Audio** | — | Click `Sound: On/Off` |

---

## Running Locally

Because OrrerySolenoid uses native ES Modules (`<script type="module">`), serve the directory over a local HTTP server rather than opening `index.html` via `file://`:

```bash
python3 -m http.server 8080
```

Then open **http://localhost:8080** in any modern desktop or mobile browser.

---

## Verification & Testing

Run the zero-dependency automated verification suite (Node.js 18+):

```bash
node tests/verifyAll.mjs
```

The 12-suite verification harness tests:
- Static HTML/CSS integrity and frozen runtime config
- All five level schemas (`level1.js`–`level5.js`) and monotonic progression curve (`verifyProgressionCurve`)
- Core invariants (`BalanceSystem`, `EpicycleSystem`, `SolenoidSystem`, `PinLockSystem` sequential + tiered sync, `RhythmSystem`, `canvasUtils` fallback)
- Responsive DPR scaling, aspect-ratio letterboxing (`1280×720`, `640×360`, `1920×1080`, `390×844`), and pointer mapping
- Sequential unlocking guards, `localStorage` persistence, and 5-level menu UI state rendering
- Full end-to-end automated playthroughs of **Levels 1, 2, 3, 4, and 5**, win/lose/restart loops, pause freeze, mute toggle, balanced canvas `save()`/`restore()`, performance bounds, zero console errors, and leak-free listener teardown.

---

## Architecture

```text
Orrery_Solenoid/
├── index.html                        # Entry HTML5 shell & #game-canvas / #ui-overlay stage
├── css/
│   └── styles.css                    # Responsive 16:9 viewport, 5-trial grid & brass modal/HUD CSS
├── js/
│   ├── main.js                       # Application bootstrap, 5-level runtime coordinator & loop
│   ├── config.js                     # Immutable palette, physics, timing, input & version config
│   ├── core/
│   │   ├── canvasManager.js          # High-DPI backing store, resize handling, logical mapping
│   │   ├── gameLoop.js               # Single-instance RAF loop with clamped dt & visibility guard
│   │   ├── inputHandler.js           # Unified keyboard (4 lanes + tilt) & pointer input handler
│   │   └── stateManager.js           # FSM (MENU, PLAYING, PAUSED, WIN, LOSE) & unlock persistence
│   ├── levels/
│   │   ├── levelSchema.js            # Structural validation & progression curve verification
│   │   ├── level1.js                 # Trial 01 – Controlled Tutorial
│   │   ├── level2.js                 # Trial 02 – Complex Dual Target
│   │   ├── level3.js                 # Trial 03 – Triple Synchronization
│   │   ├── level4.js                 # Trial 04 – Retrograde Chaos
│   │   └── level5.js                 # Trial 05 – Celestial Master Challenge
│   ├── rendering/
│   │   ├── canvasUtils.js            # Shared 2D path helpers (addRoundedRectPath fallback)
│   │   ├── backgroundRenderer.js     # Cached cosmic backdrop, precomputed gears & level atmospheres
│   │   ├── entityRenderer.js         # Orrery hub, conduits, epicycles, solenoids, locks, crystal
│   │   ├── hudRenderer.js            # Canvas HUD: phase plate, integrity bar, BPM rhythm rail
│   │   └── uiOverlay.js              # Five-trial menu, progression strip, Pause, Win & Lose modals
│   └── systems/
│       ├── balanceSystem.js          # Tilting beam torque, crystal slide & shatter physics
│       ├── epicycleSystem.js         # Multi-arm kinematics & primary/secondary retrograde cycles
│       ├── solenoidSystem.js         # Single/multi-arm coil alignment, cooldowns & hit-testing
│       ├── pinLockSystem.js          # Sequential and tiered-sync pin-lock progression
│       ├── rhythmSystem.js           # BPM clock, beat pattern phasing & per-lane hit evaluation
│       └── audioVfxSystem.js         # Pooled particles/rings/arcs/callouts, shake & Web Audio synth
├── tests/
│   └── verifyAll.mjs                 # 12-suite five-level integration & regression test suite
├── EXPANSION_PLAN.md                 # Phases 21–30 five-level expansion blueprint & roadmap
├── PROJECT_PLAN.md                   # Original Phases 01–20 blueprint
└── README.md                         # Release documentation (v2.0.0)
```

---

## Development Roadmap

| Range | Scope | Status | Summary |
| :--- | :--- | :--- | :--- |
| **Phases 01–20** | Core Two-Level Release (`v1.0.0`) | Completed | Repository bootstrap, 1280×720 DPR canvas engine, physics/epicycle/solenoid/rhythm/pin-lock systems, procedural audio/VFX, Level 1 & Level 2, UI overlays, and initial release (`8830f97`). |
| **Phase 21** | Five-Level Architecture | Completed | Codebase audit and five-level continuation architecture (`EXPANSION_PLAN.md`, `26fab18`). |
| **Phase 22** | Level 3 – Triple Synchronization | Completed | Tiered 3-lane triad sync, `L`/`3` coil bindings, and `level3.js` (`d12181d`). |
| **Phase 23** | Level 4 – Retrograde Chaos | Completed | Tri-arm staggered primary/secondary direction reversals and `level4.js` (`402f123`). |
| **Phase 24** | Level 5 – Celestial Master Challenge | Completed | 4-coil interconnected cardinal network (`U`/`4`), 12 tiered locks, and `level5.js` (`da3185b`). |
| **Phase 25** | Progression & Difficulty Balancing | Completed | Monotonic curve tuning (`verifyProgressionCurve`), level objectives, and tier badges (`a80c0f5`). |
| **Phase 26** | Level Unlocking System | Completed | Sequential `1 → 5` progression lock guards and `localStorage` persistence (`9375140`). |
| **Phase 27** | Five-Level Selection UI | Completed | 5-trial grid, astrolabe progression strip, lock/completion crests, and menu↔level navigation (`25f7497`). |
| **Phase 28** | Advanced Visual & Audio Polish | Completed | Per-level atmospheres, conduits, wake trails, floating callouts, transition banners, Web Audio cues, gear precomputation (`e6ba3d1`). |
| **Phase 29** | Five-Level Testing & Bug Fixing | Completed | 12-suite verification across Levels 1–5, resize/browser audit, and sync/legend fixes (`1b54032`). |
| **Phase 30** | Final Integration & Release (`v2.0.0`) | Completed | Final regression verification, code cleanup, complete documentation, and GitHub release preparation. |

---

## Release

- **Version:** `2.0.0` (Five-Trial Edition)
- **Repository:** `https://github.com/babusikara-debug/OrrerySolenoid`
- **Suggested Git Tag:** `v2.0.0`
