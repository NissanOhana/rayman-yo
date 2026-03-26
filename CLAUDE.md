# Rayman Yo!

A 2D adventure-platformer inspired by Rayman 1 (1995), built for the browser.

## Quick Start

```bash
npm install
npm run dev     # Development server
npm run build   # Production build
```

## Tech Stack

- **Phaser 3** - Game engine (arcade physics + procedural rendering)
- **React 19** - App shell
- **Vite 6** - Bundler
- **TypeScript** - Type safety

## Architecture

All graphics are **procedurally generated** (no external assets needed). Textures are created in BootScene using Canvas API.

### Key Directories

- `src/game/scenes/` - Phaser scenes (Boot, Menu, WorldMap, Game, HUD, Pause, GameOver)
- `src/game/entities/` - Player, Fist, Enemy, Projectile
- `src/game/enemies/` - Crawler, Floater, Shooter
- `src/game/puzzles/` - EventBus, Switch, Door, PressurePlate, MovableBlock
- `src/game/levels/` - LevelData types, LevelLoader, level definitions
- `src/game/physics/` - Custom AABB physics for player
- `src/game/audio/` - Procedural sound effects (Web Audio API)

### Controls

| Action | Key |
|--------|-----|
| Move | Arrow Keys |
| Jump | Space |
| Helicopter (hold) | Space (airborne) |
| Punch | Z |
| Interact | E |
| Sprint | Shift |
| Pause | Escape |

### Adding New Levels

Add a new function in `src/game/levels/levels.ts` following the `buildLevel1()` pattern. Register it in the `LEVELS` map and add a node to `WORLD_1`.

Level data format:
- `layers.platforms` - 2D number array (tile IDs)
- `enemies` - Array of enemy spawns with patrol paths
- `puzzles` - Switches, doors, pressure plates, pushblocks with linked IDs
- `collectibles` - Tings, lives, powers
- `exits` - Level completion zones

### Physics

The player uses **custom physics** (not Phaser arcade) for tight platformer controls:
- Variable jump height (hold for higher)
- Coyote time (100ms grace period)
- Jump buffering (100ms pre-land)
- Helicopter glide (reduced gravity)
- Asymmetric gravity (faster fall)

Constants are in `src/game/constants.ts`.
