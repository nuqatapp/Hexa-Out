import { DIRECTIONS } from "../client/game/hexMath";
import { TileData, Direction } from "../client/game/types";

function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

const NEIGHBORS = DIRECTIONS;

function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function getDifficultyParams(levelNum: number) {
  const targetCount = Math.min(35 + Math.floor(levelNum / 2), 60);
  
  if (levelNum <= 15) {
    return { targetCount, lockChance: 0.12, iceChance: 0.2, portalPairs: 0, timedTileCount: levelNum >= 5 ? 1 : 0 };
  } else if (levelNum <= 40) {
    return { targetCount, lockChance: 0.18, iceChance: 0.25, portalPairs: 0, timedTileCount: 2 };
  } else if (levelNum <= 80) {
    const portalPairs = Math.min(2, Math.floor((levelNum - 40) / 20) + 1);
    return { targetCount, lockChance: 0.22, iceChance: 0.3, portalPairs, timedTileCount: 3 };
  } else if (levelNum <= 150) {
    const portalPairs = Math.min(4, Math.floor((levelNum - 80) / 20) + 2);
    return { targetCount, lockChance: 0.25, iceChance: 0.35, portalPairs, timedTileCount: 4 };
  } else {
    const portalPairs = Math.min(5, Math.floor((levelNum - 150) / 25) + 3);
    return { targetCount, lockChance: 0.28, iceChance: 0.4, portalPairs, timedTileCount: 5 };
  }
}

function isSolvableWithPortals(tiles: TileData[]): boolean {
  const remaining = tiles.filter(t => !t.isLocked);
  if (remaining.length === 0) return true;

  const occupied = new Set<string>();
  const removedIndices = new Set<number>();
  const lockedIndices = new Set<number>();

  tiles.forEach((t, i) => {
    if (t.isLocked) lockedIndices.add(i);
    occupied.add(hexKey(t.q, t.r));
  });

  function canExit(tile: TileData): boolean {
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

  let changed = true;
  while (changed && remaining.length > removedIndices.size) {
    changed = false;
    
    const portalGroups = new Map<string, number[]>();
    for (let i = 0; i < tiles.length; i++) {
      if (lockedIndices.has(i) || removedIndices.has(i)) continue;
      const tile = tiles[i];
      if (tile.portalId) {
        if (!portalGroups.has(tile.portalId)) {
          portalGroups.set(tile.portalId, []);
        }
        portalGroups.get(tile.portalId)!.push(i);
      }
    }

    for (let i = 0; i < tiles.length; i++) {
      if (lockedIndices.has(i) || removedIndices.has(i)) continue;
      const tile = tiles[i];

      if (tile.portalId) {
        const group = portalGroups.get(tile.portalId)!;
        const allCanExit = group.every(idx => canExit(tiles[idx]));
        if (allCanExit) {
          for (const idx of group) {
            removedIndices.add(idx);
            occupied.delete(hexKey(tiles[idx].q, tiles[idx].r));
          }
          changed = true;
        }
      } else {
        if (canExit(tile)) {
          removedIndices.add(i);
          occupied.delete(hexKey(tile.q, tile.r));
          changed = true;
        }
      }
    }
  }

  return removedIndices.size === remaining.length;
}

function generateProceduralLevel(levelNum: number): { tiles: TileData[], solvable: boolean } {
  const params = getDifficultyParams(levelNum);
  const seed = levelNum * 12345;
  
  const tiles: TileData[] = [];
  const occupied = new Set<string>();
  
  const firstTileSeed = seededRandom(seed);
  const firstDir = Math.floor(firstTileSeed * 6) as Direction;
  tiles.push({ q: 0, r: 0, direction: firstDir, hits: 1, isLocked: false });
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
        if (occupied.has(hexKey(checkQ, checkR))) { blocked = true; break; }
        checkQ += dirVec.q;
        checkR += dirVec.r;
      }
      if (!blocked) {
        const rand2 = seededRandom(tileSeed + 4);
        const isIce = rand2 < params.iceChance;
        tiles.push({ q: newQ, r: newR, direction: testDir, hits: isIce ? 2 : 1, isLocked: false });
        occupied.add(newKey);
        break;
      }
    }
  }
  
  // Add locks with solvability check (using basic check without portals, same as original)
  if (params.lockChance > 0) {
    const lockCount = Math.floor(tiles.length * params.lockChance);
    let lockedSoFar = 0;
    for (let i = 2; i < tiles.length && lockedSoFar < lockCount; i++) {
      const lockSeed = seed + i * 999;
      if (seededRandom(lockSeed) < 0.5) {
        tiles[i].isLocked = true;
        tiles[i].hits = 1;
        if (!isSolvableWithPortals(tiles)) {
          tiles[i].isLocked = false;
        } else {
          lockedSoFar++;
        }
      }
    }
  }
  
  // Add portals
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
  
  // Add timed tiles
  if (params.timedTileCount > 0) {
    const availableForTiming = tiles.filter(t => !t.isLocked && !t.portalId && (t.hits ?? 1) === 1);
    const timedCount = Math.min(params.timedTileCount, availableForTiming.length);
    for (let i = 0; i < timedCount; i++) {
      const timedSeed = seed + i * 777;
      const idx = Math.floor(seededRandom(timedSeed) * availableForTiming.length);
      if (availableForTiming[idx] && !availableForTiming[idx].isTimed) {
        availableForTiming[idx].isTimed = true;
        const baseTime = levelNum <= 40 ? 30 : levelNum <= 100 ? 25 : 20;
        availableForTiming[idx].timerSeconds = baseTime + Math.floor(seededRandom(timedSeed + 1) * 10);
      }
    }
  }
  
  const solvable = isSolvableWithPortals(tiles);
  return { tiles, solvable };
}

// Run validation
const unsolvable: number[] = [];
for (let i = 1; i <= 300; i++) {
  const { solvable } = generateProceduralLevel(i);
  if (!solvable) {
    unsolvable.push(i);
  }
}

if (unsolvable.length === 0) {
  console.log("ALL 300 levels are solvable!");
} else {
  console.log(`UNSOLVABLE levels (${unsolvable.length}): ${unsolvable.join(", ")}`);
}
