/**
 * BootScene – generates all procedural textures and shows a loading bar.
 * No external asset files are needed.
 */

import Phaser from 'phaser';
import { NATIVE_WIDTH, NATIVE_HEIGHT, TILE_SIZE, COLORS } from '../constants.ts';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  // ------------------------------------------------------------------
  //  Preload (Phaser lifecycle)
  // ------------------------------------------------------------------

  preload(): void {
    this.createLoadingBar();

    // Load sprite sheet atlases
    this.load.atlas('rayman', '/sprites/rayman.png', '/sprites/rayman.json');
    this.load.atlas('rabbid_dancer', '/sprites/rabbid-dancer.png', '/sprites/rabbid-dancer.json');
    this.load.atlas('rabbid_flyer', '/sprites/rabbid-flyer.png', '/sprites/rabbid-flyer.json');
  }

  // ------------------------------------------------------------------
  //  Create
  // ------------------------------------------------------------------

  create(): void {
    this.generateTileset();
    this.generatePlayerTexture();
    this.generateEnemyTextures();
    this.generateCollectibleTextures();
    this.generatePuzzleTextures();
    this.generateParallaxTextures();
    this.generateUITextures();
    this.generateExitTexture();
    this.generateParticleTexture();

    // Create sprite animations from loaded atlases
    this.createSpriteAnimations();

    // Tiny delay so the loading bar is visible
    this.time.delayedCall(300, () => {
      this.scene.start('MenuScene');
    });
  }

  // ------------------------------------------------------------------
  //  Sprite Animations (from atlas frames)
  // ------------------------------------------------------------------

  private createSpriteAnimations(): void {
    this.createRaymanAnimations();
    this.createDancerAnimations();
    this.createFlyerAnimations();
  }

  private createAnimFromPrefix(
    key: string,
    atlasKey: string,
    prefix: string,
    frameRate: number,
    repeat: number = -1,
  ): void {
    // Get all frame names from the atlas texture
    const texture = this.textures.get(atlasKey);
    const allFrameNames = texture.getFrameNames();

    // Filter to frames matching the prefix, sorted
    const matching = allFrameNames
      .filter(name => name.startsWith(`${prefix}_`))
      .sort();

    if (matching.length === 0) return;

    const frames = matching.map(name => ({ key: atlasKey, frame: name }));
    this.anims.create({ key, frames, frameRate, repeat });
  }

  private createRaymanAnimations(): void {
    // Core gameplay animations
    this.createAnimFromPrefix('rayman_stance', 'rayman', 'stance', 8);
    this.createAnimFromPrefix('rayman_idle', 'rayman', 'idle', 8);
    this.createAnimFromPrefix('rayman_idle2', 'rayman', 'idle2', 6);
    this.createAnimFromPrefix('rayman_run', 'rayman', 'running', 12);
    this.createAnimFromPrefix('rayman_jump', 'rayman', 'jumping', 10, 0);
    this.createAnimFromPrefix('rayman_fall', 'rayman', 'falling', 8);
    this.createAnimFromPrefix('rayman_fly', 'rayman', 'flying', 12);
    this.createAnimFromPrefix('rayman_punch_charge', 'rayman', 'punch_charge', 10, 0);
    this.createAnimFromPrefix('rayman_punch', 'rayman', 'punch', 14, 0);
    this.createAnimFromPrefix('rayman_duck', 'rayman', 'ducking', 8);
    this.createAnimFromPrefix('rayman_crawl', 'rayman', 'crawling', 10);
    this.createAnimFromPrefix('rayman_hang', 'rayman', 'hanging', 8);
    this.createAnimFromPrefix('rayman_hurt', 'rayman', 'hurt', 8, 0);
    this.createAnimFromPrefix('rayman_win', 'rayman', 'you_win', 6, 0);
    this.createAnimFromPrefix('rayman_death', 'rayman', 'death', 6, 0);
    this.createAnimFromPrefix('rayman_gameover', 'rayman', 'game_over', 8);
  }

  private createDancerAnimations(): void {
    this.createAnimFromPrefix('dancer_walk', 'rabbid_dancer', 'walk', 10);
    this.createAnimFromPrefix('dancer_attack', 'rabbid_dancer', 'attack', 10, 0);
    this.createAnimFromPrefix('dancer_die', 'rabbid_dancer', 'die', 10, 0);
  }

  private createFlyerAnimations(): void {
    this.createAnimFromPrefix('flyer_fly', 'rabbid_flyer', 'fly', 10);
    this.createAnimFromPrefix('flyer_crash', 'rabbid_flyer', 'crash', 10, 0);
  }

  // ------------------------------------------------------------------
  //  Loading bar
  // ------------------------------------------------------------------

  private createLoadingBar(): void {
    const cx = NATIVE_WIDTH / 2;
    const cy = NATIVE_HEIGHT / 2;
    const barW = 200;
    const barH = 12;

    const bg = this.add.graphics();
    bg.fillStyle(0x222222, 1);
    bg.fillRect(cx - barW / 2 - 2, cy - barH / 2 - 2, barW + 4, barH + 4);

    const bar = this.add.graphics();

    this.load.on('progress', (value: number) => {
      bar.clear();
      bar.fillStyle(COLORS.gold, 1);
      bar.fillRect(cx - barW / 2, cy - barH / 2, barW * value, barH);
    });

    this.load.on('complete', () => {
      bar.clear();
      bar.fillStyle(COLORS.gold, 1);
      bar.fillRect(cx - barW / 2, cy - barH / 2, barW, barH);
    });

    // Force at least one load entry so the progress events fire.
    // We generate a 1x1 white pixel as a utility texture.
    const canvas = this.textures.createCanvas('__boot_pixel', 1, 1)!;
    const pctx = canvas.getContext();
    pctx.fillStyle = '#ffffff';
    pctx.fillRect(0, 0, 1, 1);
    canvas.refresh();
  }

  // ------------------------------------------------------------------
  //  Tileset generation  (4 tiles side-by-side in a single texture)
  //  Layout: [grass_top | dirt | stone | wood_platform]
  //  Each tile is TILE_SIZE x TILE_SIZE.
  // ------------------------------------------------------------------

  private generateTileset(): void {
    const ts = TILE_SIZE; // 16
    const cols = 4;
    const canvas = this.textures.createCanvas('tileset', ts * cols, ts)!;
    const ctx = canvas.getContext();

    // ----- grass_top (index 0, x=0) -----
    this.drawGrassTile(ctx, 0, 0, ts);

    // ----- dirt (index 1, x=16) -----
    this.drawDirtTile(ctx, ts, 0, ts);

    // ----- stone (index 2, x=32) -----
    this.drawStoneTile(ctx, ts * 2, 0, ts);

    // ----- wood_platform (index 3, x=48) -----
    this.drawWoodTile(ctx, ts * 3, 0, ts);

    canvas.refresh();
  }

  // ---- Individual tile painters ----

  private drawGrassTile(ctx: CanvasRenderingContext2D, ox: number, oy: number, s: number): void {
    const u = s / 16; // unit scale factor (1 for 16px, 2 for 32px)
    // Bottom portion: dirt
    ctx.fillStyle = '#8B5E3C';
    ctx.fillRect(ox, oy + Math.round(5 * u), s, s - Math.round(5 * u));

    // Dirt texture pixels
    const dirtColors = ['#7A5230', '#9B6B45', '#6E4828'];
    for (let i = 0; i < Math.round(12 * u * u); i++) {
      const px = ox + Math.floor(Math.random() * s);
      const py = oy + Math.round(6 * u) + Math.floor(Math.random() * (s - Math.round(7 * u)));
      ctx.fillStyle = dirtColors[i % dirtColors.length];
      ctx.fillRect(px, py, Math.ceil(u), Math.ceil(u));
    }

    // Green grass top
    ctx.fillStyle = '#4CAF50';
    ctx.fillRect(ox, oy + Math.round(2 * u), s, Math.round(3 * u));

    // Darker green top edge
    ctx.fillStyle = '#388E3C';
    ctx.fillRect(ox, oy + Math.round(2 * u), s, Math.ceil(u));

    // Bright green highlight
    ctx.fillStyle = '#66BB6A';
    ctx.fillRect(ox, oy + Math.round(3 * u), s, Math.ceil(u));

    // Grass blades
    const bladeColor = ['#4CAF50', '#66BB6A', '#388E3C', '#2E7D32'];
    for (let bx = 1; bx < s; bx += Math.round(2 * u)) {
      const col = bladeColor[Math.floor(Math.random() * bladeColor.length)];
      ctx.fillStyle = col;
      ctx.fillRect(ox + bx, oy + Math.round(u), Math.ceil(u), Math.ceil(u));
      if (bx % Math.round(4 * u) < Math.round(2 * u)) {
        ctx.fillRect(ox + bx, oy, Math.ceil(u), Math.ceil(u));
      }
    }

    // Transition line between grass and dirt
    ctx.fillStyle = '#6D4C2A';
    ctx.fillRect(ox, oy + Math.round(5 * u), s, Math.ceil(u));
  }

  private drawDirtTile(ctx: CanvasRenderingContext2D, ox: number, oy: number, s: number): void {
    // Base fill
    ctx.fillStyle = '#8B5E3C';
    ctx.fillRect(ox, oy, s, s);

    // Texture variation
    const colors = ['#7A5230', '#9B6B45', '#6E4828', '#A0744D', '#5E3A1A'];
    for (let i = 0; i < 30; i++) {
      const px = ox + Math.floor(Math.random() * s);
      const py = oy + Math.floor(Math.random() * s);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(px, py, 1, 1);
    }

    // A few small pebbles
    ctx.fillStyle = '#A09080';
    ctx.fillRect(ox + 3, oy + 8, 2, 1);
    ctx.fillRect(ox + 10, oy + 4, 1, 1);
    ctx.fillRect(ox + 7, oy + 12, 2, 1);
  }

  private drawStoneTile(ctx: CanvasRenderingContext2D, ox: number, oy: number, s: number): void {
    // Base fill
    ctx.fillStyle = '#808080';
    ctx.fillRect(ox, oy, s, s);

    // Lighter stone texture
    const colors = ['#909090', '#707070', '#858585', '#6A6A6A', '#9A9A9A'];
    for (let i = 0; i < 25; i++) {
      const px = ox + Math.floor(Math.random() * s);
      const py = oy + Math.floor(Math.random() * s);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(px, py, 1, 1);
    }

    // Cracks
    ctx.fillStyle = '#555555';
    // Horizontal crack
    ctx.fillRect(ox + 2, oy + 6, 4, 1);
    ctx.fillRect(ox + 5, oy + 7, 3, 1);
    // Diagonal crack
    ctx.fillRect(ox + 10, oy + 3, 1, 1);
    ctx.fillRect(ox + 11, oy + 4, 1, 1);
    ctx.fillRect(ox + 12, oy + 5, 1, 1);
    ctx.fillRect(ox + 12, oy + 6, 1, 1);

    // Highlight edges
    ctx.fillStyle = '#A0A0A0';
    ctx.fillRect(ox, oy, s, 1);
    ctx.fillRect(ox, oy, 1, s);

    // Shadow edges
    ctx.fillStyle = '#606060';
    ctx.fillRect(ox, oy + s - 1, s, 1);
    ctx.fillRect(ox + s - 1, oy, 1, s);
  }

  private drawWoodTile(ctx: CanvasRenderingContext2D, ox: number, oy: number, s: number): void {
    // Base fill – warm brown
    ctx.fillStyle = '#A0724A';
    ctx.fillRect(ox, oy, s, s);

    // Planks (horizontal grain lines)
    ctx.fillStyle = '#8B6240';
    for (let y = 0; y < s; y += 3) {
      ctx.fillRect(ox, oy + y, s, 1);
    }

    // Grain detail
    const grainColors = ['#B8845A', '#C49060', '#966838'];
    for (let i = 0; i < 20; i++) {
      const px = ox + Math.floor(Math.random() * s);
      const py = oy + Math.floor(Math.random() * s);
      ctx.fillStyle = grainColors[i % grainColors.length];
      ctx.fillRect(px, py, 1, 1);
    }

    // Plank dividers (vertical nails/gaps)
    ctx.fillStyle = '#6B4C30';
    ctx.fillRect(ox + 5, oy, 1, s);
    ctx.fillRect(ox + 11, oy, 1, s);

    // Nail highlights
    ctx.fillStyle = '#C0C0C0';
    ctx.fillRect(ox + 5, oy + 2, 1, 1);
    ctx.fillRect(ox + 5, oy + 12, 1, 1);
    ctx.fillRect(ox + 11, oy + 4, 1, 1);
    ctx.fillRect(ox + 11, oy + 10, 1, 1);

    // Top highlight
    ctx.fillStyle = '#B8885A';
    ctx.fillRect(ox, oy, s, 1);

    // Bottom shadow
    ctx.fillStyle = '#7A5230';
    ctx.fillRect(ox, oy + s - 1, s, 1);
  }

  // ------------------------------------------------------------------
  //  Player placeholder texture  (20x32)
  // ------------------------------------------------------------------

  private generatePlayerTexture(): void {
    const w = 20;
    const h = 32;
    const canvas = this.textures.createCanvas('player', w, h)!;
    const ctx = canvas.getContext();

    // Body (purple torso)
    ctx.fillStyle = '#6B3FA0';
    ctx.fillRect(4, 10, 12, 12);

    // Head (skin)
    ctx.fillStyle = '#FFD8A8';
    ctx.fillRect(5, 2, 10, 9);

    // Hair (golden)
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(5, 0, 10, 4);
    ctx.fillRect(4, 1, 2, 3);
    ctx.fillRect(14, 1, 2, 3);

    // Eyes
    ctx.fillStyle = '#222222';
    ctx.fillRect(7, 5, 2, 2);
    ctx.fillRect(11, 5, 2, 2);

    // Eye highlights
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(7, 5, 1, 1);
    ctx.fillRect(11, 5, 1, 1);

    // Nose
    ctx.fillStyle = '#F0C090';
    ctx.fillRect(9, 7, 2, 1);

    // Mouth (smile)
    ctx.fillStyle = '#CC7755';
    ctx.fillRect(8, 9, 4, 1);

    // Hands (floating – Rayman style!)
    ctx.fillStyle = '#FFD8A8';
    ctx.fillRect(0, 14, 4, 4);
    ctx.fillRect(16, 14, 4, 4);

    // Legs (purple)
    ctx.fillStyle = '#6B3FA0';
    ctx.fillRect(5, 22, 4, 6);
    ctx.fillRect(11, 22, 4, 6);

    // Feet (yellow/gold shoes)
    ctx.fillStyle = '#DAA520';
    ctx.fillRect(4, 28, 5, 4);
    ctx.fillRect(11, 28, 5, 4);

    // O symbol on torso
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(8, 13, 4, 4);
    ctx.fillStyle = '#6B3FA0';
    ctx.fillRect(9, 14, 2, 2);

    canvas.refresh();
  }

  // ------------------------------------------------------------------
  //  Enemy textures
  // ------------------------------------------------------------------

  private generateEnemyTextures(): void {
    // Crawler (16x16)
    this.generateCrawlerTexture();
    // Floater (16x16)
    this.generateFloaterTexture();
    // Shooter (16x20)
    this.generateShooterTexture();
    // Projectile
    this.generateProjectileTexture();
  }

  private generateCrawlerTexture(): void {
    const s = 16;
    const canvas = this.textures.createCanvas('enemy_crawler', s, s)!;
    const ctx = canvas.getContext();

    // Body
    ctx.fillStyle = '#CC4444';
    ctx.fillRect(2, 4, 12, 8);

    // Head
    ctx.fillStyle = '#DD5555';
    ctx.fillRect(4, 2, 8, 4);

    // Eyes (angry)
    ctx.fillStyle = '#FFFF00';
    ctx.fillRect(5, 3, 2, 2);
    ctx.fillRect(9, 3, 2, 2);
    ctx.fillStyle = '#000000';
    ctx.fillRect(6, 4, 1, 1);
    ctx.fillRect(10, 4, 1, 1);

    // Feet
    ctx.fillStyle = '#993333';
    ctx.fillRect(2, 12, 4, 4);
    ctx.fillRect(10, 12, 4, 4);

    // Spikes on top
    ctx.fillStyle = '#FF6666';
    ctx.fillRect(4, 1, 2, 1);
    ctx.fillRect(7, 0, 2, 2);
    ctx.fillRect(10, 1, 2, 1);

    canvas.refresh();
  }

  private generateFloaterTexture(): void {
    const s = 16;
    const canvas = this.textures.createCanvas('enemy_floater', s, s)!;
    const ctx = canvas.getContext();

    // Body (floating orb)
    ctx.fillStyle = '#8844CC';
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillRect(5, 2, 6, 12);
    ctx.fillRect(2, 5, 12, 6);

    // Eye
    ctx.fillStyle = '#FFFF66';
    ctx.fillRect(6, 5, 4, 4);
    ctx.fillStyle = '#000000';
    ctx.fillRect(7, 6, 2, 2);

    // Wings / tentacles
    ctx.fillStyle = '#AA66DD';
    ctx.fillRect(0, 7, 3, 2);
    ctx.fillRect(13, 7, 3, 2);
    ctx.fillRect(5, 14, 2, 2);
    ctx.fillRect(9, 14, 2, 2);

    canvas.refresh();
  }

  private generateShooterTexture(): void {
    const w = 16;
    const h = 20;
    const canvas = this.textures.createCanvas('enemy_shooter', w, h)!;
    const ctx = canvas.getContext();

    // Body
    ctx.fillStyle = '#44AA44';
    ctx.fillRect(3, 4, 10, 12);

    // Head
    ctx.fillStyle = '#55BB55';
    ctx.fillRect(4, 0, 8, 6);

    // Eyes
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(5, 2, 2, 2);
    ctx.fillRect(9, 2, 2, 2);
    ctx.fillStyle = '#000000';
    ctx.fillRect(6, 3, 1, 1);
    ctx.fillRect(10, 3, 1, 1);

    // Cannon arm
    ctx.fillStyle = '#336633';
    ctx.fillRect(12, 8, 4, 3);
    ctx.fillStyle = '#224422';
    ctx.fillRect(14, 8, 2, 3);

    // Feet
    ctx.fillStyle = '#336633';
    ctx.fillRect(3, 16, 4, 4);
    ctx.fillRect(9, 16, 4, 4);

    canvas.refresh();
  }

  private generateProjectileTexture(): void {
    const s = 6;
    const canvas = this.textures.createCanvas('projectile', s, s)!;
    const ctx = canvas.getContext();

    ctx.fillStyle = '#FFFF00';
    ctx.fillRect(1, 0, 4, 1);
    ctx.fillRect(0, 1, 6, 4);
    ctx.fillRect(1, 5, 4, 1);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(2, 2, 2, 2);

    canvas.refresh();
  }

  // ------------------------------------------------------------------
  //  Collectible textures
  // ------------------------------------------------------------------

  private generateCollectibleTextures(): void {
    // Ting (blue gem / lum)
    const tingSize = 10;
    const tingCanvas = this.textures.createCanvas('ting', tingSize, tingSize)!;
    const tctx = tingCanvas.getContext();

    // Diamond shape
    tctx.fillStyle = '#4A90D9';
    tctx.fillRect(4, 0, 2, 1);
    tctx.fillRect(3, 1, 4, 1);
    tctx.fillRect(2, 2, 6, 1);
    tctx.fillRect(1, 3, 8, 1);
    tctx.fillRect(0, 4, 10, 2);
    tctx.fillRect(1, 6, 8, 1);
    tctx.fillRect(2, 7, 6, 1);
    tctx.fillRect(3, 8, 4, 1);
    tctx.fillRect(4, 9, 2, 1);

    // Highlight
    tctx.fillStyle = '#7AB8FF';
    tctx.fillRect(3, 3, 2, 2);
    tctx.fillRect(2, 4, 1, 1);

    // Sparkle
    tctx.fillStyle = '#FFFFFF';
    tctx.fillRect(3, 3, 1, 1);

    tingCanvas.refresh();

    // Life pickup (heart)
    const heartSize = 12;
    const heartCanvas = this.textures.createCanvas('life', heartSize, heartSize)!;
    const hctx = heartCanvas.getContext();

    hctx.fillStyle = '#FF4466';
    // Top bumps
    hctx.fillRect(1, 1, 4, 3);
    hctx.fillRect(7, 1, 4, 3);
    // Middle
    hctx.fillRect(0, 3, 12, 3);
    // Taper
    hctx.fillRect(1, 6, 10, 2);
    hctx.fillRect(2, 8, 8, 1);
    hctx.fillRect(3, 9, 6, 1);
    hctx.fillRect(4, 10, 4, 1);
    hctx.fillRect(5, 11, 2, 1);

    // Highlight
    hctx.fillStyle = '#FF8899';
    hctx.fillRect(2, 2, 2, 2);

    heartCanvas.refresh();

    // Power pickup
    const powerSize = 12;
    const powerCanvas = this.textures.createCanvas('power', powerSize, powerSize)!;
    const pctx = powerCanvas.getContext();

    pctx.fillStyle = '#FFD700';
    // Star shape (simplified)
    pctx.fillRect(5, 0, 2, 3);
    pctx.fillRect(0, 4, 12, 3);
    pctx.fillRect(2, 3, 3, 1);
    pctx.fillRect(7, 3, 3, 1);
    pctx.fillRect(3, 7, 2, 3);
    pctx.fillRect(7, 7, 2, 3);
    pctx.fillRect(4, 10, 4, 2);

    pctx.fillStyle = '#FFEE88';
    pctx.fillRect(5, 4, 2, 2);

    powerCanvas.refresh();
  }

  // ------------------------------------------------------------------
  //  Puzzle element textures
  // ------------------------------------------------------------------

  private generatePuzzleTextures(): void {
    // Switch (16x16)
    const swCanvas = this.textures.createCanvas('puzzle_switch', 16, 16)!;
    const swCtx = swCanvas.getContext();
    // Base
    swCtx.fillStyle = '#555555';
    swCtx.fillRect(2, 10, 12, 6);
    // Lever
    swCtx.fillStyle = '#DDDD00';
    swCtx.fillRect(6, 2, 4, 9);
    swCtx.fillStyle = '#FF3333';
    swCtx.fillRect(5, 0, 6, 4);
    swCanvas.refresh();

    // Switch activated state
    const swOnCanvas = this.textures.createCanvas('puzzle_switch_on', 16, 16)!;
    const swOnCtx = swOnCanvas.getContext();
    swOnCtx.fillStyle = '#555555';
    swOnCtx.fillRect(2, 10, 12, 6);
    swOnCtx.fillStyle = '#DDDD00';
    swOnCtx.fillRect(6, 6, 4, 5);
    swOnCtx.fillStyle = '#33FF33';
    swOnCtx.fillRect(5, 4, 6, 4);
    swOnCanvas.refresh();

    // Door (32x48)
    const doorCanvas = this.textures.createCanvas('puzzle_door', 32, 48)!;
    const doorCtx = doorCanvas.getContext();
    doorCtx.fillStyle = '#664422';
    doorCtx.fillRect(0, 0, 32, 48);
    // Planks
    doorCtx.fillStyle = '#553311';
    for (let y = 0; y < 48; y += 6) {
      doorCtx.fillRect(0, y, 32, 1);
    }
    // Iron bands
    doorCtx.fillStyle = '#888888';
    doorCtx.fillRect(0, 8, 32, 3);
    doorCtx.fillRect(0, 28, 32, 3);
    // Lock
    doorCtx.fillStyle = '#CCAA00';
    doorCtx.fillRect(13, 22, 6, 6);
    doorCtx.fillStyle = '#AA8800';
    doorCtx.fillRect(14, 23, 4, 4);
    doorCanvas.refresh();

    // Pushblock (16x16)
    const blockCanvas = this.textures.createCanvas('puzzle_pushblock', 16, 16)!;
    const blockCtx = blockCanvas.getContext();
    blockCtx.fillStyle = '#AA8855';
    blockCtx.fillRect(0, 0, 16, 16);
    // Crate pattern
    blockCtx.fillStyle = '#8B6B3D';
    blockCtx.fillRect(0, 0, 16, 1);
    blockCtx.fillRect(0, 15, 16, 1);
    blockCtx.fillRect(0, 0, 1, 16);
    blockCtx.fillRect(15, 0, 1, 16);
    // X pattern
    blockCtx.fillStyle = '#775533';
    for (let i = 1; i < 15; i++) {
      blockCtx.fillRect(i, i, 1, 1);
      blockCtx.fillRect(15 - i, i, 1, 1);
    }
    // Center dot
    blockCtx.fillStyle = '#CCAA66';
    blockCtx.fillRect(7, 7, 2, 2);
    blockCanvas.refresh();

    // Pressure plate (32x8)
    const plateCanvas = this.textures.createCanvas('puzzle_pressure_plate', 32, 8)!;
    const plateCtx = plateCanvas.getContext();
    plateCtx.fillStyle = '#777777';
    plateCtx.fillRect(0, 4, 32, 4);
    plateCtx.fillStyle = '#999999';
    plateCtx.fillRect(1, 2, 30, 3);
    plateCtx.fillStyle = '#BBBBBB';
    plateCtx.fillRect(2, 2, 28, 1);
    plateCanvas.refresh();
  }

  // ------------------------------------------------------------------
  //  Parallax background textures
  // ------------------------------------------------------------------

  private generateParallaxTextures(): void {
    this.generateSkyTexture();
    this.generateMountainTexture();
    this.generateTreesTexture();
  }

  private generateSkyTexture(): void {
    const w = NATIVE_WIDTH;
    const h = NATIVE_HEIGHT;
    const canvas = this.textures.createCanvas('bg_sky', w, h)!;
    const ctx = canvas.getContext();

    // Gradient sky
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#4A80C8');
    grad.addColorStop(0.5, '#87CEEB');
    grad.addColorStop(0.85, '#B0E0FF');
    grad.addColorStop(1, '#FFE4B5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    this.drawCloud(ctx, 40, 30, 30, 12);
    this.drawCloud(ctx, 150, 50, 40, 14);
    this.drawCloud(ctx, 300, 20, 35, 11);
    this.drawCloud(ctx, 400, 60, 25, 10);

    canvas.refresh();
  }

  private drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    // Simplified cloud from overlapping ellipses
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - w * 0.3, y + 2, w / 3, h / 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + w * 0.3, y + 1, w / 3, h / 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private generateMountainTexture(): void {
    const w = NATIVE_WIDTH;
    const h = 120;
    const canvas = this.textures.createCanvas('bg_mountains', w, h)!;
    const ctx = canvas.getContext();

    // Transparent background
    ctx.clearRect(0, 0, w, h);

    // Far mountains (lighter, blue-ish)
    ctx.fillStyle = '#6B8CAE';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, 70);
    ctx.lineTo(60, 30);
    ctx.lineTo(120, 60);
    ctx.lineTo(180, 20);
    ctx.lineTo(240, 50);
    ctx.lineTo(320, 15);
    ctx.lineTo(380, 45);
    ctx.lineTo(440, 25);
    ctx.lineTo(w, 55);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Near mountains (darker, greener)
    ctx.fillStyle = '#4A6E4A';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, 80);
    ctx.lineTo(80, 50);
    ctx.lineTo(140, 70);
    ctx.lineTo(200, 40);
    ctx.lineTo(280, 65);
    ctx.lineTo(360, 35);
    ctx.lineTo(420, 60);
    ctx.lineTo(w, 50);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    canvas.refresh();
  }

  private generateTreesTexture(): void {
    const w = NATIVE_WIDTH;
    const h = 100;
    const canvas = this.textures.createCanvas('bg_trees', w, h)!;
    const ctx = canvas.getContext();

    ctx.clearRect(0, 0, w, h);

    // Row of tree silhouettes
    const treePositions = [20, 60, 90, 130, 170, 220, 260, 310, 350, 400, 440, 470];
    for (const tx of treePositions) {
      this.drawTreeSilhouette(ctx, tx, h, 14 + Math.random() * 10, 40 + Math.random() * 30);
    }

    canvas.refresh();
  }

  private drawTreeSilhouette(
    ctx: CanvasRenderingContext2D,
    x: number,
    groundY: number,
    trunkW: number,
    treeH: number,
  ): void {
    const topY = groundY - treeH;

    // Trunk
    ctx.fillStyle = '#3A2A1A';
    ctx.fillRect(x - trunkW / 4, groundY - treeH * 0.4, trunkW / 2, treeH * 0.4);

    // Canopy (triangle-ish)
    ctx.fillStyle = '#1E5F1E';
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x - trunkW, groundY - treeH * 0.3);
    ctx.lineTo(x + trunkW, groundY - treeH * 0.3);
    ctx.closePath();
    ctx.fill();

    // Second layer
    ctx.fillStyle = '#2A6E2A';
    ctx.beginPath();
    ctx.moveTo(x, topY + treeH * 0.15);
    ctx.lineTo(x - trunkW * 1.2, groundY - treeH * 0.15);
    ctx.lineTo(x + trunkW * 1.2, groundY - treeH * 0.15);
    ctx.closePath();
    ctx.fill();
  }

  // ------------------------------------------------------------------
  //  UI textures
  // ------------------------------------------------------------------

  private generateUITextures(): void {
    // Heart icon for HUD (12x11)
    const heartCanvas = this.textures.createCanvas('ui_heart', 12, 11)!;
    const hctx = heartCanvas.getContext();

    hctx.fillStyle = '#FF2244';
    hctx.fillRect(1, 0, 4, 3);
    hctx.fillRect(7, 0, 4, 3);
    hctx.fillRect(0, 1, 12, 4);
    hctx.fillRect(1, 5, 10, 2);
    hctx.fillRect(2, 7, 8, 1);
    hctx.fillRect(3, 8, 6, 1);
    hctx.fillRect(4, 9, 4, 1);
    hctx.fillRect(5, 10, 2, 1);

    hctx.fillStyle = '#FF6680';
    hctx.fillRect(2, 1, 2, 2);

    heartCanvas.refresh();

    // Empty heart
    const emptyCanvas = this.textures.createCanvas('ui_heart_empty', 12, 11)!;
    const ectx = emptyCanvas.getContext();

    ectx.fillStyle = '#442222';
    ectx.fillRect(1, 0, 4, 3);
    ectx.fillRect(7, 0, 4, 3);
    ectx.fillRect(0, 1, 12, 4);
    ectx.fillRect(1, 5, 10, 2);
    ectx.fillRect(2, 7, 8, 1);
    ectx.fillRect(3, 8, 6, 1);
    ectx.fillRect(4, 9, 4, 1);
    ectx.fillRect(5, 10, 2, 1);

    emptyCanvas.refresh();

    // Ting icon for HUD
    const tingCanvas = this.textures.createCanvas('ui_ting', 8, 8)!;
    const tctx = tingCanvas.getContext();

    tctx.fillStyle = '#4A90D9';
    tctx.fillRect(3, 0, 2, 1);
    tctx.fillRect(2, 1, 4, 1);
    tctx.fillRect(1, 2, 6, 1);
    tctx.fillRect(0, 3, 8, 2);
    tctx.fillRect(1, 5, 6, 1);
    tctx.fillRect(2, 6, 4, 1);
    tctx.fillRect(3, 7, 2, 1);

    tctx.fillStyle = '#FFFFFF';
    tctx.fillRect(2, 3, 1, 1);

    tingCanvas.refresh();
  }

  // ------------------------------------------------------------------
  //  Exit marker texture
  // ------------------------------------------------------------------

  private generateExitTexture(): void {
    const w = 32;
    const h = 32;
    const canvas = this.textures.createCanvas('exit', w, h)!;
    const ctx = canvas.getContext();

    // Glowing portal ring
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(6, 0, 20, 4);
    ctx.fillRect(2, 4, 8, 4);
    ctx.fillRect(22, 4, 8, 4);
    ctx.fillRect(0, 8, 6, 16);
    ctx.fillRect(26, 8, 6, 16);
    ctx.fillRect(2, 24, 8, 4);
    ctx.fillRect(22, 24, 8, 4);
    ctx.fillRect(6, 28, 20, 4);

    // Inner glow
    ctx.fillStyle = '#FFEE88';
    ctx.fillRect(8, 4, 16, 24);
    ctx.fillRect(4, 8, 24, 16);

    // Center sparkle
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(14, 14, 4, 4);

    canvas.refresh();
  }

  // ------------------------------------------------------------------
  //  Generic particle texture (small circle)
  // ------------------------------------------------------------------

  private generateParticleTexture(): void {
    const s = 4;
    const canvas = this.textures.createCanvas('particle', s, s)!;
    const ctx = canvas.getContext();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(1, 0, 2, 1);
    ctx.fillRect(0, 1, 4, 2);
    ctx.fillRect(1, 3, 2, 1);

    canvas.refresh();

    // Fist texture (small circle)
    const fistCanvas = this.textures.createCanvas('fist', 8, 8)!;
    const fctx = fistCanvas.getContext();
    fctx.fillStyle = '#FFD8A8';
    fctx.fillRect(1, 0, 6, 1);
    fctx.fillRect(0, 1, 8, 6);
    fctx.fillRect(1, 7, 6, 1);
    // Fingers
    fctx.fillStyle = '#F0C090';
    fctx.fillRect(1, 2, 1, 4);
    fctx.fillRect(6, 2, 1, 4);
    fistCanvas.refresh();
  }
}
