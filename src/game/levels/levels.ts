/**
 * Hard-coded level data for the Dream Garden world.
 */

import type { LevelData, WorldData } from './LevelData.ts';
import { TILE_SIZE, DEPTH } from '../constants.ts';

// ---- helpers ----

/** Create a 2-D array filled with a value. */
function grid(w: number, h: number, fill = 0): number[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}

/** Set a rectangular region in a grid. */
function fillRect(
  g: number[][],
  x: number,
  y: number,
  w: number,
  h: number,
  value: number,
): void {
  for (let row = y; row < y + h && row < g.length; row++) {
    for (let col = x; col < x + w && col < g[0].length; col++) {
      g[row][col] = value;
    }
  }
}

// =====================================================================
//  LEVEL 1 — Dream Garden: Awakening
//  60 x 17 tiles (960 x 272 px)
// =====================================================================

function buildLevel1(): LevelData {
  const W = 60;
  const H = 17;
  const platforms = grid(W, H);
  const background = grid(W, H);
  const foreground = grid(W, H);

  // ---- Ground layer (rows 15-16, bottom two rows) ----
  // Full ground from col 0-14
  fillRect(platforms, 0, 15, 15, 2, 2);   // dirt fill
  fillRect(platforms, 0, 15, 15, 1, 1);   // grass top

  // Gap at col 15-16 (first pit)
  // Ground continues 17-25
  fillRect(platforms, 17, 15, 9, 2, 2);
  fillRect(platforms, 17, 15, 9, 1, 1);

  // Gap at col 26-27 (second pit)
  // Ground continues 28-38
  fillRect(platforms, 28, 15, 11, 2, 2);
  fillRect(platforms, 28, 15, 11, 1, 1);

  // Ground continues 39-59 (to end, with wall section)
  fillRect(platforms, 39, 15, 21, 2, 2);
  fillRect(platforms, 39, 15, 21, 1, 1);

  // ---- Elevated platforms ----
  // Stepping stones over first gap
  fillRect(platforms, 14, 13, 2, 1, 1);   // ledge before gap
  fillRect(platforms, 16, 11, 2, 1, 4);   // floating wood platform above gap

  // Raised section with collectibles (above cols 5-10)
  fillRect(platforms, 5, 11, 4, 1, 4);    // wood platform high up
  fillRect(platforms, 10, 12, 3, 1, 4);   // stepping stone right

  // Platforms over second gap
  fillRect(platforms, 25, 12, 2, 1, 1);   // ledge before second gap
  fillRect(platforms, 27, 10, 2, 1, 4);   // floating wood

  // Higher exploration platform
  fillRect(platforms, 20, 8, 5, 1, 4);    // high floating platform with tings

  // ---- Wall / gate section (cols 42-43) ----
  // Stone wall blocking the path (3 tiles high)
  fillRect(platforms, 42, 12, 2, 3, 3);   // stone wall (the "door")

  // Platform to climb above the wall area
  fillRect(platforms, 39, 10, 3, 1, 4);   // platform near switch

  // ---- Push-block area (cols 48-52) ----
  // Raised platform requiring a block to reach
  fillRect(platforms, 50, 11, 4, 1, 3);   // stone ledge
  fillRect(platforms, 55, 13, 3, 1, 4);   // final high platform before exit

  // ---- Background details ----
  // Some dirt behind grass areas for visual depth
  fillRect(background, 0, 14, 15, 1, 2);
  fillRect(background, 17, 14, 9, 1, 2);
  fillRect(background, 28, 14, 11, 1, 2);
  fillRect(background, 39, 14, 21, 1, 2);

  return {
    id: 'level_1',
    name: 'Dream Garden - Awakening',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    layers: { background, platforms, foreground },
    playerSpawn: { x: 2 * TILE_SIZE, y: 13 * TILE_SIZE },
    enemies: [
      {
        type: 'crawler',
        x: 19 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        patrol: [
          { x: 18 * TILE_SIZE, y: 14 * TILE_SIZE },
          { x: 24 * TILE_SIZE, y: 14 * TILE_SIZE },
        ],
        facing: 'right',
      },
      {
        type: 'crawler',
        x: 34 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        patrol: [
          { x: 30 * TILE_SIZE, y: 14 * TILE_SIZE },
          { x: 37 * TILE_SIZE, y: 14 * TILE_SIZE },
        ],
        facing: 'left',
      },
      {
        type: 'floater',
        x: 46 * TILE_SIZE,
        y: 10 * TILE_SIZE,
        patrol: [
          { x: 44 * TILE_SIZE, y: 10 * TILE_SIZE },
          { x: 48 * TILE_SIZE, y: 10 * TILE_SIZE },
        ],
      },
    ],
    puzzles: [
      // Switch near the wall
      {
        id: 'switch_1',
        type: 'switch',
        x: 40 * TILE_SIZE,
        y: 9 * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
        linkedTo: ['door_1'],
      },
      // Door (the wall that opens)
      {
        id: 'door_1',
        type: 'door',
        x: 42 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: 2 * TILE_SIZE,
        height: 3 * TILE_SIZE,
        linkedTo: ['switch_1'],
      },
      // Pushable block
      {
        id: 'block_1',
        type: 'pushblock',
        x: 48 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
      },
    ],
    collectibles: [
      // Starting area tings
      { type: 'ting', x: 4 * TILE_SIZE, y: 13 * TILE_SIZE },
      { type: 'ting', x: 5 * TILE_SIZE, y: 13 * TILE_SIZE },
      { type: 'ting', x: 6 * TILE_SIZE, y: 13 * TILE_SIZE },
      // High platform tings
      { type: 'ting', x: 6 * TILE_SIZE, y: 10 * TILE_SIZE },
      { type: 'ting', x: 7 * TILE_SIZE, y: 10 * TILE_SIZE },
      { type: 'ting', x: 8 * TILE_SIZE, y: 10 * TILE_SIZE },
      // Over first gap
      { type: 'ting', x: 16 * TILE_SIZE, y: 9 * TILE_SIZE },
      { type: 'ting', x: 17 * TILE_SIZE, y: 9 * TILE_SIZE },
      // Mid section
      { type: 'ting', x: 21 * TILE_SIZE, y: 7 * TILE_SIZE },
      { type: 'ting', x: 22 * TILE_SIZE, y: 7 * TILE_SIZE },
      { type: 'ting', x: 23 * TILE_SIZE, y: 7 * TILE_SIZE },
      // Over second gap
      { type: 'ting', x: 27 * TILE_SIZE, y: 8 * TILE_SIZE },
      // After gate
      { type: 'ting', x: 45 * TILE_SIZE, y: 14 * TILE_SIZE },
      { type: 'ting', x: 46 * TILE_SIZE, y: 14 * TILE_SIZE },
      { type: 'ting', x: 47 * TILE_SIZE, y: 14 * TILE_SIZE },
      // Near exit
      { type: 'ting', x: 56 * TILE_SIZE, y: 12 * TILE_SIZE },
      { type: 'ting', x: 57 * TILE_SIZE, y: 12 * TILE_SIZE },
      // Life pickup on high platform
      { type: 'life', x: 22 * TILE_SIZE, y: 6 * TILE_SIZE },
    ],
    exits: [
      {
        x: 58 * TILE_SIZE,
        y: 13 * TILE_SIZE,
        width: 2 * TILE_SIZE,
        height: 2 * TILE_SIZE,
        targetLevel: 'level_2',
      },
    ],
    parallax: [
      {
        texture: 'bg_sky',
        scrollFactorX: 0,
        scrollFactorY: 0,
        y: 0,
        repeatX: true,
        depth: DEPTH.bgFar,
      },
      {
        texture: 'bg_mountains',
        scrollFactorX: 0.1,
        scrollFactorY: 0.05,
        y: 60,
        repeatX: true,
        depth: DEPTH.bgMid,
      },
      {
        texture: 'bg_trees',
        scrollFactorX: 0.3,
        scrollFactorY: 0.1,
        y: 100,
        repeatX: true,
        depth: DEPTH.bgNear,
      },
    ],
  };
}

// =====================================================================
//  LEVEL 2 — Dream Garden: The Puzzle Grove
//  80 x 17 tiles (1280 x 272 px)
// =====================================================================

function buildLevel2(): LevelData {
  const W = 80;
  const H = 17;
  const platforms = grid(W, H);
  const background = grid(W, H);
  const foreground = grid(W, H);

  // ---- Ground layer ----
  // Start area (0-12)
  fillRect(platforms, 0, 15, 13, 2, 2);
  fillRect(platforms, 0, 15, 13, 1, 1);

  // Pit 1 (13-14)

  // Section 2 (15-28)
  fillRect(platforms, 15, 15, 14, 2, 2);
  fillRect(platforms, 15, 15, 14, 1, 1);

  // Pit 2 (29-30)

  // Section 3 (31-44)
  fillRect(platforms, 31, 15, 14, 2, 2);
  fillRect(platforms, 31, 15, 14, 1, 1);

  // Pit 3 (45-46)

  // Section 4 (47-62)
  fillRect(platforms, 47, 15, 16, 2, 2);
  fillRect(platforms, 47, 15, 16, 1, 1);

  // Pit 4 (63-64)

  // Final section (65-79)
  fillRect(platforms, 65, 15, 15, 2, 2);
  fillRect(platforms, 65, 15, 15, 1, 1);

  // ---- Elevated platforms ----
  // Start area stepping stones
  fillRect(platforms, 4, 12, 3, 1, 4);
  fillRect(platforms, 8, 10, 3, 1, 4);

  // Bridge over pit 1
  fillRect(platforms, 12, 13, 2, 1, 1);
  fillRect(platforms, 14, 11, 2, 1, 4);

  // Zigzag platforms in section 2
  fillRect(platforms, 18, 12, 3, 1, 4);
  fillRect(platforms, 22, 10, 3, 1, 4);
  fillRect(platforms, 17, 8, 3, 1, 4);

  // Wall section 1 (first gate) at col 26-27
  fillRect(platforms, 26, 12, 2, 3, 3);

  // Platforms near gate 1
  fillRect(platforms, 23, 9, 2, 1, 4);

  // Section 3 platforms
  fillRect(platforms, 33, 12, 3, 1, 4);
  fillRect(platforms, 37, 10, 4, 1, 4);
  fillRect(platforms, 34, 7, 3, 1, 4);

  // Wall section 2 (second gate) at col 42-43
  fillRect(platforms, 42, 12, 2, 3, 3);

  // Platforms near gate 2
  fillRect(platforms, 39, 8, 3, 1, 4);

  // Section 4 - push block puzzle area
  fillRect(platforms, 50, 12, 3, 1, 3);
  fillRect(platforms, 54, 10, 4, 1, 3);
  // Stone ledges forming a staircase puzzle
  fillRect(platforms, 57, 12, 2, 1, 3);
  fillRect(platforms, 60, 11, 2, 1, 3);

  // Wall section 3 (final gate) at col 62-63
  fillRect(platforms, 62, 12, 2, 3, 3);

  // Final area platforms
  fillRect(platforms, 68, 12, 3, 1, 4);
  fillRect(platforms, 72, 10, 3, 1, 4);
  fillRect(platforms, 75, 12, 3, 1, 4);

  // ---- Background details ----
  fillRect(background, 0, 14, 13, 1, 2);
  fillRect(background, 15, 14, 14, 1, 2);
  fillRect(background, 31, 14, 14, 1, 2);
  fillRect(background, 47, 14, 16, 1, 2);
  fillRect(background, 65, 14, 15, 1, 2);

  return {
    id: 'level_2',
    name: 'Dream Garden - The Puzzle Grove',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    layers: { background, platforms, foreground },
    playerSpawn: { x: 2 * TILE_SIZE, y: 13 * TILE_SIZE },
    enemies: [
      {
        type: 'crawler',
        x: 20 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        patrol: [
          { x: 17 * TILE_SIZE, y: 14 * TILE_SIZE },
          { x: 24 * TILE_SIZE, y: 14 * TILE_SIZE },
        ],
        facing: 'right',
      },
      {
        type: 'shooter',
        x: 35 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        facing: 'left',
      },
      {
        type: 'floater',
        x: 40 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        patrol: [
          { x: 38 * TILE_SIZE, y: 8 * TILE_SIZE },
          { x: 44 * TILE_SIZE, y: 8 * TILE_SIZE },
        ],
      },
      {
        type: 'crawler',
        x: 52 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        patrol: [
          { x: 49 * TILE_SIZE, y: 14 * TILE_SIZE },
          { x: 56 * TILE_SIZE, y: 14 * TILE_SIZE },
        ],
        facing: 'left',
      },
      {
        type: 'shooter',
        x: 70 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        facing: 'left',
      },
    ],
    puzzles: [
      // --- Gate 1: switch + door ---
      {
        id: 'l2_switch_1',
        type: 'switch',
        x: 24 * TILE_SIZE,
        y: 9 * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
        linkedTo: ['l2_door_1'],
      },
      {
        id: 'l2_door_1',
        type: 'door',
        x: 26 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: 2 * TILE_SIZE,
        height: 3 * TILE_SIZE,
        linkedTo: ['l2_switch_1'],
      },
      // --- Gate 2: pressure plate + switch combo ---
      {
        id: 'l2_plate_1',
        type: 'pressure_plate',
        x: 36 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        width: 2 * TILE_SIZE,
        height: TILE_SIZE / 2,
        linkedTo: ['l2_switch_2'],
        properties: { requiresWeight: true },
      },
      {
        id: 'l2_switch_2',
        type: 'switch',
        x: 40 * TILE_SIZE,
        y: 7 * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
        linkedTo: ['l2_door_2'],
      },
      {
        id: 'l2_door_2',
        type: 'door',
        x: 42 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: 2 * TILE_SIZE,
        height: 3 * TILE_SIZE,
        linkedTo: ['l2_plate_1', 'l2_switch_2'],
      },
      // --- Push blocks ---
      {
        id: 'l2_block_1',
        type: 'pushblock',
        x: 49 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
      },
      {
        id: 'l2_block_2',
        type: 'pushblock',
        x: 53 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
      },
      // --- Gate 3: multi-switch door ---
      {
        id: 'l2_switch_3',
        type: 'switch',
        x: 58 * TILE_SIZE,
        y: 11 * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
        linkedTo: ['l2_door_3'],
      },
      {
        id: 'l2_door_3',
        type: 'door',
        x: 62 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: 2 * TILE_SIZE,
        height: 3 * TILE_SIZE,
        linkedTo: ['l2_switch_3'],
      },
    ],
    collectibles: [
      // Start area
      { type: 'ting', x: 3 * TILE_SIZE, y: 14 * TILE_SIZE },
      { type: 'ting', x: 4 * TILE_SIZE, y: 14 * TILE_SIZE },
      { type: 'ting', x: 5 * TILE_SIZE, y: 11 * TILE_SIZE },
      { type: 'ting', x: 6 * TILE_SIZE, y: 11 * TILE_SIZE },
      { type: 'ting', x: 9 * TILE_SIZE, y: 9 * TILE_SIZE },
      { type: 'ting', x: 10 * TILE_SIZE, y: 9 * TILE_SIZE },
      // Section 2
      { type: 'ting', x: 19 * TILE_SIZE, y: 11 * TILE_SIZE },
      { type: 'ting', x: 20 * TILE_SIZE, y: 11 * TILE_SIZE },
      { type: 'ting', x: 23 * TILE_SIZE, y: 9 * TILE_SIZE },
      { type: 'ting', x: 18 * TILE_SIZE, y: 7 * TILE_SIZE },
      { type: 'ting', x: 19 * TILE_SIZE, y: 7 * TILE_SIZE },
      // Section 3
      { type: 'ting', x: 34 * TILE_SIZE, y: 11 * TILE_SIZE },
      { type: 'ting', x: 35 * TILE_SIZE, y: 11 * TILE_SIZE },
      { type: 'ting', x: 38 * TILE_SIZE, y: 9 * TILE_SIZE },
      { type: 'ting', x: 39 * TILE_SIZE, y: 9 * TILE_SIZE },
      { type: 'ting', x: 35 * TILE_SIZE, y: 6 * TILE_SIZE },
      { type: 'life', x: 36 * TILE_SIZE, y: 6 * TILE_SIZE },
      // Section 4
      { type: 'ting', x: 51 * TILE_SIZE, y: 11 * TILE_SIZE },
      { type: 'ting', x: 55 * TILE_SIZE, y: 9 * TILE_SIZE },
      { type: 'ting', x: 56 * TILE_SIZE, y: 9 * TILE_SIZE },
      { type: 'ting', x: 61 * TILE_SIZE, y: 10 * TILE_SIZE },
      // Final section
      { type: 'ting', x: 69 * TILE_SIZE, y: 11 * TILE_SIZE },
      { type: 'ting', x: 73 * TILE_SIZE, y: 9 * TILE_SIZE },
      { type: 'ting', x: 74 * TILE_SIZE, y: 9 * TILE_SIZE },
      { type: 'ting', x: 76 * TILE_SIZE, y: 11 * TILE_SIZE },
      { type: 'ting', x: 77 * TILE_SIZE, y: 11 * TILE_SIZE },
    ],
    exits: [
      {
        x: 78 * TILE_SIZE,
        y: 13 * TILE_SIZE,
        width: 2 * TILE_SIZE,
        height: 2 * TILE_SIZE,
        targetLevel: 'level_3',
      },
    ],
    parallax: [
      {
        texture: 'bg_sky',
        scrollFactorX: 0,
        scrollFactorY: 0,
        y: 0,
        repeatX: true,
        depth: DEPTH.bgFar,
      },
      {
        texture: 'bg_mountains',
        scrollFactorX: 0.1,
        scrollFactorY: 0.05,
        y: 60,
        repeatX: true,
        depth: DEPTH.bgMid,
      },
      {
        texture: 'bg_trees',
        scrollFactorX: 0.3,
        scrollFactorY: 0.1,
        y: 100,
        repeatX: true,
        depth: DEPTH.bgNear,
      },
    ],
  };
}

// ---- Exported level registry ----

export const LEVELS: Record<string, LevelData> = {
  level_1: buildLevel1(),
  level_2: buildLevel2(),
};

export const WORLD_1: WorldData = {
  id: 'world_1',
  name: 'Dream Garden',
  levels: [
    {
      levelId: 'level_1',
      name: 'Awakening',
      mapX: 60,
      mapY: 180,
      connections: ['level_2'],
      unlocked: true,
    },
    {
      levelId: 'level_2',
      name: 'The Puzzle Grove',
      mapX: 200,
      mapY: 140,
      connections: ['level_1'],
      unlocked: false,
    },
  ],
};
