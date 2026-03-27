/**
 * GameScene – the main gameplay scene.
 *
 * Uses LevelLoader to build the world, creates a Player sprite,
 * spawns enemies / puzzles / collectibles, and runs the game loop.
 *
 * The Player uses custom physics (not Phaser arcade) for movement,
 * but we still use arcade bodies for broad-phase collision detection
 * between entities (enemies, collectibles, etc.).
 */

import Phaser from 'phaser';
import type { LevelData, EnemySpawn, PuzzleDef, CollectibleDef, ExitDef } from '../levels/LevelData.ts';
import { LevelLoader } from '../levels/LevelLoader.ts';
import type { LoadedLevel } from '../levels/LevelLoader.ts';
import {
  playJump, playPunch, playHit, playCollect, playDoor,
  playSwitch, playDeath, playLevelComplete, playHelicopter,
  playEnemyDeath, playStomp, resumeAudio,
} from '../audio/SoundGenerator.ts';
import { CameraController } from '../camera/CameraController.ts';
import {
  TILE_SIZE,
  GRAVITY,
  TERMINAL_VELOCITY,
  WALK_SPEED,
  RUN_SPEED,
  WALK_ACCEL,
  RUN_ACCEL,
  DECELERATION,
  AIR_CONTROL,
  JUMP_VELOCITY,
  JUMP_CUT_MULTIPLIER,
  FALL_GRAVITY_MULTIPLIER,
  COYOTE_TIME,
  JUMP_BUFFER_TIME,
  GLIDE_GRAVITY_MULTIPLIER,
  GLIDE_TERMINAL_VELOCITY,
  FIST_SPEED,
  FIST_RANGE,
  FIST_RETURN_SPEED,
  FIST_DAMAGE,
  PLAYER_MAX_HP,
  INVINCIBILITY_TIME,
  CRAWLER_SPEED,
  FLOATER_SPEED,
  DEPTH,
} from '../constants.ts';
import { LEVELS } from '../levels/levels.ts';
import { markLevelComplete } from './WorldMapScene.ts';

// =========================================================================
//  Helper types
// =========================================================================

interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
  run: boolean;
  glide: boolean;
  punch: boolean;
  interact: boolean;
  pause: boolean;
}

interface PlayerState {
  vx: number;
  vy: number;
  onGround: boolean;
  facingRight: boolean;
  hp: number;
  invincibleUntil: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  isGliding: boolean;
  isDead: boolean;
}

interface FistState {
  active: boolean;
  returning: boolean;
  sprite: Phaser.GameObjects.Image | null;
  startX: number;
  startY: number;
  dir: number; // 1 right, -1 left
  distance: number;
}

interface EnemyEntity {
  sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
  type: EnemySpawn['type'];
  patrol: { x: number; y: number }[];
  patrolIndex: number;
  facingRight: boolean;
  hp: number;
  speed: number;
  baseY: number;
  floatTimer: number;
  shootTimer: number;
}

interface PuzzleEntity {
  def: PuzzleDef;
  sprite: Phaser.GameObjects.Image;
  activated: boolean;
  /** For pushblocks: physics body velocity. */
  vx: number;
  vy: number;
}

interface CollectibleEntity {
  sprite: Phaser.GameObjects.Image;
  def: CollectibleDef;
  collected: boolean;
  baseY: number;
  floatTimer: number;
}

interface ExitEntity {
  zone: Phaser.GameObjects.Zone;
  def: ExitDef;
  sprite: Phaser.GameObjects.Image;
}

// =========================================================================
//  GameScene
// =========================================================================

export class GameScene extends Phaser.Scene {
  // Level
  private levelData!: LevelData;
  private loadedLevel!: LoadedLevel;
  private cameraCtrl!: CameraController;

  // Player
  private player!: Phaser.GameObjects.Sprite;
  private pState!: PlayerState;
  private fist!: FistState;

  // Entities
  private enemies: EnemyEntity[] = [];
  private puzzles: PuzzleEntity[] = [];
  private collectibles: CollectibleEntity[] = [];
  private exits: ExitEntity[] = [];

  // Input
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyZ!: Phaser.Input.Keyboard.Key;
  private keyShift!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keyEsc!: Phaser.Input.Keyboard.Key;
  private prevJump = false;
  private jumpWasCut = false;
  private groundedFrames = 0;

  // Collectible counts
  private tingCount = 0;
  private lives = 3;

  constructor() {
    super({ key: 'GameScene' });
  }

  // ------------------------------------------------------------------
  //  Init / Create
  // ------------------------------------------------------------------

  init(data: Record<string, unknown>): void {
    const passed = data as { levelData?: LevelData };
    this.levelData = passed.levelData ?? LEVELS['level_1'];
  }

  create(): void {
    // Reset state
    this.enemies = [];
    this.puzzles = [];
    this.collectibles = [];
    this.exits = [];
    this.tingCount = 0;
    this.prevJump = false;

    // ---- Build level ----
    const loader = new LevelLoader(this);
    this.loadedLevel = loader.load(this.levelData);

    // ---- Player ----
    const sp = this.levelData.playerSpawn;
    this.player = this.add.sprite(sp.x, sp.y, 'rayman', 'stance_00');
    this.player.setOrigin(0.5, 1);
    this.player.setDepth(DEPTH.player);
    // Sprites ~50px tall, scale to ~1.2 tiles height for 32px tiles
    this.player.setScale(0.9);
    this.physics.add.existing(this.player);
    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    // Collision box (sourceSize is 81x67)
    playerBody.setSize(32, 54);
    playerBody.setOffset(
      (81 - 32) / 2,
      67 - 54,
    );
    // We drive physics manually; disable gravity on the arcade body.
    playerBody.setAllowGravity(false);

    // Start with idle animation
    this.player.play('rayman_stance');

    this.pState = {
      vx: 0,
      vy: 0,
      onGround: false,
      facingRight: true,
      hp: PLAYER_MAX_HP,
      invincibleUntil: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      isGliding: false,
      isDead: false,
    };

    this.fist = {
      active: false,
      returning: false,
      sprite: null,
      startX: 0,
      startY: 0,
      dir: 1,
      distance: 0,
    };

    // ---- Spawn entities ----
    this.spawnEnemies();
    this.spawnPuzzles();
    this.spawnCollectibles();
    this.spawnExits();

    // ---- Camera ----
    this.cameraCtrl = new CameraController(this.cameras.main, {
      deadZoneWidth: 40,
      deadZoneHeight: 30,
      lookAheadX: 40,
      lerp: 0.09,
    });
    this.cameraCtrl.follow(this.player);
    this.cameraCtrl.setBounds(0, 0, this.loadedLevel.worldWidth, this.loadedLevel.worldHeight);

    // ---- Input ----
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keyZ = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.keyShift = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.keyE = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keyEsc = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    // ---- Launch HUD ----
    this.scene.launch('HUDScene');
    this.emitHUDUpdate();

    // Resume audio on first interaction
    this.input.once('pointerdown', resumeAudio);
    this.input.keyboard?.once('keydown', resumeAudio);
  }

  // ------------------------------------------------------------------
  //  Update loop
  // ------------------------------------------------------------------

  update(time: number, delta: number): void {
    if (this.pState.isDead) return;

    const dt = delta / 1000;
    const input = this.readInput();

    // Pause
    if (input.pause) {
      this.scene.pause();
      this.scene.launch('PauseScene');
      return;
    }

    // ---- Player physics ----
    this.updatePlayerPhysics(dt, input, time);

    // ---- Player animation ----
    this.updatePlayerAnimation(input);

    // ---- Fist ----
    this.updateFist(dt);

    // ---- Enemies ----
    this.updateEnemies(dt, time);

    // ---- Puzzles (pushblock gravity, etc.) ----
    this.updatePuzzles(dt);

    // ---- Collectibles bob ----
    this.updateCollectibles(dt);

    // ---- Check overlaps ----
    this.checkCollisions(time);

    // ---- Camera ----
    this.cameraCtrl.update(this.pState.facingRight ? 1 : -1);

    // ---- Fall death ----
    if (this.player.y > this.loadedLevel.worldHeight + 50) {
      this.playerDie();
    }
  }

  // ------------------------------------------------------------------
  //  Input reading
  // ------------------------------------------------------------------

  private readInput(): InputState {
    const jumpDown = this.cursors.space.isDown || this.cursors.up.isDown;
    const jumpJust = jumpDown && !this.prevJump;
    this.prevJump = jumpDown;

    return {
      left: this.cursors.left.isDown,
      right: this.cursors.right.isDown,
      jump: jumpDown,
      jumpJustPressed: jumpJust,
      run: this.keyShift.isDown,
      glide: jumpDown, // hold jump in air to glide
      punch: Phaser.Input.Keyboard.JustDown(this.keyZ),
      interact: Phaser.Input.Keyboard.JustDown(this.keyE),
      pause: Phaser.Input.Keyboard.JustDown(this.keyEsc),
    };
  }

  // ------------------------------------------------------------------
  //  Player physics (custom, not arcade)
  // ------------------------------------------------------------------

  private updatePlayerPhysics(dt: number, input: InputState, _time: number): void {
    const ps = this.pState;
    const body = this.player.body as Phaser.Physics.Arcade.Body;

    // ---- Horizontal movement ----
    const maxSpeed = input.run ? RUN_SPEED : WALK_SPEED;
    const accel = input.run ? RUN_ACCEL : WALK_ACCEL;
    const airMul = ps.onGround ? 1 : AIR_CONTROL;

    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    if (moveDir !== 0) {
      ps.vx += moveDir * accel * airMul * dt;
      ps.vx = Phaser.Math.Clamp(ps.vx, -maxSpeed, maxSpeed);
      ps.facingRight = moveDir > 0;
      this.player.setFlipX(!ps.facingRight);
    } else {
      // Decelerate
      if (ps.vx > 0) {
        ps.vx = Math.max(0, ps.vx - DECELERATION * dt);
      } else if (ps.vx < 0) {
        ps.vx = Math.min(0, ps.vx + DECELERATION * dt);
      }
    }

    // ---- Coyote time ----
    if (ps.onGround) {
      ps.coyoteTimer = COYOTE_TIME;
    } else {
      ps.coyoteTimer -= dt * 1000;
    }

    // ---- Jump buffer ----
    if (input.jumpJustPressed) {
      ps.jumpBufferTimer = JUMP_BUFFER_TIME;
    } else {
      ps.jumpBufferTimer -= dt * 1000;
    }

    // ---- Jump ----
    const canJump = ps.coyoteTimer > 0 && ps.jumpBufferTimer > 0;
    if (canJump) {
      ps.vy = -JUMP_VELOCITY;
      ps.coyoteTimer = 0;
      ps.jumpBufferTimer = 0;
      ps.isGliding = false;
      this.jumpWasCut = false;
      playJump();
    }

    // Variable jump height: cut velocity ONCE when player releases jump early.
    if (!input.jump && ps.vy < 0 && !this.jumpWasCut) {
      ps.vy *= JUMP_CUT_MULTIPLIER;
      this.jumpWasCut = true;
    }

    // ---- Gravity ----
    let grav = GRAVITY;
    if (ps.vy > 0) {
      grav *= FALL_GRAVITY_MULTIPLIER;
    }

    // ---- Glide (helicopter hair) ----
    ps.isGliding = false;
    if (input.glide && ps.vy > 0 && !ps.onGround) {
      grav = GRAVITY * GLIDE_GRAVITY_MULTIPLIER;
      ps.isGliding = true;
    }

    ps.vy += grav * dt;

    // Terminal velocity
    const termVel = ps.isGliding ? GLIDE_TERMINAL_VELOCITY : TERMINAL_VELOCITY;
    if (ps.vy > termVel) ps.vy = termVel;

    // ---- Apply movement ----
    // Move via the arcade body for collision detection with tilemap.
    body.setVelocity(ps.vx, ps.vy);

    // Let arcade physics handle tilemap collision in the step.
    // We re-sync after.

    // Tilemap collision (platforms layer)
    this.physics.collide(this.player, this.loadedLevel.collisionLayer, () => {
      // Handled below via body state
    });

    // Check ground
    ps.onGround = body.blocked.down;
    if (ps.onGround && ps.vy > 0) {
      ps.vy = 0;
    }
    if (body.blocked.up && ps.vy < 0) {
      ps.vy = 0;
    }
    if (body.blocked.left && ps.vx < 0) {
      ps.vx = 0;
    }
    if (body.blocked.right && ps.vx > 0) {
      ps.vx = 0;
    }

    // ---- Glide sound ----
    if (ps.isGliding && ps.vy > 0) {
      playHelicopter();
    }

    // ---- Fist attack ----
    if (input.punch && !this.fist.active) {
      this.launchFist();
      playPunch();
    }

    // ---- Interact (switches, etc.) ----
    if (input.interact) {
      this.tryInteract();
    }
  }

  // ------------------------------------------------------------------
  //  Player Animation
  // ------------------------------------------------------------------

  private currentAnimKey = '';
  private animLockUntil = 0;

  private playAnim(key: string, lockMs = 0): void {
    if (this.currentAnimKey === key) return;
    if (!this.anims.exists(key)) return;
    // Don't interrupt locked animations
    const now = this.time?.now ?? 0;
    if (now < this.animLockUntil && lockMs === 0) return;
    this.currentAnimKey = key;
    this.player.play(key, true);
    if (lockMs > 0) {
      this.animLockUntil = now + lockMs;
    }
  }

  private updatePlayerAnimation(input: InputState): void {
    const ps = this.pState;

    // Flip based on facing
    this.player.setFlipX(!ps.facingRight);

    // Priority-based animation selection
    if (this.fist.active) {
      this.playAnim('rayman_punch', 300); // lock punch for 300ms
      return;
    }

    if (ps.isGliding) {
      this.playAnim('rayman_fly');
      return;
    }

    if (!ps.onGround) {
      // Use a velocity threshold to avoid flicker between jump/fall
      if (ps.vy < -20) {
        this.playAnim('rayman_jump');
      } else if (ps.vy > 20) {
        this.playAnim('rayman_fall');
      }
      // In the dead zone (-20 to 20), keep current animation
      return;
    }

    if (input.left || input.right) {
      this.playAnim('rayman_run');
      return;
    }

    this.playAnim('rayman_stance');
  }

  // ------------------------------------------------------------------
  //  Fist attack
  // ------------------------------------------------------------------

  private launchFist(): void {
    const dir = this.pState.facingRight ? 1 : -1;
    const startX = this.player.x + dir * 10;
    const startY = this.player.y - 16;

    const sprite = this.add.image(startX, startY, 'fist');
    sprite.setDepth(DEPTH.fist);
    sprite.setFlipX(!this.pState.facingRight);

    this.fist = {
      active: true,
      returning: false,
      sprite,
      startX,
      startY,
      dir,
      distance: 0,
    };
  }

  private updateFist(dt: number): void {
    const f = this.fist;
    if (!f.active || !f.sprite) return;

    if (!f.returning) {
      // Fly outward
      f.sprite.x += f.dir * FIST_SPEED * dt;
      f.distance += FIST_SPEED * dt;

      // Check if hit max range
      if (f.distance >= FIST_RANGE) {
        f.returning = true;
      }

      // Check enemy hits
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0) continue;
        const dist = Phaser.Math.Distance.Between(f.sprite.x, f.sprite.y, enemy.sprite.x, enemy.sprite.y);
        if (dist < 14) {
          enemy.hp -= FIST_DAMAGE;
          f.returning = true;
          if (enemy.hp <= 0) {
            this.destroyEnemy(enemy);
            playEnemyDeath();
          } else {
            playHit();
          }
          break;
        }
      }
    } else {
      // Return to player
      const tx = this.player.x;
      const ty = this.player.y - 16;
      const angle = Phaser.Math.Angle.Between(f.sprite.x, f.sprite.y, tx, ty);
      f.sprite.x += Math.cos(angle) * FIST_RETURN_SPEED * dt;
      f.sprite.y += Math.sin(angle) * FIST_RETURN_SPEED * dt;

      const dist = Phaser.Math.Distance.Between(f.sprite.x, f.sprite.y, tx, ty);
      if (dist < 10) {
        f.sprite.destroy();
        f.sprite = null;
        f.active = false;
      }
    }

    // Keep fist Y tracking the launch height (for outward phase)
    if (!f.returning && f.sprite) {
      f.sprite.y = this.player.y - 16;
    }
  }

  // ------------------------------------------------------------------
  //  Enemy spawning & updates
  // ------------------------------------------------------------------

  private spawnEnemies(): void {
    for (const def of this.levelData.enemies) {
      // Use real sprite atlases for enemies
      let sprite: Phaser.GameObjects.Sprite;
      if (def.type === 'crawler' || def.type === 'shooter') {
        // Use dancing rabbid for ground enemies
        sprite = this.add.sprite(def.x, def.y, 'rabbid_dancer', 'walk_00');
        sprite.play('dancer_walk');
      } else {
        // Use flying rabbid for floaters
        sprite = this.add.sprite(def.x, def.y, 'rabbid_flyer', 'fly_00');
        sprite.play('flyer_fly');
      }
      sprite.setOrigin(0.5, 1);
      sprite.setDepth(DEPTH.enemies);
      sprite.setScale(1.0); // GBA sprites at native size for 32px tile world

      this.physics.add.existing(sprite);
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      if (def.type === 'crawler') {
        body.setSize(28, 42);
        body.setOffset((sprite.width - 28) / 2, sprite.height - 42);
      } else if (def.type === 'floater') {
        body.setSize(28, 38);
        body.setOffset((sprite.width - 28) / 2, sprite.height - 38);
      } else {
        body.setSize(28, 42);
        body.setOffset((sprite.width - 28) / 2, sprite.height - 42);
      }

      const speed = def.type === 'floater' ? FLOATER_SPEED : CRAWLER_SPEED;

      this.enemies.push({
        sprite,
        type: def.type,
        patrol: def.patrol ?? [],
        patrolIndex: 0,
        facingRight: def.facing !== 'left',
        hp: 2,
        speed,
        baseY: def.y,
        floatTimer: Math.random() * Math.PI * 2,
        shootTimer: 0,
      });
    }
  }

  private updateEnemies(dt: number, time: number): void {
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;

      if (e.type === 'crawler') {
        this.updateCrawler(e, dt);
      } else if (e.type === 'floater') {
        this.updateFloater(e, dt);
      } else if (e.type === 'shooter') {
        this.updateShooter(e, dt, time);
      }
    }
  }

  private updateCrawler(e: EnemyEntity, dt: number): void {
    if (e.patrol.length < 2) return;

    const target = e.patrol[e.patrolIndex];
    const dir = target.x > e.sprite.x ? 1 : -1;
    e.sprite.x += dir * e.speed * dt;
    e.facingRight = dir > 0;
    e.sprite.setFlipX(!e.facingRight);

    // Gravity: crawlers walk on ground
    // (For simplicity they just stick to their patrol Y)
    e.sprite.y = target.y;

    if (Math.abs(e.sprite.x - target.x) < 4) {
      e.patrolIndex = (e.patrolIndex + 1) % e.patrol.length;
    }
  }

  private updateFloater(e: EnemyEntity, dt: number): void {
    // Bob up and down
    e.floatTimer += dt * 3;
    const bobY = Math.sin(e.floatTimer) * 8;

    if (e.patrol.length >= 2) {
      const target = e.patrol[e.patrolIndex];
      const dir = target.x > e.sprite.x ? 1 : -1;
      e.sprite.x += dir * e.speed * dt;
      e.facingRight = dir > 0;
      e.sprite.setFlipX(!e.facingRight);

      e.sprite.y = target.y + bobY;

      if (Math.abs(e.sprite.x - target.x) < 4) {
        e.patrolIndex = (e.patrolIndex + 1) % e.patrol.length;
      }
    } else {
      e.sprite.y = e.baseY + bobY;
    }
  }

  private updateShooter(e: EnemyEntity, dt: number, _time: number): void {
    // Shooters stay in place and fire at the player when in range
    const dist = Phaser.Math.Distance.Between(e.sprite.x, e.sprite.y, this.player.x, this.player.y);
    e.facingRight = this.player.x > e.sprite.x;
    e.sprite.setFlipX(!e.facingRight);

    e.shootTimer -= dt * 1000;
    if (dist < 200 && e.shootTimer <= 0) {
      e.shootTimer = 2000;
      this.fireProjectile(e);
    }
  }

  private fireProjectile(e: EnemyEntity): void {
    const dir = e.facingRight ? 1 : -1;
    const proj = this.add.image(e.sprite.x + dir * 10, e.sprite.y - 10, 'projectile');
    proj.setDepth(DEPTH.enemies);
    proj.setFlipX(!e.facingRight);

    // Simple projectile movement via tween
    this.tweens.add({
      targets: proj,
      x: proj.x + dir * 250,
      duration: 1200,
      onComplete: () => proj.destroy(),
    });

    // Check collision with player periodically
    const timer = this.time.addEvent({
      delay: 50,
      repeat: 24,
      callback: () => {
        if (!proj.active) { timer.destroy(); return; }
        const d = Phaser.Math.Distance.Between(proj.x, proj.y, this.player.x, this.player.y - 16);
        if (d < 12) {
          this.playerHit(this.time.now);
          proj.destroy();
          timer.destroy();
        }
      },
    });
  }

  private destroyEnemy(e: EnemyEntity): void {
    // Play death animation if available, then fade
    const sprite = e.sprite;
    if (sprite instanceof Phaser.GameObjects.Sprite) {
      const deathAnim = e.type === 'floater' ? 'flyer_crash' : 'dancer_die';
      if (this.anims.exists(deathAnim)) {
        sprite.play(deathAnim);
        sprite.once('animationcomplete', () => {
          this.tweens.add({
            targets: sprite,
            alpha: 0,
            duration: 200,
            onComplete: () => sprite.destroy(),
          });
        });
        return;
      }
    }
    // Fallback: flash and fade
    this.tweens.add({
      targets: sprite,
      alpha: 0,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 300,
      onComplete: () => sprite.destroy(),
    });
  }

  // ------------------------------------------------------------------
  //  Puzzle spawning & updates
  // ------------------------------------------------------------------

  private spawnPuzzles(): void {
    for (const def of this.levelData.puzzles) {
      let textureKey: string;
      switch (def.type) {
        case 'switch': textureKey = 'puzzle_switch'; break;
        case 'door': textureKey = 'puzzle_door'; break;
        case 'pushblock': textureKey = 'puzzle_pushblock'; break;
        case 'pressure_plate': textureKey = 'puzzle_pressure_plate'; break;
      }

      const sprite = this.add.image(def.x, def.y, textureKey);
      sprite.setOrigin(0, 0);
      sprite.setDepth(DEPTH.puzzleElements);
      sprite.setDisplaySize(def.width, def.height);

      if (def.type === 'pushblock') {
        this.physics.add.existing(sprite);
        const body = sprite.body as Phaser.Physics.Arcade.Body;
        body.setAllowGravity(false);
        body.setImmovable(false);
      }

      this.puzzles.push({
        def,
        sprite,
        activated: false,
        vx: 0,
        vy: 0,
      });
    }
  }

  private updatePuzzles(dt: number): void {
    for (const p of this.puzzles) {
      if (p.def.type === 'pushblock') {
        this.updatePushBlock(p, dt);
      } else if (p.def.type === 'pressure_plate') {
        this.updatePressurePlate(p);
      }
    }
  }

  private updatePushBlock(p: PuzzleEntity, dt: number): void {
    // Check if player is pushing the block
    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    const blockSprite = p.sprite;
    const bx = blockSprite.x;
    const by = blockSprite.y;

    const playerRight = this.player.x + playerBody.halfWidth;
    const playerLeft = this.player.x - playerBody.halfWidth;
    const playerBottom = this.player.y;
    const playerTop = this.player.y - 28;

    const blockRight = bx + p.def.width;
    const blockTop = by;
    const blockBottom = by + p.def.height;

    // Simple AABB overlap check
    const overlapY = playerBottom > blockTop + 2 && playerTop < blockBottom - 2;
    const pushRight = overlapY && Math.abs(playerRight - bx) < 4 && this.pState.vx > 0;
    const pushLeft = overlapY && Math.abs(playerLeft - blockRight) < 4 && this.pState.vx < 0;

    if (pushRight) {
      p.vx = 40;
    } else if (pushLeft) {
      p.vx = -40;
    } else {
      p.vx = 0;
    }

    // Apply simple gravity to block
    p.vy += GRAVITY * dt;
    if (p.vy > TERMINAL_VELOCITY) p.vy = TERMINAL_VELOCITY;

    // Move block
    blockSprite.x += p.vx * dt;
    blockSprite.y += p.vy * dt;

    // Simple collision with ground tiles
    const tileBelow = this.loadedLevel.collisionLayer.getTileAtWorldXY(
      blockSprite.x + p.def.width / 2,
      blockSprite.y + p.def.height + 1,
    );
    if (tileBelow && tileBelow.index >= 0) {
      blockSprite.y = tileBelow.pixelY - p.def.height;
      p.vy = 0;
    }
  }

  private updatePressurePlate(p: PuzzleEntity): void {
    // Check if player or push block is on top
    const px = p.sprite.x;
    const py = p.sprite.y;
    const pw = p.def.width;

    const playerOnPlate =
      this.player.x > px && this.player.x < px + pw &&
      Math.abs(this.player.y - py) < 8 &&
      this.pState.onGround;

    // Check if a pushblock is on the plate
    let blockOnPlate = false;
    for (const other of this.puzzles) {
      if (other.def.type === 'pushblock') {
        const bx = other.sprite.x;
        const by = other.sprite.y + other.def.height;
        if (bx + other.def.width > px && bx < px + pw && Math.abs(by - py) < 8) {
          blockOnPlate = true;
        }
      }
    }

    const shouldActivate = playerOnPlate || blockOnPlate;
    if (shouldActivate && !p.activated) {
      p.activated = true;
      p.sprite.setTint(0x88FF88);
      this.activateLinked(p.def);
    } else if (!shouldActivate && p.activated) {
      // Pressure plates can deactivate
      p.activated = false;
      p.sprite.clearTint();
    }
  }

  private tryInteract(): void {
    for (const p of this.puzzles) {
      if (p.def.type !== 'switch') continue;
      if (p.activated) continue;

      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y - 16,
        p.sprite.x + p.def.width / 2, p.sprite.y + p.def.height / 2,
      );

      if (dist < 24) {
        p.activated = true;
        p.sprite.setTexture('puzzle_switch_on');
        p.sprite.setDisplaySize(p.def.width, p.def.height);
        this.activateLinked(p.def);
        playSwitch();
      }
    }
  }

  private activateLinked(def: PuzzleDef): void {
    if (!def.linkedTo) return;
    for (const linkedId of def.linkedTo) {
      const target = this.puzzles.find((pp) => pp.def.id === linkedId);
      if (target && target.def.type === 'door') {
        // Open the door (remove wall tiles + hide sprite)
        target.activated = true;

        // Animate door opening
        playDoor();
        this.tweens.add({
          targets: target.sprite,
          alpha: 0,
          y: target.sprite.y - target.def.height,
          duration: 600,
          ease: 'Power2',
        });

        // Remove collision tiles at door position
        const startCol = Math.floor(target.def.x / TILE_SIZE);
        const startRow = Math.floor(target.def.y / TILE_SIZE);
        const cols = Math.ceil(target.def.width / TILE_SIZE);
        const rows = Math.ceil(target.def.height / TILE_SIZE);

        for (let r = startRow; r < startRow + rows; r++) {
          for (let c = startCol; c < startCol + cols; c++) {
            const tile = this.loadedLevel.collisionLayer.getTileAt(c, r);
            if (tile) {
              this.loadedLevel.collisionLayer.removeTileAt(c, r);
            }
          }
        }
      }
    }
  }

  // ------------------------------------------------------------------
  //  Collectibles
  // ------------------------------------------------------------------

  private spawnCollectibles(): void {
    for (const def of this.levelData.collectibles) {
      const sprite = this.add.image(def.x, def.y, def.type);
      sprite.setOrigin(0.5, 1);
      sprite.setDepth(DEPTH.puzzleElements);

      this.collectibles.push({
        sprite,
        def,
        collected: false,
        baseY: def.y,
        floatTimer: Math.random() * Math.PI * 2,
      });
    }
  }

  private updateCollectibles(dt: number): void {
    for (const c of this.collectibles) {
      if (c.collected) continue;

      // Bob animation
      c.floatTimer += dt * 3;
      c.sprite.y = c.baseY + Math.sin(c.floatTimer) * 3;
    }
  }

  // ------------------------------------------------------------------
  //  Exits
  // ------------------------------------------------------------------

  private spawnExits(): void {
    for (const def of this.levelData.exits) {
      const sprite = this.add.image(def.x + def.width / 2, def.y + def.height / 2, 'exit');
      sprite.setDepth(DEPTH.puzzleElements);

      // Animate exit glow
      this.tweens.add({
        targets: sprite,
        alpha: 0.6,
        duration: 800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      const zone = this.add.zone(def.x, def.y, def.width, def.height);
      zone.setOrigin(0, 0);
      this.physics.add.existing(zone, true);

      this.exits.push({ zone, def, sprite });
    }
  }

  // ------------------------------------------------------------------
  //  Collision checks
  // ------------------------------------------------------------------

  private checkCollisions(time: number): void {
    // Player vs enemies
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y - 16,
        e.sprite.x, e.sprite.y - 14,
      );
      if (dist < 20) {
        // Check if player is stomping (falling on top)
        if (this.pState.vy > 0 && this.player.y - 24 < e.sprite.y - 18) {
          // Stomp!
          e.hp = 0;
          this.destroyEnemy(e);
          this.pState.vy = -JUMP_VELOCITY * 0.6; // Bounce
          playStomp();
        } else {
          this.playerHit(time);
        }
      }
    }

    // Player vs collectibles
    for (const c of this.collectibles) {
      if (c.collected) continue;
      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y - 14,
        c.sprite.x, c.sprite.y - 5,
      );
      if (dist < 14) {
        c.collected = true;
        if (c.def.type === 'ting') {
          this.tingCount++;
        } else if (c.def.type === 'life') {
          this.lives++;
        } else if (c.def.type === 'power') {
          // Could power up the fist, etc.
        }
        playCollect();

        // Collection animation
        this.tweens.add({
          targets: c.sprite,
          y: c.sprite.y - 20,
          alpha: 0,
          scaleX: 1.5,
          scaleY: 1.5,
          duration: 300,
          onComplete: () => c.sprite.destroy(),
        });

        this.emitHUDUpdate();
      }
    }

    // Player vs exits
    for (const exit of this.exits) {
      const px = this.player.x;
      const py = this.player.y;
      if (
        px > exit.def.x &&
        px < exit.def.x + exit.def.width &&
        py > exit.def.y &&
        py < exit.def.y + exit.def.height
      ) {
        this.levelComplete(exit.def.targetLevel);
        return;
      }
    }
  }

  // ------------------------------------------------------------------
  //  Damage / Death
  // ------------------------------------------------------------------

  private playerHit(time: number): void {
    if (time < this.pState.invincibleUntil) return;

    this.pState.hp--;
    this.pState.invincibleUntil = time + INVINCIBILITY_TIME;
    playHit();
    this.emitHUDUpdate();

    // Flash effect
    this.tweens.add({
      targets: this.player,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: 5,
      onComplete: () => {
        if (this.player.active) this.player.setAlpha(1);
      },
    });

    // Knockback
    this.pState.vy = -200;
    this.pState.vx = this.pState.facingRight ? -100 : 100;

    if (this.pState.hp <= 0) {
      this.playerDie();
    }
  }

  private playerDie(): void {
    if (this.pState.isDead) return;
    this.pState.isDead = true;
    playDeath();

    // Play death animation
    if (this.anims.exists('rayman_death')) {
      this.player.play('rayman_death');
    }

    this.tweens.add({
      targets: this.player,
      y: this.player.y - 40,
      alpha: 0,
      duration: 800,
      ease: 'Power2',
      onComplete: () => {
        this.lives--;
        if (this.lives <= 0) {
          this.scene.stop('HUDScene');
          this.scene.start('GameOverScene');
        } else {
          // Respawn
          this.respawn();
        }
      },
    });
  }

  private respawn(): void {
    const sp = this.levelData.playerSpawn;
    this.player.setPosition(sp.x, sp.y);
    this.player.setAlpha(1);
    this.pState.vx = 0;
    this.pState.vy = 0;
    this.pState.hp = PLAYER_MAX_HP;
    this.pState.isDead = false;
    this.pState.invincibleUntil = this.time.now + INVINCIBILITY_TIME;
    this.emitHUDUpdate();
  }

  // ------------------------------------------------------------------
  //  Level completion
  // ------------------------------------------------------------------

  private levelComplete(nextLevelId: string): void {
    markLevelComplete(this.levelData.id);
    playLevelComplete();

    // Play win animation
    if (this.anims.exists('rayman_win')) {
      this.player.play('rayman_win');
    }

    // Victory flash
    this.cameras.main.flash(500, 255, 255, 255);
    this.time.delayedCall(800, () => {
      this.scene.stop('HUDScene');

      // If next level exists, load it; otherwise go to map.
      const nextLevel = LEVELS[nextLevelId];
      if (nextLevel) {
        this.scene.restart({ levelData: nextLevel });
      } else {
        this.scene.start('WorldMapScene');
      }
    });
  }

  // ------------------------------------------------------------------
  //  HUD communication
  // ------------------------------------------------------------------

  private emitHUDUpdate(): void {
    this.events.emit('hud:update', {
      hp: this.pState.hp,
      maxHp: PLAYER_MAX_HP,
      tings: this.tingCount,
      lives: this.lives,
      levelName: this.levelData.name,
    });

    // Also send to HUD scene directly
    const hudScene = this.scene.get('HUDScene');
    if (hudScene) {
      hudScene.events.emit('hud:update', {
        hp: this.pState.hp,
        maxHp: PLAYER_MAX_HP,
        tings: this.tingCount,
        lives: this.lives,
        levelName: this.levelData.name,
      });
    }
  }
}
