<p align="center">
  <img src="assets/images/logo.png" width="120" alt="Hexa Out logo" />
</p>

<h1 align="center">Hexa Out</h1>

<p align="center">A mobile hex-grid puzzle game built with React Native and Expo.</p>

---

## Screenshots

> No gameplay screenshots are in the repo yet. Run the app, take a few screenshots (Home screen, a mid-game board, and the Win modal work well), save them to `assets/screenshots/`, and replace the placeholder below.

```
assets/screenshots/home.png
assets/screenshots/gameplay.png
assets/screenshots/win.png
```

<!--
Once the files exist, swap the block above for something like:

<p align="center">
  <img src="assets/screenshots/home.png" width="28%" />
  &nbsp;
  <img src="assets/screenshots/gameplay.png" width="28%" />
  &nbsp;
  <img src="assets/screenshots/win.png" width="28%" />
</p>
-->

---

A mobile hex-grid puzzle game built with React Native and Expo. Slide tiles off the board, one at a time, by tapping them in the direction they face. Clear every non-locked tile to win.

---

## How to Play

Each tile has an arrow pointing in one of six directions. Tap a tile to slide it off the board — but only if its path is completely clear of other tiles. Work out the right order to remove everything.

**Tile types**

| Tile | Behaviour |
|------|-----------|
| Normal | One tap to remove |
| Ice (2x badge) | Tap once to crack, tap again to remove |
| Locked (grey) | Cannot be moved; blocks paths |
| Portal (purple) | Both tiles in the pair must be clear to remove — they exit together |
| Timed (red) | Countdown timer; becomes locked when it expires |

**Lives** — You start each level with 3 lives. Tapping a tile whose path is blocked costs one life. Lose all three and it's game over.

**Stars** — Finish within 1 move of the optimal solution for 3 stars, within 3 for 2 stars, otherwise 1 star.

**Coins** — Earned by completing levels. Bonus coins for finishing without losing a life or beating par.

**Boosters** — Buy from the in-game shop with coins.

| Booster | Effect |
|---------|--------|
| Hint | Highlights the next tile to tap |
| +1 Life | Adds one life (max 5) |
| Drill | Removes a locked tile and one locked neighbour |
| Hammer | Removes a tile and up to 2 neighbours |
| Bomb | Removes roughly half of all remaining tiles via BFS |

---

## Levels

300 procedurally generated levels across five difficulty tiers:

| Tier | Levels | Category |
|------|--------|----------|
| 1 | 1–15 | Challenging |
| 2 | 16–40 | Difficult |
| 3 | 41–80 | Hard |
| 4 | 81–150 | Expert |
| 5 | 151–300 | Master |

Levels unlock sequentially. The first five levels of each tier are always open.

The board also rotates 60° every five moves to keep things interesting.

---

## Project Structure

```
├── client/
│   ├── App.tsx                    # Root component — fonts, providers, navigation
│   ├── navigation/                # Stack navigator (Home → LevelSelect → Game)
│   ├── screens/                   # Full-screen views
│   │   ├── HomeScreen.tsx
│   │   ├── LevelSelectScreen.tsx
│   │   ├── GameScreen.tsx
│   │   ├── VictoryScreen.tsx
│   │   └── SettingsScreen.tsx
│   ├── game/                      # Pure game logic (no React)
│   │   ├── types.ts               # All TypeScript interfaces
│   │   ├── hexMath.ts             # Hex grid coordinate math
│   │   ├── rules.ts               # Move validation, state transitions
│   │   ├── solver.ts              # BFS solver for hints and validation
│   │   └── levels.ts              # Procedural level generator
│   ├── hooks/
│   │   ├── useGameState.ts        # Core gameplay hook (animations, lives, timers)
│   │   ├── useProgress.ts         # Player progress (levels, stars, coins)
│   │   └── useInventory.ts        # Booster inventory and shop
│   ├── components/                # Reusable UI and game rendering components
│   ├── storage/                   # AsyncStorage read/write (progress, inventory)
│   ├── utils/                     # Sound playback, ad stubs
│   └── constants/                 # Design tokens (colours, spacing, shop data)
├── server/                        # Express server (Expo manifest routing, landing page)
└── CODEMAP.md                     # Plain-English guide to every file in the project
```

See [CODEMAP.md](./CODEMAP.md) for a description of every individual file.

---

## Tech Stack

- **React Native** + **Expo** — cross-platform mobile (iOS, Android, web)
- **React Navigation** — native stack navigation
- **Reanimated** — tile exit, crack, bump, and board-rotation animations
- **react-native-svg** — hex grid and tile rendering
- **AsyncStorage** — local persistence for progress and inventory
- **expo-audio** — sound effects
- **expo-haptics** — tactile feedback
- **Express** — lightweight server for Expo manifest serving and the web landing page
- **TypeScript** throughout

---

## Running Locally

```bash
# Install dependencies
bun install

# Start the Expo dev server
bunx expo start
```

Then open in Expo Go on your device, or press `i` / `a` to launch in a simulator.

---

## Recent Fixes

Changes applied to prepare the app for iOS App Store submission:

1. **AdMob platform-specific IDs** — `app.json` now has separate `iosAppId` and `androidAppId` values (they must be registered as distinct apps in the AdMob console). `ads.native.tsx` now uses `Platform.OS === 'ios'` to select the correct banner and rewarded ad unit IDs at runtime, so iOS and Android each report revenue to the right ad unit.

2. **NSUserTrackingUsageDescription added** — The `ios.infoPlist` section of `app.json` now includes `NSUserTrackingUsageDescription`. Apple requires this key in `Info.plist` for any app that includes an advertising SDK, or the app will be rejected at review.

3. **ATT prompt wired into AdMob plugin** — `userTrackingUsageDescription` is now set in the `react-native-google-mobile-ads` plugin config inside `app.json`. This causes the plugin to automatically configure the App Tracking Transparency permission prompt at the native level during the EAS build, so the SDK can request tracking authorization before loading ads.

4. **package.json name corrected** — The `name` field was changed from the placeholder `"my-app"` to `"hexa-out"`.

5. **Server packages moved to devDependencies** — `express`, `pg`, `drizzle-orm`, `drizzle-zod`, `ws`, `http-proxy-middleware`, and `tsx` are server-only tools that were incorrectly listed under `dependencies`. Moving them to `devDependencies` prevents them from being considered part of the mobile bundle and avoids any risk of Node.js-only modules being accidentally resolved by Metro.

6. **Stale-closure bug fixed in useGameState** — `setLivesLostThisLevel(livesLostThisLevel + 1)` was changed to `setLivesLostThisLevel(prev => prev + 1)`. The old form read `livesLostThisLevel` from a stale closure inside a `useCallback`, which could produce an incorrect count under rapid taps. The functional updater form always operates on the latest state value.

---

## Before You Build

Pre-submission checklist for iOS App Store:

- [ ] Confirm the correct iOS-specific AdMob App ID is set in `app.json` → `plugins` → `react-native-google-mobile-ads` → `iosAppId` (must differ from the Android ID)
- [ ] Confirm `NSUserTrackingUsageDescription` is present in `app.json` → `ios.infoPlist`
- [ ] Run `npx expo-doctor` to check SDK compatibility and verify the Privacy Manifest (`PrivacyInfo.xcprivacy`) is generated correctly for iOS 17+
- [ ] Run `tsc --noEmit` and resolve any TypeScript errors
- [ ] Run `npx expo lint` and resolve any ESLint warnings
- [ ] Test on a physical iOS device using a production EAS build (`eas build --platform ios --profile production`)
- [ ] Verify AdMob test ads appear in a development build before switching to live ad unit IDs
- [ ] Confirm App Store Connect Privacy Nutrition Labels are filled in to cover data collected by the AdMob SDK (device identifiers, usage data)
- [ ] Check that the app version (`1.2.1`) and build number in `eas.json` (`autoIncrement: true`) match what is set in App Store Connect
- [ ] Verify the Privacy Policy URL in SettingsScreen (`https://nuqat.app/hexa-out/privacy-en`) is live and accessible

---

## Version

**1.3.0**

---

## Technical Architecture

### Layer Overview

The codebase is split into four clearly separated layers:

```
Screens (React)
    │  tap events / UI state
    ▼
useGameState hook (React + Reanimated)
    │  pure function calls
    ▼
Game Engine  (pure TypeScript — no React)
    ├── hexMath.ts   coordinate math
    ├── rules.ts     move logic, state transitions
    └── levels.ts    procedural generation, level lookup
```

No layer may import from a layer above it. The game engine has zero React
dependencies and can be unit-tested in isolation.

---

### `client/game/hexMath.ts` — Coordinate & Geometry

Provides all mathematical primitives for the hex grid.

| Export | Purpose |
|--------|---------|
| `DIRECTIONS` | Six unit vectors (axial q,r) indexed 0–5 (E, NE, NW, W, SW, SE) |
| `hexKey(q, r)` | Returns `"q,r"` string used as Map/Set keys throughout |
| `axialToPixel(q, r, size)` | Converts an axial cell to pixel (x, y) for rendering |
| `hexagonPath(cx, cy, size)` | Returns an SVG path string for a pointy-top hex |
| `hexDistance(a, b)` | Minimum step count between two cells |
| `directionAngle(dir)` | Clockwise degrees for drawing directional arrows |

**Relationship to other modules:** Every other engine file imports `hexKey` and
`DIRECTIONS`. The rendering components use `axialToPixel` and `hexagonPath`.

---

### `client/game/rules.ts` — Move Engine

All game state transitions live here. Functions are pure and always return a
new state object; they never mutate their inputs.

| Export | Purpose |
|--------|---------|
| `initializeLevel(level)` | Converts `LevelData` → `GameState`, seeds timers, builds indexes |
| `applyMove(state, tileId)` | Validates and applies one tap; handles ice, portal, and normal tiles |
| `getMoveFailReason(state, tileId)` | Diagnoses why a tap fails without mutating state |
| `undoMove(state)` | Pops one entry off the history stack |
| `expireTimedTile(state, tileId)` | Converts a timed tile to a permanent locked tile |
| `getValidMoves(state)` | Returns all legal tile IDs in the current state |
| `isStuck(state)` | Returns true if no legal moves remain |
| `forceRemoveTiles(state, ids)` | Removes tiles unconditionally (booster use) |
| `getNeighborTileIds(state, id)` | Returns adjacent tile IDs |
| `getHalfTilesBFS(state, startId)` | BFS expansion for Bomb booster |
| `stateHash(state)` | String fingerprint of the board for BFS deduplication |
| `getRemainingCount(state, initialTotal?)` | Tile count for progress display |

**Three internal lookup indexes** are rebuilt after every state change:
- `coordToId` — `hexKey → tileId` for O(1) occupancy checks
- `tilesById` — `tileId → Tile` for O(1) tile retrieval
- `adjacency` — `tileId → neighbourIds[]` for booster logic

---

### `client/game/levels.ts` — Level Generation & Catalogue

Levels are generated procedurally on first access and cached in memory.

| Export | Purpose |
|--------|---------|
| `getLevelById(levelId)` | Returns `LevelData` for `"level_N"`, generating if not cached |
| `allLevels` | Lightweight stub array (empty tiles) for list UI rendering |
| `calculateStars(playerMoves, shortest)` | Maps move count to 1–3 stars |
| `getLevelCategory(levelId)` | Returns difficulty label string |
| `getNextLevel(levelId)` | Returns the following level, or undefined at level 300 |
| `clearLevelCache()` | Empties the in-memory cache (testing / dev use) |

**Generation pipeline** (inside `generateProceduralLevel`):
1. Cluster growth — connected hex tiles placed via seeded random walk
2. Lock placement — tiles locked with adjacency and solvability validation
3. Portal pairing — tile pairs linked; each pair validated for solvability
4. Timed tiles — countdown timers added to eligible tiles
5. Final guard — locked tiles removed one-by-one if board is still unsolvable

---

### `client/hooks/useGameState.ts` — Gameplay Hook

Bridges the pure game engine to React. Owns all mutable UI state and coordinates
animations with state updates.

| Piece | Purpose |
|-------|---------|
| `gameState` | The live `GameState` from the engine |
| `initialTotal` | Non-locked tile count at level start (stable denominator for progress) |
| `lives` / `isGameOver` | Lives system: 3 start, 5 max, 0 = game over |
| `animMode` / `exitingTileId` / `crackingTileId` | Animation sequencing (exit 300ms, crack 400ms) |
| `bumpingTileId` / `errorFlash` | Short-lived feedback state for blocked taps |
| `activeBooster` | Currently selected booster ("drill" \| "hammer" \| "bomb" \| null) |
| Timer `useEffect` | Decrements `activeTimers` every second; calls `expireTimedTile` on zero |

**Key design rule:** The hook never calls engine functions in a render-phase
expression. All engine calls happen inside `useCallback` handlers or `useEffect`
hooks to avoid stale-closure bugs.

---

## Execution Flow

### App Startup

```
index.js
  └─ registerRootComponent(App)
       ├─ useFonts() — loads Nunito font family
       ├─ SplashScreen.hideAsync() — called once fonts resolve
       ├─ initializeAds() — independent async, silent fail
       └─ loadSounds() → playGameStartSound() — independent async, silent fail
```

### Navigating to a Level

```
HomeScreen  ──tap Play──►  LevelSelectScreen  ──tap level──►  GameScreen
                                                                  │
                                                          useGameState({ levelId })
                                                                  │
                                                          getLevelById(levelId)
                                                                  │
                                                     generateProceduralLevel(N)
                                                      (or returns cached result)
                                                                  │
                                                          initializeLevel(level)
                                                          → GameState in useState
```

### Player Taps a Tile

```
Pressable onPress(tileId)
  │
  useGameState.handleTilePress(tileId)
  │
  ├─ Guard checks: animating? game over? tile locked?
  │
  ├─ getValidMoves(gameState)
  │    └─ canTileExit() for each non-locked tile
  │
  ├─ [INVALID] getMoveFailReason() → showBump + showError + deduct life
  │
  └─ [VALID]
       ├─ Ice tile (hits > 1)
       │    └─ setAnimMode("crack") → wait 400ms → applyMove() → state update
       │
       └─ Normal / portal tile
            └─ setAnimMode("exit") → wait 300ms → applyMove() → state update
                                                        │
                                                  isWon? → onWin(moveCount)
```

### Win Condition

```
applyMove() returns newState where isWon === true
  │
  onWin(moveCount) callback (passed from GameScreen)
  │
  GameScreen.handleWin(moveCount, livesLost, optimalMoves)
  │
  ├─ Calculate reward: base(2) + noLifeLostBonus(1) + parBonus(1)
  ├─ completeLevelWithReward(levelId, moveCount, reward)
  │    └─ AsyncStorage write via progress.ts
  └─ setShowWinModal(true) → WinModal renders with reward coins
```

### Timer Countdown

```
useEffect runs every 1000ms while activeTimers.size > 0 and !isWon and !isGameOver
  │
  For each (tileId, remaining) in activeTimers:
  │   remaining - 1
  │   if remaining <= 0 → expiredTileIds.push(tileId)
  │
  expireTimedTile(state, tileId) for each expired ID
  └─ Tile becomes isLocked=true, removed from activeTimers
     Haptic error feedback fires
```

### Booster Usage

```
User buys booster in ShopModal → useInventory.buyBooster(type)
  └─ Deducts coins, increments inventory count (AsyncStorage)

User taps booster button in toolbar → setActiveBooster("drill" | "hammer" | "bomb")
  └─ Banner shows: "Tap a tile to use [Booster]"

User taps a tile → handleTilePress → applyBoosterToTile(tileId) intercepts
  │
  ├─ drill:  target must be locked → remove target + 1 locked neighbour
  ├─ hammer: target any tile → remove target + up to 2 non-locked neighbours
  └─ bomb:   any tile → getHalfTilesBFS() → remove ~50% of board via BFS
                                                        │
                                               forceRemoveTiles(state, ids)
                                               setActiveBooster(null)
```
