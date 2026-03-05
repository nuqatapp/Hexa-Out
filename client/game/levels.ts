import { LevelData, TileData, Direction } from "./types";
import { hexKey, DIRECTIONS, NEIGHBORS } from "./hexMath";

// ─── SEEDED RNG ───────────────────────────────────────────────────────────────

function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

// ─── DIFFICULTY PARAMETERS ───────────────────────────────────────────────────
// Maps a level number to tile count, lock/ice/portal/timer generation rates.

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
// Lightweight iterative check used during generation to ensure levels remain
// solvable after adding locks, portals, and timed tiles.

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

function hasAdjacentLock(q: number, r: number, tiles: TileData[]): boolean {
  for (const n of NEIGHBORS) {
    const nKey = hexKey(q + n.q, r + n.r);
    for (const t of tiles) {
      if (t.isLocked && hexKey(t.q, t.r) === nKey) return true;
    }
  }
  return false;
}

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
// Grows a connected hex cluster from a seed, then applies difficulty features
// (ice tiles, locks, portal pairs, timed tiles) while verifying solvability.

function generateProceduralLevel(levelNum: number): LevelData {
  const params = getDifficultyParams(levelNum);
  const seed = levelNum * 12345;
  
  const tiles: TileData[] = [];
  const occupied = new Set<string>();
  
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
  
  while (tiles.length < params.targetCount && attempts < maxAttempts) {
    attempts++;
    const tileSeed = seed + attempts * 137;
    
    const existingIdx = Math.floor(seededRandom(tileSeed) * tiles.length);
    const existing = tiles[existingIdx];
    
    const neighborDir = Math.floor(seededRandom(tileSeed + 1) * 6);
    const neighbor = NEIGHBORS[neighborDir];
    const newQ = existing.q + neighbor.q;
    const newR = existing.r + neighbor.r;
    const newKey = hexKey(newQ, newR);
    
    if (occupied.has(newKey)) continue;
    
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
  
  if (params.lockChance > 0) {
    const lockCount = Math.floor(tiles.length * params.lockChance);
    let lockedSoFar = 0;
    
    for (let i = 2; i < tiles.length && lockedSoFar < lockCount; i++) {
      const lockSeed = seed + i * 999;
      if (seededRandom(lockSeed) < 0.5) {
        if (hasAdjacentLock(tiles[i].q, tiles[i].r, tiles)) continue;

        tiles[i].isLocked = true;
        tiles[i].hits = 1;
        
        if (!isSolvable(tiles)) {
          tiles[i].isLocked = false;
        } else {
          lockedSoFar++;
        }
      }
    }
  }
  
  if (params.portalPairs > 0) {
    const available = tiles.filter(t => !t.isLocked && (t.hits ?? 1) === 1);
    const shuffled = [...available];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(seededRandom(seed + i * 5555) * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    
    let pairsMade = 0;
    for (let p = 0; p < params.portalPairs && shuffled.length >= 2; p++) {
      const idx1 = p * 2;
      const idx2 = p * 2 + 1;
      if (idx1 >= shuffled.length || idx2 >= shuffled.length) break;
      
      const portalId = `portal_${levelNum}_${p}`;
      shuffled[idx1].portalId = portalId;
      shuffled[idx2].portalId = portalId;

      if (!isSolvable(tiles)) {
        shuffled[idx1].portalId = undefined;
        shuffled[idx2].portalId = undefined;
      } else {
        pairsMade++;
      }
    }
  }
  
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
    shortestMoves: tiles.filter(t => !t.isLocked).length,
  };
}

// ─── LEVEL CACHE & LOOKUP ────────────────────────────────────────────────────

const levelCache = new Map<string, LevelData>();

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

export function getLevelIndex(levelId: string): number {
  const match = levelId.match(/^level_(\d+)$/);
  if (match) {
    return parseInt(match[1], 10) - 1;
  }
  return -1;
}

export function getTotalLevelCount(): number {
  return 300;
}

// ─── LEVEL CATALOGUE & METADATA HELPERS ─────────────────────────────────────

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


export function calculateStars(playerMoves: number, shortestMoves: number): 1 | 2 | 3 {
  if (playerMoves <= shortestMoves + 1) return 3;
  if (playerMoves <= shortestMoves + 3) return 2;
  return 1;
}

export function getNextLevel(currentLevelId: string): LevelData | undefined {
  const currentIndex = getLevelIndex(currentLevelId);
  if (currentIndex >= 0 && currentIndex < 299) {
    return getLevelById(`level_${currentIndex + 2}`);
  }
  return undefined;
}

export function getLevelCategory(levelId: string): string {
  const index = getLevelIndex(levelId);
  const levelNum = index + 1;
  
  if (levelNum <= 15) return "Challenging";
  if (levelNum <= 40) return "Difficult";
  if (levelNum <= 80) return "Hard";
  if (levelNum <= 150) return "Expert";
  return "Master";
}

export function clearLevelCache(): void {
  levelCache.clear();
}
