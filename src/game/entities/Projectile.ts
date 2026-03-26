/**
 * Enemy projectile — a small glowing circle that travels in a
 * fixed direction, dealing 1 damage to the player on contact.
 *
 * Destroyed when it hits a wall/ground or exceeds its lifetime.
 */

import Phaser from 'phaser';
import { COLORS, DEPTH } from '../constants';

export interface AABB {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PROJ_RADIUS = 3;
const PROJ_SPEED = 220;     // px/s
const PROJ_LIFETIME = 2.5;  // seconds
const PROJ_MAX_DIST = 300;  // max travel distance in px

export class Projectile extends Phaser.GameObjects.Graphics {
  /** Normalised direction. */
  private dirX: number;
  private dirY: number;

  /** Speed in px/s. */
  private speed: number;

  /** Time alive in seconds. */
  private age: number = 0;

  /** Distance travelled from spawn. */
  private distanceTravelled: number = 0;

  /** Whether the projectile is still active. */
  private alive: boolean = true;

  /** Damage dealt to the player on contact. */
  readonly damage: number = 1;

  /** Animation timer for glow pulse. */
  private animTimer: number = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    speed: number = PROJ_SPEED,
  ) {
    super(scene, { x, y });
    this.dirX = dirX;
    this.dirY = dirY;
    this.speed = speed;
    this.setDepth(DEPTH.enemies);
    scene.add.existing(this);
    this.render();
  }

  // ---- AABB ----

  getBounds(): AABB {
    return {
      x: this.x - PROJ_RADIUS,
      y: this.y - PROJ_RADIUS,
      w: PROJ_RADIUS * 2,
      h: PROJ_RADIUS * 2,
    };
  }

  // ---- Lifecycle ----

  isAlive(): boolean {
    return this.alive;
  }

  kill(): void {
    this.alive = false;
  }

  // ---- Frame update ----

  update(_time: number, delta: number): void {
    if (!this.alive) return;

    const dt = delta / 1000;
    this.age += dt;
    this.animTimer += dt;

    // Move
    const dx = this.dirX * this.speed * dt;
    const dy = this.dirY * this.speed * dt;
    this.x += dx;
    this.y += dy;
    this.distanceTravelled += Math.sqrt(dx * dx + dy * dy);

    // Check lifetime / distance
    if (this.age >= PROJ_LIFETIME || this.distanceTravelled >= PROJ_MAX_DIST) {
      this.alive = false;
    }

    this.render();
  }

  // ---- Rendering ----

  private render(): void {
    this.clear();

    const pulse = Math.sin(this.animTimer * 15) * 0.3 + 0.7;

    // Outer glow
    this.fillStyle(COLORS.danger, 0.3 * pulse);
    this.fillCircle(0, 0, PROJ_RADIUS + 2);

    // Main body
    this.fillStyle(COLORS.danger, pulse);
    this.fillCircle(0, 0, PROJ_RADIUS);

    // Bright core
    this.fillStyle(0xffffff, 0.8);
    this.fillCircle(0, 0, 1);
  }
}
