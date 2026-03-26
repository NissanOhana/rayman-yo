/**
 * Type definitions for level data structures.
 *
 * Levels are described declaratively as plain data objects.
 * The LevelLoader class consumes these to build the Phaser scene graph.
 */

// ---- Sub-types ----

export interface EnemySpawn {
  type: 'crawler' | 'floater' | 'shooter';
  x: number;
  y: number;
  /** Optional patrol path (pixel positions, world-space). */
  patrol?: { x: number; y: number }[];
  /** Facing direction at spawn. */
  facing?: 'left' | 'right';
}

export interface PuzzleDef {
  id: string;
  type: 'switch' | 'door' | 'pushblock' | 'pressure_plate';
  x: number;
  y: number;
  /** Width and height in pixels. */
  width: number;
  height: number;
  /** For doors / gates: which switch(es) open them. */
  linkedTo?: string[];
  /** Extra puzzle-specific properties. */
  properties?: Record<string, unknown>;
}

export interface CollectibleDef {
  type: 'ting' | 'life' | 'power';
  x: number;
  y: number;
}

export interface ExitDef {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Which level ID this exit leads to. */
  targetLevel: string;
}

export interface ParallaxLayer {
  /** Texture key for the layer. */
  texture: string;
  /** Scroll factor (0 = fixed, 1 = moves with camera). */
  scrollFactorX: number;
  scrollFactorY: number;
  /** Y offset from the top of the camera viewport. */
  y: number;
  /** If true the layer tiles/repeats horizontally. */
  repeatX?: boolean;
  /** Depth value for ordering. */
  depth: number;
  /** Optional tint. */
  tint?: number;
  /** Scale multiplier (default 1). */
  scale?: number;
}

// ---- Main level data ----

export interface LevelData {
  id: string;
  name: string;
  /** Level width in tiles. */
  width: number;
  /** Level height in tiles. */
  height: number;
  tileSize: number;
  layers: {
    /** Decorative background tiles (no collision). */
    background: number[][];
    /** The main collision layer. */
    platforms: number[][];
    /** Decorative foreground tiles (rendered in front of entities). */
    foreground: number[][];
  };
  playerSpawn: { x: number; y: number };
  enemies: EnemySpawn[];
  puzzles: PuzzleDef[];
  collectibles: CollectibleDef[];
  exits: ExitDef[];
  parallax: ParallaxLayer[];
  /** Optional music key. */
  music?: string;
  /** Optional time limit in seconds. */
  timeLimit?: number;
}

// ---- World / level-select metadata ----

export interface LevelNode {
  levelId: string;
  name: string;
  /** Position on the world map (pixel coords). */
  mapX: number;
  mapY: number;
  /** IDs of levels this one connects to on the map. */
  connections: string[];
  /** Whether the level is initially unlocked. */
  unlocked: boolean;
}

export interface WorldData {
  id: string;
  name: string;
  levels: LevelNode[];
}
