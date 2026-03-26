# Rayman Yo! - Game Design Document

## Vision
A 2D adventure-platformer inspired by Rayman 1 (1995), built for the browser. Each level combines classic platforming with puzzle/escape-room mechanics. The player controls a limbless character who must defeat enemies AND solve environmental puzzles to progress.

## Tech Stack

| Component | Choice | Rationale |
|-----------|--------|-----------|
| **Game Engine** | Phaser 3.90 | Best all-in-one: dual physics, native Tiled, sprites, pixel art mode |
| **Physics** | Phaser Arcade (player) + Matter.js (puzzles) | Hybrid: tight controls + realistic puzzle physics |
| **UI Shell** | React 19 + Vite 6 | Menus, HUD, dialogs via React; game canvas via Phaser |
| **Language** | TypeScript | Type safety across game + UI |
| **Level Editor** | Tiled (exports JSON) | Free, Phaser-native import, visual tilemap editing |
| **Art Pipeline** | AI-generated (fal.ai) + hand-tuned | Prototype fast, polish later |

## Game Architecture

```
src/
  main.ts                 # Vite entry point
  game/
    config.ts             # Phaser game config
    constants.ts          # Physics constants, dimensions
    scenes/
      BootScene.ts        # Asset preloading
      MenuScene.ts        # Title screen
      WorldMapScene.ts    # Level select (world map)
      GameScene.ts        # Main gameplay
      PauseScene.ts       # Pause overlay
      GameOverScene.ts    # Death/retry
    entities/
      Player.ts           # Player character (composite sprite)
      Fist.ts             # Telescopic fist projectile
      Enemy.ts            # Base enemy class
      enemies/            # Specific enemy types
    physics/
      PlayerPhysics.ts    # Custom AABB physics for player
      PuzzlePhysics.ts    # Matter.js wrapper for puzzle objects
    puzzles/
      PuzzleElement.ts    # Base class (state machine)
      Switch.ts           # Hittable switch
      PressurePlate.ts    # Weight-activated plate
      Door.ts             # Openable gate/door
      MovableBlock.ts     # Pushable crate
      EventBus.ts         # Puzzle event system
    animation/
      AnimationManager.ts # State machine for character animations
      CompositeSprite.ts  # Multi-part limbless character rendering
    levels/
      LevelLoader.ts      # Parse Tiled JSON + puzzle config
      LevelData.ts        # Level metadata types
    camera/
      CameraController.ts # Smooth follow + parallax
    ui/
      HUD.ts              # Health, collectibles display
  assets/
    sprites/              # Character + enemy sprite sheets
    tilesets/              # Tilemap art
    backgrounds/          # Parallax layers
    audio/                # SFX + music
    levels/               # Tiled JSON exports
```

## Core Mechanics

### Player Abilities (Progressive Unlock)
| # | Ability | Unlock | Controls |
|---|---------|--------|----------|
| 0 | Walk/Jump | Start | Arrow keys + Space |
| 1 | Telescopic Fist | Level 1-1 | Z key |
| 2 | Ledge Grab | Level 1-2 | Auto on edge contact |
| 3 | Helicopter Hair | Level 2-1 | Hold Space while airborne |
| 4 | Sprint | Level 3-1 | Hold Shift |

### Physics Constants
| Constant | Value | Notes |
|----------|-------|-------|
| Gravity | 1400 px/s^2 | ~3 tile jump height |
| Walk Speed | 150 px/s | |
| Run Speed | 280 px/s | |
| Jump Velocity | 500 px/s | Variable height via hold |
| Coyote Time | 100ms | Grace period after ledge |
| Jump Buffer | 100ms | Pre-land input buffer |
| Glide Gravity | 25% normal | Helicopter hair |
| Fist Speed | 500 px/s | Projectile |
| Fist Range | 200 px | Returns like boomerang |

### Rendering
| Parameter | Value |
|-----------|-------|
| Native Resolution | 480x270 (16:9) |
| Tile Size | 16x16 px |
| Character Frame | 48x48 px |
| Scale | Nearest-neighbor to fill screen |
| Parallax Layers | 3-5 per level |
| Target FPS | 60 |

## World Structure (3 Worlds for MVP)

### World 1: Dream Garden (Tutorial)
- **Theme**: Lush forest, giant flowers, waterfalls
- **Colors**: Greens, warm browns, sky blue
- **New Mechanics**: Walk, jump, fist punch
- **Levels**: 3 + boss
- **Puzzle Focus**: Push blocks, basic switches

### World 2: Melody Caverns
- **Theme**: Musical instruments, crystal caves
- **Colors**: Deep blues, purples, gold highlights
- **New Mechanics**: Helicopter hair, timed switches
- **Levels**: 3 + boss
- **Puzzle Focus**: Timed sequences, light beams

### World 3: Clockwork Castle
- **Theme**: Gears, mechanisms, steampunk
- **Colors**: Bronze, copper, dark backgrounds
- **New Mechanics**: Sprint, complex puzzles
- **Levels**: 3 + boss
- **Puzzle Focus**: Multi-room puzzles, enemy-as-tool

## Puzzle System

### Architecture: Event Bus + State Machines
Every interactive element is a finite state machine that communicates via events:

```
Switch:  OFF <-> ON  (emits: activated/deactivated)
Door:    CLOSED <-> OPEN  (listens: switch events)
Plate:   RELEASED <-> PRESSED  (emits: based on weight)
Block:   IDLE -> PUSHED -> FALLING -> ON_PLATE
```

### Puzzle Types (Progressive Introduction)
1. **Fist-on-Switch** (World 1): Hit switch with fist to open path
2. **Block-on-Plate** (World 1): Push crate onto pressure plate
3. **Timed Relay** (World 2): Hit switches in sequence under time pressure
4. **Light Beams** (World 2): Redirect light with movable mirrors
5. **Enemy-as-Tool** (World 3): Lure enemies onto plates
6. **Multi-Room** (World 3): Combine all mechanics across connected rooms

### Level JSON Format
Levels use Tiled JSON for tilemap + custom puzzle layer:
```json
{
  "puzzles": [{
    "id": "puzzle_01",
    "elements": [
      { "type": "switch", "position": [x, y], "emits": "sw1_on" },
      { "type": "door", "position": [x, y], "listens": "sw1_on" }
    ]
  }]
}
```

## Enemy Design

### Types
| Enemy | Behavior | HP | World |
|-------|----------|-----|-------|
| Crawler | Patrol left-right | 1 | 1+ |
| Floater | Hover, chase player | 1 | 1+ |
| Shooter | Stationary, fires projectiles | 2 | 2+ |
| Charger | Spot player, charge attack | 2 | 2+ |
| Shielder | Invulnerable from front | 3 | 3+ |

### Boss Design (1 per world)
- **W1 Boss**: Giant insect, dodge pattern + deflect attacks
- **W2 Boss**: Musical instrument, hit notes back at it
- **W3 Boss**: Clockwork machine, puzzle-based weak point

## Art Direction

### Character (Limbless Design)
- Composite sprite: body, 2 fists, 2 feet, hair (all float independently)
- Each part animated separately for stretchy, elastic movement
- Fist detaches for punch attack, returns like boomerang
- Hair spins for helicopter glide

### Visual Style
- Pixel art at 16x16 tile resolution
- 32-48 color palette per world (retro 16-bit feel)
- Parallax scrolling backgrounds (3-5 layers)
- Canvas rendering with `imageSmoothingEnabled = false`

## Controls
| Action | Key |
|--------|-----|
| Move Left/Right | Arrow Keys / A,D |
| Jump | Space |
| Helicopter (hold) | Space (while airborne) |
| Punch | Z |
| Sprint | Shift |
| Interact | E |
| Pause | Escape |

## Level Building System
- Tiled editor for visual level design
- JSON export consumed by LevelLoader
- Tilemap layers: Background, Platforms, Foreground, Collision, Objects
- Object layer defines: spawn points, enemies, puzzle elements, collectibles
- New levels = new JSON file, no code changes needed

## MVP Scope
1. Working player with all abilities
2. 3 worlds x 3 levels each + 3 boss fights = 12 levels
3. 5 enemy types
4. 6 puzzle mechanics
5. Parallax backgrounds
6. Menu, world map, HUD
7. Save/load progress
8. Sound effects + background music
