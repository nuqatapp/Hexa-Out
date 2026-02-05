# Hexa Out

## Overview

Hexa Out is a meditative hex puzzle mobile game built with React Native and Expo. Players slide hexagonal tiles off a board by tapping them to move in their arrow direction. The game features a "Geometric Zen" aesthetic with clean geometric patterns, soft gradient backgrounds, and generous whitespace. Success requires spatial thinking and planning.

The application uses a stack-based navigation architecture with screens for Home, Level Select, Game, Victory, and Settings. It includes a complete game engine with hex grid mathematics, level progression system, move validation, and an automated puzzle solver for hints.

## User Preferences

Preferred communication style: Simple, everyday language.

### Design Theme
The app uses a "Bright Casual Puzzle" theme with:
- **Background**: #F7FAFF (very light blue)
- **Cards/Surface**: #FFFFFF (white)
- **Primary Color**: #2563EB (blue)
- **Text**: #111827 (dark grey)
- **Board Cells**: #EAF2FF fill with #BBD7FF stroke
- **Tile Colors**: Blue, Purple, Pink, Orange, Green (joyful palette)
- **Typography**: System font with friendly, rounded feel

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
- **Lives System**: 3 lives per level
  - Wrong moves (clicking blocked tiles) lose 1 life and trigger bump animation
  - Bump animation: 14px forward nudge (140ms) then snap back (180ms)
  - Lives reset to 3 on level start/restart
  - Game Over overlay appears when lives reach 0

### Game Rendering
- **Board Cells**: Grey hexagons (#B8BCC2) rendered as SVG Path elements
- **Tiles**: Multi-colored hexagons (8 colors) with white directional arrows, rendered via `TileSvg` component
- **Hitboxes**: Invisible Pressable overlays for touch interaction
- **Animations**: Exit animations handled by separate `TileView` component using Reanimated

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