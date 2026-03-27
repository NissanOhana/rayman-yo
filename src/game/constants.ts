// ===== DISPLAY =====
export const NATIVE_WIDTH = 960;
export const NATIVE_HEIGHT = 540;
export const TILE_SIZE = 32;

// ===== PHYSICS =====
export const GRAVITY = 1400;
export const TERMINAL_VELOCITY = 600;

// Movement
export const WALK_SPEED = 150;
export const RUN_SPEED = 280;
export const WALK_ACCEL = 800;
export const RUN_ACCEL = 1200;
export const DECELERATION = 1500;
export const AIR_CONTROL = 0.65;

// Jump
export const JUMP_VELOCITY = 420;
export const JUMP_CUT_MULTIPLIER = 0.4;
export const FALL_GRAVITY_MULTIPLIER = 1.6;
export const COYOTE_TIME = 100; // ms
export const JUMP_BUFFER_TIME = 100; // ms

// Helicopter
export const GLIDE_GRAVITY_MULTIPLIER = 0.25;
export const GLIDE_TERMINAL_VELOCITY = 60;

// Fist
export const FIST_SPEED = 500;
export const FIST_RANGE = 200;
export const FIST_RETURN_SPEED = 600;
export const FIST_DAMAGE = 1;

// ===== PLAYER =====
export const PLAYER_WIDTH = 20;
export const PLAYER_HEIGHT = 32;
export const PLAYER_MAX_HP = 3;
export const INVINCIBILITY_TIME = 1500; // ms after hit

// ===== ENEMIES =====
export const CRAWLER_SPEED = 60;
export const FLOATER_SPEED = 80;
export const SHOOTER_RANGE = 200;
export const SHOOTER_COOLDOWN = 2000; // ms

// ===== COLLECTIBLES =====
export const TING_VALUE = 1;
export const TINGS_FOR_LIFE = 100;

// ===== COLORS =====
export const COLORS = {
  sky: 0x87CEEB,
  forestGreen: 0x228B22,
  darkGreen: 0x006400,
  brown: 0x8B4513,
  gold: 0xFFD700,
  playerBody: 0x6B3FA0,
  playerSkin: 0xFFD8A8,
  playerHair: 0xFFD700,
  fist: 0xFFD8A8,
  danger: 0xFF3333,
  ting: 0x4A90D9,
  uiBg: 0x1a1a2e,
  uiText: 0xffffff,
};

// ===== DEPTH LAYERS =====
export const DEPTH = {
  bgFar: -100,
  bgMid: -50,
  bgNear: -10,
  platforms: 0,
  puzzleElements: 5,
  enemies: 10,
  player: 20,
  fist: 25,
  particles: 30,
  foreground: 40,
  hud: 100,
};
