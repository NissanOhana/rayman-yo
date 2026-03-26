/**
 * A pushable wooden crate / block.
 *
 * - Can be pushed left or right by the player.
 * - Subject to gravity (falls when no ground below).
 * - Collides with platforms, other blocks, and walls.
 * - Can land on pressure plates (activates them).
 * - 16x16 pixels (one tile).
 */

import Phaser from 'phaser';
import { TILE_SIZE, GRAVITY, TERMINAL_VELOCITY, COLORS, DEPTH } from '../constants';
import type { AABB } from './PuzzleElement';

const BW = TILE_SIZE;
const BH = TILE_SIZE;

/** Speed the block moves when pushed (px/s). */
const PUSH_SPEED = 60;

export class MovableBlock extends Phaser.GameObjects.Graphics {
  readonly id: string;

  /** Velocity for gravity simulation. */
  velocityX: number = 0;
  velocityY: number = 0;

  /** Whether the block is resting on solid ground this frame. */
  grounded: boolean = false;

  /** Mass value for pressure plate weight checks. */
  readonly mass: number = 1;

  constructor(scene: Phaser.Scene, x: number, y: number, id: string) {
    super(scene, { x, y });
    this.id = id;
    this.setDepth(DEPTH.puzzleElements);
    scene.add.existing(this);
    this.render();
  }

  // ---- Physics helpers ----

  getBounds(): AABB {
    return { x: this.x, y: this.y, w: BW, h: BH };
  }

  getWidth(): number {
    return BW;
  }

  getHeight(): number {
    return BH;
  }

  /** Apply a push in the given direction (-1 = left, +1 = right). */
  push(direction: -1 | 1): void {
    this.velocityX = direction * PUSH_SPEED;
  }

  /**
   * Frame update — apply gravity and velocity.
   * Collision resolution with the tile map should be handled externally
   * (same as the player physics loop).
   */
  update(_time: number, delta: number): void {
    const dt = delta / 1000;

    // Gravity
    if (!this.grounded) {
      this.velocityY = Math.min(TERMINAL_VELOCITY, this.velocityY + GRAVITY * dt);
    }

    // Apply velocity
    this.x += this.velocityX * dt;
    this.y += this.velocityY * dt;

    // Friction — stop horizontal movement after push
    this.velocityX *= 0.85;
    if (Math.abs(this.velocityX) < 1) {
      this.velocityX = 0;
    }

    // Reset grounded flag — the collision system should set it each frame
    this.grounded = false;
  }

  // ---- Procedural rendering ----

  render(): void {
    this.clear();

    // Wooden crate body
    this.fillStyle(COLORS.brown);
    this.fillRect(0, 0, BW, BH);

    // Darker border
    this.lineStyle(1, 0x5a2d0c);
    this.strokeRect(0, 0, BW, BH);

    // Cross planks
    this.lineStyle(1, 0x6b3a1f);
    // Horizontal middle plank
    this.fillStyle(0x7a4520);
    this.fillRect(0, BH / 2 - 1, BW, 2);
    // Vertical middle plank
    this.fillRect(BW / 2 - 1, 0, 2, BH);

    // Diagonal cross lines for crate look
    this.lineStyle(1, 0x5a2d0c);
    this.beginPath();
    this.moveTo(1, 1);
    this.lineTo(BW - 1, BH - 1);
    this.strokePath();
    this.beginPath();
    this.moveTo(BW - 1, 1);
    this.lineTo(1, BH - 1);
    this.strokePath();

    // Corner nails
    this.fillStyle(0xaaaaaa);
    const nail = 2;
    this.fillRect(1, 1, nail, nail);
    this.fillRect(BW - 3, 1, nail, nail);
    this.fillRect(1, BH - 3, nail, nail);
    this.fillRect(BW - 3, BH - 3, nail, nail);

    // Wood grain detail (a few lighter horizontal lines)
    this.fillStyle(0x9b6633);
    this.fillRect(3, 4, 4, 1);
    this.fillRect(9, 10, 5, 1);
    this.fillRect(2, 13, 3, 1);
  }
}
