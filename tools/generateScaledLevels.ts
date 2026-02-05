/**
 * Dynamic Difficulty Level Generator
 * 
 * Implements mathematical scaling for levels 1-300:
 * - Level 1-20: Single Cluster, No obstacles
 * - Level 21-70: Two Small Islands, 5% Locked Tiles
 * - Level 71-150: Asymmetrical Snake, 15% Locked Tiles
 * - Level 151-300: Triple Island, 25% Locked + Voids
 */

import * as fs from "fs";

interface HexCoord {
  q: number;
  r: number;
}

type Direction = 0 | 1 | 2 | 3 | 4 | 5;

interface TileData {
  q: number;
  r: number;
  dir: Direction;
  hits?: number;
  isLocked?: boolean;
}

interface GeneratedLevel {
  id: number;
  tiles: TileData[];
  customCells: HexCoord[];
  shortestMoves: number;
  metrics: {
    tileCount: number;
    iceTileCount: number;
    lockedTileCount: number;
    startLegalMoves: number;
    avgBranch: number;
    forcedFraction: number;
  };
}

const DIRECTIONS: readonly HexCoord[] = [
  { q: 1, r: 0 },   // E
  { q: 1, r: -1 },  // NE
  { q: 0, r: -1 },  // NW
  { q: -1, r: 0 },  // W
  { q: -1, r: 1 },  // SW
  { q: 0, r: 1 },   // SE
];

function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

function parseHexKey(key: string): HexCoord {
  const [q, r] = key.split(",").map(Number);
  return { q, r };
}

function getNeighbors(q: number, r: number): HexCoord[] {
  return DIRECTIONS.map(d => ({ q: q + d.q, r: r + d.r }));
}

// Check if tile can exit the board in its direction
function canTileExit(
  tile: TileData,
  boardCells: Set<string>,
  occupancy: Map<string, string>
): boolean {
  if (tile.isLocked) return false;
  
  const dir = DIRECTIONS[tile.dir];
  let q = tile.q;
  let r = tile.r;
  
  while (true) {
    q += dir.q;
    r += dir.r;
    const key = hexKey(q, r);
    
    if (!boardCells.has(key)) {
      return true; // Exited board
    }
    
    if (occupancy.has(key)) {
      return false; // Blocked by another tile
    }
  }
}

// Apply a move and return new state
function applyMove(
  tiles: TileData[],
  tileIndex: number,
  boardCells: Set<string>
): TileData[] {
  const tile = tiles[tileIndex];
  if (tile.isLocked) return tiles;
  
  // Handle ice tiles (hits > 1)
  if ((tile.hits ?? 1) > 1) {
    return tiles.map((t, i) => 
      i === tileIndex ? { ...t, hits: (t.hits ?? 1) - 1 } : t
    );
  }
  
  // Remove tile
  return tiles.filter((_, i) => i !== tileIndex);
}

// BFS solver with metrics
function solvePuzzle(
  tiles: TileData[],
  boardCells: Set<string>,
  maxDepth: number = 50
): { solution: number[] | null; metrics: { avgBranch: number; forcedFraction: number; startLegalMoves: number } } {
  interface State {
    tiles: TileData[];
    moves: number[];
    depth: number;
  }
  
  const stateKey = (tiles: TileData[]): string => {
    return tiles
      .filter(t => !t.isLocked)
      .map(t => `${t.q},${t.r},${t.dir},${t.hits ?? 1}`)
      .sort()
      .join("|");
  };
  
  const visited = new Set<string>();
  const queue: State[] = [{ tiles, moves: [], depth: 0 }];
  visited.add(stateKey(tiles));
  
  let totalBranching = 0;
  let branchingCount = 0;
  let forcedMoves = 0;
  let totalMoves = 0;
  let startLegalMoves = 0;
  
  while (queue.length > 0) {
    const current = queue.shift()!;
    
    // Win condition: all non-locked tiles removed
    const remainingTiles = current.tiles.filter(t => !t.isLocked);
    if (remainingTiles.length === 0) {
      return {
        solution: current.moves,
        metrics: {
          avgBranch: branchingCount > 0 ? totalBranching / branchingCount : 0,
          forcedFraction: totalMoves > 0 ? forcedMoves / totalMoves : 0,
          startLegalMoves,
        },
      };
    }
    
    if (current.depth >= maxDepth) continue;
    
    // Build occupancy
    const occupancy = new Map<string, string>();
    current.tiles.forEach((t, i) => {
      occupancy.set(hexKey(t.q, t.r), `tile_${i}`);
    });
    
    // Find legal moves
    const legalMoves: number[] = [];
    current.tiles.forEach((tile, i) => {
      if (!tile.isLocked && canTileExit(tile, boardCells, occupancy)) {
        legalMoves.push(i);
      }
    });
    
    if (current.depth === 0) {
      startLegalMoves = legalMoves.length;
    }
    
    if (legalMoves.length > 0) {
      totalBranching += legalMoves.length;
      branchingCount++;
      totalMoves++;
      if (legalMoves.length === 1) forcedMoves++;
    }
    
    for (const moveIdx of legalMoves) {
      const newTiles = applyMove(current.tiles, moveIdx, boardCells);
      const key = stateKey(newTiles);
      
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({
          tiles: newTiles,
          moves: [...current.moves, moveIdx],
          depth: current.depth + 1,
        });
      }
    }
  }
  
  return {
    solution: null,
    metrics: {
      avgBranch: branchingCount > 0 ? totalBranching / branchingCount : 0,
      forcedFraction: totalMoves > 0 ? forcedMoves / totalMoves : 0,
      startLegalMoves,
    },
  };
}

// Generate irregular island using random walk
function generateIsland(
  startQ: number,
  startR: number,
  size: number,
  existingCells: Set<string>
): Set<string> {
  const cells = new Set<string>();
  let q = startQ;
  let r = startR;
  
  for (let i = 0; i < size; i++) {
    const key = hexKey(q, r);
    if (!existingCells.has(key)) {
      cells.add(key);
    }
    
    // Random walk to neighbor
    const dir = DIRECTIONS[Math.floor(Math.random() * 6)];
    q += dir.q;
    r += dir.r;
  }
  
  return cells;
}

// Generate bridge between two points
function generateBridge(
  fromQ: number,
  fromR: number,
  toQ: number,
  toR: number,
  width: number
): Set<string> {
  const cells = new Set<string>();
  
  const steps = Math.max(Math.abs(toQ - fromQ), Math.abs(toR - fromR)) + 1;
  
  for (let i = 0; i <= steps; i++) {
    const t = steps > 0 ? i / steps : 0;
    const q = Math.round(fromQ + (toQ - fromQ) * t);
    const r = Math.round(fromR + (toR - fromR) * t);
    
    cells.add(hexKey(q, r));
    
    // Add width
    if (width > 1) {
      const neighbors = getNeighbors(q, r);
      for (let w = 0; w < Math.min(width - 1, neighbors.length); w++) {
        cells.add(hexKey(neighbors[w].q, neighbors[w].r));
      }
    }
  }
  
  return cells;
}

// Get difficulty parameters for a level
function getDifficultyParams(level: number) {
  if (level <= 20) {
    // Beginner: Single cluster, no obstacles
    return {
      numIslands: 1,
      tilesPerIsland: 7 + Math.floor(level / 3),
      lockChance: 0,
      iceChance: level >= 15 ? 0.1 : 0,
      hasVoids: false,
      bridgeWidth: 0,
    };
  } else if (level <= 70) {
    // Two islands, 5% locked
    return {
      numIslands: 2,
      tilesPerIsland: 5 + Math.floor(level / 10),
      lockChance: 0.05,
      iceChance: 0.15,
      hasVoids: false,
      bridgeWidth: 3,
    };
  } else if (level <= 150) {
    // Asymmetrical snake, 15% locked
    return {
      numIslands: 2,
      tilesPerIsland: 8 + Math.floor(level / 12),
      lockChance: 0.15,
      iceChance: 0.2,
      hasVoids: false,
      bridgeWidth: 2,
    };
  } else {
    // Triple island, 25% locked + voids
    return {
      numIslands: 3,
      tilesPerIsland: 6 + Math.floor(level / 20),
      lockChance: Math.min(0.25, level / 1000),
      iceChance: 0.25,
      hasVoids: level >= 200,
      bridgeWidth: level >= 250 ? 1 : 2,
    };
  }
}

// Generate a level with the difficulty curve
function generateLevel(levelNum: number): GeneratedLevel | null {
  const params = getDifficultyParams(levelNum);
  const allCells = new Set<string>();
  
  // Generate islands
  const islandCenters: HexCoord[] = [];
  
  if (params.numIslands === 1) {
    // Single cluster at origin
    const island = generateIsland(0, 0, params.tilesPerIsland, allCells);
    island.forEach(c => allCells.add(c));
    islandCenters.push({ q: 0, r: 0 });
  } else if (params.numIslands === 2) {
    // Two islands
    const island1 = generateIsland(-4, 2, params.tilesPerIsland, allCells);
    island1.forEach(c => allCells.add(c));
    islandCenters.push({ q: -4, r: 2 });
    
    const island2 = generateIsland(4, -2, params.tilesPerIsland, allCells);
    island2.forEach(c => allCells.add(c));
    islandCenters.push({ q: 4, r: -2 });
    
    // Bridge
    if (!params.hasVoids) {
      const bridge = generateBridge(-2, 1, 2, -1, params.bridgeWidth);
      bridge.forEach(c => allCells.add(c));
    }
  } else {
    // Three islands
    const island1 = generateIsland(-5, 3, params.tilesPerIsland, allCells);
    island1.forEach(c => allCells.add(c));
    islandCenters.push({ q: -5, r: 3 });
    
    const island2 = generateIsland(5, -3, params.tilesPerIsland, allCells);
    island2.forEach(c => allCells.add(c));
    islandCenters.push({ q: 5, r: -3 });
    
    const island3 = generateIsland(0, -5, params.tilesPerIsland, allCells);
    island3.forEach(c => allCells.add(c));
    islandCenters.push({ q: 0, r: -5 });
    
    // Bridges (with possible void)
    if (!params.hasVoids || Math.random() > 0.3) {
      const bridge1 = generateBridge(-3, 2, 3, -2, params.bridgeWidth);
      bridge1.forEach(c => allCells.add(c));
    }
    if (!params.hasVoids || Math.random() > 0.5) {
      const bridge2 = generateBridge(-2, 0, 0, -3, params.bridgeWidth);
      bridge2.forEach(c => allCells.add(c));
    }
  }
  
  // Convert cells to array
  const cellsArray = Array.from(allCells).map(parseHexKey);
  
  if (cellsArray.length < 3) return null;
  
  // Create tiles for each cell
  const tiles: TileData[] = cellsArray.map(cell => ({
    q: cell.q,
    r: cell.r,
    dir: Math.floor(Math.random() * 6) as Direction,
    hits: Math.random() < params.iceChance ? 2 : 1,
    isLocked: Math.random() < params.lockChance,
  }));
  
  // Ensure at least one non-locked tile
  const nonLockedCount = tiles.filter(t => !t.isLocked).length;
  if (nonLockedCount === 0 && tiles.length > 0) {
    tiles[0].isLocked = false;
  }
  
  // Try to solve
  const { solution, metrics } = solvePuzzle(tiles, allCells, 60);
  
  if (!solution || solution.length === 0) {
    return null; // Unsolvable
  }
  
  // Check minimum solution length based on level
  const minMoves = Math.floor(5 + levelNum / 20);
  if (solution.length < minMoves && levelNum > 30) {
    return null; // Too easy
  }
  
  const lockedCount = tiles.filter(t => t.isLocked).length;
  const iceCount = tiles.filter(t => (t.hits ?? 1) > 1).length;
  
  return {
    id: levelNum,
    tiles,
    customCells: cellsArray,
    shortestMoves: solution.length,
    metrics: {
      tileCount: tiles.length,
      iceTileCount: iceCount,
      lockedTileCount: lockedCount,
      startLegalMoves: metrics.startLegalMoves,
      avgBranch: Math.round(metrics.avgBranch * 100) / 100,
      forcedFraction: Math.round(metrics.forcedFraction * 100) / 100,
    },
  };
}

// Main generation function
async function generateAllLevels() {
  console.log("Starting scaled level generation...\n");
  
  const levels: GeneratedLevel[] = [];
  const targetLevels = 300;
  let attempts = 0;
  const maxAttempts = targetLevels * 50;
  
  while (levels.length < targetLevels && attempts < maxAttempts) {
    const levelNum = levels.length + 1;
    attempts++;
    
    const level = generateLevel(levelNum);
    
    if (level) {
      levels.push(level);
      
      if (levelNum % 20 === 0 || levelNum <= 5) {
        console.log(
          `Level ${levelNum}: ${level.tiles.length} tiles, ` +
          `${level.metrics.lockedTileCount} locked, ${level.metrics.iceTileCount} ice, ` +
          `${level.shortestMoves} moves`
        );
      }
    }
  }
  
  console.log(`\nGenerated ${levels.length} levels in ${attempts} attempts`);
  
  // Write to file
  const outputPath = "client/game/levels_scaled.json";
  fs.writeFileSync(outputPath, JSON.stringify(levels, null, 2));
  console.log(`Saved to ${outputPath}`);
  
  // Print tier summary
  const tiers = [
    { name: "Beginner (1-20)", range: [1, 20] },
    { name: "Two Islands (21-70)", range: [21, 70] },
    { name: "Snake (71-150)", range: [71, 150] },
    { name: "Triple (151-300)", range: [151, 300] },
  ];
  
  console.log("\nTier Summary:");
  for (const tier of tiers) {
    const tierLevels = levels.filter(
      l => l.id >= tier.range[0] && l.id <= tier.range[1]
    );
    if (tierLevels.length > 0) {
      const avgMoves = tierLevels.reduce((s, l) => s + l.shortestMoves, 0) / tierLevels.length;
      const avgLocked = tierLevels.reduce((s, l) => s + l.metrics.lockedTileCount, 0) / tierLevels.length;
      console.log(
        `  ${tier.name}: ${tierLevels.length} levels, ` +
        `avg ${avgMoves.toFixed(1)} moves, ${avgLocked.toFixed(1)} locked`
      );
    }
  }
}

generateAllLevels().catch(console.error);
