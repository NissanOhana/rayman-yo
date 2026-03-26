/**
 * WorldMapScene – level select with nodes connected by paths.
 * The player navigates between level nodes with arrow keys and
 * presses SPACE / ENTER to enter a level.
 */

import Phaser from 'phaser';
import { NATIVE_WIDTH, NATIVE_HEIGHT, COLORS } from '../constants.ts';
import { WORLD_1, LEVELS } from '../levels/levels.ts';
import type { LevelNode } from '../levels/LevelData.ts';

/** Persistent record of completed levels. */
const completedLevels: Set<string> = new Set();

export function markLevelComplete(levelId: string): void {
  completedLevels.add(levelId);
  // Also unlock connected levels
  for (const node of WORLD_1.levels) {
    if (node.levelId === levelId) {
      for (const conn of node.connections) {
        const target = WORLD_1.levels.find((n) => n.levelId === conn);
        if (target) target.unlocked = true;
      }
    }
  }
}

export class WorldMapScene extends Phaser.Scene {
  private selectedIndex = 0;
  private nodeGraphics: Phaser.GameObjects.Graphics[] = [];
  private nameTexts: Phaser.GameObjects.Text[] = [];
  private cursor!: Phaser.GameObjects.Graphics;
  private levelNodes: LevelNode[] = [];
  private inputCooldown = 0;

  constructor() {
    super({ key: 'WorldMapScene' });
  }

  create(): void {
    this.levelNodes = WORLD_1.levels;
    this.selectedIndex = 0;
    this.nodeGraphics = [];
    this.nameTexts = [];
    this.inputCooldown = 0;

    // ---- Background ----
    this.add.tileSprite(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT, 'bg_sky').setOrigin(0, 0);

    // ---- World title ----
    this.add.text(NATIVE_WIDTH / 2, 20, WORLD_1.name, {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#FFD700',
      stroke: '#333333',
      strokeThickness: 2,
    }).setOrigin(0.5);

    // ---- Draw connecting paths ----
    const pathGfx = this.add.graphics();
    pathGfx.lineStyle(2, 0xCCCCCC, 0.6);

    for (const node of this.levelNodes) {
      for (const connId of node.connections) {
        const target = this.levelNodes.find((n) => n.levelId === connId);
        if (target) {
          pathGfx.beginPath();
          pathGfx.moveTo(node.mapX, node.mapY);
          pathGfx.lineTo(target.mapX, target.mapY);
          pathGfx.strokePath();
        }
      }
    }

    // ---- Draw nodes ----
    for (let i = 0; i < this.levelNodes.length; i++) {
      const node = this.levelNodes[i];
      const unlocked = node.unlocked || completedLevels.has(node.levelId);
      const completed = completedLevels.has(node.levelId);

      const gfx = this.add.graphics();
      this.drawNode(gfx, node.mapX, node.mapY, unlocked, completed);
      this.nodeGraphics.push(gfx);

      const label = this.add.text(node.mapX, node.mapY + 20, node.name, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: unlocked ? '#FFFFFF' : '#666666',
        align: 'center',
      }).setOrigin(0.5);
      this.nameTexts.push(label);
    }

    // ---- Selection cursor (animated ring) ----
    this.cursor = this.add.graphics();
    this.updateCursor();

    // ---- Input ----
    this.input.keyboard?.on('keydown-LEFT', () => this.moveSelection(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.moveSelection(1));
    this.input.keyboard?.on('keydown-UP', () => this.moveSelection(-1));
    this.input.keyboard?.on('keydown-DOWN', () => this.moveSelection(1));
    this.input.keyboard?.on('keydown-SPACE', () => this.enterLevel());
    this.input.keyboard?.on('keydown-ENTER', () => this.enterLevel());

    // ---- Instructions ----
    this.add.text(NATIVE_WIDTH / 2, NATIVE_HEIGHT - 20, 'Arrow Keys: Navigate  |  SPACE: Enter Level', {
      fontFamily: 'monospace',
      fontSize: '7px',
      color: '#AAAAAA',
    }).setOrigin(0.5);
  }

  update(_time: number, delta: number): void {
    if (this.inputCooldown > 0) {
      this.inputCooldown -= delta;
    }

    // Pulse the cursor ring
    const pulse = 0.8 + Math.sin(Date.now() * 0.005) * 0.2;
    this.cursor.setAlpha(pulse);
  }

  private moveSelection(dir: number): void {
    if (this.inputCooldown > 0) return;
    this.inputCooldown = 200;

    this.selectedIndex = Phaser.Math.Wrap(this.selectedIndex + dir, 0, this.levelNodes.length);
    this.updateCursor();
  }

  private updateCursor(): void {
    const node = this.levelNodes[this.selectedIndex];
    this.cursor.clear();
    this.cursor.lineStyle(2, COLORS.gold, 1);
    this.cursor.strokeCircle(node.mapX, node.mapY, 16);
  }

  private enterLevel(): void {
    const node = this.levelNodes[this.selectedIndex];
    const unlocked = node.unlocked || completedLevels.has(node.levelId);
    if (!unlocked) return;

    const levelData = LEVELS[node.levelId];
    if (!levelData) return;

    this.scene.start('GameScene', { levelData });
  }

  private drawNode(
    gfx: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    unlocked: boolean,
    completed: boolean,
  ): void {
    if (!unlocked) {
      // Locked – grey
      gfx.fillStyle(0x555555, 1);
      gfx.fillCircle(x, y, 10);
      gfx.lineStyle(1, 0x333333, 1);
      gfx.strokeCircle(x, y, 10);
      // Lock icon (small keyhole)
      gfx.fillStyle(0x333333, 1);
      gfx.fillRect(x - 2, y - 3, 4, 4);
      gfx.fillRect(x - 1, y + 1, 2, 2);
    } else if (completed) {
      // Completed – gold
      gfx.fillStyle(COLORS.gold, 1);
      gfx.fillCircle(x, y, 10);
      gfx.lineStyle(1, 0xAA8800, 1);
      gfx.strokeCircle(x, y, 10);
      // Checkmark
      gfx.lineStyle(2, 0x228800, 1);
      gfx.beginPath();
      gfx.moveTo(x - 4, y);
      gfx.lineTo(x - 1, y + 3);
      gfx.lineTo(x + 5, y - 4);
      gfx.strokePath();
    } else {
      // Unlocked but not completed – green
      gfx.fillStyle(COLORS.forestGreen, 1);
      gfx.fillCircle(x, y, 10);
      gfx.lineStyle(1, COLORS.darkGreen, 1);
      gfx.strokeCircle(x, y, 10);
      // Star icon
      gfx.fillStyle(COLORS.gold, 1);
      gfx.fillRect(x - 2, y - 2, 4, 4);
    }
  }
}
