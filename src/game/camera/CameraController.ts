/**
 * CameraController – smooth-follow camera with dead-zone,
 * look-ahead, and world-bounds clamping.
 */

import Phaser from 'phaser';

export interface CameraControllerConfig {
  /** Width of the dead-zone (pixels). The camera won't move until the target is outside. */
  deadZoneWidth: number;
  /** Height of the dead-zone (pixels). */
  deadZoneHeight: number;
  /** How far ahead of the player the camera looks (pixels). */
  lookAheadX: number;
  /** Smoothing factor (0 = instant, 1 = never reaches). Typical: 0.1. */
  lerp: number;
}

const DEFAULT_CONFIG: CameraControllerConfig = {
  deadZoneWidth: 40,
  deadZoneHeight: 30,
  lookAheadX: 50,
  lerp: 0.1,
};

export class CameraController {
  private camera: Phaser.Cameras.Scene2D.Camera;
  private target: Phaser.GameObjects.Components.Transform | null = null;
  private config: CameraControllerConfig;
  private lastFacing: number = 1; // 1 = right, -1 = left

  constructor(
    camera: Phaser.Cameras.Scene2D.Camera,
    config?: Partial<CameraControllerConfig>,
  ) {
    this.camera = camera;
    this.config = { ...DEFAULT_CONFIG, ...config };

    // Apply dead zone
    this.camera.setDeadzone(this.config.deadZoneWidth, this.config.deadZoneHeight);
  }

  /** Set the object the camera should follow. */
  follow(target: Phaser.GameObjects.Components.Transform): void {
    this.target = target;
    this.camera.startFollow(
      target as unknown as Phaser.GameObjects.GameObject,
      false,
      this.config.lerp,
      this.config.lerp,
    );
  }

  /** Clamp the camera to world bounds. */
  setBounds(x: number, y: number, width: number, height: number): void {
    this.camera.setBounds(x, y, width, height);
  }

  /**
   * Call every frame to apply look-ahead offset.
   * @param facingDir  1 (right) or -1 (left)
   */
  update(facingDir: number): void {
    if (!this.target) return;
    // Smooth facing change
    this.lastFacing = Phaser.Math.Linear(this.lastFacing, facingDir, 0.05);
    this.camera.setFollowOffset(
      -this.lastFacing * this.config.lookAheadX,
      0,
    );
  }
}
