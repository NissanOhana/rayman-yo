/**
 * Rayman-inspired limbless player character.
 *
 * Rendered via procedural Phaser Graphics objects: a purple oval body,
 * floating skin-colored fists, brown floating feet, and yellow hair.
 * No sprite sheets — everything is drawn with primitives.
 *
 * Physics uses a custom AABB system (PlayerPhysics), NOT Phaser arcade.
 */

import {
  COLORS,
  DEPTH,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_MAX_HP,
  INVINCIBILITY_TIME,
  WALK_SPEED,
  WALK_ACCEL,
  DECELERATION,
  AIR_CONTROL,
  JUMP_VELOCITY,
  JUMP_CUT_MULTIPLIER,
  COYOTE_TIME,
  JUMP_BUFFER_TIME,
} from '../constants.ts';

import { AnimationStateMachine } from '../animation/AnimationState.ts';
import { PlayerPhysics, type PhysicsBody } from '../physics/PlayerPhysics.ts';
import { Fist } from './Fist.ts';

// =========================================================================
// Constants local to rendering
// =========================================================================

const BODY_RX = 8;   // body oval half-width
const BODY_RY = 10;  // body oval half-height
const FIST_R = 4;    // fist circle radius
const FOOT_RX = 4;   // foot oval half-width
const FOOT_RY = 3;   // foot oval half-height
const HAIR_W = 10;   // hair tuft width
const HAIR_H = 7;    // hair tuft height
const HEAD_R = 7;    // head circle radius

// =========================================================================
// Animation state names
// =========================================================================

export const PlayerStates = {
  IDLE: 'IDLE',
  RUN: 'RUN',
  JUMP: 'JUMP',
  FALL: 'FALL',
  HELICOPTER: 'HELICOPTER',
  PUNCH: 'PUNCH',
  HURT: 'HURT',
} as const;

export type PlayerStateName = (typeof PlayerStates)[keyof typeof PlayerStates];

// =========================================================================
// Player class
// =========================================================================

export class Player extends Phaser.GameObjects.Container {
  // -- Graphics parts --
  private gfxBody: Phaser.GameObjects.Graphics;
  private gfxHead: Phaser.GameObjects.Graphics;
  private gfxHair: Phaser.GameObjects.Graphics;
  private gfxFistL: Phaser.GameObjects.Graphics;
  private gfxFistR: Phaser.GameObjects.Graphics;
  private gfxFootL: Phaser.GameObjects.Graphics;
  private gfxFootR: Phaser.GameObjects.Graphics;

  // -- Fist projectile --
  fist: Fist;

  // -- Physics --
  readonly body2: PhysicsBody;
  private physics: PlayerPhysics;

  // -- State --
  private facing: 1 | -1 = 1; // 1 = right, -1 = left
  private _isGrounded: boolean = false;
  _isTouchingWall: boolean = false;
  _isTouchingCeiling: boolean = false;

  /** Horizontal movement intent: -1, 0, 1 */
  private moveDir: number = 0;

  // Coyote / buffer timers (in ms)
  private coyoteTimer: number = 0;
  private jumpBufferTimer: number = 0;

  // Jump flags
  private hasJumped: boolean = false;
  jumpHeld: boolean = false;
  private canHelicopter: boolean = false;
  private _isHelicoptering: boolean = false;

  // Punch
  private isPunching: boolean = false;
  private punchTimer: number = 0;
  private readonly punchDuration: number = 0.35; // seconds

  // Health
  private _hp: number = PLAYER_MAX_HP;
  private invincibleTimer: number = 0; // ms remaining
  private flashTimer: number = 0;

  // Animation
  readonly animState: AnimationStateMachine<Player>;
  /** Accumulated time for procedural animation (seconds). */
  private animTime: number = 0;
  /** Hair spin angle for helicopter (radians). */
  private hairAngle: number = 0;

  // -----------------------------------------------------------------------
  // Constructor
  // -----------------------------------------------------------------------

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    this.setDepth(DEPTH.player);

    // -- Create graphics children --
    this.gfxBody = scene.add.graphics();
    this.gfxHead = scene.add.graphics();
    this.gfxHair = scene.add.graphics();
    this.gfxFistL = scene.add.graphics();
    this.gfxFistR = scene.add.graphics();
    this.gfxFootL = scene.add.graphics();
    this.gfxFootR = scene.add.graphics();

    this.add([
      this.gfxBody,
      this.gfxHead,
      this.gfxHair,
      this.gfxFistL,
      this.gfxFistR,
      this.gfxFootL,
      this.gfxFootR,
    ]);

    // -- Fist projectile (added to scene, NOT to container) --
    this.fist = new Fist(scene);

    // -- Physics body --
    this.body2 = {
      x,
      y,
      halfW: PLAYER_WIDTH / 2,
      halfH: PLAYER_HEIGHT / 2,
      velocity: { x: 0, y: 0 },
      isHelicoptering: false,
    };
    this.physics = new PlayerPhysics();

    // -- Animation state machine --
    this.animState = this.buildStateMachine();

    scene.add.existing(this);
  }

  // -----------------------------------------------------------------------
  // Public getters
  // -----------------------------------------------------------------------

  get hp(): number {
    return this._hp;
  }

  get isGrounded(): boolean {
    return this._isGrounded;
  }

  get isInvincible(): boolean {
    return this.invincibleTimer > 0;
  }

  get velocity(): Readonly<{ x: number; y: number }> {
    return this.body2.velocity;
  }

  // -----------------------------------------------------------------------
  // Input methods (called by scene / input handler)
  // -----------------------------------------------------------------------

  moveLeft(): void {
    this.moveDir = -1;
    this.facing = -1;
  }

  moveRight(): void {
    this.moveDir = 1;
    this.facing = 1;
  }

  stopMoving(): void {
    this.moveDir = 0;
  }

  jump(): void {
    this.jumpBufferTimer = JUMP_BUFFER_TIME;
    this.jumpHeld = true;
  }

  releaseJump(): void {
    this.jumpHeld = false;

    // Variable-height jump: cut upward velocity
    if (this.body2.velocity.y < 0 && this.hasJumped) {
      this.body2.velocity.y *= JUMP_CUT_MULTIPLIER;
    }

    // Stop helicopter
    if (this._isHelicoptering) {
      this.stopHelicopter();
    }
  }

  startHelicopter(): void {
    if (!this.canHelicopter) return;
    this._isHelicoptering = true;
    this.body2.isHelicoptering = true;
    this.canHelicopter = false;
    this.hairAngle = 0;
  }

  stopHelicopter(): void {
    this._isHelicoptering = false;
    this.body2.isHelicoptering = false;
  }

  punch(): void {
    if (this.fist.isActive) return;
    this.isPunching = true;
    this.punchTimer = this.punchDuration;
    const offsetX = this.facing * 12;
    this.fist.fire(
      this.body2.x + offsetX,
      this.body2.y - 2,
      this.facing,
      this.body2,
    );
  }

  // -----------------------------------------------------------------------
  // Damage
  // -----------------------------------------------------------------------

  takeDamage(amount: number, knockbackDir: number = 0): void {
    if (this.invincibleTimer > 0) return;

    this._hp = Math.max(0, this._hp - amount);
    this.invincibleTimer = INVINCIBILITY_TIME;
    this.flashTimer = 0;

    // Knockback
    this.body2.velocity.y = -200;
    this.body2.velocity.x = knockbackDir * 150;

    this.animState.forceState(PlayerStates.HURT, this);
  }

  heal(amount: number): void {
    this._hp = Math.min(PLAYER_MAX_HP, this._hp + amount);
  }

  // -----------------------------------------------------------------------
  // Main update  (call from scene.update)
  // -----------------------------------------------------------------------

  tick(dt: number, collisionLayer: Phaser.Tilemaps.TilemapLayer): void {
    const dtSec = dt / 1000;
    this.animTime += dtSec;

    // -- Horizontal acceleration --
    this.applyHorizontalMovement(dtSec);

    // -- Jump logic (coyote + buffer) --
    this.handleJump(dt);

    // -- Punch timer --
    if (this.isPunching) {
      this.punchTimer -= dtSec;
      if (this.punchTimer <= 0) {
        this.isPunching = false;
      }
    }

    // -- Fist projectile --
    this.fist.tick(dtSec);

    // -- Physics step --
    this.physics.update(this.body2, collisionLayer, dtSec);

    const res = this.physics.result;
    this._isGrounded = res.isGrounded;
    this._isTouchingWall = res.isTouchingWall;
    this._isTouchingCeiling = res.isTouchingCeiling;

    // Landing resets
    if (this._isGrounded) {
      this.hasJumped = false;
      this.canHelicopter = false;
      if (this._isHelicoptering) {
        this.stopHelicopter();
      }
    }

    // Coyote timer update
    if (this._isGrounded) {
      this.coyoteTimer = COYOTE_TIME;
    } else {
      this.coyoteTimer -= dt;
      if (this.coyoteTimer < 0) this.coyoteTimer = 0;
    }

    // -- Invincibility --
    if (this.invincibleTimer > 0) {
      this.invincibleTimer -= dt;
      this.flashTimer += dt;
    }

    // -- Sync container position to physics body --
    this.setPosition(Math.round(this.body2.x), Math.round(this.body2.y));

    // -- State machine --
    this.animState.update(this, dtSec);

    // -- Draw --
    this.drawParts(dtSec);
  }

  // -----------------------------------------------------------------------
  // Horizontal movement
  // -----------------------------------------------------------------------

  private applyHorizontalMovement(dtSec: number): void {
    const accel = WALK_ACCEL;
    const maxSpeed = WALK_SPEED;
    const controlFactor = this._isGrounded ? 1 : AIR_CONTROL;

    if (this.moveDir !== 0) {
      this.body2.velocity.x += this.moveDir * accel * controlFactor * dtSec;
      // Clamp
      if (Math.abs(this.body2.velocity.x) > maxSpeed) {
        this.body2.velocity.x = Math.sign(this.body2.velocity.x) * maxSpeed;
      }
    } else {
      // Decelerate
      if (Math.abs(this.body2.velocity.x) > 0) {
        const decel = DECELERATION * dtSec;
        if (Math.abs(this.body2.velocity.x) <= decel) {
          this.body2.velocity.x = 0;
        } else {
          this.body2.velocity.x -= Math.sign(this.body2.velocity.x) * decel;
        }
      }
    }
  }

  // -----------------------------------------------------------------------
  // Jump logic
  // -----------------------------------------------------------------------

  private handleJump(dtMs: number): void {
    // Decrement buffer
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dtMs;
    }

    // Attempt jump
    if (this.jumpBufferTimer > 0 && (this._isGrounded || this.coyoteTimer > 0)) {
      this.executeJump();
      return;
    }

    // Helicopter: press jump while airborne and falling, if hasn't helicoptered yet
    if (this.jumpBufferTimer > 0 && !this._isGrounded && this.body2.velocity.y > 0 && !this._isHelicoptering) {
      if (this.hasJumped && !this.canHelicopter) {
        // First mid-air jump press after the initial jump: enable helicopter
        this.canHelicopter = true;
        this.startHelicopter();
        this.jumpBufferTimer = 0;
      }
    }
  }

  private executeJump(): void {
    this.body2.velocity.y = -JUMP_VELOCITY;
    this.hasJumped = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.canHelicopter = false;
    this._isHelicoptering = false;
    this.body2.isHelicoptering = false;
  }

  // -----------------------------------------------------------------------
  // State machine setup
  // -----------------------------------------------------------------------

  private buildStateMachine(): AnimationStateMachine<Player> {
    const sm = new AnimationStateMachine<Player>(PlayerStates.IDLE);

    // Define states (callbacks are optional)
    sm.addState(PlayerStates.IDLE, {});
    sm.addState(PlayerStates.RUN, {});
    sm.addState(PlayerStates.JUMP, {});
    sm.addState(PlayerStates.FALL, {});
    sm.addState(PlayerStates.HELICOPTER, {});
    sm.addState(PlayerStates.PUNCH, {});
    sm.addState(PlayerStates.HURT, {});

    // -- Transitions (higher priority wins) --

    // HURT locks for a short time
    sm.addTransition({
      from: PlayerStates.HURT,
      to: PlayerStates.IDLE,
      condition: (p) => p._isGrounded && sm.stateTime > 0.3,
      priority: 100,
    });
    sm.addTransition({
      from: PlayerStates.HURT,
      to: PlayerStates.FALL,
      condition: (p) => !p._isGrounded && sm.stateTime > 0.3,
      priority: 99,
    });

    // PUNCH -> previous
    sm.addTransition({
      from: PlayerStates.PUNCH,
      to: PlayerStates.IDLE,
      condition: (p) => !p.isPunching && p._isGrounded && Math.abs(p.body2.velocity.x) < 10,
      priority: 50,
    });
    sm.addTransition({
      from: PlayerStates.PUNCH,
      to: PlayerStates.RUN,
      condition: (p) => !p.isPunching && p._isGrounded && Math.abs(p.body2.velocity.x) >= 10,
      priority: 50,
    });
    sm.addTransition({
      from: PlayerStates.PUNCH,
      to: PlayerStates.FALL,
      condition: (p) => !p.isPunching && !p._isGrounded,
      priority: 50,
    });

    // Any -> PUNCH (if punching)
    sm.addTransition({
      from: '*',
      to: PlayerStates.PUNCH,
      condition: (p) => p.isPunching,
      priority: 60,
    });

    // Any -> HURT
    sm.addTransition({
      from: '*',
      to: PlayerStates.HURT,
      condition: () => false, // driven by forceState in takeDamage
      priority: 200,
    });

    // IDLE <-> RUN
    sm.addTransition({
      from: PlayerStates.IDLE,
      to: PlayerStates.RUN,
      condition: (p) => p._isGrounded && Math.abs(p.body2.velocity.x) > 10,
      priority: 10,
    });
    sm.addTransition({
      from: PlayerStates.RUN,
      to: PlayerStates.IDLE,
      condition: (p) => p._isGrounded && Math.abs(p.body2.velocity.x) <= 10,
      priority: 10,
    });

    // Grounded -> JUMP
    sm.addTransition({
      from: PlayerStates.IDLE,
      to: PlayerStates.JUMP,
      condition: (p) => !p._isGrounded && p.body2.velocity.y < 0,
      priority: 20,
    });
    sm.addTransition({
      from: PlayerStates.RUN,
      to: PlayerStates.JUMP,
      condition: (p) => !p._isGrounded && p.body2.velocity.y < 0,
      priority: 20,
    });

    // JUMP -> FALL
    sm.addTransition({
      from: PlayerStates.JUMP,
      to: PlayerStates.FALL,
      condition: (p) => p.body2.velocity.y >= 0,
      priority: 15,
    });

    // Grounded -> FALL (walked off edge)
    sm.addTransition({
      from: PlayerStates.IDLE,
      to: PlayerStates.FALL,
      condition: (p) => !p._isGrounded && p.body2.velocity.y >= 0,
      priority: 15,
    });
    sm.addTransition({
      from: PlayerStates.RUN,
      to: PlayerStates.FALL,
      condition: (p) => !p._isGrounded && p.body2.velocity.y >= 0,
      priority: 15,
    });

    // FALL -> HELICOPTER
    sm.addTransition({
      from: PlayerStates.FALL,
      to: PlayerStates.HELICOPTER,
      condition: (p) => p._isHelicoptering,
      priority: 30,
    });

    // HELICOPTER -> FALL (stopped)
    sm.addTransition({
      from: PlayerStates.HELICOPTER,
      to: PlayerStates.FALL,
      condition: (p) => !p._isHelicoptering && !p._isGrounded,
      priority: 25,
    });

    // Airborne -> IDLE/RUN on landing
    sm.addTransition({
      from: PlayerStates.FALL,
      to: PlayerStates.IDLE,
      condition: (p) => p._isGrounded && Math.abs(p.body2.velocity.x) <= 10,
      priority: 20,
    });
    sm.addTransition({
      from: PlayerStates.FALL,
      to: PlayerStates.RUN,
      condition: (p) => p._isGrounded && Math.abs(p.body2.velocity.x) > 10,
      priority: 20,
    });
    sm.addTransition({
      from: PlayerStates.JUMP,
      to: PlayerStates.IDLE,
      condition: (p) => p._isGrounded && Math.abs(p.body2.velocity.x) <= 10,
      priority: 20,
    });
    sm.addTransition({
      from: PlayerStates.JUMP,
      to: PlayerStates.RUN,
      condition: (p) => p._isGrounded && Math.abs(p.body2.velocity.x) > 10,
      priority: 20,
    });
    sm.addTransition({
      from: PlayerStates.HELICOPTER,
      to: PlayerStates.IDLE,
      condition: (p) => p._isGrounded && Math.abs(p.body2.velocity.x) <= 10,
      priority: 20,
    });
    sm.addTransition({
      from: PlayerStates.HELICOPTER,
      to: PlayerStates.RUN,
      condition: (p) => p._isGrounded && Math.abs(p.body2.velocity.x) > 10,
      priority: 20,
    });

    return sm;
  }

  // -----------------------------------------------------------------------
  // Drawing
  // -----------------------------------------------------------------------

  private drawParts(_dtSec: number): void {
    const f = this.facing;
    const t = this.animTime;
    const state = this.animState.currentState as PlayerStateName;

    // Invincibility flash: toggle visibility every 80ms
    if (this.invincibleTimer > 0) {
      const show = Math.floor(this.flashTimer / 80) % 2 === 0;
      this.setAlpha(show ? 1 : 0.3);
    } else {
      this.setAlpha(1);
    }

    // Compute per-part offsets based on animation state
    let bodyBob = 0;
    let headBob = 0;
    let fistLX = -12 * f;
    let fistLY = 2;
    let fistRX = 12 * f;
    let fistRY = 2;
    let footLX = -5 * f;
    let footLY = 14;
    let footRX = 5 * f;
    let footRY = 14;
    let hairRot = 0;
    let hairScaleY = 1;

    switch (state) {
      case PlayerStates.IDLE: {
        bodyBob = Math.sin(t * 3) * 1;
        headBob = Math.sin(t * 3 + 0.3) * 1.2;
        fistLY += Math.sin(t * 3 + 1) * 1.5;
        fistRY += Math.sin(t * 3 + 2) * 1.5;
        footLY += Math.sin(t * 2.5) * 0.5;
        footRY += Math.sin(t * 2.5 + 1) * 0.5;
        break;
      }
      case PlayerStates.RUN: {
        const runCycle = t * 10;
        bodyBob = Math.sin(runCycle) * 1.5;
        headBob = Math.sin(runCycle + 0.2) * 1;
        // Arms swing opposite to legs
        fistLX += Math.sin(runCycle) * 6 * f;
        fistLY += Math.cos(runCycle) * 3;
        fistRX += Math.sin(runCycle + Math.PI) * 6 * f;
        fistRY += Math.cos(runCycle + Math.PI) * 3;
        // Legs stride
        footLX += Math.sin(runCycle) * 5 * f;
        footLY += Math.abs(Math.sin(runCycle)) * -3;
        footRX += Math.sin(runCycle + Math.PI) * 5 * f;
        footRY += Math.abs(Math.sin(runCycle + Math.PI)) * -3;
        break;
      }
      case PlayerStates.JUMP: {
        // Arms up, legs tucked
        fistLY = -6;
        fistRY = -6;
        fistLX = -10 * f;
        fistRX = 10 * f;
        footLY = 12;
        footRY = 12;
        footLX = -3 * f;
        footRX = 3 * f;
        break;
      }
      case PlayerStates.FALL: {
        // Arms up spread, legs dangle
        fistLX = -14 * f;
        fistLY = -2;
        fistRX = 14 * f;
        fistRY = -2;
        footLY = 16;
        footRY = 16;
        footLX = -3 * f;
        footRX = 3 * f;
        // Slight sway
        fistLY += Math.sin(t * 5) * 2;
        fistRY += Math.sin(t * 5 + 1) * 2;
        break;
      }
      case PlayerStates.HELICOPTER: {
        // Hair spins, body rises slightly
        this.hairAngle += _dtSec * 25; // Fast spin
        hairRot = this.hairAngle;
        hairScaleY = Math.cos(hairRot) * 0.6; // Flatten to simulate spin
        // Arms out, legs dangle
        fistLX = -14 * f;
        fistLY = 0;
        fistRX = 14 * f;
        fistRY = 0;
        footLY = 16;
        footRY = 16;
        footLX = -2 * f;
        footRX = 2 * f;
        break;
      }
      case PlayerStates.PUNCH: {
        // Extend the punch fist forward
        fistRX = 20 * f;
        fistRY = -2;
        // Other arm back
        fistLX = -8 * f;
        fistLY = 4;
        break;
      }
      case PlayerStates.HURT: {
        // Recoil
        bodyBob = Math.sin(t * 20) * 2;
        headBob = -3;
        fistLX = -14 * f;
        fistLY = 6;
        fistRX = 14 * f;
        fistRY = 6;
        break;
      }
    }

    // Apply facing by just using the computed values (already multiplied by f where needed)

    // ---- Clear & redraw each part ----

    // Body (purple oval)
    this.gfxBody.clear();
    this.gfxBody.fillStyle(COLORS.playerBody, 1);
    this.gfxBody.fillEllipse(0, bodyBob, BODY_RX * 2, BODY_RY * 2);

    // Head (skin-colored circle, above body)
    this.gfxHead.clear();
    this.gfxHead.fillStyle(COLORS.playerSkin, 1);
    this.gfxHead.fillCircle(0, -BODY_RY - HEAD_R + 2 + headBob, HEAD_R);
    // Eyes
    const eyeOffX = f * 3;
    const eyeY = -BODY_RY - HEAD_R + 1 + headBob;
    this.gfxHead.fillStyle(0x000000, 1);
    this.gfxHead.fillCircle(eyeOffX, eyeY, 1.5);
    // Second eye (only visible if facing camera — always draw slightly offset)
    this.gfxHead.fillCircle(eyeOffX - f * 3, eyeY, 1.2);

    // Hair (yellow tuft on top of head)
    this.gfxHair.clear();
    const hairBaseY = -BODY_RY - HEAD_R * 2 + 2 + headBob;
    if (state === PlayerStates.HELICOPTER) {
      // Spinning hair blades
      this.gfxHair.fillStyle(COLORS.playerHair, 1);
      const bladeW = HAIR_W * 1.5;
      this.gfxHair.fillEllipse(0, hairBaseY, bladeW * 2, HAIR_H * hairScaleY * 2);
      // Second blade perpendicular
      const crossScale = Math.sin(hairRot) * 0.6;
      this.gfxHair.fillEllipse(0, hairBaseY, HAIR_H * crossScale * 2, bladeW * 0.3 * 2);
    } else {
      // Normal hair tuft pointing in facing direction
      this.gfxHair.fillStyle(COLORS.playerHair, 1);
      this.gfxHair.fillTriangle(
        -HAIR_W * 0.3 * f, hairBaseY,
        HAIR_W * 0.6 * f, hairBaseY - HAIR_H,
        HAIR_W * 0.1 * f, hairBaseY + 1,
      );
      // Second smaller tuft
      this.gfxHair.fillTriangle(
        -HAIR_W * 0.1 * f, hairBaseY,
        HAIR_W * 0.3 * f, hairBaseY - HAIR_H * 0.7,
        HAIR_W * 0.4 * f, hairBaseY + 1,
      );
    }

    // Left fist (skin circle, floating)
    this.gfxFistL.clear();
    const hideFistL = this.fist.isActive && this.facing === -1;
    if (!hideFistL) {
      this.gfxFistL.fillStyle(COLORS.playerSkin, 1);
      this.gfxFistL.fillCircle(fistLX, fistLY + bodyBob, FIST_R);
    }

    // Right fist (skin circle, floating)
    this.gfxFistR.clear();
    const hideFistR = this.fist.isActive && this.facing === 1;
    if (!hideFistR) {
      this.gfxFistR.fillStyle(COLORS.playerSkin, 1);
      this.gfxFistR.fillCircle(fistRX, fistRY + bodyBob, FIST_R);
    }

    // Left foot (brown oval, floating)
    this.gfxFootL.clear();
    this.gfxFootL.fillStyle(COLORS.brown, 1);
    this.gfxFootL.fillEllipse(footLX, footLY + bodyBob, FOOT_RX * 2, FOOT_RY * 2);

    // Right foot (brown oval, floating)
    this.gfxFootR.clear();
    this.gfxFootR.fillStyle(COLORS.brown, 1);
    this.gfxFootR.fillEllipse(footRX, footRY + bodyBob, FOOT_RX * 2, FOOT_RY * 2);
  }

  // -----------------------------------------------------------------------
  // Cleanup
  // -----------------------------------------------------------------------

  destroy(fromScene?: boolean): void {
    this.fist.destroy();
    super.destroy(fromScene);
  }
}
