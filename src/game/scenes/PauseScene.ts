/**
 * PauseScene – shown as an overlay when the player presses ESC.
 */

import Phaser from 'phaser';
import { NATIVE_WIDTH, NATIVE_HEIGHT } from '../constants.ts';

export class PauseScene extends Phaser.Scene {
  private selectedOption = 0;
  private optionTexts: Phaser.GameObjects.Text[] = [];
  private inputCooldown = 0;

  constructor() {
    super({ key: 'PauseScene' });
  }

  create(): void {
    this.selectedOption = 0;
    this.optionTexts = [];
    this.inputCooldown = 300;

    // ---- Semi-transparent overlay ----
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.6);
    overlay.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

    // ---- Title ----
    this.add.text(NATIVE_WIDTH / 2, 60, 'PAUSED', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    // ---- Options ----
    const labels = ['Resume', 'Return to Map'];
    for (let i = 0; i < labels.length; i++) {
      const txt = this.add.text(NATIVE_WIDTH / 2, 120 + i * 28, labels[i], {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#FFFFFF',
      }).setOrigin(0.5);
      this.optionTexts.push(txt);
    }

    this.updateHighlight();

    // ---- Input ----
    this.input.keyboard?.on('keydown-UP', () => this.move(-1));
    this.input.keyboard?.on('keydown-DOWN', () => this.move(1));
    this.input.keyboard?.on('keydown-SPACE', () => this.confirm());
    this.input.keyboard?.on('keydown-ENTER', () => this.confirm());
    this.input.keyboard?.on('keydown-ESC', () => this.resume());
  }

  update(_time: number, delta: number): void {
    if (this.inputCooldown > 0) this.inputCooldown -= delta;
  }

  private move(dir: number): void {
    if (this.inputCooldown > 0) return;
    this.inputCooldown = 150;
    this.selectedOption = Phaser.Math.Wrap(this.selectedOption + dir, 0, this.optionTexts.length);
    this.updateHighlight();
  }

  private updateHighlight(): void {
    const labels = ['Resume', 'Return to Map'];
    for (let i = 0; i < this.optionTexts.length; i++) {
      if (i === this.selectedOption) {
        this.optionTexts[i].setColor('#FFD700');
        this.optionTexts[i].setText(`> ${labels[i]} <`);
      } else {
        this.optionTexts[i].setColor('#FFFFFF');
        this.optionTexts[i].setText(labels[i]);
      }
    }
  }

  private confirm(): void {
    if (this.inputCooldown > 0) return;
    if (this.selectedOption === 0) {
      this.resume();
    } else {
      this.scene.stop('GameScene');
      this.scene.stop('HUDScene');
      this.scene.start('WorldMapScene');
    }
  }

  private resume(): void {
    this.scene.resume('GameScene');
    this.scene.stop();
  }
}
