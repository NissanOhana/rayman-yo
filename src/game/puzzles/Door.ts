/**
 * A blocking door / gate that can be opened by puzzle events.
 *
 * States: CLOSED, OPEN
 *
 * Listens to events from switches / pressure plates to open or close.
 * Supports AND logic: when `requiredEvents` has multiple entries the
 * door only opens once ALL of them have been received.
 *
 * A smooth slide-up animation plays when the door opens.
 */

import { TILE_SIZE, COLORS } from '../constants';
import { PuzzleElement } from './PuzzleElement';
import type { AABB } from './PuzzleElement';

const OPEN_SPEED = 48; // pixels per second the door slides up

export class Door extends PuzzleElement {
  /**
   * Events that must ALL be in the "active" set for the door to open.
   * Example: ["switch_A_on", "plate_B_pressed"]
   */
  private requiredEvents: string[];

  /** Set of currently-active event keys. */
  private activeEvents: Set<string> = new Set();

  /** How far (px) the door has slid up — 0 = fully closed. */
  private openOffset: number = 0;

  /** Full height the door slides. */
  private fullHeight: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    id: string,
    requiredEvents: string[],
  ) {
    super(scene, x, y, width, height, id, 'CLOSED');
    this.requiredEvents = requiredEvents;
    this.fullHeight = height;

    // For each required event, figure out paired on/off events and listen.
    for (const evt of requiredEvents) {
      // Determine the complementary event name.
      const offEvt = this.complementEvent(evt);

      this.listenBus(evt, () => {
        this.activeEvents.add(evt);
        this.evaluateState();
      });

      if (offEvt) {
        this.listenBus(offEvt, () => {
          this.activeEvents.delete(evt);
          this.evaluateState();
        });
      }
    }

    this.render();
  }

  // ---- Helpers ----

  /**
   * Given an "on" event like "switch_A_on" return "switch_A_off",
   * or "plate_B_pressed" -> "plate_B_released". Returns null if
   * the pattern is not recognised.
   */
  private complementEvent(evt: string): string | null {
    if (evt.endsWith('_on')) return evt.replace(/_on$/, '_off');
    if (evt.endsWith('_off')) return evt.replace(/_off$/, '_on');
    if (evt.endsWith('_pressed')) return evt.replace(/_pressed$/, '_released');
    if (evt.endsWith('_released')) return evt.replace(/_released$/, '_pressed');
    return null;
  }

  private evaluateState(): void {
    const allActive = this.requiredEvents.every((e) => this.activeEvents.has(e));
    if (allActive && this.isState('CLOSED')) {
      this.onActivate();
    } else if (!allActive && this.isState('OPEN')) {
      this.onDeactivate();
    }
  }

  // ---- State changes ----

  onActivate(): void {
    this.setPuzzleState('OPEN');
  }

  onDeactivate(): void {
    this.setPuzzleState('CLOSED');
  }

  // ---- Physics bounds ----

  /**
   * When the door is fully open it should not block the player,
   * so the AABB height shrinks as the door slides up.
   */
  override getCollisionBounds(): AABB {
    const visibleH = Math.max(0, this.fullHeight - this.openOffset);
    return {
      x: this.x,
      y: this.y - this.openOffset + (this.fullHeight - visibleH),
      w: this.elementWidth,
      h: visibleH,
    };
  }

  /** True when the door is fully open (no collision). */
  isFullyOpen(): boolean {
    return this.openOffset >= this.fullHeight;
  }

  // ---- Frame update ----

  override update(time: number, delta: number): void {
    super.update(time, delta);
    const dt = delta / 1000;

    if (this.isState('OPEN') && this.openOffset < this.fullHeight) {
      this.openOffset = Math.min(this.fullHeight, this.openOffset + OPEN_SPEED * dt);
      this.render();
    } else if (this.isState('CLOSED') && this.openOffset > 0) {
      this.openOffset = Math.max(0, this.openOffset - OPEN_SPEED * dt);
      this.render();
    }
  }

  // ---- Procedural rendering ----

  render(): void {
    this.clear();

    const w = this.elementWidth;
    const visibleH = Math.max(0, this.fullHeight - this.openOffset);
    if (visibleH <= 0) return;

    const drawY = -this.openOffset;

    // Stone / metal gate body
    this.fillStyle(0x666666);
    this.fillRect(0, drawY, w, visibleH);

    // Horizontal bands
    this.fillStyle(0x555555);
    const bandSpacing = TILE_SIZE;
    for (let by = 0; by < visibleH; by += bandSpacing) {
      this.fillRect(0, drawY + by, w, 2);
    }

    // Vertical bars
    this.fillStyle(0x777777);
    const barSpacing = 6;
    for (let bx = barSpacing; bx < w - 1; bx += barSpacing) {
      this.fillRect(bx, drawY, 1, visibleH);
    }

    // Bolts / rivets
    this.fillStyle(COLORS.gold);
    const boltSize = 2;
    for (let by = 4; by < visibleH; by += bandSpacing) {
      this.fillRect(2, drawY + by, boltSize, boltSize);
      this.fillRect(w - 4, drawY + by, boltSize, boltSize);
    }

    // Border
    this.lineStyle(1, 0x444444);
    this.strokeRect(0, drawY, w, visibleH);
  }
}
