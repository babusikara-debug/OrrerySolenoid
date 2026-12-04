/**
 * Entity renderer module for OrrerySolenoid.
 * Renders foreground interactive mechanisms with clear visual hierarchy:
 * celestial brass orrery hub, epicycle arms & retrograde cues, copper solenoid coils,
 * pin-lock lanes/targets, tilting balancing beam, and the fragile glowing crystal payload.
 */

import { CONFIG } from '../config.js';
import { addRoundedRectPath } from './canvasUtils.js';

const TWO_PI = Math.PI * 2;

/**
 * Builds a clean static/preview scene state for rendering before live gameplay systems attach.
 * @param {number} [timeSec=0]
 * @param {object} [config=CONFIG]
 */
export function createPreviewScene(timeSec = 0, config = CONFIG) {
  const hubX = 640;
  const hubY = 265;
  const primaryAngle = timeSec * 0.45 - Math.PI * 0.35;
  const secondaryAngle = -timeSec * 0.9 + Math.PI * 0.25;
  const primaryRadius = 115;
  const secondaryRadius = 62;

  const jointX = hubX + Math.cos(primaryAngle) * primaryRadius;
  const jointY = hubY + Math.sin(primaryAngle) * primaryRadius;
  const tipX = jointX + Math.cos(secondaryAngle) * secondaryRadius;
  const tipY = jointY + Math.sin(secondaryAngle) * secondaryRadius;

  return {
    orrery: {
      hubX,
      hubY,
      orbits: [primaryRadius, primaryRadius + secondaryRadius]
    },
    epicycles: [
      {
        id: 'arm-primary',
        hubX,
        hubY,
        jointX,
        jointY,
        tipX,
        tipY,
        primaryRadius,
        secondaryRadius,
        primaryAngle,
        secondaryAngle,
        retrograde: false,
        retrogradeWarning: false
      }
    ],
    solenoids: [
      {
        id: 'solenoid-1',
        x: 410,
        y: 265,
        angle: 0,
        aligned: false,
        energized: false,
        pulseIntensity: 0,
        cooldownRatio: 0,
        hovered: false,
        label: '1'
      },
      {
        id: 'solenoid-2',
        x: 870,
        y: 265,
        angle: Math.PI,
        aligned: false,
        energized: false,
        pulseIntensity: 0,
        cooldownRatio: 0,
        hovered: false,
        label: '2'
      }
    ],
    pinLocks: [
      { id: 'lock-1', x: 520, y: 120, unlocked: false, active: true, pulseFlash: 0, lane: 0 },
      { id: 'lock-2', x: 640, y: 98, unlocked: false, active: false, pulseFlash: 0, lane: 0 },
      { id: 'lock-3', x: 760, y: 120, unlocked: false, active: false, pulseFlash: 0, lane: 0 }
    ],
    beam: {
      x: 640,
      y: 575,
      halfLength: config.BALANCE.BEAM_HALF_LENGTH,
      angle: Math.sin(timeSec * 0.9) * 0.04,
      safeZoneRatio: config.BALANCE.SAFE_ZONE_RATIO
    },
    crystal: {
      offset: Math.sin(timeSec * 0.9) * 18,
      integrity: config.BALANCE.MAX_INTEGRITY,
      shattered: false
    }
  };
}

export class EntityRenderer {
  /**
   * @param {object} [config=CONFIG]
   */
  constructor(config = CONFIG) {
    this.config = config;
    this.palette = config.PALETTE;
  }

  /**
   * Renders all interactive game entities in logical 1280x720 coordinates.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} scene
   * @param {number} [timeSec=0]
   */
  render(ctx, scene, timeSec = 0) {
    if (!ctx || !scene) {
      return;
    }

    ctx.save();
    this._renderOrreryBase(ctx, scene.orrery, timeSec, scene.levelNumber || 0);
    this._renderSolenoidConduits(ctx, scene.orrery, scene.solenoids || []);
    this._renderPinLocks(ctx, scene.pinLocks || [], timeSec);
    this._renderSolenoids(ctx, scene.solenoids || [], timeSec);
    this._renderEpicycles(ctx, scene.epicycles || [], timeSec);
    this._renderBeamAndCrystal(ctx, scene.beam, scene.crystal, timeSec);
    ctx.restore();
  }

  _renderOrreryBase(ctx, orrery, timeSec = 0, levelNumber = 0) {
    if (!orrery) {
      return;
    }

    const { hubX, hubY, orbits = [] } = orrery;
    ctx.save();
    ctx.translate(hubX, hubY);

    // Orbital guide tracks
    for (const radius of orbits) {
      ctx.strokeStyle = 'rgba(230, 194, 105, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TWO_PI);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Rotating escapement dial ticks around central hub
    ctx.save();
    const spinRate = levelNumber >= 4 ? -0.75 : 0.45;
    ctx.rotate(timeSec * spinRate);
    ctx.strokeStyle = levelNumber === 4 ? 'rgba(140, 111, 247, 0.55)' : 'rgba(230, 194, 105, 0.45)';
    ctx.lineWidth = 1.5;
    const tickCount = levelNumber >= 5 ? 12 : 8;
    for (let i = 0; i < tickCount; i += 1) {
      const a = (i * TWO_PI) / tickCount;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 33, Math.sin(a) * 33);
      ctx.lineTo(Math.cos(a) * (i % 2 === 0 ? 41 : 37), Math.sin(a) * (i % 2 === 0 ? 41 : 37));
      ctx.stroke();
    }
    ctx.restore();

    // Central brass sun-hub
    const hubGrad = ctx.createRadialGradient(-6, -6, 4, 0, 0, 30);
    hubGrad.addColorStop(0, '#fff0be');
    hubGrad.addColorStop(0.45, this.palette.BRASS_GOLD);
    hubGrad.addColorStop(1, this.palette.BRASS_DARK);

    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, TWO_PI);
    ctx.fill();

    ctx.strokeStyle = this.palette.BRASS_GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 31, 0, TWO_PI);
    ctx.stroke();

    // Rivets around central hub
    ctx.fillStyle = this.palette.SPACE_DEEP;
    for (let i = 0; i < 6; i += 1) {
      const a = (i * TWO_PI) / 6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 18, Math.sin(a) * 18, 2.1, 0, TWO_PI);
      ctx.fill();
    }

    ctx.restore();
  }

  _renderSolenoidConduits(ctx, orrery, solenoids) {
    if (!orrery || solenoids.length === 0) {
      return;
    }

    ctx.save();
    for (const sol of solenoids) {
      const activeGlow = sol.aligned || sol.energized;
      ctx.strokeStyle = activeGlow ? 'rgba(66, 212, 244, 0.42)' : 'rgba(184, 137, 51, 0.16)';
      ctx.lineWidth = activeGlow ? 2.4 : 1.4;
      ctx.setLineDash(activeGlow ? [] : [5, 7]);
      ctx.beginPath();
      ctx.moveTo(orrery.hubX, orrery.hubY);
      ctx.lineTo(sol.x, sol.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  _renderEpicycles(ctx, epicycles, timeSec) {
    for (const arm of epicycles) {
      this._drawSingleEpicycle(ctx, arm, timeSec);
    }
  }

  _drawSingleEpicycle(ctx, arm, timeSec) {
    const {
      hubX,
      hubY,
      jointX,
      jointY,
      tipX,
      tipY,
      retrograde = false,
      retrogradeWarning = false
    } = arm;

    const accentColor = retrograde
      ? this.palette.CRYSTAL_ACCENT
      : retrogradeWarning
        ? this.palette.WARNING
        : this.palette.BRASS_GOLD;

    ctx.save();

    // Primary brass arm linkage
    this._drawBrassLink(ctx, hubX, hubY, jointX, jointY, 10, accentColor);

    // Secondary epicycle orbital ring around primary joint
    if (arm.secondaryRadius) {
      ctx.strokeStyle = retrograde
        ? 'rgba(140, 111, 247, 0.35)'
        : 'rgba(230, 194, 105, 0.24)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(jointX, jointY, arm.secondaryRadius, 0, TWO_PI);
      ctx.stroke();
      ctx.setLineDash([]);

      // Directional sweep wake arc behind tip conductor
      const tipAngle = Math.atan2(tipY - jointY, tipX - jointX);
      const wakeSpan = retrograde ? -0.85 : 0.85;
      ctx.strokeStyle = retrograde ? 'rgba(140, 111, 247, 0.55)' : 'rgba(66, 212, 244, 0.48)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(jointX, jointY, arm.secondaryRadius, tipAngle - wakeSpan, tipAngle, wakeSpan < 0);
      ctx.stroke();
    }

    // Secondary brass arm linkage
    this._drawBrassLink(ctx, jointX, jointY, tipX, tipY, 7, accentColor);

    // Primary planet joint orb
    this._drawPlanetNode(ctx, jointX, jointY, 13, accentColor, retrograde || retrogradeWarning, timeSec);

    // Tip coupler / conductor orb
    this._drawPlanetNode(ctx, tipX, tipY, 9, this.palette.CRYSTAL_GLOW, true, timeSec);

    // Retrograde directional badge near primary joint
    if (retrograde || retrogradeWarning) {
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 8);
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(jointX, jointY, 21, 0.25, Math.PI * 1.55);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  _drawBrassLink(ctx, x1, y1, x2, y2, thickness, highlightColor) {
    ctx.save();
    ctx.lineCap = 'round';

    // Shadow/backing rod
    ctx.strokeStyle = this.palette.BRASS_DARK;
    ctx.lineWidth = thickness + 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Main brushed brass bar
    ctx.strokeStyle = this.palette.BRASS_MID;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Highlight spine
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = Math.max(1.5, thickness * 0.24);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.restore();
  }

  _drawPlanetNode(ctx, x, y, radius, glowColor, glowing, timeSec) {
    ctx.save();
    if (glowing) {
      const aura = radius * (1.8 + 0.15 * Math.sin(timeSec * 5));
      const grad = ctx.createRadialGradient(x, y, radius * 0.3, x, y, aura);
      grad.addColorStop(0, glowColor);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, aura, 0, TWO_PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    const orbGrad = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 2, x, y, radius);
    orbGrad.addColorStop(0, '#fff7db');
    orbGrad.addColorStop(0.55, this.palette.BRASS_GOLD);
    orbGrad.addColorStop(1, this.palette.BRASS_DARK);

    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TWO_PI);
    ctx.fill();

    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  _renderSolenoids(ctx, solenoids, timeSec) {
    for (const sol of solenoids) {
      this._drawSolenoid(ctx, sol, timeSec);
    }
  }

  _drawSolenoid(ctx, sol, timeSec) {
    const {
      x,
      y,
      angle = 0,
      aligned = false,
      energized = false,
      pulseIntensity = 0,
      cooldownRatio = 0,
      hovered = false,
      label = ''
    } = sol;

    ctx.save();
    ctx.translate(x, y);

    // Interactive outer ring when aligned, hovered, or energized
    if (aligned || hovered || energized) {
      const pulse = 0.7 + 0.3 * Math.sin(timeSec * 6);
      ctx.strokeStyle = energized ? this.palette.CRYSTAL_GLOW : this.palette.BRASS_GOLD;
      ctx.globalAlpha = hovered ? 0.95 : 0.7 * pulse;
      ctx.lineWidth = hovered ? 2.5 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, TWO_PI);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Cooldown radial arc indicator
    if (cooldownRatio > 0) {
      ctx.strokeStyle = 'rgba(242, 184, 75, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 38, -Math.PI * 0.5, -Math.PI * 0.5 + TWO_PI * (1 - cooldownRatio));
      ctx.stroke();
    }

    ctx.save();
    ctx.rotate(angle);

    // Expanding magnetic pulse wave
    if (pulseIntensity > 0) {
      ctx.strokeStyle = this.palette.CRYSTAL_GLOW;
      ctx.globalAlpha = Math.min(1, pulseIntensity);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(28, 0, 14 + (1 - pulseIntensity) * 32, -0.7, 0.7);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Brass mounting yoke
    ctx.fillStyle = this.palette.BRASS_DARK;
    ctx.strokeStyle = this.palette.BRASS_GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    addRoundedRectPath(ctx, -24, -18, 48, 36, 6);
    ctx.fill();
    ctx.stroke();

    // Copper coil windings
    ctx.fillStyle = this.palette.COPPER;
    for (let i = -14; i <= 10; i += 6) {
      ctx.fillRect(i, -14, 4, 28);
    }

    // Solenoid magnetic core plunger
    const plungerOffset = energized ? 8 : 0;
    ctx.fillStyle = energized ? this.palette.CRYSTAL_CORE : '#cfd7e6';
    ctx.fillRect(14 + plungerOffset, -6, 12, 12);

    // Core tip jewel
    ctx.fillStyle = aligned || energized ? this.palette.CRYSTAL_GLOW : this.palette.WARNING;
    ctx.beginPath();
    ctx.arc(26 + plungerOffset, 0, 4.5, 0, TWO_PI);
    ctx.fill();

    ctx.restore();

    if (label) {
      ctx.fillStyle = this.palette.TEXT_PRIMARY;
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 30);
    }

    ctx.restore();
  }

  _renderPinLocks(ctx, pinLocks, timeSec) {
    if (pinLocks.length === 0) {
      return;
    }

    // Group locks by lane to draw subtle brass rail connecting locks in the same lane
    const lanes = new Map();
    for (const lock of pinLocks) {
      const laneKey = lock.lane ?? 0;
      if (!lanes.has(laneKey)) {
        lanes.set(laneKey, []);
      }
      lanes.get(laneKey).push(lock);
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(184, 137, 51, 0.35)';
    ctx.lineWidth = 4;
    for (const laneLocks of lanes.values()) {
      if (laneLocks.length > 1) {
        ctx.beginPath();
        ctx.moveTo(laneLocks[0].x, laneLocks[0].y);
        for (let i = 1; i < laneLocks.length; i += 1) {
          ctx.lineTo(laneLocks[i].x, laneLocks[i].y);
        }
        ctx.stroke();
      }
    }

    for (const lock of pinLocks) {
      this._drawPinLock(ctx, lock, timeSec);
    }
    ctx.restore();
  }

  _drawPinLock(ctx, lock, timeSec) {
    const {
      x,
      y,
      unlocked = false,
      active = false,
      pulseFlash = 0
    } = lock;

    ctx.save();
    ctx.translate(x, y);

    // Active target reticle
    if (active && !unlocked) {
      const scale = 1 + 0.08 * Math.sin(timeSec * 7);
      ctx.strokeStyle = this.palette.CRYSTAL_GLOW;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 22 * scale, 0, TWO_PI);
      ctx.stroke();
    }

    // Flash ring on activation
    if (pulseFlash > 0) {
      ctx.strokeStyle = this.palette.SUCCESS;
      ctx.globalAlpha = pulseFlash;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + (1 - pulseFlash) * 18, 0, TWO_PI);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Brass lock socket
    ctx.fillStyle = this.palette.SPACE_NAVY;
    ctx.strokeStyle = unlocked ? this.palette.SUCCESS : active ? this.palette.BRASS_GOLD : this.palette.BRASS_MID;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();

    // Inner locking pin / jewel
    const pinY = unlocked ? 0 : -6;
    ctx.fillStyle = unlocked
      ? this.palette.SUCCESS
      : active
        ? this.palette.CRYSTAL_GLOW
        : this.palette.BRASS_DARK;
    ctx.beginPath();
    ctx.arc(0, pinY, 6.5, 0, TWO_PI);
    ctx.fill();

    ctx.restore();
  }

  _renderBeamAndCrystal(ctx, beam, crystal, timeSec) {
    if (!beam) {
      return;
    }

    const {
      x,
      y,
      halfLength = this.config.BALANCE.BEAM_HALF_LENGTH,
      angle = 0,
      safeZoneRatio = this.config.BALANCE.SAFE_ZONE_RATIO
    } = beam;

    ctx.save();
    ctx.translate(x, y);

    // Fulcrum pedestal anchored below beam pivot
    ctx.fillStyle = this.palette.BRASS_DARK;
    ctx.strokeStyle = this.palette.BRASS_GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(-28, 62);
    ctx.lineTo(28, 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pedestal base plate
    ctx.fillStyle = this.palette.BRASS_MID;
    ctx.fillRect(-46, 62, 92, 10);
    ctx.strokeRect(-46, 62, 92, 10);

    // Tilting beam assembly
    ctx.save();
    ctx.rotate(angle);

    const beamHeight = 14;
    const beamGrad = ctx.createLinearGradient(-halfLength, -beamHeight * 0.5, halfLength, beamHeight * 0.5);
    beamGrad.addColorStop(0, this.palette.BRASS_DARK);
    beamGrad.addColorStop(0.5, this.palette.BRASS_GOLD);
    beamGrad.addColorStop(1, this.palette.BRASS_DARK);

    ctx.fillStyle = beamGrad;
    ctx.strokeStyle = this.palette.BRASS_GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    addRoundedRectPath(ctx, -halfLength, -beamHeight * 0.5, halfLength * 2, beamHeight, 5);
    ctx.fill();
    ctx.stroke();

    // Safe-zone edge markers
    const safeOffset = halfLength * safeZoneRatio;
    ctx.strokeStyle = this.palette.WARNING;
    ctx.lineWidth = 2;
    for (const sign of [-1, 1]) {
      const mx = sign * safeOffset;
      ctx.beginPath();
      ctx.moveTo(mx, -beamHeight * 0.5 - 3);
      ctx.lineTo(mx, beamHeight * 0.5 + 3);
      ctx.stroke();
    }

    // Center balance calibration notch
    ctx.fillStyle = this.palette.CRYSTAL_CORE;
    ctx.fillRect(-2, -beamHeight * 0.5, 4, beamHeight);

    // Pivot pin cap
    ctx.fillStyle = this.palette.BRASS_GOLD;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = this.palette.SPACE_DEEP;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Fragile crystal payload sitting on top of the beam
    if (crystal && !crystal.shattered) {
      this._drawCrystal(ctx, crystal.offset || 0, -beamHeight * 0.5, crystal.integrity ?? 100, timeSec);
    }

    ctx.restore();
    ctx.restore();
  }

  _drawCrystal(ctx, offsetX, beamTopY, integrity, timeSec) {
    const clampedIntegrity = Math.max(0, Math.min(100, integrity));
    const danger = clampedIntegrity < 40;
    const glowColor = danger ? this.palette.DANGER : this.palette.CRYSTAL_GLOW;
    const pulse = 1 + 0.08 * Math.sin(timeSec * (danger ? 10 : 4));

    ctx.save();
    ctx.translate(offsetX, beamTopY - 22);

    // Crystal aura
    const auraRadius = 38 * pulse;
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraRadius);
    aura.addColorStop(0, glowColor);
    aura.addColorStop(0.55, 'rgba(140, 111, 247, 0.25)');
    aura.addColorStop(1, 'rgba(66, 212, 244, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, TWO_PI);
    ctx.fill();

    // Crystal faceted diamond silhouette
    const crystalGrad = ctx.createLinearGradient(-14, -22, 14, 22);
    crystalGrad.addColorStop(0, this.palette.CRYSTAL_CORE);
    crystalGrad.addColorStop(0.55, glowColor);
    crystalGrad.addColorStop(1, this.palette.CRYSTAL_ACCENT);

    ctx.fillStyle = crystalGrad;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(15, -4);
    ctx.lineTo(10, 20);
    ctx.lineTo(0, 22);
    ctx.lineTo(-10, 20);
    ctx.lineTo(-15, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner facet highlight lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, 22);
    ctx.moveTo(-15, -4);
    ctx.lineTo(15, -4);
    ctx.stroke();

    // Fracture lines when crystal integrity degrades
    if (clampedIntegrity < 75) {
      ctx.strokeStyle = danger ? '#ffe5e5' : this.palette.WARNING;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, -10);
      ctx.lineTo(3, -1);
      ctx.lineTo(-2, 8);
      if (clampedIntegrity < 45) {
        ctx.moveTo(3, -1);
        ctx.lineTo(9, 7);
      }
      ctx.stroke();
    }

    ctx.restore();
  }
}
