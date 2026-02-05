import { LevelData, TileData } from "./types";
import { hexKey, NEIGHBORS } from "./hexMath";

function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function getDifficultyParams(levelNum: number) {
  const targetCount = 7 + Math.floor(levelNum / 4);
  const shuffleMoves = 10 + levelNum;
  
  if (levelNum <= 20) {
    return { targetCount, lockChance: 0, iceChance: levelNum >= 15 ? 0.1 : 0, portalPairs: 0, shuffleMoves };
  } else if (levelNum <= 70) {
    return { targetCount, lockChance: 0.05, iceChance: 0.15, portalPairs: 0, shuffleMoves };
  } else if (levelNum <= 150) {
    return { targetCount, lockChance: 0.15, iceChance: 0.2, portalPairs: 0, shuffleMoves };
  } else if (levelNum <= 200) {
    return { targetCount, lockChance: 0.2, iceChance: 0.25, portalPairs: 0, shuffleMoves };
  } else {
    const portalPairs = Math.min(3, Math.floor((levelNum - 200) / 30) + 1);
    return { targetCount, lockChance: 0.15, iceChance: 0.2, portalPairs, shuffleMoves };
  }
}

function generateProceduralLevel(levelNum: number): LevelData {
  const params = getDifficultyParams(levelNum);
  const grid = new Map<string, TileData>();
  
  let current = { q: 0, r: 0 };
  const seed = levelNum * 12345;
  
  for (let i = 0; i < params.targetCount; i++) {
    const key = hexKey(current.q, current.r);
    if (!grid.has(key)) {
      const tileSeed = seed + i * 100;
      const rand1 = seededRandom(tileSeed);
      const rand2 = seededRandom(tileSeed + 1);
      
      const isLocked = i >= 2 && rand1 < params.lockChance;
      const isIce = !isLocked && rand2 < params.iceChance;
      
      grid.set(key, {
        q: current.q,
        r: current.r,
        rotation: 0,
        targetRotation: 0,
        hits: isIce ? 2 : 1,
        isLocked,
      });
    }
    
    const dirSeed = seed + i * 50;
    const dirIndex = Math.floor(seededRandom(dirSeed) * 6);
    const dir = NEIGHBORS[dirIndex];
    current = { q: current.q + dir.q, r: current.r + dir.r };
  }
  
  let tiles = Array.from(grid.values());
  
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
  
  for (let s = 0; s < params.shuffleMoves; s++) {
    const shuffleSeed = seed + s * 1000 + 999;
    const tileIndex = Math.floor(seededRandom(shuffleSeed) * tiles.length);
    const targetTile = tiles[tileIndex];
    
    if (!targetTile.isLocked) {
      targetTile.rotation = ((targetTile.rotation ?? 0) + 60) % 360;
      
      for (const other of tiles) {
        if (other === targetTile) continue;
        const dq = Math.abs(targetTile.q - other.q);
        const dr = Math.abs(targetTile.r - other.r);
        const ds = Math.abs((targetTile.q + targetTile.r) - (other.q + other.r));
        const isNeighbor = dq <= 1 && dr <= 1 && ds <= 1;
        
        const isPortalTwin = targetTile.portalId && other.portalId === targetTile.portalId;
        
        if ((isNeighbor || isPortalTwin) && !other.isLocked) {
          other.rotation = (((other.rotation ?? 0) - 60) % 360 + 360) % 360;
        }
      }
    }
  }
  
  return {
    id: `level_${levelNum}`,
    name: `Level ${levelNum}`,
    tier: Math.ceil(levelNum / 50),
    tiles,
    shortestMoves: params.shuffleMoves,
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
