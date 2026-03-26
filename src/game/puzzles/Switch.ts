/**
 * A wall-mounted switch / lever.
 *
 * Can be toggled by:
 *  - The player pressing 'E' while nearby
 *  - A fist projectile colliding with the switch AABB
 *
 * States: OFF, ON
 *
 * Emits: "switch_{id}_on" / "switch_{id}_off"
 *
 * Optional timed mode: when `timedDuration` > 0 the switch
 * automatically returns to OFF after that many seconds.
 */

import { TILE_SIZE, COLORS } from '../constants';
import { PuzzleElement } from './PuzzleElement';
import type { AABB } from './PuzzleElement';

const SW = TILE_SIZE;       // 16
const SH = TILE_SIZE;       // 16

const LEVER_ANIM_DURATION = 0.15; // seconds

export class Switch extends PuzzleElement {
  /** If > 0 the switch auto-deactivates after this many seconds. */
  private timedDuration: number;
  /** Normalised animation progress 0..1 when toggling. */
  private animProgress: number = 0;
  private animating: boolean = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    id: string,
    timedDuration: number = 0,
  ) {
    super(scene, x, y, SW, SH, id, 'OFF');
    this.timedDuration = timedDuration;
    this.render();
  }

  // ---- Activation ----

  onActivate(): void {
    if (this.isState('ON')) return;
    this.setPuzzleState('ON');
    this.animating = true;
    this.animProgress = 0;
    this.emitBus(`switch_${this.id}_on`);
  }

  onDeactivate(): void {
    if (this.isState('OFF')) return;
    this.setPuzzleState('OFF');
    this.animating = true;
    this.animProgress = 0;
    this.emitBus(`switch_${this.id}_off`);
  }

  toggle(): void {
    if (this.isState('OFF')) {
      this.onActivate();
    } else {
      this.onDeactivate();
    }
  }

  // ---- Public helpers for external collision detection ----

  /** Interaction zone slightly larger than the switch for E-key range. */
  getInteractionBounds(): AABB {
    const margin = 8;
    return {
      x: this.x - margin,
      y: this.y - margin,
      w: this.elementWidth + margin * 2,
      h: this.elementHeight + margin * 2,
    };
  }

  // ---- Frame update ----

  override update(time: number, delta: number): void {
    super.update(time, delta);
    const dt = delta / 1000;

    // Toggle animation
    if (this.animating) {
      this.animProgress += dt / LEVER_ANIM_DURATION;
      if (this.animProgress >= 1) {
        this.animProgress = 1;
        this.animating = false;
      }
      this.render();
    }

    // Timed auto-off
    if (this.timedDuration > 0 && this.isState('ON') && !this.animating) {
      if (this.stateTime >= this.timedDuration) {
        this.onDeactivate();
      }
    }
  }

  // ---- Procedural rendering ----

  render(): void {
    this.clear();

    const isOn = this.isState('ON');
    const t = this.animating ? this.animProgress : 1;

    // Metal backplate
    this.fillStyle(0x777777);
    this.fillRect(0, 0, SW, SH);
    // Border
    this.lineStyle(1, 0x555555);
    this.strokeRect(0, 0, SW, SH);

    // Rivets in corners
    this.fillStyle(0x999999);
    const rivet = 2;
    this.fillRect(1, 1, rivet, rivet);
    this.fillRect(SW - 3, 1, rivet, rivet);
    this.fillRect(1, SH - 3, rivet, rivet);
    this.fillRect(SW - 3, SH - 3, rivet, rivet);

    // Lever slot (vertical line in centre)
    this.fillStyle(0x333333);
    this.fillRect(SW / 2 - 1, 3, 2, SH - 6);

    // Lever handle position — lerps between bottom (OFF) and top (ON)
    const leverLen = 5;
    const topY = 3;
    const bottomY = SH - 3 - leverLen;
    const targetY = isOn ? topY : bottomY;
    const fromY = isOn ? bottomY : topY;
    const leverY = fromY + (targetY - fromY) * t;

    // Lever handle
    const leverColor = isOn ? COLORS.danger : COLORS.gold;
    this.fillStyle(leverColor);
    this.fillRect(SW / 2 - 3, leverY, 6, leverLen);

    // Small indicator light
    const indicatorColor = isOn ? 0x00ff00 : 0xff0000;
    this.fillStyle(indicatorColor);
    this.fillRect(SW / 2 - 1, SH - 3, 2, 2);
  }
}
