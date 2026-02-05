import { LevelData, TileData, Direction } from "./types";
import { hexKey, DIRECTIONS, NEIGHBORS } from "./hexMath";

function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function getDifficultyParams(levelNum: number) {
  const targetCount = Math.min(7 + Math.floor(levelNum / 4), 50);
  
  if (levelNum <= 20) {
    return { targetCount, lockChance: 0, iceChance: levelNum >= 15 ? 0.1 : 0, portalPairs: 0 };
  } else if (levelNum <= 70) {
    return { targetCount, lockChance: 0.05, iceChance: 0.15, portalPairs: 0 };
  } else if (levelNum <= 150) {
    return { targetCount, lockChance: 0.15, iceChance: 0.2, portalPairs: 0 };
  } else if (levelNum <= 200) {
    return { targetCount, lockChance: 0.2, iceChance: 0.25, portalPairs: 0 };
  } else {
    const portalPairs = Math.min(3, Math.floor((levelNum - 200) / 30) + 1);
    return { targetCount, lockChance: 0.15, iceChance: 0.2, portalPairs };
  }
}

function getOppositeDirection(dir: Direction): Direction {
  return ((dir + 3) % 6) as Direction;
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
  const maxAttempts = params.targetCount * 50;
  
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
    
    const exitDir = getOppositeDirection(neighborDir as Direction);
    
    let blocked = false;
    const dirVec = DIRECTIONS[exitDir];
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
    
    if (blocked) {
      const altDirSeed = seededRandom(tileSeed + 2);
      const altDir = Math.floor(altDirSeed * 6) as Direction;
      const altDirVec = DIRECTIONS[altDir];
      let altBlocked = false;
      checkQ = newQ + altDirVec.q;
      checkR = newR + altDirVec.r;
      for (let step = 0; step < 20; step++) {
        if (occupied.has(hexKey(checkQ, checkR))) {
          altBlocked = true;
          break;
        }
        checkQ += altDirVec.q;
        checkR += altDirVec.r;
      }
      
      if (!altBlocked) {
        const rand1 = seededRandom(tileSeed + 3);
        const rand2 = seededRandom(tileSeed + 4);
        const isLocked = tiles.length >= 2 && rand1 < params.lockChance;
        const isIce = !isLocked && rand2 < params.iceChance;
        
        tiles.push({
          q: newQ,
          r: newR,
          direction: altDir,
          hits: isIce ? 2 : 1,
          isLocked,
        });
        occupied.add(newKey);
      }
    } else {
      const rand1 = seededRandom(tileSeed + 3);
      const rand2 = seededRandom(tileSeed + 4);
      const isLocked = tiles.length >= 2 && rand1 < params.lockChance;
      const isIce = !isLocked && rand2 < params.iceChance;
      
      tiles.push({
        q: newQ,
        r: newR,
        direction: exitDir,
        hits: isIce ? 2 : 1,
        isLocked,
      });
      occupied.add(newKey);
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
  const portalIds = new Set(level.tiles.filter(t => t.portalId).map(t => t.portalId));
  
  console.log(`[DEV] Level ${idx + 1}: ${level.name}`);
  console.log(`  Tiles: ${level.tiles.length}, Ice: ${iceTileCount}, Locked: ${lockedTileCount}, Portals: ${portalIds.size * 2}`);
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
  
  if (levelNum <= 10) return "Tutorial";
  if (levelNum <= 50) return "Easy";
  if (levelNum <= 100) return "Medium";
  if (levelNum <= 150) return "Hard";
  if (levelNum <= 200) return "Expert";
  return "Master";
}

export function clearLevelCache(): void {
  levelCache.clear();
}
