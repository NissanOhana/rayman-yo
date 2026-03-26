/**
 * MenuScene – animated title screen with parallax background and sparkles.
 */

import Phaser from 'phaser';
import { NATIVE_WIDTH, NATIVE_HEIGHT, COLORS } from '../constants.ts';

export class MenuScene extends Phaser.Scene {
  private blinkTimer = 0;
  private promptText!: Phaser.GameObjects.Text;
  private sparkles: { x: number; y: number; vx: number; vy: number; alpha: number; sprite: Phaser.GameObjects.Image }[] = [];
  private bgScroll = 0;
  private bgTileSprite!: Phaser.GameObjects.TileSprite;
  private mountainsTileSprite!: Phaser.GameObjects.TileSprite;

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    // ---- Parallax background ----
    this.bgTileSprite = this.add.tileSprite(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT, 'bg_sky');
    this.bgTileSprite.setOrigin(0, 0);

    if (this.textures.exists('bg_mountains')) {
      this.mountainsTileSprite = this.add.tileSprite(0, 80, NATIVE_WIDTH, 120, 'bg_mountains');
      this.mountainsTileSprite.setOrigin(0, 0);
    }

    if (this.textures.exists('bg_trees')) {
      const trees = this.add.tileSprite(0, 150, NATIVE_WIDTH, 100, 'bg_trees');
      trees.setOrigin(0, 0);
      trees.setAlpha(0.6);
    }

    // ---- Title ----
    const titleStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'monospace',
      fontSize: '32px',
      color: '#FFD700',
      stroke: '#6B3FA0',
      strokeThickness: 4,
      align: 'center',
    };

    const title = this.add.text(NATIVE_WIDTH / 2, 60, 'RAYMAN YO!', titleStyle);
    title.setOrigin(0.5);

    // Subtitle
    const subStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#FFFFFF',
      align: 'center',
    };
    this.add.text(NATIVE_WIDTH / 2, 90, 'A Dreamy Platformer Adventure', subStyle).setOrigin(0.5);

    // ---- Blinking prompt ----
    const promptStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#FFFFFF',
      align: 'center',
    };
    this.promptText = this.add.text(NATIVE_WIDTH / 2, 200, 'Press SPACE to Start', promptStyle);
    this.promptText.setOrigin(0.5);

    // ---- Sparkle particles (floating tings) ----
    for (let i = 0; i < 15; i++) {
      this.spawnSparkle();
    }

    // ---- Input ----
    this.input.keyboard?.on('keydown-SPACE', () => {
      this.scene.start('WorldMapScene');
    });

    // Also allow click / tap
    this.input.on('pointerdown', () => {
      this.scene.start('WorldMapScene');
    });

    // Floating title animation
    this.tweens.add({
      targets: title,
      y: 55,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;

    // Parallax scroll
    this.bgScroll += 10 * dt;
    this.bgTileSprite.tilePositionX = this.bgScroll * 0.2;
    if (this.mountainsTileSprite) {
      this.mountainsTileSprite.tilePositionX = this.bgScroll * 0.5;
    }

    // Blink prompt text
    this.blinkTimer += dt;
    this.promptText.setAlpha(Math.abs(Math.sin(this.blinkTimer * 2.5)));

    // Update sparkles
    for (const sp of this.sparkles) {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.alpha -= 0.2 * dt;
      sp.sprite.setPosition(sp.x, sp.y);
      sp.sprite.setAlpha(Math.max(0, sp.alpha));

      if (sp.alpha <= 0) {
        this.resetSparkle(sp);
      }
    }
  }

  private spawnSparkle(): void {
    const x = Math.random() * NATIVE_WIDTH;
    const y = Math.random() * NATIVE_HEIGHT;
    const sprite = this.add.image(x, y, 'ting');
    sprite.setScale(0.5 + Math.random() * 0.5);
    sprite.setAlpha(Math.random());
    sprite.setTint(Phaser.Math.Between(0, 1) ? COLORS.gold : COLORS.ting);

    this.sparkles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 20,
      vy: -10 - Math.random() * 20,
      alpha: 0.5 + Math.random() * 0.5,
      sprite,
    });
  }

  private resetSparkle(sp: typeof this.sparkles[number]): void {
    sp.x = Math.random() * NATIVE_WIDTH;
    sp.y = NATIVE_HEIGHT + 10;
    sp.vx = (Math.random() - 0.5) * 20;
    sp.vy = -10 - Math.random() * 20;
    sp.alpha = 0.8 + Math.random() * 0.2;
    sp.sprite.setPosition(sp.x, sp.y);
    sp.sprite.setAlpha(sp.alpha);
  }
}
