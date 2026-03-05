# Hexa Out - iOS Submission Audit Report

**Date:** 2026-03-05
**Scope:** Full codebase review for App Store submission readiness
**Severity:** CRITICAL / HIGH / MEDIUM / LOW

---

## Table of Contents
1. [Crashes & Runtime Errors](#1-crashes--runtime-errors)
2. [Permissions & Entitlements](#2-permissions--entitlements)
3. [AdMob / Ads Configuration](#3-admob--ads-configuration)
4. [Missing Apple Privacy Descriptions](#4-missing-apple-privacy-descriptions)
5. [TypeScript Errors & Broken Imports](#5-typescript-errors--broken-imports)
6. [Performance Issues](#6-performance-issues)
7. [app.json & package.json Issues](#7-appjson--packagejson-issues)
8. [Summary Table](#8-summary-table)

---

## 1. Crashes & Runtime Errors

### [HIGH] Stale closure in live counter — `useGameState.ts:241`
```ts
setLivesLostThisLevel(livesLostThisLevel + 1);
```
`livesLostThisLevel` is read from a closed-over value inside a `useCallback` with a dep list. Under rapid taps the value may be stale, leading to an incorrect lives count. Should use the functional updater form:
```ts
setLivesLostThisLevel(prev => prev + 1);
```
This won't crash but it corrupts game state and can cause a win/lose determination error that affects user experience and may trigger negative reviews.

### [MEDIUM] `setTimeout` callbacks capture stale `gameState` — `useGameState.ts:262–293`
Two `setTimeout` blocks (exit animation, crack animation) close over `gameState` at the time of the press. If the user presses another tile or the component unmounts during the 300–400ms window, the state setter applies a transition based on an outdated snapshot. Any `null` guard is bypassed because the captured `gameState` is non-null at press time. Result: possible board corruption or no-op update, but not a hard crash.

### [MEDIUM] Level generation runs synchronously on the UI thread — `game/levels.ts:145–301`
`generateProceduralLevel()` is called inside `getLevelById()`, which is called from `useGameState.ts` inside a `useEffect`. For later levels (100+) the solvability checker (`isSolvable`) iterates up to 1,000 times over up to 55 tiles. This runs on the JS thread synchronously and will briefly freeze the UI (jank) on first load of each level. If the level generator ever produces a tile array that passes the solvability check incorrectly, the game could reach an unwinnable state with no escape path — though this is unlikely with the current algorithm.

### [LOW] `getLevelIndex` returns -1 for unknown IDs — `game/levels.ts:326–332`
`VictoryScreen.tsx:32` uses `getLevelIndex(levelId) + 1` to compute `levelNumber`. If an invalid `levelId` were ever passed (e.g., from a corrupted AsyncStorage entry), this produces `0`, and the screen renders "Level 0: undefined". Not a crash, but visible to the user and looks broken.

### [LOW] WinModal mounts with `visible=false` bypasses null guard — `components/WinModal.tsx:58`
```tsx
if (!visible) return null;
return <Modal transparent visible={visible} ...>
```
The guard at line 58 returns `null` before the `Modal` can mount, so shared-value animations (lines 28–34) are set but the animated views never receive them. When `visible` flips to `true`, animations play correctly. This pattern is safe but relies on the `useEffect` for `visible` (line 27) running before the render. No crash, but the animation could appear to skip the first frame on very slow devices.

### [LOW] Non-null assertion without exhaustive check — `components/HexBoard.tsx:208`
```tsx
tile={gameState.tilesById.get(exitingTileId)!}
```
The outer condition checks `exitingTileId && gameState.tilesById.get(exitingTileId)`, so the non-null assertion is safe in practice. However, between the outer check and the `TileView` render the `gameState` could theoretically have been replaced (React batching). In production this is fine, but flagged for code safety.

---

## 2. Permissions & Entitlements

### [HIGH] No App Tracking Transparency (ATT) permission configured
The app uses `react-native-google-mobile-ads` which integrates with Google's ad network. Apple requires the `NSUserTrackingUsageDescription` key in `Info.plist` for any app that uses a framework that can track users, regardless of whether non-personalized ads are requested. Without this key, the app will be **rejected by App Store Review** (Guideline 5.1.2).

Even though both ad requests use `requestNonPersonalizedAdsOnly: true`, Google's SDK may still read the IDFA and Apple's App Store tooling scans for the SDK's presence.

**Fix:** Add to `app.json` under `ios.infoPlist`:
```json
"NSUserTrackingUsageDescription": "This identifier will be used to deliver personalized ads to you."
```
Or configure the ATT prompt via the `react-native-google-mobile-ads` plugin options:
```json
["react-native-google-mobile-ads", {
  "iosAppId": "ca-app-pub-...",
  "androidAppId": "ca-app-pub-...",
  "userTrackingUsageDescription": "This identifier will be used to deliver personalized ads to you."
}]
```

### [INFO] No other permissions needed
No camera (`NSCameraUsageDescription`), microphone (`NSMicrophoneUsageDescription`), photo library, contacts, location, or Bluetooth usage was detected in any screen or utility file. `expo-audio` uses local file playback only — no microphone permission required. `expo-haptics` requires no permission. These are correctly absent.

---

## 3. AdMob / Ads Configuration

### [CRITICAL] Same AdMob App ID used for iOS and Android — `app.json:44–47`
```json
"iosAppId": "ca-app-pub-4872368743040147~5489056709",
"androidAppId": "ca-app-pub-4872368743040147~5489056709"
```
iOS and Android apps must be registered as **separate apps** in the AdMob console and will have **different App IDs**. Using the same ID on both platforms causes:
- Incorrect revenue attribution
- Possible policy violation with Google AdMob
- Potential `GADApplicationIdentifier` mismatch crash on iOS at SDK initialization time

Go to [admob.google.com](https://admob.google.com), find the iOS app registration, and copy the correct iOS-specific App ID (it will differ from the Android one).

### [HIGH] Missing `NSUserTrackingUsageDescription` for ATT — see Section 2

### [MEDIUM] 1-second polling interval for rewarded ad readiness — `utils/ads.native.tsx:215–222`
```tsx
const interval = setInterval(() => {
  if (rewardedAdLoaded) {
    setAdReady(true);
  }
}, 1000);
```
This interval runs on every mount of `WatchAdForCoinsButton`, polls a module-level variable, and never sets `adReady` back to `false` once the interval finds it loaded (it relies on component unmount for cleanup). If the component re-mounts before the previous interval cleanup fires, two intervals can run simultaneously. Consider using an event-driven approach or a ref-based listener instead.

### [LOW] Rewarded ad coin amount hardcoded as 5 in web stub — `utils/ads.tsx:14`
```tsx
export function showRewardedAd(onReward: (amount: number) => void): boolean {
  onReward(5);
  return true;
}
```
The web/simulator stub always grants 5 coins regardless of the actual ad reward amount. The `WatchAdForCoinsButton` label also hardcodes "Watch Ad for 5 Coins". If the AdMob rewarded ad is configured with a different reward amount in the console, the label and/or reward in production will be inconsistent. Since the native implementation reads `reward.amount` from the ad event, verify that the AdMob console reward amount is set to 5 to match the UI label.

### [LOW] Test IDs used in `__DEV__` but no fallback for missing ad units
The `__DEV__` check correctly routes to Google's official test ad unit IDs. In production, if the ad units `ca-app-pub-4872368743040147/3812286609` (banner) and `ca-app-pub-4872368743040147/2955997366` (rewarded) have not been activated or are restricted in AdMob, the SDK will fail silently (the `onAdFailedToLoad` handler sets `failed=true` and hides the banner), but the revenue opportunity is lost without any logging.

---

## 4. Missing Apple Privacy Descriptions

Apple requires a `NSUserTrackingUsageDescription` string in `Info.plist` for any app using advertising frameworks. This is the only missing privacy description.

| Key | Status | Notes |
|-----|--------|-------|
| `NSUserTrackingUsageDescription` | **MISSING** | Required for AdMob. App will be rejected without it. |
| `NSCameraUsageDescription` | Not needed | No camera usage detected |
| `NSMicrophoneUsageDescription` | Not needed | Audio playback only, no recording |
| `NSPhotoLibraryUsageDescription` | Not needed | No photo access |
| `NSLocationWhenInUseUsageDescription` | Not needed | No location access |
| `NSContactsUsageDescription` | Not needed | No contacts access |
| `ITSAppUsesNonExemptEncryption` | Set to `false` | Correct — no custom encryption used |

**Additionally**, as of iOS 17 Apple requires a [Privacy Manifest (`PrivacyInfo.xcprivacy`)](https://developer.apple.com/documentation/bundleresources/privacy_manifest_files) for apps using certain APIs. The following APIs used by your dependencies require disclosure:

- `NSPrivacyAccessedAPICategoryUserDefaults` — `AsyncStorage` uses `NSUserDefaults` internally
- `NSPrivacyAccessedAPICategoryFileTimestamp` — Expo internals
- Expo and `react-native-google-mobile-ads` should include their own manifests, but verify EAS Build generates a merged manifest. Run `npx expo-doctor` to check.

---

## 5. TypeScript Errors & Broken Imports

### [MEDIUM] Mid-file import in `useGameState.ts:41`
```ts
import { BoosterType } from "@/constants/shop";
```
This import appears at line 41, between interface declarations and the hook function body. While TypeScript hoists imports, this violates convention and some linting rules (`import/first`). Confusingly, the file already imports from `"@/game/types"` at the top. This should be moved to the top of the file with all other imports.

### [MEDIUM] Stale closure dep in `useGameState.ts:241` (see also Section 1)
The `handleTilePress` useCallback has `livesLostThisLevel` in its closure but this value is from state. The dependency array includes it, so the callback is recreated on every life loss, which is correct for correctness but means child components receiving `handleTilePress` (via `HexBoard`) re-render on every life change. No TypeScript error, but worth noting as a correctness and performance issue.

### [MEDIUM] `useMemo` dependency uses computed expression — `components/HexBoard.tsx:92`
```ts
}, [gameState.levelId, gameState.tiles.length === 0, baseHexSize, boardSize]);
```
`gameState.tiles.length === 0` is a boolean expression, not a primitive state variable. React's `exhaustive-deps` ESLint rule (from `eslint-config-expo`) will flag this. The intent is to detect when tiles transition from empty to populated, but using `gameState.tiles.length` directly (or even removing this dep and relying solely on `gameState.levelId`) would be cleaner and avoid the lint warning.

### [LOW] `allLevels` stub objects have `shortestMoves: 0` — `game/levels.ts:340–349`
```ts
export const allLevels: LevelData[] = [];
for (let i = 1; i <= 300; i++) {
  allLevels.push({ id: `level_${i}`, name: `Level ${i}`, tier: ..., tiles: [], shortestMoves: 0 });
}
```
`useProgress.ts:136` guards against this: `if (!level || !level.shortestMoves) return 0`. This is safe for star calculation. However, `VictoryScreen.tsx:39` does:
```ts
const optimalMoves = level?.shortestMoves || moveCount;
```
If a VictoryScreen is ever navigated to with a levelId that hasn't been loaded (unlikely since Game must be played first), `level` could be the stub with `shortestMoves: 0`, causing `moveCount` to be used as fallback — which is fine. No crash, no TS error; just documenting the defensive pattern.

### [LOW] Unused `statDivider` style in VictoryScreen — `screens/VictoryScreen.tsx:228`
```ts
statDivider: { width: 1, height: "100%", ... }
```
This style is defined but no element uses it. It was likely left over from a removed multi-column stats layout. Minor dead code.

### [LOW] `package.json` has `"main": "client/index.js"` — correct but unusual
Expo reads `main` from `package.json` for the entry point. The `client/index.js` file correctly calls `registerRootComponent(App)`. All path aliases resolve correctly through `babel.config.js` and `tsconfig.json`. No issues.

---

## 6. Performance Issues

### [HIGH] O(n²) lookup in LevelSelectScreen — `screens/LevelSelectScreen.tsx:60–61`
```tsx
const levelNumber = allLevels.findIndex((l) => l.id === level.id) + 1;
```
This is called inside `renderLevelGroup` for every level card. With 300 levels across ~6 categories, this runs `findIndex` up to 300 times per visible group render. Total worst-case: 300 × 300 = 90,000 comparisons on first render. On a mid-range device this causes a measurable delay when the LevelSelect screen loads.

**Fix:** Pre-compute a `levelNumber` map at build time or compute it once in `useMemo` before rendering.

### [HIGH] Level generation blocks the UI thread — `game/levels.ts:145–301`
The first time a level is accessed (e.g., when navigating to GameScreen), `generateProceduralLevel` runs synchronously. For level 300 with `targetCount=55` tiles, the outer growth loop runs up to 5,500 attempts, and each lock/portal insertion calls `isSolvable` which iterates up to 1,000 times. This is a synchronous block of potentially 100k+ iterations on the JS thread.

**Impact:** First load of each level will stutter. The `levelCache` prevents repeated work, but each unique level freezes the UI once.

**Fix:** Move generation to a background task (e.g., `InteractionManager.runAfterInteractions`, a web worker polyfill, or pre-generate level data at build time into a JSON file).

### [MEDIUM] StarfieldBackground SVG on every screen
`StarfieldBackground` is used on Home, LevelSelect, Game, and Settings screens. Each mount creates:
- 80 static `<Circle>` elements in a `<Svg>`
- 20 animated `<Circle>` elements in a second `<Svg>` inside `<Animated.View>`
- One ongoing `withRepeat` Reanimated animation

The SVG viewbox uses `Dimensions.get("window")` at module level (line 12), so it won't update on orientation change (fine since the app is portrait-only). However, re-mounting this on every navigation adds overhead and the animation never stops while the screen is mounted.

**Fix:** The static stars SVG layer could be memoized as a single `React.memo` component with no props. The twinkle animation is light but could be paused when the screen is unfocused using `useFocusEffect`.

### [MEDIUM] HexBoard iterates tiles 3 times per render — `components/HexBoard.tsx:138–246`
For each render, `gameState.tiles` is iterated three times:
1. SVG static tiles (line 138)
2. TileView for timed tiles (line 158)
3. Pressable hitboxes (line 180)

With 55 tiles at level 300, this is 165 iterations per render. Combined with Reanimated-driven re-renders during animations (board rotation every 5 moves), this can cause dropped frames. Consider consolidating into a single pass or using `React.memo` on tile sub-components.

### [LOW] `@tanstack/react-query` included but not used for any app data
`QueryClientProvider` wraps the entire app in `App.tsx`, and `@tanstack/react-query` is imported in `lib/query-client.ts`. However, no `useQuery` or `useMutation` calls were found in any client component — all data is fetched via `AsyncStorage` hooks directly. This adds ~50KB to the bundle for no benefit.

**Fix:** Remove `@tanstack/react-query` from dependencies and the `QueryClientProvider` wrapper if no server queries are planned.

### [LOW] `ads.native.tsx` polling vs. event-driven ad state
The `WatchAdForCoinsButton` polls `rewardedAdLoaded` (a module-level boolean) every 1 second via `setInterval`. This works but creates unnecessary timer overhead. The `loadRewardedAd` function already attaches a `LOADED` event listener — that listener could call a callback or dispatch a state update instead.

---

## 7. app.json & package.json Issues

### `app.json`

| Issue | Severity | Detail |
|-------|----------|--------|
| Same AdMob App ID for iOS and Android | **CRITICAL** | `ca-app-pub-4872368743040147~5489056709` is assigned to both `iosAppId` and `androidAppId`. These must be different values from the AdMob console. |
| Missing `NSUserTrackingUsageDescription` | **HIGH** | App Store rejection risk. Add to `ios.infoPlist`. |
| `experiments.reactCompiler: true` | **MEDIUM** | The React Compiler is experimental. It may conflict with `react-native-reanimated` worklets and animated hooks that depend on specific render semantics. Monitor for animation glitches in production builds. |
| No explicit `buildNumber` | LOW | Relying on `eas.json` `autoIncrement: true`. This is fine for EAS builds but means you can't control the build number locally. |
| No `runtimeVersion` or `updates` config | LOW | If OTA updates (EAS Update) are planned, a `runtimeVersion` policy should be configured. Without it, `expo-updates` will use defaults that may cause update incompatibilities. |
| No `splash` top-level key | INFO | SDK 51+ handles this via the `expo-splash-screen` plugin, so this is fine. Just note that local `expo start` development may not show the splash correctly without the key. |
| No `backgroundColor` for adaptive icon (Android) | INFO | Android adaptive icon has a `backgroundColor` of `#0F172A`, which is good. iOS icon is a single PNG without a separate background — make sure the PNG itself includes appropriate padding/background for the icon grid. |

### `package.json`

| Issue | Severity | Detail |
|-------|----------|--------|
| `"name": "my-app"` | MEDIUM | Placeholder name. Should be `"hexa-out"` or similar. Not an App Store rejection issue, but it's included in some build metadata. |
| Server packages in `dependencies` | MEDIUM | `express`, `pg`, `drizzle-orm`, `drizzle-zod`, `ws`, `http-proxy-middleware`, `tsx` are all server-only tools listed under `dependencies`. Metro bundler should tree-shake them if they're not imported by client code, but they bloat `npm install` in CI and risk accidental client-side imports. Move to `devDependencies` or a separate `server/package.json`. |
| `tsx` in `dependencies` | MEDIUM | `tsx` is a TypeScript execution runtime for Node.js (used to run `server/index.ts`). It should be in `devDependencies`. |
| `drizzle-orm` and `drizzle-zod` in `dependencies` | MEDIUM | Database ORM packages used only by the server. If Metro ever resolves these into the bundle, they import Node.js built-ins (`fs`, `path`) and will crash. Move to `devDependencies`. |
| `@tanstack/react-query` in `dependencies` | LOW | Installed and wrapped at the app root but no queries are made. Adds unnecessary bundle weight (~50KB gzipped). Remove if unused. |
| `react-native-worklets: 0.5.1` with no semver prefix | LOW | Explicit pin without `^` or `~`. This is a transitive dependency of `react-native-reanimated`. If the reanimated version is updated, the worklets version may need to be updated manually. Either remove this explicit pin and let reanimated manage it, or keep the pin but document why. |
| `@types/node: 24.10.0` | LOW | Very recent Node.js type definitions. While unlikely to break, using an exact or tightly-bound version avoids unexpected changes from `npm install`. |
| `typescript: ~5.9.2` | LOW | TypeScript 5.9 is a very recent release. Verify that all tools (`drizzle-kit`, `eslint-config-expo`, `babel-preset-expo`) are compatible with this version before submitting. Run `tsc --noEmit` and check for any new strict-mode errors. |

---

## 8. Summary Table

| # | Issue | File(s) | Severity | App Store Risk |
|---|-------|---------|----------|----------------|
| 1 | Missing `NSUserTrackingUsageDescription` for AdMob ATT | `app.json` | **CRITICAL** | **REJECTION** |
| 2 | Same AdMob App ID for iOS and Android | `app.json` | **CRITICAL** | **REJECTION** / Revenue loss |
| 3 | Stale closure in `setLivesLostThisLevel` | `hooks/useGameState.ts:241` | HIGH | Game state corruption |
| 4 | Level generation blocks UI thread on first load | `game/levels.ts:145–301` | HIGH | User experience / possible ANR |
| 5 | O(n²) level number lookup in LevelSelectScreen | `screens/LevelSelectScreen.tsx:60` | HIGH | Slow screen load |
| 6 | `setTimeout` captures stale `gameState` mid-animation | `hooks/useGameState.ts:262–293` | MEDIUM | Board glitch |
| 7 | Mid-file import in `useGameState.ts` | `hooks/useGameState.ts:41` | MEDIUM | Code quality |
| 8 | `useMemo` dep uses computed boolean expression | `components/HexBoard.tsx:92` | MEDIUM | ESLint warning / logic |
| 9 | `package.json` name is `"my-app"` | `package.json` | MEDIUM | Professionalism |
| 10 | Server deps (`express`, `pg`, `drizzle-*`, `tsx`) in `dependencies` | `package.json` | MEDIUM | Bundle risk |
| 11 | `experiments.reactCompiler: true` in production | `app.json` | MEDIUM | Reanimated compatibility risk |
| 12 | Polling for ad load readiness (1s interval) | `utils/ads.native.tsx:215` | LOW | Minor perf |
| 13 | StarfieldBackground SVG re-created on every screen mount | `components/StarfieldBackground.tsx` | LOW | Minor perf |
| 14 | HexBoard iterates tiles 3× per render | `components/HexBoard.tsx` | LOW | Minor perf |
| 15 | `@tanstack/react-query` loaded but unused | `package.json`, `client/App.tsx` | LOW | Bundle size |
| 16 | `getLevelIndex` returns -1 for unknown IDs | `game/levels.ts:326` | LOW | Shows "Level 0" UI |
| 17 | Unused `statDivider` style in VictoryScreen | `screens/VictoryScreen.tsx:228` | LOW | Dead code |
| 18 | No `runtimeVersion` / OTA update config | `app.json` | LOW | Future OTA risk |
| 19 | `react-native-worklets` pinned without semver prefix | `package.json` | LOW | Dependency management |
| 20 | Privacy Manifest (`PrivacyInfo.xcprivacy`) not verified | Build config | LOW | iOS 17+ requirement |

---

## Pre-Submission Checklist

Before submitting to App Store Connect:

- [ ] Add `NSUserTrackingUsageDescription` to `app.json` → `ios.infoPlist`
- [ ] Obtain and set the correct iOS-specific AdMob App ID (different from Android)
- [ ] Run `npx expo-doctor` to check SDK compatibility and privacy manifest status
- [ ] Run `tsc --noEmit` and fix any TypeScript errors
- [ ] Run `npx expo lint` and resolve ESLint warnings
- [ ] Test on a physical iOS device with a production build (`eas build --platform ios --profile production`)
- [ ] Verify AdMob test ads appear correctly in development build before testing production ad units
- [ ] Move server-only packages to `devDependencies` or a server workspace
- [ ] Update `package.json` `"name"` from `"my-app"` to `"hexa-out"`
- [ ] Consider pre-generating levels into a JSON file to eliminate on-demand generation lag
- [ ] Verify App Store Connect listing has the required Privacy Nutrition Labels for data collected by AdMob
