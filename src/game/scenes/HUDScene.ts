/**
 * HUDScene – overlay scene running in parallel with GameScene.
 * Renders health hearts, ting count, lives, and level name
 * using Phaser Graphics and Text objects.
 */

import Phaser from 'phaser';
import { NATIVE_WIDTH, DEPTH, PLAYER_MAX_HP } from '../constants.ts';

interface HUDData {
  hp: number;
  maxHp: number;
  tings: number;
  lives: number;
  levelName: string;
}

export class HUDScene extends Phaser.Scene {
  private hearts: Phaser.GameObjects.Image[] = [];
  private tingIcon!: Phaser.GameObjects.Image;
  private tingText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private levelNameText!: Phaser.GameObjects.Text;
  private currentData: HUDData = {
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    tings: 0,
    lives: 3,
    levelName: '',
  };

  constructor() {
    super({ key: 'HUDScene' });
  }

  create(): void {
    // This scene renders on top of everything – no camera scroll
    this.cameras.main.setScroll(0, 0);

    // ---- Hearts (top-left) ----
    this.hearts = [];
    for (let i = 0; i < PLAYER_MAX_HP; i++) {
      const heart = this.add.image(8 + i * 14, 8, 'ui_heart');
      heart.setOrigin(0, 0);
      heart.setDepth(DEPTH.hud);
      heart.setScrollFactor(0);
      this.hearts.push(heart);
    }

    // ---- Ting count (top-left, below hearts) ----
    this.tingIcon = this.add.image(8, 22, 'ui_ting');
    this.tingIcon.setOrigin(0, 0);
    this.tingIcon.setDepth(DEPTH.hud);

    this.tingText = this.add.text(18, 22, 'x 0', {
      fontFamily: 'monospace',
      fontSize: '8px',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 1,
    });
    this.tingText.setDepth(DEPTH.hud);

    // ---- Lives (top-right) ----
    this.livesText = this.add.text(NATIVE_WIDTH - 8, 8, '', {
      fontFamily: 'monospace',
      fontSize: '8px',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 1,
      align: 'right',
    });
    this.livesText.setOrigin(1, 0);
    this.livesText.setDepth(DEPTH.hud);

    // ---- Level name (top-center) ----
    this.levelNameText = this.add.text(NATIVE_WIDTH / 2, 4, '', {
      fontFamily: 'monospace',
      fontSize: '7px',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 1,
      align: 'center',
    });
    this.levelNameText.setOrigin(0.5, 0);
    this.levelNameText.setDepth(DEPTH.hud);

    // ---- Listen for updates from GameScene ----
    this.events.on('hud:update', (data: HUDData) => {
      this.currentData = data;
      this.refresh();
    });

    this.refresh();
  }

  private refresh(): void {
    const { hp, maxHp, tings, lives, levelName } = this.currentData;

    // Hearts
    for (let i = 0; i < this.hearts.length; i++) {
      if (i < maxHp) {
        this.hearts[i].setVisible(true);
        this.hearts[i].setTexture(i < hp ? 'ui_heart' : 'ui_heart_empty');
      } else {
        this.hearts[i].setVisible(false);
      }
    }

    // Tings
    this.tingText.setText(`x ${tings}`);

    // Lives
    this.livesText.setText(`Lives: ${lives}`);

    // Level name
    this.levelNameText.setText(levelName);
  }
}
