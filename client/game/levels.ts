import { LevelData, Direction } from "./types";
import generatedLevels from "./generated_levels.json";

const D = (n: number): Direction => n as Direction;

// ============================================================
// TUTORIAL LEVELS (1-10) - Hand-crafted introduction levels
// ============================================================
export const tutorialLevels: LevelData[] = [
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

// ============================================================
// CONVERT GENERATED LEVELS TO APP FORMAT
// ============================================================

interface GeneratedTile {
  id: string;
  q: number;
  r: number;
  dir: number;
}

interface GeneratedLevel {
  id: number;
  radius: number;
  tiles: GeneratedTile[];
  shortestMoves: number;
}

function convertGeneratedLevel(
  level: GeneratedLevel,
  prefix: string,
  tier: number
): LevelData {
  return {
    id: `${prefix}_${level.id}`,
    name: `Level ${level.id}`,
    tier,
    boardRadius: level.radius,
    tiles: level.tiles.map((t) => ({
      q: t.q,
      r: t.r,
      dir: t.dir as Direction,
    })),
    shortestMoves: level.shortestMoves,
  };
}

// Convert all generated levels
export const easyLevels: LevelData[] = (
  generatedLevels.easy as GeneratedLevel[]
).map((l, i) => convertGeneratedLevel(l, "easy", 3 + Math.floor(i / 25)));

export const mediumLevels: LevelData[] = (
  generatedLevels.medium as GeneratedLevel[]
).map((l, i) => convertGeneratedLevel(l, "medium", 5 + Math.floor(i / 25)));

export const hardLevels: LevelData[] = (
  generatedLevels.hard as GeneratedLevel[]
).map((l, i) => convertGeneratedLevel(l, "hard", 7 + Math.floor(i / 25)));

// ============================================================
// COMBINE ALL LEVELS (310 total: 10 tutorial + 100 easy + 100 medium + 100 hard)
// ============================================================
export const allLevels: LevelData[] = [
  ...tutorialLevels,
  ...easyLevels,
  ...mediumLevels,
  ...hardLevels,
];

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
  if (levelId.startsWith("easy")) return "Easy";
  if (levelId.startsWith("medium")) return "Medium";
  return "Hard";
}

// Calculate star rating based on player moves vs shortest solution
export function calculateStars(playerMoves: number, shortestMoves: number): 1 | 2 | 3 {
  if (playerMoves <= shortestMoves + 1) return 3;
  if (playerMoves <= shortestMoves + 3) return 2;
  return 1;
}
