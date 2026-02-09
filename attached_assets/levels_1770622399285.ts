import { LevelData, TileData, Direction } from "./types";
import { hexKey, DIRECTIONS, NEIGHBORS } from "./hexMath";

function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function getDifficultyParams(levelNum: number) {
  // Start at level 115's difficulty (previously mid-range) and scale up
  // Base tile count starts higher and increases more aggressively
  const targetCount = Math.min(35 + Math.floor(levelNum / 2), 60);
  
  if (levelNum <= 15) {
    // Early levels: Start with moderate challenge (old level 115 difficulty)
    // Introduce 1-2 timed tiles early for urgency
    return { targetCount, lockChance: 0.12, iceChance: 0.2, portalPairs: 0, timedTileCount: levelNum >= 5 ? 1 : 0 };
  } else if (levelNum <= 40) {
    // Ramp up: Increase locked tiles and add more timed tiles
    return { targetCount, lockChance: 0.18, iceChance: 0.25, portalPairs: 0, timedTileCount: 2 };
  } else if (levelNum <= 80) {
    // Mid-range: Introduce portals, maintain high difficulty, more timed tiles
    const portalPairs = Math.min(2, Math.floor((levelNum - 40) / 20) + 1);
    return { targetCount, lockChance: 0.22, iceChance: 0.3, portalPairs, timedTileCount: 3 };
  } else if (levelNum <= 150) {
    // Advanced: More portals, maximum mechanical complexity, increase timed tiles
    const portalPairs = Math.min(4, Math.floor((levelNum - 80) / 20) + 2);
    return { targetCount, lockChance: 0.25, iceChance: 0.35, portalPairs, timedTileCount: 4 };
  } else {
    // Expert: Extreme challenge with all mechanics, maximum timed tiles
    const portalPairs = Math.min(5, Math.floor((levelNum - 150) / 25) + 3);
    return { targetCount, lockChance: 0.28, iceChance: 0.4, portalPairs, timedTileCount: 5 };
  }
}

function canTileExit(tile: TileData, allTiles: TileData[], excludeIds: Set<number> = new Set()): boolean {
  const direction = tile.direction ?? 0;
  const dir = DIRECTIONS[direction];
  let q = tile.q + dir.q;
  let r = tile.r + dir.r;
  
  for (let step = 0; step < 20; step++) {
    const blockingIdx = allTiles.findIndex((t, i) => !excludeIds.has(i) && t.q === q && t.r === r);
    if (blockingIdx !== -1) {
      return false;
    }
    q += dir.q;
    r += dir.r;
  }
  return true;
}

function isSolvable(tiles: TileData[]): boolean {
  const remaining = tiles.filter(t => !t.isLocked);
  if (remaining.length === 0) return true;
  
  const removedIndices = new Set<number>();
  const lockedIndices = new Set<number>();
  tiles.forEach((t, i) => {
    if (t.isLocked) lockedIndices.add(i);
  });
  
  let changed = true;
  while (changed && remaining.length > removedIndices.size) {
    changed = false;
    for (let i = 0; i < tiles.length; i++) {
      if (lockedIndices.has(i) || removedIndices.has(i)) continue;
      
      const tile = tiles[i];
      const excludeSet = new Set([...removedIndices]);
      if (canTileExit(tile, tiles, excludeSet)) {
        removedIndices.add(i);
        changed = true;
      }
    }
  }
  
  return removedIndices.size === remaining.length;
}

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
    for (let p = 0; p < params.portalPairs && available.length >= 2; p++) {
      const idx1 = p * 2;
      const idx2 = p * 2 + 1;
      if (idx1 < available.length && idx2 < available.length) {
        available[idx1].portalId = `portal_${levelNum}_${p}`;
        available[idx2].portalId = `portal_${levelNum}_${p}`;
      }
    }
  }
  
  // Add timed tiles - tiles that must be removed within a time limit
  if (params.timedTileCount > 0) {
    // Select non-locked, non-portal, regular (1-hit) tiles for timing
    const availableForTiming = tiles.filter(t => 
      !t.isLocked && 
      !t.portalId && 
      (t.hits ?? 1) === 1
    );
    
    // Shuffle and select tiles for timing
    const timedCount = Math.min(params.timedTileCount, availableForTiming.length);
    for (let i = 0; i < timedCount; i++) {
      const timedSeed = seed + i * 777;
      const idx = Math.floor(seededRandom(timedSeed) * availableForTiming.length);
      
      if (availableForTiming[idx] && !availableForTiming[idx].isTimed) {
        availableForTiming[idx].isTimed = true;
        // Timer duration: 10-15 seconds based on level difficulty
        // Earlier levels get more time, later levels less time
        const baseTime = levelNum <= 40 ? 15 : levelNum <= 100 ? 12 : 10;
        availableForTiming[idx].timerSeconds = baseTime + Math.floor(seededRandom(timedSeed + 1) * 5);
      }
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

export function getLevelMetrics(levelId: string) {
  return undefined;
}

export function logLevelMetrics(levelId: string): void {
  const level = getLevelById(levelId);
  if (!level) {
    console.log(`[DEV] Level ${levelId} not found`);
    return;
  }
  
  const idx = getLevelIndex(levelId);
  const iceTileCount = level.tiles.filter(t => (t.hits ?? 1) > 1).length;
  const lockedTileCount = level.tiles.filter(t => t.isLocked).length;
  const timedTileCount = level.tiles.filter(t => t.isTimed).length;
  const portalIds = new Set(level.tiles.filter(t => t.portalId).map(t => t.portalId));
  
  console.log(`[DEV] Level ${idx + 1}: ${level.name}`);
  console.log(`  Tiles: ${level.tiles.length}, Ice: ${iceTileCount}, Locked: ${lockedTileCount}, Timed: ${timedTileCount}, Portals: ${portalIds.size * 2}`);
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
