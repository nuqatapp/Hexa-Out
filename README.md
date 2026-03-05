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

**1.2.1**
