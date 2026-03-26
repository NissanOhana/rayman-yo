/**
 * A floor-mounted pressure plate.
 *
 * States: RELEASED, PRESSED
 *
 * Activated when the player or a movable block overlaps the plate.
 * Deactivates when nothing is pressing it any longer.
 *
 * Emits: "plate_{id}_pressed" / "plate_{id}_released"
 */

import { TILE_SIZE, COLORS } from '../constants';
import { PuzzleElement } from './PuzzleElement';

const PW = TILE_SIZE;       // 16
const PH = 4;               // thin plate

export class PressurePlate extends PuzzleElement {
  /** Visual depression amount in pixels when pressed. */
  private depression: number = 0;
  private readonly maxDepression: number = 2;

  /** Set of entity IDs currently overlapping. */
  private overlapping: Set<string> = new Set();

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    id: string,
  ) {
    super(scene, x, y, PW, PH, id, 'RELEASED');
    this.render();
  }

  // ---- External overlap API ----

  /**
   * Call this from the collision/overlap system each frame for every
   * entity (player, movable block, etc.) that overlaps the plate.
   * `entityId` should be unique per entity (e.g. "player", "block_3").
   */
  addOverlap(entityId: string): void {
    const wasEmpty = this.overlapping.size === 0;
    this.overlapping.add(entityId);
    if (wasEmpty && this.overlapping.size > 0) {
      this.onActivate();
    }
  }

  /**
   * Call once per frame AFTER all overlap checks.
   * Any entity not re-added via addOverlap since the last flush is removed.
   */
  flushOverlaps(currentEntities: Set<string>): void {
    // Remove entities that are no longer overlapping
    for (const eid of this.overlapping) {
      if (!currentEntities.has(eid)) {
        this.overlapping.delete(eid);
      }
    }

    if (this.overlapping.size === 0 && this.isState('PRESSED')) {
      this.onDeactivate();
    }
  }

  /** Simple check: call with false to mark no overlaps this frame. */
  setPressed(pressed: boolean): void {
    if (pressed && this.isState('RELEASED')) {
      this.onActivate();
    } else if (!pressed && this.isState('PRESSED')) {
      this.onDeactivate();
    }
  }

  // ---- State changes ----

  onActivate(): void {
    if (this.isState('PRESSED')) return;
    this.setPuzzleState('PRESSED');
    this.emitBus(`plate_${this.id}_pressed`);
  }

  onDeactivate(): void {
    if (this.isState('RELEASED')) return;
    this.setPuzzleState('RELEASED');
    this.emitBus(`plate_${this.id}_released`);
  }

  // ---- Frame update ----

  override update(time: number, delta: number): void {
    super.update(time, delta);
    const dt = delta / 1000;

    // Animate depression
    const target = this.isState('PRESSED') ? this.maxDepression : 0;
    const speed = 20; // px/s
    if (this.depression < target) {
      this.depression = Math.min(target, this.depression + speed * dt);
      this.render();
    } else if (this.depression > target) {
      this.depression = Math.max(target, this.depression - speed * dt);
      this.render();
    }
  }

  // ---- Procedural rendering ----

  render(): void {
    this.clear();

    const pressed = this.isState('PRESSED');
    const depY = this.depression;

    // Recessed slot in the floor
    this.fillStyle(0x333333);
    this.fillRect(0, 0, PW, PH);

    // Plate surface (shifts down when pressed)
    const plateColor = pressed ? 0x888888 : 0xaaaaaa;
    this.fillStyle(plateColor);
    this.fillRect(1, depY, PW - 2, PH - 1);

    // Center indicator light
    const indicatorColor = pressed ? COLORS.gold : COLORS.danger;
    this.fillStyle(indicatorColor);
    this.fillRect(PW / 2 - 2, depY + 1, 4, 2);

    // Edge highlight
    this.fillStyle(0xcccccc);
    this.fillRect(1, depY, PW - 2, 1);
  }
}
