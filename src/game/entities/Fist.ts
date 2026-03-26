/**
 * Telescopic fist projectile for the player's punch attack.
 *
 * The fist launches forward from the player, travels up to FIST_RANGE,
 * then boomerangs back. Only one fist may be active at a time.
 */

import {
  COLORS,
  FIST_SPEED,
  FIST_RANGE,
  FIST_RETURN_SPEED,
  FIST_DAMAGE,
  DEPTH,
} from '../constants.ts';

export type FistState = 'idle' | 'extending' | 'returning';

export class Fist extends Phaser.GameObjects.Graphics {
  /** Current state of the fist projectile. */
  state: FistState = 'idle';

  /** Direction the fist is traveling: 1 = right, -1 = left. */
  direction: number = 1;

  /** World position of the fist (center). */
  fistX: number = 0;
  fistY: number = 0;

  /** The point the fist was fired from (used to measure range). */
  private originX: number = 0;

  /** Reference back to the player so we can return to them. */
  private ownerRef: { x: number; y: number } | null = null;

  /** Collision radius of the fist graphic. */
  readonly radius: number = 5;

  /** Damage dealt on hit. */
  readonly damage: number = FIST_DAMAGE;

  constructor(scene: Phaser.Scene) {
    super(scene);
    this.setDepth(DEPTH.fist);
    this.setVisible(false);
    scene.add.existing(this);
  }

  /**
   * Launch the fist from the player.
   * @param x       Starting world X
   * @param y       Starting world Y
   * @param dir     1 = right, -1 = left
   * @param owner   Object whose x/y the fist returns to
   */
  fire(x: number, y: number, dir: number, owner: { x: number; y: number }): void {
    if (this.state !== 'idle') return;

    this.state = 'extending';
    this.direction = dir;
    this.fistX = x;
    this.fistY = y;
    this.originX = x;
    this.ownerRef = owner;
    this.setVisible(true);

    this.redraw();
  }

  /**
   * Call every frame to advance the fist.
   * @param dt Delta time in seconds
   */
  tick(dt: number): void {
    if (this.state === 'idle') return;

    if (this.state === 'extending') {
      this.fistX += this.direction * FIST_SPEED * dt;

      const dist = Math.abs(this.fistX - this.originX);
      if (dist >= FIST_RANGE) {
        this.state = 'returning';
      }
    }

    if (this.state === 'returning') {
      if (!this.ownerRef) {
        this.deactivate();
        return;
      }
      const tx = this.ownerRef.x;
      const ty = this.ownerRef.y;
      const dx = tx - this.fistX;
      const dy = ty - this.fistY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 8) {
        this.deactivate();
        return;
      }

      const nx = dx / dist;
      const ny = dy / dist;
      this.fistX += nx * FIST_RETURN_SPEED * dt;
      this.fistY += ny * FIST_RETURN_SPEED * dt;
    }

    // Sync Phaser position for rendering
    this.setPosition(this.fistX, this.fistY);
    this.redraw();
  }

  /**
   * AABB overlap test against a rectangular target.
   * Returns true if the fist circle overlaps the given rect.
   */
  overlapsRect(rx: number, ry: number, rw: number, rh: number): boolean {
    if (this.state === 'idle') return false;

    // Closest point on rect to circle center
    const closestX = Math.max(rx, Math.min(this.fistX, rx + rw));
    const closestY = Math.max(ry, Math.min(this.fistY, ry + rh));
    const dx = this.fistX - closestX;
    const dy = this.fistY - closestY;
    return dx * dx + dy * dy <= this.radius * this.radius;
  }

  /**
   * Notify the fist it hit something — starts returning immediately.
   */
  onHit(): void {
    if (this.state === 'extending') {
      this.state = 'returning';
    }
  }

  /** Whether the fist is currently active (extending or returning). */
  get isActive(): boolean {
    return this.state !== 'idle';
  }

  /** Immediately deactivate and hide the fist. */
  deactivate(): void {
    this.state = 'idle';
    this.setVisible(false);
    this.ownerRef = null;
  }

  // -----------------------------------------------------------------------
  // Drawing
  // -----------------------------------------------------------------------

  private redraw(): void {
    this.clear();
    // Skin-colored circle (drawn at local 0,0 since position is set on the GO)
    this.fillStyle(COLORS.fist, 1);
    this.fillCircle(0, 0, this.radius);
    // Small highlight
    this.fillStyle(0xffffff, 0.3);
    this.fillCircle(-1, -1, this.radius * 0.4);
  }
}
