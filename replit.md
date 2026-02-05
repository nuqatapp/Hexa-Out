# Hexa Out

## Overview

Hexa Out is a meditative hex puzzle mobile game built with React Native and Expo. Players slide hexagonal tiles off a board by tapping them to move in their arrow direction. The game features a "Cyberpunk/Sci-Fi" aesthetic with dark cosmic backgrounds, neon glow effects, and glassmorphism UI elements. Success requires spatial thinking and planning.

The application uses a stack-based navigation architecture with screens for Home, Level Select, Game, Victory, and Settings. It includes a complete game engine with hex grid mathematics, level progression system, move validation, and an automated puzzle solver for hints.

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
- **Typography**: Poppins font family for modern tech feel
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
- **Game Rules**: Move validation, tile exit detection, win condition checking (`client/game/rules.ts`)
- **Solver**: BFS-based puzzle solver for hint generation (`client/game/solver.ts`)
- **Level System**: 310 BFS-solver-verified levels organized by difficulty (`client/game/levels.ts`)
  - Tutorial (1-10): Hand-crafted introduction to mechanics (various board sizes)
  - Easy (11-110): R1 fully-filled boards with 7 tiles each (4-7 moves to solve)
  - Medium (111-210): R1-R2 fully-filled boards with 7-19 tiles (5-14 moves to solve)
  - Hard (211-310): R2 fully-filled boards with 19 tiles each (10-19 moves to solve)
- **Level Generator**: `tools/generateLevels.ts` creates solver-verified fully-filled puzzles using BFS
  - Generates fully-filled hexagonal boards (every cell has a tile)
  - Board sizes: R1=7 tiles, R2=19 tiles
  - Limits immediate exits to enforce interlocking (R1: max 2 exits, R2: max 3 exits)
  - Verifies solvability and calculates optimal solution length
  - Sorts levels within each tier by difficulty for smooth progression
  - Outputs to `generated/levels_300.json` which feeds the app
- **Star Rating**: Based on player performance vs optimal solution
  - 3 stars: moves <= optimal + 1
  - 2 stars: moves <= optimal + 3
  - 1 star: otherwise
- **Coin Currency System**: Persistent coin balance stored via AsyncStorage
  - Base reward: 2 coins per level completion
  - No lives lost bonus: +1 coin
  - Optimal moves bonus: +1 coin (if moves <= shortestMoves)
  - Total possible: 2-4 coins per level
- **Locked Tile System**: Impassable obstacle tiles that cannot be moved
  - Locked tiles have `isLocked: true` property
  - Tapping locked tiles has NO effect (no life loss, no animation)
  - Locked tiles block other tiles from passing through
  - Locked tiles excluded from win condition (win when all non-locked tiles removed)
  - Rendered with dark grey gradient (#4B5563 to #374151) and lock icon
  - Difficulty scaling: 0% (levels 1-20), 5% (21-70), 15% (71-150), 20% (151-200), 15% (201-300)
- **Portal Tile System**: Paired tiles that exit together (non-local difficulty)
  - Portal tiles share the same `portalId` property
  - When tapping a portal tile, ALL tiles with the same portalId must be able to exit
  - If all can exit, they all exit simultaneously with one tap
  - If any is blocked, the move fails (no life loss, as with locked tiles)
  - Rendered with purple gradient (#C084FC to #7C3AED) with portal icon
  - Difficulty scaling: Introduced at level 201+
    - Levels 201-230: 1 portal pair (2 tiles)
    - Levels 231-260: 2 portal pairs (4 tiles)
    - Levels 261-300: 3 portal pairs (6 tiles)
  - Creates "non-local" puzzle complexity - solving requires coordinating distant board positions
- **Ice Tile System**: Special tiles requiring two taps to remove
  - Ice tiles have `hits: 2` property (normal tiles have `hits: 1`)
  - First tap triggers crack animation (400ms with scale pulse and opacity fade)
  - Second tap removes the tile normally
  - Rendered with cyan gradient (#67E8F9) and shimmer/crack visual effects
  - Difficulty scaling: 0% (levels 1-14), 10% (15-20), 15-25% (21-300)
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