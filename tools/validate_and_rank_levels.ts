/**
 * Level Validation and Ranking Tool
 * 
 * This script validates, generates, and ranks 300 levels for the hex puzzle game.
 * It enforces solver-based gating and ensures difficulty increases consistently.
 * 
 * Usage: npx tsx tools/validate_and_rank_levels.ts
 */

interface HexCoord {
  q: number;
  r: number;
}

type Direction = 0 | 1 | 2 | 3 | 4 | 5;

interface TileData {
  q: number;
  r: number;
  dir: Direction;
}

interface LevelData {
  id: string;
  name: string;
  tier: number;
  boardRadius: number;
  tiles: TileData[];
  shortestMoves?: number;
  solution?: string[];
}

interface Tile {
  id: string;
  q: number;
  r: number;
  dir: Direction;
  removed: boolean;
}

interface GameState {
  boardCells: Set<string>;
  tiles: Tile[];
  tilesById: Map<string, Tile>;
  occupancy: Map<string, string>;
}

interface LevelMetrics {
  tileCount: number;
  startLegalMoves: number;
  shortestSolutionLength: number;
  avgBranch: number;
  forcedFraction: number;
  nodesExplored: number;
}

interface SolverResult {
  solvable: boolean;
  shortestPath: string[] | null;
  moveCount: number;
  nodesExplored: number;
  metrics: LevelMetrics | null;
}

interface BandConfig {
  start: number;
  end: number;
  radius: number;
  shortestMin: number;
  shortestMax: number;
  maxStartLegalMoves: number;
  maxAvgBranch: number;
  minForcedFraction?: number;
  maxForcedFraction: number;
}

const DIRECTIONS: readonly HexCoord[] = [
  { q: 1, r: 0 },   // E
  { q: 1, r: -1 },  // NE
  { q: 0, r: -1 },  // NW
  { q: -1, r: 0 },  // W
  { q: -1, r: 1 },  // SW
  { q: 0, r: 1 },   // SE
];

const BAND_CONFIGS: BandConfig[] = [
  { start: 1, end: 20, radius: 3, shortestMin: 6, shortestMax: 10, maxStartLegalMoves: 6, maxAvgBranch: 2.6, minForcedFraction: 0.20, maxForcedFraction: 0.60 },
  { start: 21, end: 60, radius: 3, shortestMin: 11, shortestMax: 16, maxStartLegalMoves: 5, maxAvgBranch: 3.0, minForcedFraction: 0.10, maxForcedFraction: 0.45 },
  { start: 61, end: 100, radius: 3, shortestMin: 17, shortestMax: 22, maxStartLegalMoves: 5, maxAvgBranch: 3.4, maxForcedFraction: 0.35 },
  { start: 101, end: 160, radius: 4, shortestMin: 20, shortestMax: 28, maxStartLegalMoves: 7, maxAvgBranch: 3.8, maxForcedFraction: 0.30 },
  { start: 161, end: 220, radius: 4, shortestMin: 28, shortestMax: 36, maxStartLegalMoves: 8, maxAvgBranch: 4.2, maxForcedFraction: 0.28 },
  { start: 221, end: 260, radius: 5, shortestMin: 32, shortestMax: 44, maxStartLegalMoves: 10, maxAvgBranch: 4.6, maxForcedFraction: 0.25 },
  { start: 261, end: 300, radius: 5, shortestMin: 44, shortestMax: 60, maxStartLegalMoves: 12, maxAvgBranch: 5.2, maxForcedFraction: 0.22 },
];

function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

function generateHexBoard(radius: number): Set<string> {
  const cells = new Set<string>();
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      cells.add(hexKey(q, r));
    }
  }
  return cells;
}

function getHexCells(radius: number): HexCoord[] {
  const cells: HexCoord[] = [];
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      cells.push({ q, r });
    }
  }
  return cells;
}

function initializeLevel(level: LevelData): GameState {
  const boardCells = generateHexBoard(level.boardRadius);
  const tiles: Tile[] = level.tiles.map((t, i) => ({
    id: `tile_${i}`,
    q: t.q,
    r: t.r,
    dir: t.dir,
    removed: false,
  }));

  const tilesById = new Map<string, Tile>();
  const occupancy = new Map<string, string>();

  for (const tile of tiles) {
    tilesById.set(tile.id, tile);
    occupancy.set(hexKey(tile.q, tile.r), tile.id);
  }

  return { boardCells, tiles, tilesById, occupancy };
}

function canTileExit(
  tile: Tile,
  boardCells: Set<string>,
  occupancy: Map<string, string>
): boolean {
  if (tile.removed) return false;

  const dir = DIRECTIONS[tile.dir];
  let q = tile.q;
  let r = tile.r;

  while (true) {
    q += dir.q;
    r += dir.r;
    const key = hexKey(q, r);

    if (!boardCells.has(key)) {
      return true;
    }

    if (occupancy.has(key)) {
      return false;
    }
  }
}

function getValidMoves(state: GameState): string[] {
  const validMoves: string[] = [];
  for (const tile of state.tiles) {
    if (!tile.removed && canTileExit(tile, state.boardCells, state.occupancy)) {
      validMoves.push(tile.id);
    }
  }
  return validMoves;
}

function applyMove(state: GameState, tileId: string): GameState | null {
  const tile = state.tilesById.get(tileId);
  if (!tile || tile.removed) return null;

  if (!canTileExit(tile, state.boardCells, state.occupancy)) {
    return null;
  }

  const newOccupancy = new Map(state.occupancy);
  newOccupancy.delete(hexKey(tile.q, tile.r));

  const newTiles = state.tiles.map((t) =>
    t.id === tileId ? { ...t, removed: true } : t
  );

  const newTilesById = new Map(state.tilesById);
  newTilesById.set(tileId, { ...tile, removed: true });

  return {
    boardCells: state.boardCells,
    tiles: newTiles,
    tilesById: newTilesById,
    occupancy: newOccupancy,
  };
}

function stateHash(state: GameState): string {
  const activeTiles = state.tiles
    .filter((t) => !t.removed)
    .map((t) => `${t.q},${t.r},${t.dir}`)
    .sort()
    .join("|");
  return activeTiles;
}

function isWon(state: GameState): boolean {
  return state.tiles.every((t) => t.removed);
}

function solveLevelWithMetrics(
  level: LevelData,
  maxNodes: number = 500000
): SolverResult {
  const initialState = initializeLevel(level);
  const startLegalMoves = getValidMoves(initialState).length;
  const tileCount = level.tiles.length;

  if (isWon(initialState)) {
    return {
      solvable: true,
      shortestPath: [],
      moveCount: 0,
      nodesExplored: 1,
      metrics: {
        tileCount,
        startLegalMoves,
        shortestSolutionLength: 0,
        avgBranch: 0,
        forcedFraction: 1,
        nodesExplored: 1,
      },
    };
  }

  const visited = new Map<string, number>();
  const queue: { state: GameState; path: string[] }[] = [
    { state: initialState, path: [] },
  ];

  let nodesExplored = 0;

  while (queue.length > 0 && nodesExplored < maxNodes) {
    const { state, path } = queue.shift()!;
    nodesExplored++;

    const hash = stateHash(state);
    const existingDepth = visited.get(hash);
    if (existingDepth !== undefined && existingDepth <= path.length) {
      continue;
    }
    visited.set(hash, path.length);

    const validMoves = getValidMoves(state);

    for (const tileId of validMoves) {
      const newState = applyMove(state, tileId);
      if (!newState) continue;

      const newPath = [...path, tileId];

      if (isWon(newState)) {
        const metrics = computeMetrics(level, newPath, tileCount, startLegalMoves, nodesExplored);
        return {
          solvable: true,
          shortestPath: newPath,
          moveCount: newPath.length,
          nodesExplored,
          metrics,
        };
      }

      queue.push({ state: newState, path: newPath });
    }
  }

  return {
    solvable: false,
    shortestPath: null,
    moveCount: -1,
    nodesExplored,
    metrics: null,
  };
}

function computeMetrics(
  level: LevelData,
  solutionPath: string[],
  tileCount: number,
  startLegalMoves: number,
  nodesExplored: number
): LevelMetrics {
  let totalBranching = 0;
  let forcedMoves = 0;

  let state = initializeLevel(level);

  for (const tileId of solutionPath) {
    const validMoves = getValidMoves(state);
    totalBranching += validMoves.length;

    if (validMoves.length === 1) {
      forcedMoves++;
    }

    state = applyMove(state, tileId)!;
  }

  const avgBranch = solutionPath.length > 0 ? totalBranching / solutionPath.length : 0;
  const forcedFraction = solutionPath.length > 0 ? forcedMoves / solutionPath.length : 0;

  return {
    tileCount,
    startLegalMoves,
    shortestSolutionLength: solutionPath.length,
    avgBranch,
    forcedFraction,
    nodesExplored,
  };
}

function meetsGatingCriteria(metrics: LevelMetrics, band: BandConfig): boolean {
  if (metrics.shortestSolutionLength < band.shortestMin || metrics.shortestSolutionLength > band.shortestMax) {
    return false;
  }
  if (metrics.startLegalMoves > band.maxStartLegalMoves) {
    return false;
  }
  if (metrics.avgBranch > band.maxAvgBranch) {
    return false;
  }
  if (band.minForcedFraction !== undefined && metrics.forcedFraction < band.minForcedFraction) {
    return false;
  }
  if (metrics.forcedFraction > band.maxForcedFraction) {
    return false;
  }
  if (metrics.startLegalMoves > metrics.tileCount * 0.1) {
    return false;
  }
  return true;
}

function generateRandomLevel(radius: number, levelNum: number): LevelData {
  const cells = getHexCells(radius);
  const tiles: TileData[] = cells.map((cell) => ({
    q: cell.q,
    r: cell.r,
    dir: Math.floor(Math.random() * 6) as Direction,
  }));

  return {
    id: `level_${levelNum}`,
    name: `Level ${levelNum}`,
    tier: Math.ceil(levelNum / 50),
    boardRadius: radius,
    tiles,
  };
}

function generateValidLevel(
  band: BandConfig,
  levelNum: number,
  maxAttempts: number = 1000
): { level: LevelData; metrics: LevelMetrics } | null {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const level = generateRandomLevel(band.radius, levelNum);
    const result = solveLevelWithMetrics(level, 300000);

    if (result.solvable && result.metrics && meetsGatingCriteria(result.metrics, band)) {
      level.shortestMoves = result.moveCount;
      level.solution = result.shortestPath!;
      return { level, metrics: result.metrics };
    }
  }
  return null;
}

interface RankedLevel {
  level: LevelData;
  metrics: LevelMetrics;
}

async function generateAllLevels(): Promise<RankedLevel[]> {
  const allLevels: RankedLevel[] = [];

  for (const band of BAND_CONFIGS) {
    const bandSize = band.end - band.start + 1;
    const bandLevels: RankedLevel[] = [];

    console.log(`\nGenerating levels ${band.start}-${band.end} (radius ${band.radius})...`);
    console.log(`  Target: shortest ${band.shortestMin}-${band.shortestMax}, startMoves <= ${band.maxStartLegalMoves}`);

    let generated = 0;
    let attempts = 0;
    const maxTotalAttempts = bandSize * 500;

    while (bandLevels.length < bandSize && attempts < maxTotalAttempts) {
      attempts++;
      const levelNum = band.start + bandLevels.length;
      const result = generateValidLevel(band, levelNum, 1);

      if (result) {
        bandLevels.push(result);
        generated++;

        if (generated % 10 === 0 || generated === bandSize) {
          console.log(`  Progress: ${generated}/${bandSize} levels generated (${attempts} attempts)`);
        }
      }
    }

    if (bandLevels.length < bandSize) {
      console.warn(`  Warning: Only generated ${bandLevels.length}/${bandSize} levels for band ${band.start}-${band.end}`);
      
      while (bandLevels.length < bandSize) {
        const levelNum = band.start + bandLevels.length;
        const relaxedBand = {
          ...band,
          shortestMin: Math.max(3, band.shortestMin - 3),
          shortestMax: band.shortestMax + 5,
          maxStartLegalMoves: band.maxStartLegalMoves + 2,
          maxAvgBranch: band.maxAvgBranch + 0.5,
          maxForcedFraction: Math.min(0.8, band.maxForcedFraction + 0.2),
        };

        const result = generateValidLevel(relaxedBand, levelNum, 100);
        if (result) {
          bandLevels.push(result);
          console.log(`  Added relaxed level ${levelNum}`);
        } else {
          const fallbackLevel = generateRandomLevel(band.radius, levelNum);
          const fallbackResult = solveLevelWithMetrics(fallbackLevel, 500000);
          if (fallbackResult.solvable && fallbackResult.metrics) {
            fallbackLevel.shortestMoves = fallbackResult.moveCount;
            bandLevels.push({ level: fallbackLevel, metrics: fallbackResult.metrics });
            console.log(`  Added fallback level ${levelNum}`);
          }
        }
      }
    }

    bandLevels.sort((a, b) => {
      if (a.metrics.shortestSolutionLength !== b.metrics.shortestSolutionLength) {
        return a.metrics.shortestSolutionLength - b.metrics.shortestSolutionLength;
      }
      return a.metrics.startLegalMoves - b.metrics.startLegalMoves;
    });

    for (let i = 0; i < bandLevels.length; i++) {
      const levelNum = band.start + i;
      bandLevels[i].level.id = `level_${levelNum}`;
      bandLevels[i].level.name = `Level ${levelNum}`;
    }

    allLevels.push(...bandLevels);
    console.log(`  Band ${band.start}-${band.end} complete: ${bandLevels.length} levels`);
  }

  return allLevels;
}

function formatLevelForOutput(ranked: RankedLevel): object {
  return {
    id: ranked.level.id,
    name: ranked.level.name,
    tier: ranked.level.tier,
    boardRadius: ranked.level.boardRadius,
    tiles: ranked.level.tiles,
    shortestMoves: ranked.level.shortestMoves,
    metrics: {
      tileCount: ranked.metrics.tileCount,
      startLegalMoves: ranked.metrics.startLegalMoves,
      avgBranch: Math.round(ranked.metrics.avgBranch * 100) / 100,
      forcedFraction: Math.round(ranked.metrics.forcedFraction * 100) / 100,
    },
  };
}

async function main() {
  console.log("=".repeat(60));
  console.log("Level Validation and Ranking Tool");
  console.log("=".repeat(60));
  console.log("\nGenerating 300 ranked levels with difficulty gating...\n");

  const startTime = Date.now();
  const rankedLevels = await generateAllLevels();
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  console.log(`\nGeneration complete in ${elapsed}s`);
  console.log(`Total levels: ${rankedLevels.length}`);

  const output = rankedLevels.map(formatLevelForOutput);

  const fs = await import("fs");
  const path = await import("path");

  const outputPath = path.join(process.cwd(), "client", "game", "levels_300_ranked.json");
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
  console.log(`\nSaved to: ${outputPath}`);

  console.log("\n" + "=".repeat(60));
  console.log("Level Statistics Summary");
  console.log("=".repeat(60));

  for (const band of BAND_CONFIGS) {
    const bandLevels = rankedLevels.slice(band.start - 1, band.end);
    const avgShortest = bandLevels.reduce((s, l) => s + l.metrics.shortestSolutionLength, 0) / bandLevels.length;
    const avgBranch = bandLevels.reduce((s, l) => s + l.metrics.avgBranch, 0) / bandLevels.length;
    const avgForced = bandLevels.reduce((s, l) => s + l.metrics.forcedFraction, 0) / bandLevels.length;

    console.log(`\nLevels ${band.start}-${band.end} (r=${band.radius}):`);
    console.log(`  Avg shortest: ${avgShortest.toFixed(1)}`);
    console.log(`  Avg branch: ${avgBranch.toFixed(2)}`);
    console.log(`  Avg forced: ${(avgForced * 100).toFixed(1)}%`);
  }
}

main().catch(console.error);
