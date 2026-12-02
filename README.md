# OrrerySolenoid

**OrrerySolenoid** is a 2D fantasy-mechanical puzzle game built with **HTML5, CSS3, Vanilla JavaScript (ES Modules), HTML5 Canvas 2D, and Web Audio API**—with zero external frameworks or build dependencies.

Inside a celestial brass astrolabe, you must balance a fragile glowing crystal upon a tilting beam, read epicycle arms as they sweep and reverse into retrograde motion, and energize copper solenoid coils in rhythm to harmonize sequential pin-locks.

---

## Playable Trials

### Trial 01 — Controlled Tutorial
- **Layout:** Single primary epicycle arm and single solenoid (`Solenoid 1`) feeding one celestial arc of **3 sequential pin-locks**.
- **Tempo:** `78 BPM` (`0.10s` Perfect / `0.20s` Good timing windows).
- **Retrograde:** Gentle, predictable reversal cycle (`8.5s` prograde / `3.2s` retrograde) with amber advance warnings.
- **Balance:** Forgiving beam damping and wide crystal safety margin.

### Trial 02 — Complex Dual Target
- **Layout:** Two coupled counter-rotating epicycle arms and dual solenoids (`Solenoid 1` & `Solenoid 2`) feeding **2 split pin-lock lanes** (**6 total pin-locks**, 3 per lane).
- **Tempo:** `108 BPM` (`0.075s` Perfect / `0.145s` Good timing windows).
- **Retrograde:** Desynchronized arm reversals (`2.5s` phase offset) imparting asymmetric torque jolts.
- **Balance:** Faster gravity slide, lower crystal friction, and tighter edge safety zone.

---

## Controls

| Action | Keyboard | Mouse / Pointer |
| :--- | :--- | :--- |
| **Tilt / Counter-Balance Beam** | `A` / `D` or `←` / `→` | Press & hold left or right side of the brass beam |
| **Pulse Solenoid 1 (Left / Primary)** | `Space`, `J`, or `1` | Click `Solenoid 1` coil |
| **Pulse Solenoid 2 (Right / Secondary)** | `K` or `2` | Click `Solenoid 2` coil |
| **Pause / Resume** | `P` or `Escape` | Click `Pause [P]` button |
| **Instant Restart** | `R` | Click `Restart [R]` or `Instant Retry [R]` |
| **Mute / Unmute Audio** | — | Click `Sound: On/Off` pill |

> **Tip:** `Space` automatically selects an aligned solenoid whose lane still has locked pins remaining. Pulsing while unaligned or off-beat shakes the beam and damages crystal integrity; pulsing aligned on a `PERFECT` beat restores a small amount of crystal stability.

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

The test suite verifies static asset integrity, level schema validation, legacy `roundRect` canvas fallbacks, physics and rhythm invariants, responsive DPR scaling, full Level 1 and Level 2 playthroughs, win/lose/restart transitions, and leak-free listener teardown.

---

## Architecture

```text
Orrery_Solenoid/
├── index.html                        # Entry HTML5 shell & #game-canvas / #ui-overlay stage
├── css/
│   └── styles.css                    # Responsive 16:9 viewport & fantasy-brass modal/HUD styling
├── js/
│   ├── main.js                       # Application bootstrap, coordinator, win/lose & level loading
│   ├── config.js                     # Immutable palette, physics, timing, and input configuration
│   ├── core/
│   │   ├── canvasManager.js          # High-DPI backing store, resize handling, logical mapping
│   │   ├── gameLoop.js               # Single-instance RAF loop with clamped dt & visibility guard
│   │   ├── inputHandler.js           # Unified keyboard & pointer input with clean teardown
│   │   └── stateManager.js           # Finite state machine (MENU, PLAYING, PAUSED, WIN, LOSE)
│   ├── levels/
│   │   ├── levelSchema.js            # Structural validation for level configs
│   │   ├── level1.js                 # Level 1 – Controlled Tutorial
│   │   └── level2.js                 # Level 2 – Complex Dual Target
│   ├── rendering/
│   │   ├── canvasUtils.js            # Shared 2D path helpers (addRoundedRectPath fallback)
│   │   ├── backgroundRenderer.js     # Cosmic sky, twinkling starfield, astrolabe & gears
│   │   ├── entityRenderer.js         # Orrery hub, epicycles, solenoids, locks, beam, crystal
│   │   ├── hudRenderer.js            # Canvas HUD: phase plate, integrity bar, BPM rhythm rail
│   │   └── uiOverlay.js              # Delegated DOM overlay screens (Menu, Pause, Win, Lose)
│   └── systems/
│       ├── balanceSystem.js          # Tilting beam torque, crystal slide & shatter physics
│       ├── epicycleSystem.js         # Dual-stage orbital kinematics & retrograde reversal cycles
│       ├── solenoidSystem.js         # Coil alignment, cooldowns, pulses & pointer hit-testing
│       ├── pinLockSystem.js          # Single/dual-lane sequential pin-lock progression
│       ├── rhythmSystem.js           # BPM clock, timing windows & per-lane beat consumption
│       └── audioVfxSystem.js         # Particles, pulse rings, arcs, shake & Web Audio synth
├── tests/
│   └── verifyAll.mjs                 # Automated integration & unit verification suite
├── PROJECT_PLAN.md                   # 20-phase development blueprint
└── README.md                         # Project documentation (v1.0.0)
```

---

## Release

- **Version:** `1.0.0`
- **Repository:** `https://github.com/babusikara-debug/OrrerySolenoid`
