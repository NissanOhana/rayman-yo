/**
 * LevelLoader – takes a LevelData definition and builds the
 * corresponding Phaser scene graph (tilemap, entities, parallax, etc.).
 */

import Phaser from 'phaser';
import type { LevelData, ParallaxLayer } from './LevelData.ts';
import { DEPTH } from '../constants.ts';

/** The result of loading a level – the caller (GameScene) uses these handles. */
export interface LoadedLevel {
  tilemap: Phaser.Tilemaps.Tilemap;
  collisionLayer: Phaser.Tilemaps.TilemapLayer;
  backgroundLayer: Phaser.Tilemaps.TilemapLayer | null;
  foregroundLayer: Phaser.Tilemaps.TilemapLayer | null;
  parallaxImages: Phaser.GameObjects.TileSprite[];
  worldWidth: number;
  worldHeight: number;
}

/**
 * Tile-ID to tileset-index mapping.
 * 0 is always empty (Phaser treats index -1 / 0 as "no tile").
 */
const TILE_INDEX: Record<number, number> = {
  0: -1,
  1: 0, // grass_top
  2: 1, // dirt
  3: 2, // stone
  4: 3, // wood_platform
};

export class LevelLoader {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  // ------------------------------------------------------------------
  //  Public API
  // ------------------------------------------------------------------

  load(data: LevelData): LoadedLevel {
    const { width, height, tileSize } = data;
    const worldWidth = width * tileSize;
    const worldHeight = height * tileSize;

    // ---- Create tilemap from raw grid arrays ----
    const tilemap = this.buildTilemap(data);

    // ---- Tileset (the BootScene already generated a texture called 'tileset') ----
    const tileset = tilemap.addTilesetImage('tileset', 'tileset', tileSize, tileSize, 0, 0);
    if (!tileset) {
      throw new Error('LevelLoader: tileset texture "tileset" not found. Did BootScene run?');
    }

    // ---- Layers ----
    const backgroundLayer = this.addLayerIfNotEmpty(tilemap, 'background', tileset, DEPTH.bgNear);
    const collisionLayer = tilemap.createLayer('platforms', tileset, 0, 0)!;
    collisionLayer.setDepth(DEPTH.platforms);
    collisionLayer.setCollisionByExclusion([-1]);

    const foregroundLayer = this.addLayerIfNotEmpty(tilemap, 'foreground', tileset, DEPTH.foreground);

    // ---- Parallax backgrounds ----
    const parallaxImages = this.buildParallax(data.parallax, worldWidth, worldHeight);

    // ---- World bounds ----
    this.scene.physics.world.setBounds(0, 0, worldWidth, worldHeight);

    return {
      tilemap,
      collisionLayer,
      backgroundLayer,
      foregroundLayer,
      parallaxImages,
      worldWidth,
      worldHeight,
    };
  }

  // ------------------------------------------------------------------
  //  Internals
  // ------------------------------------------------------------------

  private buildTilemap(data: LevelData): Phaser.Tilemaps.Tilemap {
    const { width, height, tileSize } = data;

    const mapData = new Phaser.Tilemaps.MapData({
      width,
      height,
      tileWidth: tileSize,
      tileHeight: tileSize,
      format: Phaser.Tilemaps.Formats.ARRAY_2D,
    });

    // Helper: convert our level grid (tile IDs) into a Phaser-friendly 2D
    // array of tileset indices.
    const convert = (grid: number[][]): number[][] =>
      grid.map((row) => row.map((id) => TILE_INDEX[id] ?? -1));

    const addLayer = (name: string, grid: number[][]): void => {
      const converted = convert(grid);
      const layerData = new Phaser.Tilemaps.LayerData({
        name,
        width,
        height,
        tileWidth: tileSize,
        tileHeight: tileSize,
      });

      const rows: Phaser.Tilemaps.Tile[][] = [];
      for (let y = 0; y < height; y++) {
        const row: Phaser.Tilemaps.Tile[] = [];
        for (let x = 0; x < width; x++) {
          const idx = converted[y]?.[x] ?? -1;
          const tile = new Phaser.Tilemaps.Tile(layerData, idx, x, y, tileSize, tileSize, tileSize, tileSize);
          row.push(tile);
        }
        rows.push(row);
      }
      layerData.data = rows;
      (mapData.layers as Phaser.Tilemaps.LayerData[]).push(layerData);
    };

    addLayer('background', data.layers.background);
    addLayer('platforms', data.layers.platforms);
    addLayer('foreground', data.layers.foreground);

    const tilemap = new Phaser.Tilemaps.Tilemap(this.scene, mapData);
    return tilemap;
  }

  private addLayerIfNotEmpty(
    tilemap: Phaser.Tilemaps.Tilemap,
    name: string,
    tileset: Phaser.Tilemaps.Tileset,
    depth: number,
  ): Phaser.Tilemaps.TilemapLayer | null {
    const layer = tilemap.createLayer(name, tileset, 0, 0);
    if (!layer) return null;
    layer.setDepth(depth);
    return layer;
  }

  private buildParallax(
    layers: ParallaxLayer[],
    worldWidth: number,
    _worldHeight: number,
  ): Phaser.GameObjects.TileSprite[] {
    const result: Phaser.GameObjects.TileSprite[] = [];
    for (const def of layers) {
      if (!this.scene.textures.exists(def.texture)) continue;

      const tex = this.scene.textures.get(def.texture);
      const frame = tex.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
      const texH = frame.height;

      // Tile-sprite as wide as the world (or camera, whichever is bigger)
      const spriteW = Math.max(worldWidth, this.scene.cameras.main.width * 2);
      const tileSprite = this.scene.add.tileSprite(0, def.y, spriteW, texH, def.texture);
      tileSprite.setOrigin(0, 0);
      tileSprite.setScrollFactor(def.scrollFactorX, def.scrollFactorY);
      tileSprite.setDepth(def.depth);

      if (def.tint !== undefined) {
        tileSprite.setTint(def.tint);
      }
      if (def.scale !== undefined) {
        tileSprite.setScale(def.scale);
      }

      result.push(tileSprite);
    }
    return result;
  }
}
