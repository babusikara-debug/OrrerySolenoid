/**
 * Background renderer module for OrrerySolenoid.
 * Renders the deep cosmic sky, deterministic twinkling starfield,
 * etched astrolabe rings, and subtle rotating decorative brass gears.
 * Kept intentionally low-contrast so interactive foreground mechanisms stand out.
 */

import { CONFIG } from '../config.js';

const TWO_PI = Math.PI * 2;

/**
 * Deterministic PRNG (Mulberry32) for reproducible starfields and dust motes.
 * @param {number} seed
 * @returns {() => number}
 */
function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class BackgroundRenderer {
  /**
   * @param {object} [config=CONFIG]
   */
  constructor(config = CONFIG) {
    this.config = config;
    this.width = config.CANVAS.LOGICAL_WIDTH;
    this.height = config.CANVAS.LOGICAL_HEIGHT;
    this.palette = config.PALETTE;

    this.centerX = this.width * 0.5;
    this.centerY = 300;

    this.stars = this._generateStars(120, 4219);
    this.gears = this._createDecorativeGears();
    this.astrolabeRings = [
      { radius: 185, speed: 0.035, dash: [6, 14], alpha: 0.14, lineWidth: 1.2 },
      { radius: 265, speed: -0.022, dash: [18, 10, 4, 10], alpha: 0.12, lineWidth: 1.5 },
      { radius: 345, speed: 0.015, dash: [], alpha: 0.1, lineWidth: 1 }
    ];

    this._staticCache = null;
  }

  /**
   * Generates deterministic starfield particles across multiple depth layers.
   * @param {number} count
   * @param {number} seed
   */
  _generateStars(count, seed) {
    const rand = createSeededRandom(seed);
    const stars = [];
    for (let i = 0; i < count; i += 1) {
      const layer = rand();
      const warm = rand() > 0.68;
      stars.push({
        x: rand() * this.width,
        y: rand() * this.height,
        radius: 0.6 + layer * 1.4,
        baseAlpha: 0.18 + layer * 0.45,
        twinkleSpeed: 0.8 + rand() * 2.1,
        twinklePhase: rand() * TWO_PI,
        color: warm ? '#f7e4b4' : '#c9e8ff'
      });
    }
    return stars;
  }

  /**
   * Defines peripheral decorative brass clockwork gears with precomputed local geometry.
   */
  _createDecorativeGears() {
    const specs = [
      { x: 108, y: 112, radius: 96, teeth: 20, speed: 0.09, spokes: 5, alpha: 0.14 },
      { x: 224, y: 168, radius: 52, teeth: 12, speed: -0.15, spokes: 4, alpha: 0.12 },
      { x: 1172, y: 122, radius: 108, teeth: 22, speed: -0.075, spokes: 6, alpha: 0.14 },
      { x: 1068, y: 204, radius: 48, teeth: 10, speed: 0.165, spokes: 4, alpha: 0.11 },
      { x: 150, y: 632, radius: 118, teeth: 24, speed: -0.06, spokes: 6, alpha: 0.13 },
      { x: 1136, y: 624, radius: 114, teeth: 24, speed: 0.065, spokes: 6, alpha: 0.13 }
    ];
    return specs.map((gear) => this._buildGearGeometry(gear));
  }

  _buildGearGeometry(gear) {
    const { radius, teeth, spokes } = gear;
    const innerRim = radius * 0.78;
    const hubRim = radius * 0.22;
    const toothDepth = Math.max(5, radius * 0.1);
    const outerRadius = radius + toothDepth;
    const step = TWO_PI / teeth;

    const profilePoints = [];
    for (let i = 0; i < teeth; i += 1) {
      const a0 = i * step;
      const angles = [a0, a0 + step * 0.22, a0 + step * 0.32, a0 + step * 0.68, a0 + step * 0.78];
      const radii = [radius, radius, outerRadius, outerRadius, radius];
      for (let j = 0; j < angles.length; j += 1) {
        profilePoints.push([Math.cos(angles[j]) * radii[j], Math.sin(angles[j]) * radii[j]]);
      }
    }

    const spokeLines = [];
    for (let s = 0; s < spokes; s += 1) {
      const spokeAngle = (s * TWO_PI) / spokes;
      const cos = Math.cos(spokeAngle);
      const sin = Math.sin(spokeAngle);
      spokeLines.push([cos * hubRim, sin * hubRim, cos * innerRim, sin * innerRim]);
    }

    return {
      ...gear,
      innerRim,
      hubRim,
      profilePoints,
      spokeLines
    };
  }

  /**
   * Renders the full background environment in logical 1280x720 space.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} [timeSec=0]
   * @param {number} [levelNumber=0]
   */
  render(ctx, timeSec = 0, levelNumber = 0) {
    if (!ctx) {
      return;
    }

    ctx.save();
    this._renderStaticBackdrop(ctx);
    this._renderLevelAtmosphere(ctx, timeSec, levelNumber);
    this._renderStars(ctx, timeSec);
    this._renderAstrolabeRings(ctx, timeSec, levelNumber);
    this._renderDecorativeGears(ctx, timeSec, levelNumber);
    ctx.restore();
  }

  /**
   * Draws or blits the cached static cosmic gradient and fixed astrolabe markings.
   * @param {CanvasRenderingContext2D} ctx
   */
  _renderStaticBackdrop(ctx) {
    const cache = this._ensureStaticCache();
    if (cache) {
      ctx.drawImage(cache, 0, 0, this.width, this.height);
      return;
    }
    this._drawStaticLayers(ctx);
  }

  _ensureStaticCache() {
    if (this._staticCache) {
      return this._staticCache;
    }
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return null;
    }

    const offscreen = document.createElement('canvas');
    if (!offscreen) {
      return null;
    }
    offscreen.width = this.width;
    offscreen.height = this.height;
    const offCtx = typeof offscreen.getContext === 'function' ? offscreen.getContext('2d') : null;
    if (!offCtx) {
      return null;
    }

    this._drawStaticLayers(offCtx);
    this._staticCache = offscreen;
    return this._staticCache;
  }

  _drawStaticLayers(ctx) {
    // Deep cosmic radial gradient
    const skyGrad = ctx.createRadialGradient(
      this.centerX,
      this.centerY,
      40,
      this.centerX,
      this.centerY,
      780
    );
    skyGrad.addColorStop(0, this.palette.SPACE_INDIGO);
    skyGrad.addColorStop(0.5, this.palette.SPACE_NAVY);
    skyGrad.addColorStop(1, this.palette.SPACE_DEEP);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle nebula accents
    const nebulaLeft = ctx.createRadialGradient(260, 220, 10, 260, 220, 320);
    nebulaLeft.addColorStop(0, 'rgba(66, 212, 244, 0.06)');
    nebulaLeft.addColorStop(1, 'rgba(66, 212, 244, 0)');
    ctx.fillStyle = nebulaLeft;
    ctx.fillRect(0, 0, this.width, this.height);

    const nebulaRight = ctx.createRadialGradient(1020, 420, 10, 1020, 420, 340);
    nebulaRight.addColorStop(0, 'rgba(140, 111, 247, 0.06)');
    nebulaRight.addColorStop(1, 'rgba(140, 111, 247, 0)');
    ctx.fillStyle = nebulaRight;
    ctx.fillRect(0, 0, this.width, this.height);

    // Fixed astrolabe degree dial around the central orrery axis
    ctx.save();
    ctx.translate(this.centerX, this.centerY);
    ctx.strokeStyle = 'rgba(230, 194, 105, 0.1)';
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.arc(0, 0, 295, 0, TWO_PI);
    ctx.stroke();

    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg % 30 === 0;
      const innerR = isMajor ? 282 : 289;
      const outerR = 295;

      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * innerR, Math.sin(rad) * innerR);
      ctx.lineTo(Math.cos(rad) * outerR, Math.sin(rad) * outerR);
      ctx.stroke();
    }

    // Subtle celestial horizon & meridian lines
    ctx.strokeStyle = 'rgba(184, 137, 51, 0.07)';
    ctx.beginPath();
    ctx.moveTo(-480, 0);
    ctx.lineTo(480, 0);
    ctx.moveTo(0, -260);
    ctx.lineTo(0, 360);
    ctx.stroke();
    ctx.restore();

    // Static corner brass filigree baked into cached layer
    this._renderFrameFiligree(ctx);
  }

  _renderLevelAtmosphere(ctx, timeSec, levelNumber) {
    if (!levelNumber) {
      return;
    }

    ctx.save();
    ctx.translate(this.centerX, this.centerY);

    if (levelNumber === 1) {
      const pulse = 0.08 + 0.03 * Math.sin(timeSec * 1.4);
      ctx.strokeStyle = `rgba(66, 212, 244, ${pulse.toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 225, 0, TWO_PI);
      ctx.stroke();
    } else if (levelNumber === 2) {
      ctx.rotate(timeSec * 0.14);
      ctx.strokeStyle = 'rgba(66, 212, 244, 0.12)';
      ctx.lineWidth = 1.6;
      for (const offset of [0, Math.PI]) {
        ctx.beginPath();
        ctx.arc(0, 0, 238, offset - 0.55, offset + 0.55);
        ctx.stroke();
      }
    } else if (levelNumber === 3) {
      // Rotating triad harmonic triangle aura
      ctx.rotate(timeSec * 0.11);
      ctx.strokeStyle = 'rgba(92, 224, 160, 0.13)';
      ctx.lineWidth = 1.4;
      const r = 246;
      ctx.beginPath();
      for (let i = 0; i < 3; i += 1) {
        const a = (i * TWO_PI) / 3 - Math.PI * 0.5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (levelNumber === 4) {
      // Tempest alternating retrograde arcs
      const surge = 0.11 + 0.06 * Math.sin(timeSec * 3.1);
      ctx.strokeStyle = `rgba(140, 111, 247, ${surge.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.save();
      ctx.rotate(-timeSec * 0.24);
      ctx.setLineDash([14, 18]);
      ctx.beginPath();
      ctx.arc(0, 0, 250, 0, TWO_PI);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (levelNumber >= 5) {
      // Grand Quadrant Convergence compass rays and golden ring
      const shimmer = 0.12 + 0.05 * Math.sin(timeSec * 2.4);
      ctx.strokeStyle = `rgba(230, 194, 105, ${shimmer.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.save();
      ctx.rotate(timeSec * 0.09);
      for (let i = 0; i < 4; i += 1) {
        const a = (i * TWO_PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 145, Math.sin(a) * 145);
        ctx.lineTo(Math.cos(a) * 282, Math.sin(a) * 282);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  _renderStars(ctx, timeSec) {
    for (const star of this.stars) {
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * star.twinkleSpeed + star.twinklePhase);
      ctx.globalAlpha = star.baseAlpha * pulse;
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, TWO_PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _renderAstrolabeRings(ctx, timeSec, levelNumber = 0) {
    const speedScale = levelNumber >= 4 ? 1.35 : levelNumber === 3 ? 1.15 : 1;
    ctx.save();
    ctx.translate(this.centerX, this.centerY);

    for (const ring of this.astrolabeRings) {
      ctx.save();
      ctx.rotate(timeSec * ring.speed * speedScale);
      ctx.strokeStyle = levelNumber === 4 ? this.palette.CRYSTAL_ACCENT : this.palette.BRASS_GOLD;
      ctx.globalAlpha = ring.alpha;
      ctx.lineWidth = ring.lineWidth;
      ctx.setLineDash(ring.dash);
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, TWO_PI);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  _renderDecorativeGears(ctx, timeSec, levelNumber = 0) {
    const direction = levelNumber === 4 && Math.sin(timeSec * 0.65) < 0 ? -1.15 : 1;
    for (const gear of this.gears) {
      this._drawGear(ctx, gear, timeSec * gear.speed * direction);
    }
  }

  _drawGear(ctx, gear, angle) {
    const { x, y, innerRim, hubRim, profilePoints, spokeLines, alpha } = gear;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = this.palette.BRASS_MID;
    ctx.fillStyle = 'rgba(92, 65, 22, 0.35)';
    ctx.lineWidth = 1.5;

    // Precomputed gear outer tooth profile (avoids per-frame trig)
    ctx.beginPath();
    for (let i = 0; i < profilePoints.length; i += 1) {
      const pt = profilePoints[i];
      if (i === 0) {
        ctx.moveTo(pt[0], pt[1]);
      } else {
        ctx.lineTo(pt[0], pt[1]);
      }
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner cutout rim & spokes
    ctx.beginPath();
    ctx.arc(0, 0, innerRim, 0, TWO_PI);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, hubRim, 0, TWO_PI);
    ctx.stroke();

    ctx.beginPath();
    for (const [x1, y1, x2, y2] of spokeLines) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();

    ctx.restore();
  }

  _renderFrameFiligree(ctx) {
    const pad = 18;
    const arm = 34;

    ctx.save();
    ctx.strokeStyle = 'rgba(230, 194, 105, 0.24)';
    ctx.lineWidth = 1.5;

    const corners = [
      [pad, pad, 1, 1],
      [this.width - pad, pad, -1, 1],
      [pad, this.height - pad, 1, -1],
      [this.width - pad, this.height - pad, -1, -1]
    ];

    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * arm);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * arm, cy);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx + sx * 10, cy + sy * 10, 2.5, 0, TWO_PI);
      ctx.stroke();
    }

    ctx.restore();
  }
}
