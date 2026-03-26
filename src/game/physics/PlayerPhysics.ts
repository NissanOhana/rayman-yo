/**
 * Custom AABB physics for the player character.
 *
 * Does NOT use Phaser's arcade physics. Instead, it performs manual
 * AABB overlap tests against the tilemap collision layer and resolves
 * collisions by separating on each axis independently.
 */

import {
  GRAVITY,
  TERMINAL_VELOCITY,
  FALL_GRAVITY_MULTIPLIER,
  GLIDE_GRAVITY_MULTIPLIER,
  GLIDE_TERMINAL_VELOCITY,
  TILE_SIZE,
} from '../constants.ts';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface PhysicsBody {
  /** World position — center-x */
  x: number;
  /** World position — center-y */
  y: number;
  /** Half-width of the collision box */
  halfW: number;
  /** Half-height of the collision box */
  halfH: number;
  velocity: { x: number; y: number };
  isHelicoptering: boolean;
}

export interface CollisionResult {
  isGrounded: boolean;
  isTouchingWall: boolean;
  isTouchingCeiling: boolean;
  /** Direction of wall contact: -1 = left wall, 1 = right wall, 0 = none */
  wallDirection: -1 | 0 | 1;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Returns true if the tile at (col, row) is solid in the given collision layer.
 * Tiles outside the map bounds are treated as solid (floor / walls).
 */
function isTileSolid(layer: Phaser.Tilemaps.TilemapLayer, col: number, row: number): boolean {
  // Out-of-bounds left/right = solid wall
  if (col < 0 || col >= layer.layer.width) return true;
  // Above map = open
  if (row < 0) return false;
  // Below map = solid floor
  if (row >= layer.layer.height) return true;

  const tile = layer.layer.data[row]?.[col];
  if (!tile) return false;
  return tile.collides || tile.collideUp || tile.collideDown || tile.collideLeft || tile.collideRight;
}

/**
 * Check if a tile is a one-way platform (collideUp only).
 */
function isOneWayTile(layer: Phaser.Tilemaps.TilemapLayer, col: number, row: number): boolean {
  if (col < 0 || col >= layer.layer.width) return false;
  if (row < 0 || row >= layer.layer.height) return false;
  const tile = layer.layer.data[row]?.[col];
  if (!tile) return false;
  return tile.collideUp && !tile.collideDown && !tile.collideLeft && !tile.collideRight;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export class PlayerPhysics {
  private _result: CollisionResult = {
    isGrounded: false,
    isTouchingWall: false,
    isTouchingCeiling: false,
    wallDirection: 0,
  };

  get result(): Readonly<CollisionResult> {
    return this._result;
  }

  /**
   * Full physics step: gravity -> move X -> resolve X -> move Y -> resolve Y -> ground detect.
   *
   * @param body    The player's physics body (mutated in place).
   * @param layer   The Phaser tilemap collision layer.
   * @param dt      Delta time in **seconds**.
   */
  update(body: PhysicsBody, layer: Phaser.Tilemaps.TilemapLayer, dt: number): void {
    // Reset per-frame results
    this._result.isGrounded = false;
    this._result.isTouchingWall = false;
    this._result.isTouchingCeiling = false;
    this._result.wallDirection = 0;

    // ----- Apply gravity -----
    let gravMul = 1;
    if (body.isHelicoptering && body.velocity.y > 0) {
      gravMul = GLIDE_GRAVITY_MULTIPLIER;
    } else if (body.velocity.y > 0) {
      gravMul = FALL_GRAVITY_MULTIPLIER;
    }

    body.velocity.y += GRAVITY * gravMul * dt;

    // Clamp terminal velocity
    const termVel = body.isHelicoptering ? GLIDE_TERMINAL_VELOCITY : TERMINAL_VELOCITY;
    if (body.velocity.y > termVel) {
      body.velocity.y = termVel;
    }

    // ----- Move & resolve X -----
    body.x += body.velocity.x * dt;
    this.resolveX(body, layer);

    // ----- Move & resolve Y -----
    body.y += body.velocity.y * dt;
    this.resolveY(body, layer);

    // ----- Ground detection (2 px raycast below feet) -----
    this.detectGround(body, layer);
  }

  // -----------------------------------------------------------------------
  // Collision resolution
  // -----------------------------------------------------------------------

  private resolveX(body: PhysicsBody, layer: Phaser.Tilemaps.TilemapLayer): void {
    const left = body.x - body.halfW;
    const right = body.x + body.halfW;
    const top = body.y - body.halfH;
    const bottom = body.y + body.halfH - 1; // -1 so we don't catch the row right below feet

    const colMin = Math.floor(left / TILE_SIZE);
    const colMax = Math.floor((right - 0.001) / TILE_SIZE);
    const rowMin = Math.floor(top / TILE_SIZE);
    const rowMax = Math.floor((bottom - 0.001) / TILE_SIZE);

    for (let row = rowMin; row <= rowMax; row++) {
      for (let col = colMin; col <= colMax; col++) {
        // Skip one-way platforms for X resolution
        if (isOneWayTile(layer, col, row)) continue;
        if (!isTileSolid(layer, col, row)) continue;

        const tileLeft = col * TILE_SIZE;
        const tileRight = tileLeft + TILE_SIZE;

        // Overlap test
        if (right > tileLeft && left < tileRight) {
          if (body.velocity.x > 0) {
            // Moving right -> push left
            body.x = tileLeft - body.halfW;
            body.velocity.x = 0;
            this._result.isTouchingWall = true;
            this._result.wallDirection = 1;
          } else if (body.velocity.x < 0) {
            // Moving left -> push right
            body.x = tileRight + body.halfW;
            body.velocity.x = 0;
            this._result.isTouchingWall = true;
            this._result.wallDirection = -1;
          }
          return; // Only resolve the first overlap per axis
        }
      }
    }
  }

  private resolveY(body: PhysicsBody, layer: Phaser.Tilemaps.TilemapLayer): void {
    const left = body.x - body.halfW + 1; // Inset 1px to avoid corner catches
    const right = body.x + body.halfW - 1;
    const top = body.y - body.halfH;
    const bottom = body.y + body.halfH;

    const colMin = Math.floor(left / TILE_SIZE);
    const colMax = Math.floor((right - 0.001) / TILE_SIZE);
    const rowMin = Math.floor(top / TILE_SIZE);
    const rowMax = Math.floor((bottom - 0.001) / TILE_SIZE);

    for (let row = rowMin; row <= rowMax; row++) {
      for (let col = colMin; col <= colMax; col++) {
        const oneWay = isOneWayTile(layer, col, row);
        const solid = isTileSolid(layer, col, row);
        if (!solid && !oneWay) continue;

        const tileTop = row * TILE_SIZE;
        const tileBottom = tileTop + TILE_SIZE;

        // One-way: only collide when falling, and feet are near the top of the tile
        if (oneWay) {
          if (body.velocity.y <= 0) continue;
          // Only collide if feet are within the top portion of the tile
          if (body.y + body.halfH - tileTop > TILE_SIZE * 0.5) continue;
        }

        if (body.velocity.y > 0 && bottom > tileTop && body.y - body.halfH < tileTop) {
          // Falling -> land on top
          body.y = tileTop - body.halfH;
          body.velocity.y = 0;
          this._result.isGrounded = true;
          return;
        } else if (!oneWay && body.velocity.y < 0 && top < tileBottom && body.y + body.halfH > tileBottom) {
          // Rising -> bump head
          body.y = tileBottom + body.halfH;
          body.velocity.y = 0;
          this._result.isTouchingCeiling = true;
          return;
        }
      }
    }
  }

  /**
   * Two-pixel raycast below the player's feet to determine grounded state.
   * This runs AFTER collision resolution so the player is already separated.
   */
  private detectGround(body: PhysicsBody, layer: Phaser.Tilemaps.TilemapLayer): void {
    if (this._result.isGrounded) return; // Already set during Y resolution

    const probeY = body.y + body.halfH + 2; // 2 px below feet
    const left = body.x - body.halfW + 2;
    const right = body.x + body.halfW - 2;

    const row = Math.floor(probeY / TILE_SIZE);
    const colMin = Math.floor(left / TILE_SIZE);
    const colMax = Math.floor((right - 0.001) / TILE_SIZE);

    for (let col = colMin; col <= colMax; col++) {
      if (isTileSolid(layer, col, row) || isOneWayTile(layer, col, row)) {
        // For one-way, only count as ground if we're not moving up
        if (isOneWayTile(layer, col, row) && body.velocity.y < 0) continue;
        this._result.isGrounded = true;
        return;
      }
    }
  }
}
