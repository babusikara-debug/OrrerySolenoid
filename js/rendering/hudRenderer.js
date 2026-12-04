/**
 * HUD renderer module for OrrerySolenoid.
 * Draws canvas-integrated antique brass telemetry during gameplay:
 * level header, pin-lock progress pips, crystal stability gauge,
 * retrograde warning badges, and the celestial BPM rhythm bar.
 */

import { CONFIG } from '../config.js';
import { addRoundedRectPath } from './canvasUtils.js';

const TWO_PI = Math.PI * 2;

export class HudRenderer {
  /**
   * @param {object} [config=CONFIG]
   */
  constructor(config = CONFIG) {
    this.config = config;
    this.width = config.CANVAS.LOGICAL_WIDTH;
    this.height = config.CANVAS.LOGICAL_HEIGHT;
    this.palette = config.PALETTE;
  }

  /**
   * Renders the complete in-game HUD onto the logical 1280x720 canvas.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} hudData
   * @param {number} [timeSec=0]
   */
  render(ctx, hudData, timeSec = 0) {
    if (!ctx || !hudData) {
      return;
    }

    ctx.save();
    this._renderLevelPlate(ctx, hudData);
    this._renderStabilityGauge(ctx, hudData, timeSec);
    this._renderRetrogradeBanner(ctx, hudData.retrograde, timeSec);
    this._renderHintRibbon(ctx, hudData);
    this._renderRhythmBar(ctx, hudData.rhythm, timeSec);
    ctx.restore();
  }

  _renderLevelPlate(ctx, hudData) {
    const level = hudData.level || { number: 1, name: 'Controlled Tutorial' };
    const progress = hudData.pinLocks || { unlockedCount: 0, totalCount: 3 };
    const elapsedSec = hudData.elapsedSec || 0;

    ctx.save();
    this._drawBrassPanel(ctx, 24, 20, 310, 82);

    ctx.fillStyle = this.palette.BRASS_GOLD;
    ctx.font = '700 12px Cinzel, Palatino, Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`PHASE ${String(level.number).padStart(2, '0')}  ·  ${level.name.toUpperCase()}`, 40, 40);

    // Pin-lock progress pips
    const total = Math.max(1, progress.totalCount || 1);
    const unlocked = Math.max(0, progress.unlockedCount || 0);
    ctx.fillStyle = this.palette.TEXT_PRIMARY;
    ctx.font = '600 13px Inter, sans-serif';
    ctx.fillText(`PIN-LOCKS  ${unlocked}/${total}`, 40, 68);

    const pipStartX = 160;
    const pipRadius = total > 8 ? 4.2 : 5.5;
    const pipSpacing = Math.min(20, 152 / total);
    for (let i = 0; i < total; i += 1) {
      const px = pipStartX + i * pipSpacing;
      const lit = i < unlocked;
      ctx.beginPath();
      ctx.arc(px, 68, pipRadius, 0, TWO_PI);
      ctx.fillStyle = lit ? this.palette.SUCCESS : 'rgba(12, 20, 40, 0.9)';
      ctx.fill();
      ctx.strokeStyle = lit ? this.palette.CRYSTAL_CORE : this.palette.BRASS_MID;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Difficulty / Sync Tier and elapsed time readout
    ctx.fillStyle = this.palette.TEXT_MUTED;
    ctx.font = '600 11px Inter, sans-serif';
    ctx.textAlign = 'left';
    const tierTag = progress.syncMode === 'tiered'
      ? `SYNC TIER ${Math.min(3, (progress.currentSyncTier || 0) + 1)}/3`
      : (level.difficulty ? level.difficulty.toUpperCase() : 'TRIAL');
    ctx.fillText(tierTag, 40, 86);

    const mins = Math.floor(elapsedSec / 60);
    const secs = (elapsedSec % 60).toFixed(1).padStart(4, '0');
    ctx.font = '600 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${String(mins).padStart(2, '0')}:${secs}`, 318, 86);

    ctx.restore();
  }

  _renderStabilityGauge(ctx, hudData, timeSec) {
    const balance = hudData.balance || { integrity: 100, inDangerZone: false, offsetRatio: 0 };
    const integrity = Math.max(0, Math.min(100, balance.integrity ?? 100));
    const ratio = integrity / 100;

    const panelX = this.width - 334;
    const panelY = 20;

    ctx.save();
    this._drawBrassPanel(ctx, panelX, panelY, 310, 82);

    ctx.fillStyle = this.palette.BRASS_GOLD;
    ctx.font = '700 12px Cinzel, Palatino, Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('CRYSTAL RESONANCE', panelX + 16, panelY + 20);

    ctx.fillStyle = integrity < 40 ? this.palette.DANGER : this.palette.TEXT_PRIMARY;
    ctx.font = '700 14px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(integrity)}%`, panelX + 294, panelY + 20);

    // Integrity bar track
    const barX = panelX + 16;
    const barY = panelY + 38;
    const barW = 278;
    const barH = 12;

    ctx.fillStyle = 'rgba(6, 10, 20, 0.85)';
    ctx.beginPath();
    addRoundedRectPath(ctx, barX, barY, barW, barH, 6);
    ctx.fill();

    if (ratio > 0) {
      const fillColor = integrity > 60
        ? this.palette.CRYSTAL_GLOW
        : integrity > 35
          ? this.palette.WARNING
          : this.palette.DANGER;
      ctx.fillStyle = fillColor;
      ctx.beginPath();
      addRoundedRectPath(ctx, barX + 1, barY + 1, Math.max(4, (barW - 2) * ratio), barH - 2, 5);
      ctx.fill();
    }

    ctx.strokeStyle = this.palette.BRASS_MID;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    addRoundedRectPath(ctx, barX, barY, barW, barH, 6);
    ctx.stroke();

    // Balance center indicator or edge danger warning
    ctx.font = '600 11px Inter, sans-serif';
    ctx.textAlign = 'left';
    if (balance.inDangerZone) {
      const blink = 0.65 + 0.35 * Math.sin(timeSec * 12);
      ctx.globalAlpha = blink;
      ctx.fillStyle = this.palette.DANGER;
      ctx.fillText('EDGE DANGER — COUNTER-TILT BEAM!', panelX + 16, panelY + 66);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = this.palette.TEXT_MUTED;
      ctx.fillText('BEAM STABILITY NOMINAL', panelX + 16, panelY + 66);
    }

    ctx.restore();
  }

  _renderRetrogradeBanner(ctx, retrograde, timeSec) {
    if (!retrograde || (!retrograde.active && !retrograde.warning)) {
      return;
    }

    const isActive = Boolean(retrograde.active);
    const pulse = 0.72 + 0.28 * Math.sin(timeSec * (isActive ? 7 : 10));
    const accent = isActive ? this.palette.CRYSTAL_ACCENT : this.palette.WARNING;
    const label = isActive ? 'RETROGRADE PHASE ACTIVE' : 'RETROGRADE REVERSAL IMMINENT';

    ctx.save();
    ctx.globalAlpha = pulse;
    const boxW = 286;
    const boxX = (this.width - boxW) * 0.5;
    const boxY = 24;

    ctx.fillStyle = 'rgba(12, 20, 40, 0.88)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    addRoundedRectPath(ctx, boxX, boxY, boxW, 30, 15);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = '700 12px Cinzel, Palatino, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, this.width * 0.5, boxY + 15);
    ctx.restore();
  }

  _renderHintRibbon(ctx, hudData) {
    const hints = hudData.level?.hints;
    if (!Array.isArray(hints) || hints.length === 0) {
      return;
    }

    const index = Math.floor((hudData.elapsedSec || 0) / 6) % hints.length;
    const hintText = hints[index];

    ctx.save();
    ctx.fillStyle = 'rgba(245, 235, 209, 0.68)';
    ctx.font = '500 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hintText, this.width * 0.5, this.height - 16);
    ctx.restore();
  }

  _renderRhythmBar(ctx, rhythm, timeSec) {
    if (!rhythm) {
      return;
    }

    const centerX = this.width * 0.5;
    const barY = 668;
    const halfWidth = 230;

    ctx.save();

    // Brass rhythm track backdrop
    ctx.fillStyle = 'rgba(8, 13, 26, 0.82)';
    ctx.strokeStyle = 'rgba(230, 194, 105, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    addRoundedRectPath(ctx, centerX - halfWidth - 16, barY - 18, (halfWidth + 16) * 2, 36, 18);
    ctx.fill();
    ctx.stroke();

    // Center timing rail line
    ctx.strokeStyle = 'rgba(184, 137, 51, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - halfWidth, barY);
    ctx.lineTo(centerX + halfWidth, barY);
    ctx.stroke();

    // Center beat target diamond with harmonic aura on streaks
    const targetGlow = rhythm.inPerfectWindow
      ? this.palette.SUCCESS
      : rhythm.inGoodWindow
        ? this.palette.CRYSTAL_GLOW
        : this.palette.BRASS_GOLD;
    const targetSize = rhythm.inPerfectWindow ? 12 : 9.5;

    if ((rhythm.streak || 0) >= 3 || rhythm.inGoodWindow) {
      const auraPulse = 14 + 3 * Math.sin(timeSec * 8);
      ctx.strokeStyle = rhythm.streak >= 3 ? 'rgba(230, 194, 105, 0.42)' : 'rgba(66, 212, 244, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(centerX, barY, auraPulse, 0, TWO_PI);
      ctx.stroke();
    }

    ctx.fillStyle = rhythm.inGoodWindow ? targetGlow : 'rgba(12, 20, 40, 0.95)';
    ctx.strokeStyle = targetGlow;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(centerX, barY - targetSize);
    ctx.lineTo(centerX + targetSize, barY);
    ctx.lineTo(centerX, barY + targetSize);
    ctx.lineTo(centerX - targetSize, barY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Incoming symmetric beat orbs converging from both sides toward centerX
    const spacingPx = halfWidth / 2.6;
    for (const beat of rhythm.upcomingBeats || []) {
      if (!beat.active || beat.beatsAway < -0.15 || beat.beatsAway > 2.6) {
        continue;
      }
      const dist = Math.max(0, beat.beatsAway) * spacingPx;
      const alpha = Math.max(0.2, 1 - Math.abs(beat.beatsAway) / 2.6);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = beat.beatsAway <= 0.25 ? this.palette.CRYSTAL_CORE : this.palette.CRYSTAL_GLOW;

      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(centerX + side * dist, barY, 5, 0, TWO_PI);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Left/right BPM and Streak badges
    ctx.fillStyle = this.palette.TEXT_MUTED;
    ctx.font = '600 11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${rhythm.bpm} BPM`, centerX - halfWidth - 4, barY);

    ctx.textAlign = 'right';
    ctx.fillStyle = rhythm.streak > 0 ? this.palette.BRASS_GOLD : this.palette.TEXT_MUTED;
    ctx.fillText(`STREAK x${rhythm.streak || 0}`, centerX + halfWidth + 4, barY);

    // Fading timing grade callout
    if (rhythm.lastGrade && rhythm.lastGradeTimerSec > 0) {
      const alpha = Math.min(1, rhythm.lastGradeTimerSec / 0.35);
      const color = rhythm.lastGrade === 'PERFECT'
        ? this.palette.SUCCESS
        : rhythm.lastGrade === 'GOOD'
          ? this.palette.CRYSTAL_GLOW
          : this.palette.DANGER;
      const label = rhythm.lastGrade === 'MISS' ? 'OFF BEAT' : rhythm.lastGrade;
      const lift = (0.75 - rhythm.lastGradeTimerSec) * 14;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.font = '700 13px Cinzel, Palatino, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, centerX, barY - 30 - lift);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  _drawBrassPanel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(10, 16, 34, 0.82)';
    ctx.strokeStyle = 'rgba(230, 194, 105, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    addRoundedRectPath(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Inner brass hairline border
    ctx.strokeStyle = 'rgba(184, 137, 51, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    addRoundedRectPath(ctx, x + 4, y + 4, w - 8, h - 8, 5);
    ctx.stroke();
  }
}
