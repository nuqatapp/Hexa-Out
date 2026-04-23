import { LevelData, TileData, Direction } from "./types";
import { hexKey, DIRECTIONS, NEIGHBORS } from "./hexMath";

// ─── SEEDED RNG ───────────────────────────────────────────────────────────────
// A simple deterministic PRNG based on sin(). Given the same seed it always
// returns the same sequence, which makes level generation reproducible across
// devices and sessions without storing level data.

/**
 * Returns a pseudo-random float in [0, 1) for a given integer seed.
 * Not cryptographically secure; intended only for deterministic level generation.
 *
 * @param seed - Integer seed value.
 * @returns Float in [0, 1).
 */
function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

// ─── DIFFICULTY PARAMETERS ───────────────────────────────────────────────────

/**
 * Returns the generation parameters for a given level number.
 *
 * Parameters control:
 * - `targetCount`     – target number of tiles on the board (capped at 55).
 * - `lockChance`      – probability that an eligible tile becomes locked.
 * - `iceChance`       – probability that a new tile is placed as an ice tile (hits=2).
 * - `portalPairs`     – number of portal pairs to attempt (0 for early levels).
 * - `timedTileCount`  – number of timed countdown tiles to add.
 *
 * Difficulty bands:
 * | Levels   | Label       | Lock  | Ice  | Portals | Timers |
 * |----------|-------------|-------|------|---------|--------|
 * | 1–15     | Challenging | 10%   | 18%  | 0       | 0–1    |
 * | 16–40    | Difficult   | 14%   | 22%  | 0       | 2      |
 * | 41–80    | Hard        | 18%   | 25%  | 1–2     | 3      |
 * | 81–150   | Expert      | 20%   | 28%  | 1–3     | 4      |
 * | 151–300  | Master      | 22%   | 30%  | 2–4     | 5      |
 */
function getDifficultyParams(levelNum: number) {
  const targetCount = Math.min(30 + Math.floor(levelNum / 2), 55);
  
  if (levelNum <= 15) {
    return { targetCount, lockChance: 0.10, iceChance: 0.18, portalPairs: 0, timedTileCount: levelNum >= 5 ? 1 : 0 };
  } else if (levelNum <= 40) {
    return { targetCount, lockChance: 0.14, iceChance: 0.22, portalPairs: 0, timedTileCount: 2 };
  } else if (levelNum <= 80) {
    const portalPairs = Math.min(2, Math.floor((levelNum - 40) / 20) + 1);
    return { targetCount, lockChance: 0.18, iceChance: 0.25, portalPairs, timedTileCount: 3 };
  } else if (levelNum <= 150) {
    const portalPairs = Math.min(3, Math.floor((levelNum - 80) / 25) + 1);
    return { targetCount, lockChance: 0.20, iceChance: 0.28, portalPairs, timedTileCount: 4 };
  } else {
    const portalPairs = Math.min(4, Math.floor((levelNum - 150) / 30) + 2);
    return { targetCount, lockChance: 0.22, iceChance: 0.30, portalPairs, timedTileCount: 5 };
  }
}

// ─── SOLVABILITY CHECK (FOR GENERATION) ──────────────────────────────────────
// A lightweight greedy solver used exclusively during level generation to verify
// that a candidate board can be fully cleared. It is NOT used at runtime —
// gameplay uses the full move engine in rules.ts.
//
// The solver iteratively removes any tile whose exit path is currently clear,
// repeating until no more tiles can be removed or the board is empty.
// If all non-locked tiles are removed, the level is solvable.
//
// NOTE: This is a greedy forward pass, not an exhaustive BFS. It will correctly
// identify straightforward orderings but may occasionally mark a solvable level
// as unsolvable if an optimal order requires a non-greedy sequence. In practice
// this is acceptable during generation because such levels are simply skipped.

/**
 * Returns true if tile's exit path is clear given the current `occupied` set.
 *
 * @param tile     - The candidate tile.
 * @param occupied - Set of hexKey strings for all currently occupied cells.
 * @returns true if no occupied cell lies along the tile's exit ray (up to 20 steps).
 */
function canTileExitFromOccupied(tile: TileData, occupied: Set<string>): boolean {
  const direction = tile.direction ?? 0;
  const dir = DIRECTIONS[direction];
  let q = tile.q + dir.q;
  let r = tile.r + dir.r;
  for (let step = 0; step < 20; step++) {
    if (occupied.has(hexKey(q, r))) return false;
    q += dir.q;
    r += dir.r;
  }
  return true;
}

/**
 * Returns true if every tile in a portal group can exit simultaneously.
 * Portal tiles ignore each other's positions (they exit together, so they
 * don't block one another), but are blocked by all other occupied cells.
 *
 * @param groupIndices - Indices into `tiles[]` for this portal group.
 * @param tiles        - Full tile array.
 * @param occupied     - Set of hexKey strings for all occupied cells.
 * @returns true if every member of the group has a clear exit path.
 */
function canPortalGroupExit(groupIndices: number[], tiles: TileData[], occupied: Set<string>): boolean {
  const groupPositions = new Set(groupIndices.map(idx => hexKey(tiles[idx].q, tiles[idx].r)));

  for (const idx of groupIndices) {
    const tile = tiles[idx];
    const direction = tile.direction ?? 0;
    const dir = DIRECTIONS[direction];
    let q = tile.q + dir.q;
    let r = tile.r + dir.r;
    let blocked = false;
    for (let step = 0; step < 20; step++) {
      const key = hexKey(q, r);
      if (occupied.has(key) && !groupPositions.has(key)) {
        blocked = true;
        break;
      }
      q += dir.q;
      r += dir.r;
    }
    if (blocked) return false;
  }
  return true;
}

/**
 * Returns true if any tile in the current array is locked and adjacent to (q, r).
 * Used during lock placement to prevent two locked tiles from being placed
 * next to each other, which could create impassable walls.
 *
 * @param q     - q coordinate of the candidate cell.
 * @param r     - r coordinate of the candidate cell.
 * @param tiles - Current tile array.
 */
function hasAdjacentLock(q: number, r: number, tiles: TileData[]): boolean {
  for (const n of NEIGHBORS) {
    const nKey = hexKey(q + n.q, r + n.r);
    for (const t of tiles) {
      if (t.isLocked && hexKey(t.q, t.r) === nKey) return true;
    }
  }
  return false;
}

/**
 * Greedy solvability check for generation-time validation.
 *
 * Iteratively removes any tile whose exit path is currently unobstructed
 * (respecting portal group rules) until no further progress can be made.
 * A level is considered solvable if all non-locked tiles can be removed.
 *
 * Runs for a maximum of 1000 iterations to prevent infinite loops in
 * degenerate configurations.
 *
 * @param tiles - Candidate tile array (may be partially locked/portalled).
 * @returns true if all non-locked tiles can be cleared in some order.
 */
function isSolvable(tiles: TileData[]): boolean {
  const remaining = tiles.filter(t => !t.isLocked);
  if (remaining.length === 0) return true;

  const occupied = new Set<string>();
  const removedIndices = new Set<number>();
  const lockedIndices = new Set<number>();

  tiles.forEach((t, i) => {
    if (t.isLocked) lockedIndices.add(i);
    occupied.add(hexKey(t.q, t.r));
  });

  // Group portal tiles by portalId for group-exit checks.
  const portalGroups = new Map<string, number[]>();
  tiles.forEach((t, i) => {
    if (t.portalId && !t.isLocked) {
      if (!portalGroups.has(t.portalId)) portalGroups.set(t.portalId, []);
      portalGroups.get(t.portalId)!.push(i);
    }
  });

  let changed = true;
  let iterations = 0;
  const maxIterations = 1000;
  while (changed && remaining.length > removedIndices.size && iterations < maxIterations) {
    changed = false;
    iterations++;
    for (let i = 0; i < tiles.length; i++) {
      if (lockedIndices.has(i) || removedIndices.has(i)) continue;

      const tile = tiles[i];

      if (tile.portalId) {
        const group = portalGroups.get(tile.portalId);
        if (!group) continue;
        const activeGroup = group.filter(idx => !removedIndices.has(idx));
        if (activeGroup.length === 0) continue;
        if (canPortalGroupExit(activeGroup, tiles, occupied)) {
          for (const idx of activeGroup) {
            removedIndices.add(idx);
            occupied.delete(hexKey(tiles[idx].q, tiles[idx].r));
          }
          changed = true;
        }
      } else {
        if (canTileExitFromOccupied(tile, occupied)) {
          removedIndices.add(i);
          occupied.delete(hexKey(tile.q, tile.r));
          changed = true;
        }
      }
    }
  }

  return removedIndices.size === remaining.length;
}

// ─── PROCEDURAL LEVEL GENERATOR ──────────────────────────────────────────────

/**
 * Generates a deterministic level for the given level number.
 *
 * Generation pipeline (in order):
 *
 * 1. **Cluster growth** – Starting from (0,0), a connected hex cluster is grown
 *    by repeatedly picking a random existing tile and placing a new tile in one
 *    of its free neighbouring cells. Each new tile gets a direction that points
 *    toward the board edge (opposite of the direction it came from, with fallback
 *    rotations). Ice tiles are placed with probability `iceChance`.
 *
 * 2. **Lock placement** – A fraction (`lockChance`) of tiles are converted to
 *    locked obstacles. No two locks may be adjacent, and each candidate is
 *    validated with isSolvable() before being committed.
 *
 * 3. **Portal pairing** – Non-locked, non-ice tiles are shuffled and paired.
 *    Each pair is validated with isSolvable(); invalid pairs are discarded.
 *
 * 4. **Timed tiles** – A number of non-locked, non-portal, non-ice tiles
 *    receive countdown timers. Timer duration decreases with level number:
 *    60–70s (levels ≤40), 50–60s (levels ≤100), 40–50s (levels >100).
 *
 * 5. **Final solvability guard** – If the combined board is still unsolvable,
 *    locked tiles are removed one-by-one (in reverse order) until solvable.
 *
 * NOTE: `shortestMoves` is set to the count of non-locked tiles as a placeholder.
 * This is an approximation; the true shortest solution is not computed here
 * because running a full BFS solver on every generation call would be too slow.
 *
 * @param levelNum - Level number (1–300). Determines seed and difficulty params.
 * @returns A LevelData object ready for initializeLevel().
 */
function generateProceduralLevel(levelNum: number): LevelData {
  const params = getDifficultyParams(levelNum);
  const seed = levelNum * 12345;
  
  const tiles: TileData[] = [];
  const occupied = new Set<string>();
  
  // Place the first tile at the origin with a random direction.
  const firstTileSeed = seededRandom(seed);
  const firstDir = Math.floor(firstTileSeed * 6) as Direction;
  tiles.push({
    q: 0,
    r: 0,
    direction: firstDir,
    hits: 1,
    isLocked: false,
  });
  occupied.add(hexKey(0, 0));
  
  let attempts = 0;
  const maxAttempts = params.targetCount * 100;
  
  // ── Phase 1: Cluster growth ──────────────────────────────────────────────
  while (tiles.length < params.targetCount && attempts < maxAttempts) {
    attempts++;
    const tileSeed = seed + attempts * 137;
    
    // Pick a random existing tile and a random neighbour direction.
    const existingIdx = Math.floor(seededRandom(tileSeed) * tiles.length);
    const existing = tiles[existingIdx];
    
    const neighborDir = Math.floor(seededRandom(tileSeed + 1) * 6);
    const neighbor = NEIGHBORS[neighborDir];
    const newQ = existing.q + neighbor.q;
    const newR = existing.r + neighbor.r;
    const newKey = hexKey(newQ, newR);
    
    if (occupied.has(newKey)) continue;
    
    // Try directions starting from "away from origin" (neighborDir + 3),
    // rotating clockwise until a clear exit direction is found.
    for (let dirAttempt = 0; dirAttempt < 6; dirAttempt++) {
      const testDir = ((neighborDir + 3 + dirAttempt) % 6) as Direction;
      const dirVec = DIRECTIONS[testDir];
      
      let blocked = false;
      let checkQ = newQ + dirVec.q;
      let checkR = newR + dirVec.r;
      for (let step = 0; step < 20; step++) {
        if (occupied.has(hexKey(checkQ, checkR))) {
          blocked = true;
          break;
        }
        checkQ += dirVec.q;
        checkR += dirVec.r;
      }
      
      if (!blocked) {
        const rand2 = seededRandom(tileSeed + 4);
        const isIce = rand2 < params.iceChance;
        
        tiles.push({
          q: newQ,
          r: newR,
          direction: testDir,
          hits: isIce ? 2 : 1,
          isLocked: false,
        });
        occupied.add(newKey);
        break;
      }
    }
  }
  
  // ── Phase 2: Lock placement ──────────────────────────────────────────────
  // Skip the first 2 tiles (origin + first placed) to ensure the board is
  // always reachable from the start.
  if (params.lockChance > 0) {
    const lockCount = Math.floor(tiles.length * params.lockChance);
    let lockedSoFar = 0;
    
    for (let i = 2; i < tiles.length && lockedSoFar < lockCount; i++) {
      const lockSeed = seed + i * 999;
      if (seededRandom(lockSeed) < 0.5) {
        if (hasAdjacentLock(tiles[i].q, tiles[i].r, tiles)) continue;

        tiles[i].isLocked = true;
        tiles[i].hits = 1;
        
        // Roll back if locking this tile makes the level unsolvable.
        if (!isSolvable(tiles)) {
          tiles[i].isLocked = false;
        } else {
          lockedSoFar++;
        }
      }
    }
  }
  
  // ── Phase 3: Portal pairing ──────────────────────────────────────────────
  // Only pair single-hit, non-locked tiles; ice tiles are excluded because
  // portal + ice behaviour is intentionally unsupported.
  if (params.portalPairs > 0) {
    const available = tiles.filter(t => !t.isLocked && (t.hits ?? 1) === 1);
    const shuffled = [...available];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(seededRandom(seed + i * 5555) * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    
    for (let p = 0; p < params.portalPairs && shuffled.length >= 2; p++) {
      const idx1 = p * 2;
      const idx2 = p * 2 + 1;
      if (idx1 >= shuffled.length || idx2 >= shuffled.length) break;
      
      const portalId = `portal_${levelNum}_${p}`;
      shuffled[idx1].portalId = portalId;
      shuffled[idx2].portalId = portalId;

      // Remove the pair if it makes the level unsolvable.
      if (!isSolvable(tiles)) {
        shuffled[idx1].portalId = undefined;
        shuffled[idx2].portalId = undefined;
      }
    }
  }
  
  // ── Phase 4: Timed tiles ─────────────────────────────────────────────────
  if (params.timedTileCount > 0) {
    const availableForTiming = tiles.filter(t => 
      !t.isLocked && 
      !t.portalId && 
      (t.hits ?? 1) === 1
    );
    
    const timedCount = Math.min(params.timedTileCount, availableForTiming.length);
    for (let i = 0; i < timedCount; i++) {
      const timedSeed = seed + i * 777;
      const idx = Math.floor(seededRandom(timedSeed) * availableForTiming.length);
      
      if (availableForTiming[idx] && !availableForTiming[idx].isTimed) {
        availableForTiming[idx].isTimed = true;
        const baseTime = levelNum <= 40 ? 60 : levelNum <= 100 ? 50 : 40;
        availableForTiming[idx].timerSeconds = baseTime + Math.floor(seededRandom(timedSeed + 1) * 10);
      }
    }
  }
  
  // ── Phase 5: Final solvability guard ────────────────────────────────────
  // If the assembled board is unsolvable (rare, usually caused by combined
  // lock + portal interactions), remove locked tiles one by one in reverse
  // order until solvability is restored.
  if (!isSolvable(tiles)) {
    const lockedIndices = tiles
      .map((t, i) => ({ t, i }))
      .filter(({ t }) => t.isLocked)
      .map(({ i }) => i)
      .reverse();
    
    for (const idx of lockedIndices) {
      tiles[idx].isLocked = false;
      if (isSolvable(tiles)) break;
    }
  }
  
  return {
    id: `level_${levelNum}`,
    name: `Level ${levelNum}`,
    tier: Math.ceil(levelNum / 50),
    tiles,
    // NOTE: shortestMoves is an approximation (non-locked tile count).
    // The true optimal move count is not computed here to keep generation fast.
    shortestMoves: tiles.filter(t => !t.isLocked).length,
  };
}

// ─── LEVEL CACHE & LOOKUP ────────────────────────────────────────────────────
// Levels are generated on first access and stored in a module-level cache so
// repeated calls to getLevelById() for the same level are instant.

const levelCache = new Map<string, LevelData>();

/**
 * Returns the LevelData for the given level ID, generating it on first access.
 *
 * Level IDs follow the pattern "level_N" where N is 1–300. The level is
 * deterministically generated from N using a seeded RNG, so it is identical
 * across all devices and sessions without any server calls.
 *
 * @param levelId - Level identifier string, e.g. "level_42".
 * @returns The LevelData for that level, or undefined if the ID is invalid.
 */
export function getLevelById(levelId: string): LevelData | undefined {
  if (levelCache.has(levelId)) {
    return levelCache.get(levelId);
  }
  
  const match = levelId.match(/^level_(\d+)$/);
  if (match) {
    const levelNum = parseInt(match[1], 10);
    if (levelNum >= 1 && levelNum <= 300) {
      const level = generateProceduralLevel(levelNum);
      levelCache.set(levelId, level);
      return level;
    }
  }
  
  return undefined;
}

/**
 * Returns the 0-based index of a level from its ID.
 * E.g. "level_1" → 0, "level_300" → 299.
 *
 * @param levelId - Level identifier string.
 * @returns 0-based index, or -1 if the ID is not a valid level ID.
 */
export function getLevelIndex(levelId: string): number {
  const match = levelId.match(/^level_(\d+)$/);
  if (match) {
    return parseInt(match[1], 10) - 1;
  }
  return -1;
}

/**
 * Returns the total number of levels in the game.
 */
export function getTotalLevelCount(): number {
  return 300;
}

// ─── LEVEL CATALOGUE & METADATA HELPERS ─────────────────────────────────────

// Lightweight stub array used by level-select UI and progress hooks.
// Each entry contains only the metadata needed for list rendering —
// tiles are intentionally empty to avoid generating all 300 levels at startup.
// Full tile data is loaded on demand via getLevelById().
export const allLevels: LevelData[] = [];
for (let i = 1; i <= 300; i++) {
  allLevels.push({
    id: `level_${i}`,
    name: `Level ${i}`,
    tier: Math.ceil(i / 50),
    tiles: [],
    shortestMoves: 0,
  });
}

/**
 * Calculates the star rating (1–3) for a completed level.
 *
 * Thresholds (relative to shortestMoves):
 * - 3 stars: playerMoves ≤ shortestMoves + 1  (near-optimal)
 * - 2 stars: playerMoves ≤ shortestMoves + 3
 * - 1 star:  otherwise
 *
 * NOTE: shortestMoves is currently an approximation (non-locked tile count),
 * so star thresholds may be slightly loose for complex levels.
 *
 * @param playerMoves   - Number of moves the player used.
 * @param shortestMoves - Baseline move count from the level definition.
 * @returns Star rating as 1, 2, or 3.
 */
export function calculateStars(playerMoves: number, shortestMoves: number): 1 | 2 | 3 {
  if (playerMoves <= shortestMoves + 1) return 3;
  if (playerMoves <= shortestMoves + 3) return 2;
  return 1;
}

/**
 * Returns the LevelData for the level immediately after `currentLevelId`.
 * Returns undefined if `currentLevelId` is the last level (level_300).
 *
 * @param currentLevelId - ID of the level the player just completed.
 * @returns Next LevelData, or undefined if at the end of the campaign.
 */
export function getNextLevel(currentLevelId: string): LevelData | undefined {
  const currentIndex = getLevelIndex(currentLevelId);
  if (currentIndex >= 0 && currentIndex < 299) {
    return getLevelById(`level_${currentIndex + 2}`);
  }
  return undefined;
}

/**
 * Returns the human-readable difficulty category for a level.
 *
 * | Range    | Category    |
 * |----------|-------------|
 * | 1–15     | Challenging |
 * | 16–40    | Difficult   |
 * | 41–80    | Hard        |
 * | 81–150   | Expert      |
 * | 151–300  | Master      |
 *
 * @param levelId - Level identifier string.
 * @returns Difficulty category string.
 */
export function getLevelCategory(levelId: string): string {
  const index = getLevelIndex(levelId);
  const levelNum = index + 1;
  
  if (levelNum <= 15) return "Challenging";
  if (levelNum <= 40) return "Difficult";
  if (levelNum <= 80) return "Hard";
  if (levelNum <= 150) return "Expert";
  return "Master";
}

/**
 * Clears the in-memory level cache. Useful in tests or after dev-time
 * generation changes to force levels to be regenerated on next access.
 */
export function clearLevelCache(): void {
  levelCache.clear();
}
