# Hexa Out

## Overview

Hexa Out is a meditative hex rotation puzzle mobile game built with React Native and Expo. Players tap hexagonal tiles to rotate them - the tapped tile rotates 60° clockwise while all neighboring tiles rotate 60° counter-clockwise (chain reaction). Win by aligning all tiles to their target rotations. The game features a "Cyberpunk/Sci-Fi" aesthetic with dark cosmic backgrounds, neon glow effects, and glassmorphism UI elements. Success requires spatial thinking and planning.

The application uses a stack-based navigation architecture with screens for Home, Level Select, Game, Victory, and Settings. It includes a complete game engine with hex grid mathematics, procedural level generation, rotation validation, and dynamic board scaling.

## User Preferences

Preferred communication style: Simple, everyday language.

### Design Theme
The app uses a "Cyberpunk/Sci-Fi Cosmic" theme with:
- **Background**: Deep Navy to Purple gradient (#0F172A to #1E1B4B) with starfield effect
- **Primary Color**: Electric Cyan (#22D3EE) with neon glow
- **Accent Color**: Vibrant Orange (#FB923C) for highlights and stars
- **Text**: White (#FFFFFF) on dark backgrounds
- **Cards/Surface**: Glassmorphism with semi-transparent backgrounds and blur effects
- **Board Cells**: Semi-transparent cyan with subtle glow
- **Tile Colors**: Cyan, Purple, Orange, Pink, Green (neon palette)
- **Typography**: Nunito font family for clean, highly readable text
- **Shape Language**: Hexagonal shapes throughout (120-degree angles, no rounded corners)
- **Effects**: Neon glow on interactive elements, backdrop blur for glass cards

### Key UI Components
- **StarfieldBackground**: Animated twinkling stars on dark cosmic gradient
- **GlassCard**: Semi-transparent cards with cyan border glow
- **CircularProgress**: Dual-color gradient ring (orange-to-cyan) for level progress
- **HexButton**: Hexagonal buttons with gradient fill and neon glow shadow
- **Logo**: Custom hex-shaped logo with drop-shadow glow effect

## System Architecture

### Frontend Architecture
- **Framework**: React Native with Expo SDK 54
- **Navigation**: React Navigation Native Stack (no tabs - focused puzzle game with linear progression)
- **State Management**: React hooks with TanStack Query for server state
- **Animations**: React Native Reanimated for smooth tile animations and transitions
- **UI Components**: Custom themed components (ThemedText, ThemedView, Button, Card) with light/dark mode support
- **Gesture Handling**: React Native Gesture Handler for touch interactions

### Game Engine
- **Hex Grid Math**: Axial coordinate system for hexagonal grid calculations (`client/game/hexMath.ts`)
- **Game Rules**: Exit validation, path checking, win condition checking (`client/game/rules.ts`)
- **Slide Mechanics**: 
  - Tap tile → slides off the board in its arrow direction
  - Portal tiles: all tiles with same portalId exit together
  - Win condition: all non-locked tiles removed from the board
- **Level System**: 300 procedurally generated levels (`client/game/levels.ts`)
  - Challenging (1-15): 35+ tiles, locks + ice from start, timed tiles from level 5
  - Difficult (16-40): Higher lock/ice chance, 2 timed tiles
  - Hard (41-80): Portals introduced, 3 timed tiles
  - Expert (81-150): More portals, maximum complexity, 4 timed tiles
  - Master (151-300): Extreme challenge with all mechanics, 5 timed tiles
- **Level Generator**: Procedural random-walk generation
  - Uses seeded random walk starting from (0,0) to place tiles
  - Tile count scales with level: 30 + floor(level/2) tiles (max 55)
  - Dynamic zoom/scaling adjusts board to fit any size
- **Star Rating**: Based on player performance vs optimal solution
  - 3 stars: moves <= optimal + 1
  - 2 stars: moves <= optimal + 3
  - 1 star: otherwise
- **Coin Currency System**: Persistent coin balance stored via AsyncStorage
  - Base reward: 2 coins per level completion
  - No lives lost bonus: +1 coin
  - Optimal moves bonus: +1 coin (if moves <= shortestMoves)
  - Total possible: 2-4 coins per level
- **Locked Tile System**: Impassable obstacle tiles that block paths
  - Locked tiles have `isLocked: true` property
  - Tapping locked tiles has NO effect
  - Locked tiles excluded from win condition (win when all non-locked tiles removed)
  - Rendered with dark grey gradient (#4B5563 to #374151) and lock icon
  - Difficulty scaling: 10% (levels 1-15), 14% (16-40), 18% (41-80), 20% (81-150), 22% (151+)
- **Portal Tile System**: Paired tiles that exit together (non-local difficulty)
  - Portal tiles share the same `portalId` property
  - When tapping a portal tile, ALL tiles with same portalId exit together
  - All portal tiles must have clear exit paths for the move to work
  - Portal pairs validated at generation time — if a pair breaks solvability it's removed
  - Rendered with purple gradient (#C084FC to #7C3AED) with portal icon
  - Difficulty scaling: Introduced at level 41+, scaling up to 4 pairs at level 151+
- **Ice Tile System**: Special tiles requiring two taps to remove
  - Ice tiles have `hits: 2` property (normal tiles have `hits: 1`)
  - First tap triggers crack animation (400ms with scale pulse and opacity fade)
  - Second tap allows the tile to exit normally
  - Rendered with cyan gradient (#67E8F9) and shimmer/crack visual effects
  - Difficulty scaling: 20% (levels 1-15), 25% (16-40), 30-40% (41-300)
- **Timed Tile System**: Tiles with countdown timers that must be removed before expiration
  - Timed tiles have `isTimed: true` and `timerSeconds` properties
  - Timer counts down every second during gameplay
  - When timer reaches 0, tile becomes locked (can no longer be removed)
  - Rendered with red gradient (#FB7185 to #BE123C) with countdown badge
  - Badge turns bright red when 5 seconds or less remain
  - Timer duration: 60-70s (early levels), 50-60s (mid), 40-50s (late)
  - Difficulty scaling: 0 (levels 1-4), 1 (5-15), 2 (16-40), 3 (41-80), 4 (81-150), 5 (151+)
- **Lives System**: 3 lives per level (tightened from 5)
  - START_LIVES = 3, MAX_LIVES = 5
  - Wrong moves (clicking blocked tiles) lose 1 life and trigger bump animation
  - Bump animation: 14px forward nudge (140ms) then snap back (180ms)
  - Lives reset to 3 on level start/restart
  - Game Over overlay appears when lives reach 0
- **Shop System**: Coin-based purchasing for consumable boosters
  - Booster types: +1 Life (20 coins), Drill (60), Hammer (80), Bomb (120)
  - Inventory stored in AsyncStorage at key "hexa_away_inventory"
  - Shop modal accessible via shopping-bag icon in bottom toolbar
  - Purchase validation ensures sufficient coins before allowing purchase
  - Shop constants defined in `client/constants/shop.ts`
  - Inventory storage in `client/storage/inventory.ts`
  - useInventory hook manages state and persistence
- **Booster Activation System**: Purchased boosters appear as toolbar buttons during gameplay
  - +1 Life: Instantly adds 1 life (max 5), consumed immediately on tap
  - Drill: Enter target mode → tap a dark/locked tile → removes it + 1 adjacent locked (dark) tile (2 dark tiles total)
  - Hammer: Enter target mode → tap a tile → removes it + 2 adjacent non-locked neighbors
  - Bomb: Enter target mode → tap a tile → removes half of all non-locked tiles (BFS from selected tile)
  - Active booster shows "Tap a tile to use [booster]" banner with Cancel option
  - Booster buttons show count badges and highlight when active
  - `forceRemoveTiles()`, `getNeighborTileIds()`, and `getHalfTilesBFS()` in rules.ts handle removal logic
- **Board Rotation**: Every 5 moves the entire board visually rotates 60° clockwise
  - Purely visual — tile data, arrows, and game logic are unchanged
  - Animated with 500ms cubic ease-in-out transition
  - Creates disorientation challenge as familiar directions shift
  - Touch targets rotate with the board, so taps work correctly

### Game Rendering
- **Board Cells**: Semi-transparent cyan hexagons with subtle glow, rendered as SVG Path elements
- **Tiles**: Multi-colored neon hexagons (5 colors: Cyan, Purple, Orange, Pink, Green) with white directional arrows
- **Hitboxes**: Invisible Pressable overlays for touch interaction
- **Animations**: Exit animations handled by separate `TileView` component using Reanimated
- **Lives Display**: 5 heart icons with orange fill when active
- **TopHUD**: Displays lives ("MAX" at 5/5) and persistent coin balance
- **WinModal**: Animated celebration modal with coin reward and NEXT button

### Backend Architecture
- **Runtime**: Node.js with Express 5
- **TypeScript Execution**: tsx for development
- **API Pattern**: RESTful routes prefixed with `/api`
- **Build Tool**: esbuild for production server bundling

### Data Storage
- **Client-side Persistence**: AsyncStorage for player progress, settings, and level completion
- **Database Schema**: PostgreSQL with Drizzle ORM (schema defined but primarily using local storage for game data)
- **Schema Location**: `shared/schema.ts` contains user table definition

### Project Structure
```
client/           # React Native app code
  ├── components/ # Reusable UI components
  ├── screens/    # Screen components (Home, Game, LevelSelect, Victory, Settings)
  ├── game/       # Game engine (types, rules, hexMath, solver, levels)
  ├── hooks/      # Custom React hooks
  ├── navigation/ # Stack navigator configuration
  └── storage/    # AsyncStorage persistence layer
server/           # Express backend
shared/           # Shared types and schema (Drizzle)
```

### Path Aliases
- `@/` maps to `./client/`
- `@shared/` maps to `./shared/`

## External Dependencies

### Core Framework
- **Expo**: SDK 54 with React Native 0.81.5
- **React**: Version 19.1.0

### Database & ORM
- **PostgreSQL**: Primary database (pg driver)
- **Drizzle ORM**: Database toolkit with Zod schema validation
- **Drizzle Kit**: Migration and schema push tooling

### UI & Graphics
- **react-native-svg**: Hexagon rendering and game board graphics
- **expo-haptics**: Tactile feedback for game interactions
- **expo-audio**: Sound effects for tile movements
- **expo-blur**: Glass effect support
- **@expo/vector-icons**: Feather icons throughout the app

### Navigation
- **@react-navigation/native**: Core navigation
- **@react-navigation/native-stack**: Stack-based screen transitions

### Fonts
- **@expo-google-fonts/poppins**: Primary app typography
- **@expo-google-fonts/nunito**: Secondary font option

### Local Storage
- **@react-native-async-storage/async-storage**: Player progress persistence

### Development
- **tsx**: TypeScript execution for server
- **esbuild**: Production bundling
- **ESLint + Prettier**: Code formatting and linting