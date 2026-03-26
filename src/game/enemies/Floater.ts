/**
 * Floater — a floating / flying enemy.
 *
 * Hovers in place bobbing gently. When the player comes within
 * 150 px it chases toward them. Returns to its home position
 * when the player moves far away.
 *
 * Rendered as a glowing orb with small wings. Red/orange coloured.
 * 1 HP, drops tings on death.
 */

import { FLOATER_SPEED, COLORS } from '../constants';
import { Enemy } from '../entities/Enemy';

const FW = 12;
const FH = 12;

const CHASE_RANGE = 150;
const RETURN_RANGE = 200;
const BOB_AMPLITUDE = 3;
const BOB_FREQUENCY = 2.5;
const WING_FREQUENCY = 8;

export class Floater extends Enemy {
  /** Original spawn position the floater returns to. */
  private homeX: number;
  private homeY: number;

  /** Accumulated time for animations. */
  private animTimer: number = 0;

  /** Reference to the player position — set by the scene. */
  playerRef: { x: number; y: number } | null = null;

  /** Whether currently chasing the player. */
  private chasing: boolean = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, FW, FH, 1, 1, FLOATER_SPEED);
    this.homeX = x;
    this.homeY = y;
    this.tingDropCount = 3;
    this.renderEnemy();
  }

  // ---- AI ----

  updateBehavior(dt: number): void {
    this.animTimer += dt;

    if (!this.playerRef) {
      this.idle(dt);
      return;
    }

    const dx = this.playerRef.x - (this.x + FW / 2);
    const dy = this.playerRef.y - (this.y + FH / 2);
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < CHASE_RANGE) {
      this.chasing = true;
    } else if (dist > RETURN_RANGE) {
      this.chasing = false;
    }

    if (this.chasing) {
      this.chase(dx, dy, dist, dt);
    } else {
      this.returnHome(dt);
    }
  }

  private idle(_dt: number): void {
    // Gentle bob
    this.y = this.homeY + Math.sin(this.animTimer * BOB_FREQUENCY) * BOB_AMPLITUDE;
  }

  private chase(dx: number, dy: number, dist: number, dt: number): void {
    if (dist < 1) return;
    const nx = dx / dist;
    const ny = dy / dist;
    this.x += nx * this.speed * dt;
    this.y += ny * this.speed * dt;

    // Gentle bob on top of chase
    this.y += Math.sin(this.animTimer * BOB_FREQUENCY) * BOB_AMPLITUDE * 0.3;

    this.facing = nx >= 0 ? 1 : -1;
  }

  private returnHome(dt: number): void {
    const dx = this.homeX - this.x;
    const dy = this.homeY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 2) {
      this.idle(dt);
      return;
    }
    const nx = dx / dist;
    const ny = dy / dist;
    const returnSpeed = this.speed * 0.6;
    this.x += nx * returnSpeed * dt;
    this.y += ny * returnSpeed * dt;
  }

  // ---- Rendering ----

  renderEnemy(): void {
    this.clear();

    const cx = FW / 2;
    const cy = FH / 2;
    const wingFlap = Math.sin(this.animTimer * WING_FREQUENCY);

    // Glow / aura (larger translucent circle)
    this.fillStyle(COLORS.danger, 0.25);
    this.fillCircle(cx, cy, FW / 2 + 1);

    // Main body (orb)
    this.fillStyle(0xff6633);
    this.fillCircle(cx, cy, FW / 2 - 1);

    // Inner highlight
    this.fillStyle(0xffaa66);
    this.fillCircle(cx - 1, cy - 1, 2);

    // Eye
    this.fillStyle(0xffffff);
    const eyeOffX = this.facing === 1 ? 2 : -2;
    this.fillCircle(cx + eyeOffX, cy - 1, 2);
    this.fillStyle(0x000000);
    this.fillCircle(cx + eyeOffX + this.facing, cy - 1, 1);

    // Wings
    this.fillStyle(0xffcc88, 0.6);
    const wingY = cy - 1 + wingFlap * 2;
    // Left wing
    this.fillEllipse(cx - FW / 2 - 2, wingY, 4, 3);
    // Right wing
    this.fillEllipse(cx + FW / 2 + 2, wingY, 4, 3);
  }
}
