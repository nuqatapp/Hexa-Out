import { LevelData, Direction } from "./types";

export const tutorialLevels: LevelData[] = [
  {
    id: "tutorial_1",
    name: "First Steps",
    tier: 1,
    boardRadius: 1,
    tiles: [{ q: 0, r: 0, dir: 0 as Direction }],
    shortestMoves: 1,
  },
  {
    id: "tutorial_2",
    name: "Two to Go",
    tier: 1,
    boardRadius: 1,
    tiles: [
      { q: 0, r: -1, dir: 1 as Direction },
      { q: 0, r: 1, dir: 5 as Direction },
    ],
    shortestMoves: 2,
  },
  {
    id: "tutorial_3",
    name: "Clear the Path",
    tier: 1,
    boardRadius: 2,
    tiles: [
      { q: -1, r: 0, dir: 0 as Direction },
      { q: 1, r: 0, dir: 0 as Direction },
    ],
    shortestMoves: 2,
  },
  {
    id: "tutorial_4",
    name: "Chain Reaction",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: -2, r: 0, dir: 0 as Direction },
      { q: 0, r: 0, dir: 0 as Direction },
      { q: 2, r: 0, dir: 0 as Direction },
    ],
    shortestMoves: 3,
  },
  {
    id: "tutorial_5",
    name: "New Directions",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: 0, r: 0, dir: 0 as Direction },
      { q: 0, r: -1, dir: 2 as Direction },
      { q: 1, r: 0, dir: 5 as Direction },
    ],
    shortestMoves: 3,
  },
  {
    id: "tutorial_6",
    name: "Think Ahead",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: -1, r: 0, dir: 0 as Direction },
      { q: 0, r: 0, dir: 1 as Direction },
      { q: 1, r: -1, dir: 3 as Direction },
      { q: 0, r: 1, dir: 2 as Direction },
    ],
    shortestMoves: 4,
  },
  {
    id: "tutorial_7",
    name: "Bigger Board",
    tier: 3,
    boardRadius: 3,
    tiles: [
      { q: 0, r: 0, dir: 0 as Direction },
      { q: 1, r: 0, dir: 0 as Direction },
      { q: 2, r: 0, dir: 0 as Direction },
      { q: -1, r: 1, dir: 1 as Direction },
    ],
    shortestMoves: 4,
  },
  {
    id: "tutorial_8",
    name: "Crossroads",
    tier: 3,
    boardRadius: 2,
    tiles: [
      { q: 0, r: 0, dir: 0 as Direction },
      { q: 0, r: -1, dir: 4 as Direction },
      { q: 1, r: -1, dir: 3 as Direction },
      { q: -1, r: 1, dir: 1 as Direction },
      { q: 0, r: 1, dir: 2 as Direction },
    ],
    shortestMoves: 5,
  },
  {
    id: "tutorial_9",
    name: "Tight Fit",
    tier: 3,
    boardRadius: 2,
    tiles: [
      { q: -1, r: 0, dir: 0 as Direction },
      { q: 0, r: 0, dir: 3 as Direction },
      { q: 1, r: 0, dir: 3 as Direction },
      { q: 0, r: -1, dir: 5 as Direction },
      { q: 0, r: 1, dir: 1 as Direction },
    ],
    shortestMoves: 5,
  },
  {
    id: "tutorial_10",
    name: "Graduate",
    tier: 4,
    boardRadius: 3,
    tiles: [
      { q: 0, r: 0, dir: 0 as Direction },
      { q: 1, r: 0, dir: 2 as Direction },
      { q: -1, r: 0, dir: 0 as Direction },
      { q: 0, r: -1, dir: 4 as Direction },
      { q: 0, r: 1, dir: 1 as Direction },
      { q: -1, r: 1, dir: 0 as Direction },
    ],
    shortestMoves: 6,
  },
];

export const easyLevels: LevelData[] = [
  {
    id: "easy_1",
    name: "Flow",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: -1, r: 0, dir: 0 as Direction },
      { q: 0, r: 0, dir: 5 as Direction },
      { q: 1, r: -1, dir: 3 as Direction },
    ],
    shortestMoves: 3,
  },
  {
    id: "easy_2",
    name: "Spiral",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: 0, r: 0, dir: 1 as Direction },
      { q: 1, r: -1, dir: 2 as Direction },
      { q: 0, r: -1, dir: 3 as Direction },
      { q: -1, r: 0, dir: 4 as Direction },
    ],
    shortestMoves: 4,
  },
  {
    id: "easy_3",
    name: "Triangle",
    tier: 2,
    boardRadius: 2,
    tiles: [
      { q: 0, r: 0, dir: 0 as Direction },
      { q: -1, r: 1, dir: 1 as Direction },
      { q: 1, r: -1, dir: 4 as Direction },
    ],
    shortestMoves: 3,
  },
  {
    id: "easy_4",
    name: "Converge",
    tier: 3,
    boardRadius: 2,
    tiles: [
      { q: -1, r: 0, dir: 0 as Direction },
      { q: 1, r: 0, dir: 3 as Direction },
      { q: 0, r: -1, dir: 5 as Direction },
      { q: 0, r: 1, dir: 2 as Direction },
    ],
    shortestMoves: 4,
  },
  {
    id: "easy_5",
    name: "Zigzag",
    tier: 3,
    boardRadius: 3,
    tiles: [
      { q: -2, r: 1, dir: 0 as Direction },
      { q: 0, r: 0, dir: 0 as Direction },
      { q: 2, r: -1, dir: 0 as Direction },
      { q: 1, r: 0, dir: 2 as Direction },
    ],
    shortestMoves: 4,
  },
];

export const mediumLevels: LevelData[] = [
  {
    id: "medium_1",
    name: "Interference",
    tier: 4,
    boardRadius: 3,
    tiles: [
      { q: -1, r: 0, dir: 0 as Direction },
      { q: 0, r: 0, dir: 3 as Direction },
      { q: 1, r: 0, dir: 0 as Direction },
      { q: 0, r: -1, dir: 5 as Direction },
      { q: 0, r: 1, dir: 1 as Direction },
      { q: -1, r: 1, dir: 0 as Direction },
    ],
    shortestMoves: 6,
  },
  {
    id: "medium_2",
    name: "Puzzle Box",
    tier: 4,
    boardRadius: 3,
    tiles: [
      { q: -2, r: 0, dir: 0 as Direction },
      { q: -1, r: 0, dir: 0 as Direction },
      { q: 0, r: 0, dir: 0 as Direction },
      { q: 1, r: 0, dir: 0 as Direction },
      { q: 2, r: 0, dir: 0 as Direction },
      { q: 0, r: -2, dir: 5 as Direction },
      { q: 0, r: 2, dir: 1 as Direction },
    ],
    shortestMoves: 7,
  },
  {
    id: "medium_3",
    name: "Pinwheel",
    tier: 5,
    boardRadius: 3,
    tiles: [
      { q: 1, r: 0, dir: 1 as Direction },
      { q: 1, r: -1, dir: 2 as Direction },
      { q: 0, r: -1, dir: 3 as Direction },
      { q: -1, r: 0, dir: 4 as Direction },
      { q: -1, r: 1, dir: 5 as Direction },
      { q: 0, r: 1, dir: 0 as Direction },
    ],
    shortestMoves: 6,
  },
];

export const hardLevels: LevelData[] = [
  {
    id: "hard_1",
    name: "Labyrinth",
    tier: 6,
    boardRadius: 3,
    tiles: [
      { q: 0, r: 0, dir: 0 as Direction },
      { q: 1, r: 0, dir: 2 as Direction },
      { q: 2, r: 0, dir: 3 as Direction },
      { q: -1, r: 0, dir: 0 as Direction },
      { q: -2, r: 0, dir: 0 as Direction },
      { q: 0, r: -1, dir: 5 as Direction },
      { q: 0, r: 1, dir: 1 as Direction },
      { q: 1, r: -1, dir: 4 as Direction },
    ],
    shortestMoves: 8,
  },
  {
    id: "hard_2",
    name: "Gridlock",
    tier: 7,
    boardRadius: 3,
    tiles: [
      { q: -2, r: 1, dir: 0 as Direction },
      { q: -1, r: 1, dir: 0 as Direction },
      { q: 0, r: 1, dir: 0 as Direction },
      { q: 1, r: 0, dir: 0 as Direction },
      { q: 2, r: -1, dir: 0 as Direction },
      { q: 0, r: -1, dir: 4 as Direction },
      { q: -1, r: 0, dir: 1 as Direction },
      { q: 1, r: -1, dir: 3 as Direction },
      { q: 0, r: 0, dir: 2 as Direction },
    ],
    shortestMoves: 9,
  },
];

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
