/**
 * Crawler — a ground patrol enemy.
 *
 * Walks back and forth on platforms, turning at edges (won't fall off)
 * or when hitting walls.
 *
 * Rendered as a small purple critter / bug with legs and antennae.
 * 1 HP, drops tings on death.
 */

import { CRAWLER_SPEED, GRAVITY, TERMINAL_VELOCITY, COLORS } from '../constants';
import { Enemy } from '../entities/Enemy';

const CW = 14;
const CH = 10;

export class Crawler extends Enemy {
  /** Simple walk animation timer. */
  private walkTimer: number = 0;

  /** Callback: the scene provides a function to test if a tile is solid. */
  isTileSolid: ((tileX: number, tileY: number) => boolean) | null = null;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    facing: -1 | 1 = 1,
  ) {
    super(scene, x, y, CW, CH, 1, 1, CRAWLER_SPEED);
    this.facing = facing;
    this.tingDropCount = 2;
    this.renderEnemy();
  }

  // ---- AI ----

  updateBehavior(dt: number): void {
    this.walkTimer += dt;

    // Apply gravity
    if (!this.grounded) {
      this.velocityY = Math.min(TERMINAL_VELOCITY, this.velocityY + GRAVITY * dt);
    }

    // Walk in facing direction
    this.velocityX = this.facing * this.speed;

    // Apply velocity
    this.x += this.velocityX * dt;
    this.y += this.velocityY * dt;

    // Edge detection & wall detection are handled externally by the
    // collision system. The following public method can be called to flip:
    // crawler.turnAround()

    // Reset grounded each frame — collision system sets it
    this.grounded = false;
  }

  /** Called by the collision system when the crawler should reverse. */
  turnAround(): void {
    this.facing = (this.facing === 1 ? -1 : 1) as -1 | 1;
  }

  /** Check if there is ground ahead (one tile ahead and one tile down). */
  shouldTurn(tileSize: number): boolean {
    if (!this.isTileSolid) return false;
    const edgeX = this.facing === 1 ? this.x + CW + 1 : this.x - 1;
    const belowY = this.y + CH + 1;
    const tx = Math.floor(edgeX / tileSize);
    const ty = Math.floor(belowY / tileSize);
    // If there's no ground ahead, turn
    return !this.isTileSolid(tx, ty);
  }

  // ---- Rendering ----

  renderEnemy(): void {
    this.clear();

    const bob = Math.sin(this.walkTimer * 8) * 1;

    // Body (round-ish purple blob)
    this.fillStyle(COLORS.playerBody);  // purple
    this.fillRect(2, 2 + bob, CW - 4, CH - 4);

    // Darker shell top
    this.fillStyle(0x4a2d70);
    this.fillRect(3, 2 + bob, CW - 6, 3);

    // Eyes
    this.fillStyle(0xffffff);
    const eyeX = this.facing === 1 ? CW - 6 : 3;
    this.fillRect(eyeX, 3 + bob, 2, 2);
    this.fillStyle(0x000000);
    this.fillRect(eyeX + (this.facing === 1 ? 1 : 0), 4 + bob, 1, 1);

    // Legs (3 pairs)
    this.fillStyle(0x3a1f60);
    const legOffsets = [2, 5, 8];
    for (let i = 0; i < legOffsets.length; i++) {
      const lx = legOffsets[i]!;
      const legBob = Math.sin(this.walkTimer * 12 + i * 2) * 1;
      // Left leg
      this.fillRect(lx, CH - 2 + legBob, 1, 2);
      // Right leg
      this.fillRect(lx + 3, CH - 2 - legBob, 1, 2);
    }

    // Antennae
    this.fillStyle(0x3a1f60);
    const antX = this.facing === 1 ? CW - 4 : 1;
    this.fillRect(antX, bob, 1, 2);
    this.fillRect(antX + 2, bob - 1, 1, 2);
  }
}
