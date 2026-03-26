/**
 * Shooter — a stationary turret enemy.
 *
 * Sits in place and fires a projectile toward the player at regular
 * intervals (SHOOTER_COOLDOWN). Telegraphs the shot by glowing
 * briefly before firing.
 *
 * Rendered as a pedestal with an eye / cannon on top.
 * 2 HP, drops tings on death.
 */

import { SHOOTER_COOLDOWN, SHOOTER_RANGE, COLORS } from '../constants';
import { Enemy } from '../entities/Enemy';
import { Projectile } from '../entities/Projectile';

const SW = 14;
const SH = 18;

const TELEGRAPH_TIME = 0.4; // seconds before shot when glow starts

export class Shooter extends Enemy {
  /** Milliseconds remaining until next shot. */
  private cooldownRemaining: number;

  /** Active projectiles owned by this shooter. */
  readonly projectiles: Projectile[] = [];

  /** Reference to the player position — set by the scene. */
  playerRef: { x: number; y: number } | null = null;

  /** Whether currently telegraphing (glowing before shot). */
  private telegraphing: boolean = false;

  /** Animation timer. */
  private animTimer: number = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, SW, SH, 2, 1, 0);
    this.cooldownRemaining = SHOOTER_COOLDOWN;
    this.tingDropCount = 5;
    this.renderEnemy();
  }

  // ---- AI ----

  updateBehavior(dt: number): void {
    this.animTimer += dt;

    // Update existing projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]!;
      p.update(0, dt * 1000);
      if (!p.isAlive()) {
        p.destroy();
        this.projectiles.splice(i, 1);
      }
    }

    if (!this.playerRef) return;

    // Check player in range
    const dx = this.playerRef.x - (this.x + SW / 2);
    const dy = this.playerRef.y - (this.y + SH / 2);
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Face the player
    if (dx !== 0) {
      this.facing = dx > 0 ? 1 : -1;
    }

    if (dist > SHOOTER_RANGE) {
      this.cooldownRemaining = SHOOTER_COOLDOWN;
      this.telegraphing = false;
      return;
    }

    this.cooldownRemaining -= dt * 1000;

    // Start telegraph
    if (this.cooldownRemaining <= TELEGRAPH_TIME * 1000 && !this.telegraphing) {
      this.telegraphing = true;
    }

    if (this.cooldownRemaining <= 0) {
      this.fire(dx, dy, dist);
      this.cooldownRemaining = SHOOTER_COOLDOWN;
      this.telegraphing = false;
    }
  }

  private fire(dx: number, dy: number, dist: number): void {
    if (dist < 1) return;

    const nx = dx / dist;
    const ny = dy / dist;

    const spawnX = this.x + SW / 2 + nx * 8;
    const spawnY = this.y + 4 + ny * 4;

    const proj = new Projectile(this.scene, spawnX, spawnY, nx, ny);
    this.projectiles.push(proj);
  }

  /** Clean up projectiles on death. */
  override destroy(fromScene?: boolean): void {
    for (const p of this.projectiles) {
      p.destroy();
    }
    this.projectiles.length = 0;
    super.destroy(fromScene);
  }

  // ---- Rendering ----

  renderEnemy(): void {
    this.clear();

    const telegraphGlow = this.telegraphing ? Math.sin(this.animTimer * 20) * 0.5 + 0.5 : 0;

    // Pedestal base
    this.fillStyle(0x555555);
    this.fillRect(1, SH - 6, SW - 2, 6);

    // Pedestal pillar
    this.fillStyle(0x666666);
    this.fillRect(3, SH - 10, SW - 6, 4);

    // Pedestal top cap
    this.fillStyle(0x777777);
    this.fillRect(2, SH - 12, SW - 4, 2);

    // Turret body / head
    const headColor = this.telegraphing ? lerpColor(0x884444, 0xff4444, telegraphGlow) : 0x884444;
    this.fillStyle(headColor);
    this.fillRect(1, 0, SW - 2, SH - 12);

    // Eye socket
    this.fillStyle(0x222222);
    const eyeX = this.facing === 1 ? SW - 7 : 3;
    this.fillRect(eyeX, 3, 4, 4);

    // Eye / pupil
    const eyeColor = this.telegraphing ? lerpColor(COLORS.danger, 0xffffff, telegraphGlow) : COLORS.danger;
    this.fillStyle(eyeColor);
    this.fillRect(eyeX + 1, 4, 2, 2);

    // Cannon nozzle
    this.fillStyle(0x444444);
    const nozzleX = this.facing === 1 ? SW - 2 : 0;
    this.fillRect(nozzleX, 4, 2, 3);

    // Decorative bolts
    this.fillStyle(0x999999);
    this.fillRect(2, SH - 7, 1, 1);
    this.fillRect(SW - 3, SH - 7, 1, 1);
  }
}

/** Linearly interpolate between two hex colours. */
function lerpColor(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const blue = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | blue;
}
