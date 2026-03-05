# CODEMAP

A plain-English guide to every file in this project.

---

## Root Config

| File | What it does |
|------|-------------|
| `app.json` | Expo app configuration. Defines app name, version, icon, splash screen, orientation, and plugin options. iOS section includes `infoPlist` with `ITSAppUsesNonExemptEncryption: false` and `NSUserTrackingUsageDescription` (required by Apple for apps using AdMob). The `react-native-google-mobile-ads` plugin entry holds separate iOS and Android AdMob App IDs and the `userTrackingUsageDescription` string used to trigger the App Tracking Transparency prompt. |
| `tsconfig.json` | TypeScript compiler settings — path aliases (`@/` → `client/`), strict mode, target ES version. |
| `babel.config.js` | Babel transpilation config for React Native / Expo, enabling module alias resolution. |
| `eslint.config.js` | ESLint rules for code quality across the whole repo. |
| `drizzle.config.ts` | Drizzle ORM configuration pointing at the database schema location (used if a server-side DB is needed). |
| `scripts/build.js` | Build script that compiles the Expo app for production deployment. |
| `.gitignore` | Tells Git which files to ignore (node_modules, build artifacts, secrets, etc.). |

---

## Server (`server/`)

| File | What it does |
|------|-------------|
| `server/index.ts` | Express server entry point. Sets up CORS, body parsing, request logging, Expo manifest routing, static file serving, and error handling, then starts listening on `PORT` (default 5000). |
| `server/routes.ts` | Registers all API routes on the Express app and returns the HTTP server instance. |
| `server/storage.ts` | Server-side in-memory or persistent data storage helpers used by API routes. |
| `server/templates/landing-page.html` | HTML page served to browsers that visit the root URL. Contains QR code / download instructions for Expo Go and gets its placeholders (`BASE_URL_PLACEHOLDER`, `APP_NAME_PLACEHOLDER`, etc.) filled in at runtime. |

---

## Client Entry Points (`client/`)

| File | What it does |
|------|-------------|
| `client/index.js` | React Native app entry point — registers the root `App` component with Expo. |
| `client/App.tsx` | Root app component. Loads Nunito fonts, hides the splash screen once ready, initialises ads and sounds, and wraps the whole app in `ErrorBoundary`, `QueryClientProvider`, `SafeAreaProvider`, `GestureHandlerRootView`, and `NavigationContainer`. |

---

## Navigation (`client/navigation/`)

| File | What it does |
|------|-------------|
| `client/navigation/RootStackNavigator.tsx` | Defines the full navigation stack: Home → LevelSelect → Game → Victory (modal) → Settings (modal). Exports the `RootStackParamList` type used for type-safe navigation throughout the app. |

---

## Screens (`client/screens/`)

| File | What it does |
|------|-------------|
| `client/screens/HomeScreen.tsx` | Main menu. Shows the game logo, title, a circular progress ring showing how many of the 300 levels are done, and the Play button that navigates to LevelSelect. A settings icon sits at the bottom. |
| `client/screens/LevelSelectScreen.tsx` | Scrollable grid of all 300 levels, grouped into difficulty categories (Challenging, Difficult, Hard, Expert, Master). Each cell shows whether the level is locked, completed, and how many stars were earned. |
| `client/screens/GameScreen.tsx` | The main gameplay screen. Renders the hex board, top HUD (lives/coins), bottom HUD (undo/restart/hint/shop/boosters), a win modal on success, a game-over overlay on lives depleted, and an in-game shop modal. Wires together `useGameState`, `useProgress`, and `useInventory`. |
| `client/screens/VictoryScreen.tsx` | Post-level celebration screen (presented as a modal in older flow). Animates star icons in and shows the star rating and move count. Has "Next Level" and "Back to Levels" buttons. |
| `client/screens/SettingsScreen.tsx` | Settings page with toggles for sound and haptic feedback, a summary of levels completed, a "Reset All Progress" button (with a confirmation modal), and a Privacy Policy link. |

---

## Game Logic (`client/game/`)

| File | What it does |
|------|-------------|
| `client/game/types.ts` | Central TypeScript types file. Defines `HexCoord`, `Direction`, `Tile`, `TileData`, `LevelData`, `LevelMetrics`, `HistorySnapshot`, `GameState`, `MoveResult`, `PlayerProgress`, and `DifficultyConfig`. Everything else imports from here. |
| `client/game/hexMath.ts` | Pure hex-grid math utilities. Provides the six direction vectors, `hexKey` (coordinate → string), `axialToPixel` / `pixelToAxial` (grid ↔ screen), `hexRound` (fractional → nearest cell), `hexDistance`, `hexagonPath` (SVG polygon string), `directionAngle` (degrees for arrow rotation), and `generateHexBoard`. |
| `client/game/rules.ts` | Core game rules — pure functions that never mutate. Contains: level initialisation (`initializeLevel`), win-condition check, move-validity check (`canTileExit`, `getMoveFailReason`), move application (`applyMove`), ice-tile cracking, portal-pair logic, timer expiry (`expireTimedTile`), undo (`undoMove`), reset (`resetLevel`), forced-remove boosters (`forceRemoveTiles`), valid-move enumeration (`getValidMoves`), stuck detection (`isStuck`), BFS half-tile selection (`getHalfTilesBFS`), and a state hash for de-duplication. |
| `client/game/solver.ts` | BFS solver used for hint generation and level validation. `solveLevel` searches the full game-state space up to `maxNodes` and returns the shortest solution path. `computeMetrics` walks that path to calculate branching factor and forced-move fraction. `getHint` returns the first tile id from the optimal solution for the current state. `validateLevel` confirms a level is solvable and records its shortest-move count. |
| `client/game/levels.ts` | Procedural level generator and catalogue. `getDifficultyParams` maps a level number to tile counts, lock/ice/portal/timer chances. `generateProceduralLevel` builds a connected hex cluster using a seeded RNG, then sprinkles locks, ice tiles, portal pairs, and timed tiles while checking solvability at each step. `getLevelById` caches and returns generated levels. Utility exports: `allLevels` array, `calculateStars`, `getNextLevel`, `getLevelCategory`, `clearLevelCache`. |
| `client/game/generated_levels.json` | Static JSON snapshot of pre-generated level data (used as a reference or fallback). |
| `client/game/levels_300_ranked.json` | All 300 levels pre-ranked by difficulty metrics, used for level ordering and display. |

---

## Hooks (`client/hooks/`)

| File | What it does |
|------|-------------|
| `client/hooks/useGameState.ts` | The central gameplay hook. Loads the level, manages `GameState`, runs the countdown timer for timed tiles, handles tile-press logic (animation sequencing, life deduction on blocked moves, portal highlights), undo, restart, hint, booster activation (drill / hammer / bomb / +1 life), haptic and sound feedback, and returns everything the GameScreen needs to render. The lives-lost counter uses a functional state updater (`prev => prev + 1`) to avoid stale-closure bugs under rapid taps. |
| `client/hooks/useProgress.ts` | Reads and writes `PlayerProgress` via `storage/progress`. Exposes reactive helpers: `isLevelUnlocked`, `isLevelCompleted`, `getStars`, `completeLevelWithReward`, `updateSettings`, `resetProgress`, `addCoins`, and `refresh`. |
| `client/hooks/useInventory.ts` | Manages the player's booster inventory and coin count in React state, synced to `storage/inventory` and `storage/progress`. Provides `buyBooster`, `useBooster`, `canAfford`, and `refresh`. |
| `client/hooks/useTheme.ts` | Returns the active theme colour object based on the current colour scheme. |
| `client/hooks/useColorScheme.ts` | Detects the device's light/dark colour preference on native platforms. |
| `client/hooks/useColorScheme.web.ts` | Web-specific version of `useColorScheme` that reads from the browser's `prefers-color-scheme` media query. |
| `client/hooks/useScreenOptions.ts` | Returns shared React Navigation header style options (dark background, cyan tint, Nunito font) applied to every screen. |

---

## Components — Game Rendering (`client/components/`)

| File | What it does |
|------|-------------|
| `client/components/HexBoard.tsx` | Renders the full game board. Computes a scale and offset to fit all tiles inside the available square, then slowly rotates the board 60° every 5 moves for visual variety. Renders static tiles via `TileSvg` inside an SVG layer, animated tiles (exiting, cracking, bumping, timed-flash) as `TileView` absolute-positioned React Native views, and invisible `Pressable` hitboxes on top. |
| `client/components/TileSvg.tsx` | A pure SVG representation of one tile drawn directly inside the board SVG. Handles all tile types (normal, ice, locked, portal, timed) with gradients, crack textures, arrow indicators, lock icons, portal rings, and a countdown badge. No animations — used for the stable, non-animating tiles. |
| `client/components/TileView.tsx` | An animated React Native view wrapping an SVG tile. Drives exit-fly, crack-pulse, bump-nudge, hint-bounce, and timed-flash animations using Reanimated shared values. Used for the tile that is currently being interacted with (exiting, cracking, bumping) and for timed tiles that need to flash urgently. |
| `client/components/HexCell.tsx` | Renders a single empty hexagon background cell (filled dim cyan) inside the board SVG layer. |
| `client/components/GameHUD.tsx` | Bottom control bar during gameplay. Shows undo and restart buttons on the left, a hint button in the centre, and the SHOP pill on the right. When the player has boosters, a row of booster buttons appears above, and an instruction banner appears when a booster is active. |
| `client/components/TopHUD.tsx` | Top-right HUD cluster showing the player's current lives (heart icons) and coin balance. |
| `client/components/GameOverOverlay.tsx` | Full-screen overlay displayed when the player runs out of lives. Has a "Restart" button. |
| `client/components/WinModal.tsx` | Modal shown immediately after a level is won. Displays coin reward earned, a "Watch Ad for coins" option, and a "Next Level" button. |
| `client/components/ShopModal.tsx` | In-game shop modal listing all purchasable boosters with their prices and the player's current coin balance. |
| `client/components/LivesDisplay.tsx` | Renders a row of heart icons reflecting the player's remaining lives. |
| `client/components/LevelCard.tsx` | A single card in the LevelSelect grid. Shows the level number, a lock icon if locked, a checkmark if completed, and up to three star icons. |
| `client/components/CircularProgress.tsx` | Circular ring that fills proportionally to indicate overall game completion on the Home screen. |

---

## Components — UI Primitives (`client/components/`)

| File | What it does |
|------|-------------|
| `client/components/StarfieldBackground.tsx` | Renders an animated layer of slowly drifting star particles as the background for every screen. |
| `client/components/GlassCard.tsx` | A semi-transparent frosted-glass card with a subtle cyan border, used as a container on Home and Settings. |
| `client/components/Button.tsx` | Standard full-width action button with a cyan gradient and press-scale animation. |
| `client/components/HexButton.tsx` | Large hexagonal "Play" button used on the Home screen, drawn with SVG. |
| `client/components/IconButton.tsx` | Small round button with a Feather icon, used for the Settings gear icon. |
| `client/components/Card.tsx` | Simple rounded-rectangle card container. |
| `client/components/Spacer.tsx` | Renders a blank view of a given height/width to add spacing between elements. |
| `client/components/HexPattern.tsx` | Decorative tiling of small hexagons used as a subtle background texture. |
| `client/components/ThemedText.tsx` | Text component that applies typography variants (`h1`–`h4`, `body`, `small`, etc.) from the theme and respects the colour scheme. |
| `client/components/ThemedView.tsx` | View component that applies the theme's background colour. |
| `client/components/HeaderTitle.tsx` | Custom navigation header title rendered with the themed font. |
| `client/components/KeyboardAwareScrollViewCompat.tsx` | Cross-platform scroll view that shifts content up when the software keyboard appears. |
| `client/components/ErrorBoundary.tsx` | React class component that catches render errors anywhere in the tree and shows `ErrorFallback` instead of crashing. |
| `client/components/ErrorFallback.tsx` | Fallback UI shown by `ErrorBoundary` — displays an error message and a retry button. |

---

## Storage (`client/storage/`)

| File | What it does |
|------|-------------|
| `client/storage/progress.ts` | Async functions that read and write `PlayerProgress` to AsyncStorage under the key `hexa_out_progress`. Handles level completion, best-move tracking, coin balance, hint count, and sound/haptic settings. Includes input validation on load to guard against corrupt data. |
| `client/storage/inventory.ts` | Async functions that read and write `BoosterInventory` to AsyncStorage under the key `hexa_out_inventory`. Provides `loadInventory`, `saveInventory`, `addBooster`, and `useBooster`. |

---

## Utils (`client/utils/`)

| File | What it does |
|------|-------------|
| `client/utils/sound.ts` | Loads four audio files (tile-move, win, lose, game-start) using `expo-audio` and exposes `playTileMoveSound`, `playWinSound`, `playLoseSound`, and `playGameStartSound`. Uses a small pool of players for tile-move to avoid audio stuttering on rapid taps. |
| `client/utils/ads.tsx` | Web/stub ad implementation. All functions are no-ops or stubs that immediately grant the reward — used in development and on web where real ads are not available. |
| `client/utils/ads.native.tsx` | Native ad implementation wired to `react-native-google-mobile-ads` for iOS/Android production builds. Uses `Platform.OS` to select the correct platform-specific ad unit IDs at runtime (separate banner and rewarded IDs for iOS vs Android). In `__DEV__` mode, Google's official test unit IDs are used instead. Handles AdMob initialisation, banner rendering with error isolation, and rewarded ad loading/showing with full listener cleanup. |

---

## Theme & Constants (`client/constants/`, `client/theme/`)

| File | What it does |
|------|-------------|
| `client/constants/theme.ts` | Single source of truth for visual design tokens: `Colors` (light + dark palettes), `Spacing` scale, `BorderRadius` scale, `Typography` variants, platform-specific `Fonts`, `GameSizes` (hex cell size, animation durations), and `TileColors` (the five colour options for normal tiles). |
| `client/constants/shop.ts` | Defines `BoosterType`, `BoosterInfo`, `BOOSTER_PRICES`, the `BOOSTERS` catalogue array, `BoosterInventory` type, and `DEFAULT_INVENTORY`. Single source of truth for anything shop-related. |
| `client/theme/theme.ts` | Re-exports or extends the theme object for use by `useTheme`. |

---

## Lib (`client/lib/`)

| File | What it does |
|------|-------------|
| `client/lib/query-client.ts` | Creates and exports the shared TanStack Query `QueryClient` instance, configured for the app's caching and retry preferences. |

---

## Assets (referenced, not source files)

| Path | What it contains |
|------|-----------------|
| `assets/images/logo.png` | App logo shown on the Home screen. |
| `assets/images/success-celebration.png` | Celebration image shown on the Victory screen. |
| `assets/sounds/tile-move.mp3` | Short click sound played each time a tile slides out. |
| `assets/sounds/win.mp3` | Fanfare played when a level is completed. |
| `assets/sounds/lose.mp3` | Sad sound played when the player runs out of lives. |
| `assets/sounds/game-start.mp3` | Intro sound played when the app first launches. |

---

## Attached Assets

| File | What it is |
|------|-----------|
| `attached_assets/Pasted--Hexa-Away-…txt` | The original game design brief / build guide that describes the intended game mechanics and architecture. |
