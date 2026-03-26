/**
 * Abstract base class for all enemy types.
 *
 * Extends Phaser.GameObjects.Graphics — every enemy is rendered
 * procedurally as a pixel-art character using the Graphics API.
 *
 * Provides:
 *  - HP, damage, speed
 *  - AABB bounds for the custom physics system
 *  - Damage / knockback handling
 *  - Death animation (flash, shrink, disappear)
 *  - Ting drops on death
 */

import Phaser from 'phaser';
import { DEPTH, FIST_DAMAGE } from '../constants';

export interface AABB {
  x: number;
  y: number;
  w: number;
  h: number;
}

export abstract class Enemy extends Phaser.GameObjects.Graphics {
  /** Current hit points. */
  hp: number;
  /** Damage dealt to the player on contact. */
  contactDamage: number;
  /** Movement speed (px/s). */
  speed: number;

  /** Collision box dimensions. */
  protected boxWidth: number;
  protected boxHeight: number;

  /** Velocity for physics. */
  velocityX: number = 0;
  velocityY: number = 0;

  /** Whether the enemy is on solid ground. */
  grounded: boolean = false;

  /** Direction the enemy faces (-1 left, 1 right). */
  protected facing: -1 | 1 = 1;

  /** True while the death animation is playing. */
  protected dying: boolean = false;
  private deathTimer: number = 0;
  private readonly deathDuration: number = 0.4; // seconds

  /** Flash timer for hit feedback. */
  private hitFlashTimer: number = 0;
  private readonly hitFlashDuration: number = 0.15;

  /** Knockback velocity applied on hit. */
  private knockbackVx: number = 0;
  private knockbackVy: number = 0;
  private knockbackTimer: number = 0;
  private readonly knockbackDuration: number = 0.2;

  /** How many tings to drop on death. */
  protected tingDropCount: number = 3;

  /** Callback the scene can set to spawn tings on death. */
  onDeath: ((x: number, y: number, count: number) => void) | null = null;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    hp: number,
    contactDamage: number,
    speed: number,
  ) {
    super(scene, { x, y });
    this.boxWidth = width;
    this.boxHeight = height;
    this.hp = hp;
    this.contactDamage = contactDamage;
    this.speed = speed;
    this.setDepth(DEPTH.enemies);
    scene.add.existing(this as unknown as Phaser.GameObjects.Graphics);
  }

  // ---- AABB ----

  getBounds(): AABB {
    return {
      x: this.x,
      y: this.y,
      w: this.boxWidth,
      h: this.boxHeight,
    };
  }

  // ---- Damage ----

  /**
   * Apply damage from the player's fist.
   * `fromX` is the x position of the fist for knockback direction.
   */
  takeDamage(fromX: number, amount: number = FIST_DAMAGE): void {
    if (this.dying) return;

    this.hp -= amount;
    this.hitFlashTimer = this.hitFlashDuration;

    // Knockback away from damage source
    const dir = this.x + this.boxWidth / 2 > fromX ? 1 : -1;
    this.knockbackVx = dir * 200;
    this.knockbackVy = -100;
    this.knockbackTimer = this.knockbackDuration;

    if (this.hp <= 0) {
      this.die();
    }
  }

  protected die(): void {
    this.dying = true;
    this.deathTimer = 0;
    this.velocityX = 0;
    this.velocityY = 0;

    // Callback for ting spawning
    const cx = this.x + this.boxWidth / 2;
    const cy = this.y + this.boxHeight / 2;
    this.onDeath?.(cx, cy, this.tingDropCount);
  }

  isAlive(): boolean {
    return !this.dying && this.hp > 0;
  }

  isDying(): boolean {
    return this.dying;
  }

  // ---- Frame update ----

  update(_time: number, delta: number): void {
    const dt = delta / 1000;

    // Death animation
    if (this.dying) {
      this.deathTimer += dt;
      const t = Math.min(1, this.deathTimer / this.deathDuration);

      // Flash alpha and shrink
      this.setAlpha(1 - t * 0.6);
      this.setScale(1 - t * 0.8);

      // Flicker
      this.setVisible(Math.sin(this.deathTimer * 30) > 0);

      if (this.deathTimer >= this.deathDuration) {
        this.destroy();
        return;
      }
      this.renderEnemy();
      return;
    }

    // Knockback
    if (this.knockbackTimer > 0) {
      this.knockbackTimer -= dt;
      this.x += this.knockbackVx * dt;
      this.y += this.knockbackVy * dt;
      this.knockbackVx *= 0.9;
      this.knockbackVy *= 0.9;
    }

    // Hit flash
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
      // Flash white
      this.setAlpha(Math.sin(this.hitFlashTimer * 40) > 0 ? 0.5 : 1);
    } else {
      this.setAlpha(1);
    }

    // Subclass-specific AI
    this.updateBehavior(dt);

    // Redraw
    this.renderEnemy();
  }

  // ---- Abstract ----

  /** Subclass AI logic — called every frame while alive. */
  abstract updateBehavior(dt: number): void;

  /** Subclass rendering — redraw the procedural graphics. */
  abstract renderEnemy(): void;
}
