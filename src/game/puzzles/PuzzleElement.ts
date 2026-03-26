/**
 * Abstract base class for all puzzle elements.
 *
 * Extends Phaser.GameObjects.Graphics so every element is rendered
 * procedurally (pixel-art style) with no sprite sheets required.
 *
 * Provides:
 *  - A tiny state machine (string-based)
 *  - Shortcuts for emitting / listening on the PuzzleEventBus
 *  - AABB bounds for the custom physics system
 *  - Per-frame update hook
 */

import Phaser from 'phaser';
import { DEPTH } from '../constants';
import { puzzleEventBus } from './EventBus';

export interface AABB {
  x: number;
  y: number;
  w: number;
  h: number;
}

export abstract class PuzzleElement extends Phaser.GameObjects.Graphics {
  /** Unique identifier used for event targeting (e.g. "switch_1"). */
  readonly id: string;

  /** Width in pixels for collision / rendering. */
  protected elementWidth: number;
  /** Height in pixels for collision / rendering. */
  protected elementHeight: number;

  /** Current state label. */
  protected puzzleState: string;
  /** Timer accumulated while in the current state (seconds). */
  protected stateTime: number = 0;

  /** Callbacks bound via listenBus so we can clean up on destroy. */
  private _busBindings: { event: string; cb: (...args: unknown[]) => void }[] = [];

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    id: string,
    initialState: string,
  ) {
    super(scene, { x, y });
    this.id = id;
    this.elementWidth = width;
    this.elementHeight = height;
    this.puzzleState = initialState;
    this.setDepth(DEPTH.puzzleElements);
    scene.add.existing(this as unknown as Phaser.GameObjects.Graphics);
  }

  // ---- State helpers ----

  protected setPuzzleState(newState: string): void {
    if (newState === this.puzzleState) return;
    this.puzzleState = newState;
    this.stateTime = 0;
  }

  protected isState(s: string): boolean {
    return this.puzzleState === s;
  }

  // ---- EventBus helpers ----

  /** Emit on the shared puzzle event bus. */
  protected emitBus(event: string, data?: unknown): void {
    puzzleEventBus.emit(event, data);
  }

  /** Subscribe on the bus and track the binding for automatic cleanup. */
  protected listenBus(event: string, cb: (...args: unknown[]) => void): void {
    puzzleEventBus.on(event, cb);
    this._busBindings.push({ event, cb });
  }

  // ---- AABB for physics ----

  /** Return the axis-aligned bounding box in world coordinates. */
  getCollisionBounds(): AABB {
    return {
      x: this.x,
      y: this.y,
      w: this.elementWidth,
      h: this.elementHeight,
    };
  }

  // ---- Abstract methods ----

  /** Called when the element is activated (puzzle-specific meaning). */
  abstract onActivate(): void;
  /** Called when the element is deactivated. */
  abstract onDeactivate(): void;
  /** Redraw the procedural graphic. */
  abstract render(): void;

  // ---- Lifecycle ----

  /** Call every frame from the scene update loop. */
  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.stateTime += dt;
  }

  /** Clean up bus listeners when destroyed. */
  destroy(fromScene?: boolean): void {
    for (const b of this._busBindings) {
      puzzleEventBus.off(b.event, b.cb);
    }
    this._busBindings.length = 0;
    super.destroy(fromScene);
  }
}
