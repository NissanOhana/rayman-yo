import Phaser from 'phaser';
import { NATIVE_WIDTH, NATIVE_HEIGHT, COLORS } from './constants';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { HUDScene } from './scenes/HUDScene';
import { WorldMapScene } from './scenes/WorldMapScene';
import { GameOverScene } from './scenes/GameOverScene';
import { PauseScene } from './scenes/PauseScene';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: NATIVE_WIDTH,
  height: NATIVE_HEIGHT,
  backgroundColor: `#${COLORS.sky.toString(16).padStart(6, '0')}`,
  parent: 'game-container',
  pixelArt: false,
  roundPixels: false,
  antialias: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, MenuScene, WorldMapScene, GameScene, HUDScene, GameOverScene, PauseScene],
};
