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
  tiles: Array<{ q: number; r: number; dir: number; hits?: number }>;
  shortestMoves: number;
  metrics?: LevelMetrics;
}

function convertRankedLevel(ranked: RankedLevelData, index: number): LevelData {
  const radius = ranked.radius ?? ranked.boardRadius ?? 1;
  return {
    id: `level_${index + 1}`,
    name: `Level ${index + 1}`,
    tier: Math.ceil((index + 1) / 50),
    boardRadius: radius,
    tiles: ranked.tiles.map((t) => ({
      q: t.q,
      r: t.r,
      dir: t.dir as Direction,
      hits: t.hits,
    })),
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
  
  console.log(`[DEV] Level ${idx + 1}: ${level.name}`);
  console.log(`  Board: r=${level.boardRadius}, tiles=${level.tiles.length}, ice=${iceTileCount}`);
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
    console.log(`    iceTileCount: ${metrics.iceTileCount}`);
  }
}

export function calculateStars(playerMoves: number, shortestMoves: number): 1 | 2 | 3 {
  if (playerMoves <= shortestMoves + 1) return 3;
  if (playerMoves <= shortestMoves + 3) return 2;
  return 1;
}
