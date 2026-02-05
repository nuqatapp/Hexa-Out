import { LevelData, LevelMetrics, Direction } from "./types";
import { validateFullBoard } from "./rules";

const D = (n: number): Direction => n as Direction;

let rankedLevels: any[] = [];
try {
  rankedLevels = require("./levels_300_full_ranked.json");
} catch {
  try {
    rankedLevels = require("./levels_300_ranked.json");
  } catch {
    rankedLevels = [];
  }
}

const tutorialLevels: LevelData[] = [
  {
    id: "tutorial_1",
    name: "First Steps",
    tier: 1,
    boardRadius: 1,
    tiles: [{ q: 0, r: 0, dir: D(0) }],
    shortestMoves: 1,
  },
  {
    id: "tutorial_2",
    name: "Two to Go",
    tier: 1,
    boardRadius: 1,
    tiles: [
      { q: 1, r: -1, dir: D(0) },
      { q: -1, r: 1, dir: D(3) },
    ],
    shortestMoves: 2,
  },
  {
    id: "tutorial_3",
    name: "Clear Path",
    tier: 1,
    boardRadius: 2,
    tiles: [
      { q: 1, r: 0, dir: D(0) },
      { q: -1, r: 0, dir: D(0) },
    ],
    shortestMoves: 2,
  },
  {
    id: "tutorial_4",
    name: "Three Ways",
    tier: 1,
    boardRadius: 2,
    tiles: [
      { q: 0, r: -1, dir: D(1) },
      { q: 1, r: 0, dir: D(0) },
      { q: -1, r: 1, dir: D(4) },
    ],
    shortestMoves: 3,
  },
  {
    id: "tutorial_5",
    name: "Chain",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: 2, r: -1, dir: D(0) },
      { q: 1, r: 0, dir: D(0) },
      { q: 0, r: 0, dir: D(0) },
    ],
    shortestMoves: 3,
  },
  {
    id: "tutorial_6",
    name: "Corners",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: 2, r: -2, dir: D(1) },
      { q: -2, r: 2, dir: D(4) },
      { q: 2, r: 0, dir: D(0) },
    ],
    shortestMoves: 3,
  },
  {
    id: "tutorial_7",
    name: "Spread",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: 0, r: -2, dir: D(2) },
      { q: 2, r: 0, dir: D(0) },
      { q: -2, r: 2, dir: D(4) },
      { q: 0, r: 2, dir: D(5) },
    ],
    shortestMoves: 4,
  },
  {
    id: "tutorial_8",
    name: "Outward",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: 2, r: -2, dir: D(1) },
      { q: 2, r: 0, dir: D(0) },
      { q: -2, r: 0, dir: D(3) },
      { q: -2, r: 2, dir: D(4) },
    ],
    shortestMoves: 4,
  },
  {
    id: "tutorial_9",
    name: "Think Ahead",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: 1, r: -1, dir: D(0) },
      { q: 0, r: 0, dir: D(0) },
      { q: 0, r: 1, dir: D(5) },
      { q: -1, r: 1, dir: D(3) },
    ],
    shortestMoves: 4,
  },
  {
    id: "tutorial_10",
    name: "Cross Roads",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: 1, r: -2, dir: D(0) },
      { q: 2, r: -2, dir: D(1) },
      { q: -1, r: 2, dir: D(3) },
      { q: -2, r: 2, dir: D(4) },
      { q: 0, r: 0, dir: D(5) },
    ],
    shortestMoves: 5,
  },
];

interface RankedLevelData {
  id: number | string;
  radius?: number;
  boardRadius?: number;
  tiles: Array<{ q: number; r: number; dir: number; hits?: number; isLocked?: boolean }>;
  shortestMoves: number;
  metrics?: LevelMetrics;
}

// Difficulty scaling based on level number
// Level 1-20: No obstacles
// Level 21-70: 5% locked tiles
// Level 71-150: 15% locked tiles  
// Level 151-200: 20% locked tiles
// Level 201-300: 15% locked + portal pairs (non-local difficulty)
function getDifficultyParams(levelNum: number) {
  if (levelNum <= 20) {
    return { lockChance: 0, iceChance: levelNum >= 15 ? 0.1 : 0, portalPairs: 0 };
  } else if (levelNum <= 70) {
    return { lockChance: 0.05, iceChance: 0.15, portalPairs: 0 };
  } else if (levelNum <= 150) {
    return { lockChance: 0.15, iceChance: 0.2, portalPairs: 0 };
  } else if (levelNum <= 200) {
    return { lockChance: 0.2, iceChance: 0.25, portalPairs: 0 };
  } else {
    // Levels 201-300: Introduce portal pairs for non-local difficulty
    const portalPairs = Math.min(3, Math.floor((levelNum - 200) / 30) + 1);
    return { lockChance: 0.15, iceChance: 0.2, portalPairs };
  }
}

// Seeded random for consistent level generation
function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function convertRankedLevel(ranked: RankedLevelData, index: number): LevelData {
  const levelNum = index + 1;
  const radius = ranked.radius ?? ranked.boardRadius ?? 1;
  const params = getDifficultyParams(levelNum);
  
  // For portal pairs, select which tiles will be portals
  const portalAssignments = new Map<number, string>();
  if (params.portalPairs > 0 && ranked.tiles.length >= params.portalPairs * 2 + 2) {
    // Use seeded random to consistently assign portal pairs
    const eligibleIndices: number[] = [];
    for (let i = 2; i < ranked.tiles.length; i++) {
      eligibleIndices.push(i);
    }
    
    // Shuffle eligible indices using seeded random
    for (let i = eligibleIndices.length - 1; i > 0; i--) {
      const seed = levelNum * 10000 + i;
      const j = Math.floor(seededRandom(seed) * (i + 1));
      [eligibleIndices[i], eligibleIndices[j]] = [eligibleIndices[j], eligibleIndices[i]];
    }
    
    // Assign portal pairs
    for (let p = 0; p < params.portalPairs && p * 2 + 1 < eligibleIndices.length; p++) {
      const portalId = `portal_${levelNum}_${p}`;
      portalAssignments.set(eligibleIndices[p * 2], portalId);
      portalAssignments.set(eligibleIndices[p * 2 + 1], portalId);
    }
  }
  
  // Apply difficulty scaling to tiles
  const tiles = ranked.tiles.map((t, tileIndex) => {
    const seed = levelNum * 1000 + tileIndex;
    const rand1 = seededRandom(seed);
    const rand2 = seededRandom(seed + 500);
    
    // Check if this tile is a portal
    const portalId = portalAssignments.get(tileIndex);
    
    // Skip the first 2 tiles and portal tiles from being locked
    const canBeLocked = tileIndex >= 2 && ranked.tiles.length > 4 && !portalId;
    const isLocked = t.isLocked ?? (canBeLocked && rand1 < params.lockChance);
    
    // Ice tiles only on non-locked, non-portal tiles
    const hasIce = !isLocked && !portalId && (t.hits === 2 || rand2 < params.iceChance);
    
    return {
      q: t.q,
      r: t.r,
      dir: t.dir as Direction,
      hits: hasIce ? 2 : 1,
      isLocked,
      portalId,
    };
  });
  
  return {
    id: `level_${levelNum}`,
    name: `Level ${levelNum}`,
    tier: Math.ceil(levelNum / 50),
    boardRadius: radius,
    tiles,
    shortestMoves: ranked.shortestMoves,
  };
}

const mainLevels: LevelData[] = (rankedLevels as RankedLevelData[]).map(convertRankedLevel);

const metricsMap = new Map<string, LevelMetrics>();
(rankedLevels as RankedLevelData[]).forEach((l, i) => {
  if (l.metrics) {
    metricsMap.set(`level_${i + 1}`, l.metrics);
  }
});

export const allLevels: LevelData[] = [...tutorialLevels, ...mainLevels];

const levelMap = new Map<string, LevelData>();
allLevels.forEach((level) => levelMap.set(level.id, level));

export function getLevelById(id: string): LevelData | undefined {
  return levelMap.get(id);
}

export function getLevelByIndex(index: number): LevelData | undefined {
  return allLevels[index];
}

export function getNextLevel(currentId: string): LevelData | undefined {
  const currentIndex = allLevels.findIndex((l) => l.id === currentId);
  if (currentIndex === -1 || currentIndex >= allLevels.length - 1) {
    return undefined;
  }
  return allLevels[currentIndex + 1];
}

export function getTotalLevels(): number {
  return allLevels.length;
}

export function getLevelIndex(levelId: string): number {
  return allLevels.findIndex((l) => l.id === levelId);
}

export function getLevelCategory(
  levelId: string
): "Tutorial" | "Easy" | "Medium" | "Hard" {
  if (levelId.startsWith("tutorial")) return "Tutorial";
  const idx = getLevelIndex(levelId);
  if (idx < 110) return "Easy";
  if (idx < 210) return "Medium";
  return "Hard";
}

export function getLevelMetrics(levelId: string): LevelMetrics | undefined {
  return metricsMap.get(levelId);
}

export function logLevelMetrics(levelId: string): void {
  const level = getLevelById(levelId);
  const metrics = getLevelMetrics(levelId);
  const idx = getLevelIndex(levelId);
  
  if (!level) {
    console.log(`[DEV] Level ${levelId} not found`);
    return;
  }
  
  const validation = validateFullBoard(level);
  const iceTileCount = level.tiles.filter(t => (t.hits ?? 1) > 1).length;
  const lockedTileCount = level.tiles.filter(t => t.isLocked).length;
  const portalIds = new Set(level.tiles.filter(t => t.portalId).map(t => t.portalId));
  const portalPairCount = portalIds.size;
  
  console.log(`[DEV] Level ${idx + 1}: ${level.name}`);
  console.log(`  Board: r=${level.boardRadius}, tiles=${level.tiles.length}, ice=${iceTileCount}, locked=${lockedTileCount}, portals=${portalPairCount * 2}`);
  console.log(`  Optimal: ${level.shortestMoves} moves`);
  console.log(`  Full board: ${validation.valid ? "YES" : "NO"}`);
  
  if (!validation.valid) {
    if (validation.missingCells.length > 0) {
      console.warn(`  Missing cells: ${validation.missingCells.join(", ")}`);
    }
    if (validation.duplicateCells.length > 0) {
      console.warn(`  Duplicate cells: ${validation.duplicateCells.join(", ")}`);
    }
  }
  
  if (metrics) {
    console.log(`  Metrics:`);
    console.log(`    startLegalMoves: ${metrics.startLegalMoves}`);
    console.log(`    avgBranch: ${metrics.avgBranch}`);
    console.log(`    forcedFraction: ${(metrics.forcedFraction * 100).toFixed(0)}%`);
  }
}

export function calculateStars(playerMoves: number, shortestMoves: number): 1 | 2 | 3 {
  if (playerMoves <= shortestMoves + 1) return 3;
  if (playerMoves <= shortestMoves + 3) return 2;
  return 1;
}
