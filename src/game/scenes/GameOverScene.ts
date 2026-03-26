/**
 * GameOverScene – shown when the player runs out of lives.
 * Offers Retry or Return to Map.
 */

import Phaser from 'phaser';
import { NATIVE_WIDTH, NATIVE_HEIGHT } from '../constants.ts';

export class GameOverScene extends Phaser.Scene {
  private selectedOption = 0;
  private optionTexts: Phaser.GameObjects.Text[] = [];
  private inputCooldown = 0;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  create(): void {
    this.selectedOption = 0;
    this.optionTexts = [];
    this.inputCooldown = 300; // short cooldown to prevent accidental input

    // ---- Dark overlay ----
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.75);
    overlay.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

    // ---- "GAME OVER" title ----
    const title = this.add.text(NATIVE_WIDTH / 2, 60, 'GAME OVER', {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#FF3333',
      stroke: '#000000',
      strokeThickness: 3,
    });
    title.setOrigin(0.5);

    // Drop-in animation
    title.y = -30;
    this.tweens.add({
      targets: title,
      y: 60,
      duration: 600,
      ease: 'Bounce.easeOut',
    });

    // ---- Menu options ----
    const options = ['Retry', 'Return to Map'];
    for (let i = 0; i < options.length; i++) {
      const txt = this.add.text(NATIVE_WIDTH / 2, 130 + i * 30, options[i], {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#FFFFFF',
      });
      txt.setOrigin(0.5);
      txt.setAlpha(0);

      // Fade in with delay
      this.tweens.add({
        targets: txt,
        alpha: 1,
        duration: 400,
        delay: 400 + i * 150,
      });

      this.optionTexts.push(txt);
    }

    // ---- Input ----
    this.input.keyboard?.on('keydown-UP', () => this.changeOption(-1));
    this.input.keyboard?.on('keydown-DOWN', () => this.changeOption(1));
    this.input.keyboard?.on('keydown-SPACE', () => this.confirm());
    this.input.keyboard?.on('keydown-ENTER', () => this.confirm());

    this.updateOptionHighlight();
  }

  update(_time: number, delta: number): void {
    if (this.inputCooldown > 0) {
      this.inputCooldown -= delta;
    }

    // Pulsing selection indicator
    const t = Date.now() * 0.004;
    for (let i = 0; i < this.optionTexts.length; i++) {
      if (i === this.selectedOption) {
        this.optionTexts[i].setScale(1 + Math.sin(t) * 0.05);
      }
    }
  }

  private changeOption(dir: number): void {
    if (this.inputCooldown > 0) return;
    this.selectedOption = Phaser.Math.Wrap(this.selectedOption + dir, 0, this.optionTexts.length);
    this.updateOptionHighlight();
    this.inputCooldown = 150;
  }

  private updateOptionHighlight(): void {
    for (let i = 0; i < this.optionTexts.length; i++) {
      if (i === this.selectedOption) {
        this.optionTexts[i].setColor('#FFD700');
        this.optionTexts[i].setText(`> ${this.getOptionLabel(i)} <`);
      } else {
        this.optionTexts[i].setColor('#FFFFFF');
        this.optionTexts[i].setText(this.getOptionLabel(i));
      }
    }
  }

  private getOptionLabel(index: number): string {
    return index === 0 ? 'Retry' : 'Return to Map';
  }

  private confirm(): void {
    if (this.inputCooldown > 0) return;

    if (this.selectedOption === 0) {
      // Retry – restart GameScene
      this.scene.start('GameScene');
    } else {
      // Return to map
      this.scene.start('WorldMapScene');
    }
  }
}
