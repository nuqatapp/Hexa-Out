import { GameState, LevelData } from "./types";
import { initializeLevel, applyMove, getValidMoves, stateHash } from "./rules";

interface SolverResult {
  solvable: boolean;
  shortestPath: string[] | null;
  moveCount: number;
  nodesExplored: number;
}

interface SolverNode {
  state: GameState;
  path: string[];
}

export function solveLevel(
  level: LevelData,
  maxNodes: number = 100000
): SolverResult {
  const initialState = initializeLevel(level);

  if (initialState.isWon) {
    return {
      solvable: true,
      shortestPath: [],
      moveCount: 0,
      nodesExplored: 1,
    };
  }

  const visited = new Set<string>();
  const queue: SolverNode[] = [
    {
      state: initialState,
      path: [],
    },
  ];

  let nodesExplored = 0;

  while (queue.length > 0 && nodesExplored < maxNodes) {
    const { state, path } = queue.shift()!;
    nodesExplored++;

    const hash = stateHash(state);
    if (visited.has(hash)) {
      continue;
    }
    visited.add(hash);

    const validMoves = getValidMoves(state);

    for (const tileId of validMoves) {
      const newState = applyMove(state, tileId);
      if (!newState) continue;

      const newPath = [...path, tileId];

      if (newState.isWon) {
        return {
          solvable: true,
          shortestPath: newPath,
          moveCount: newPath.length,
          nodesExplored,
        };
      }

      queue.push({
        state: newState,
        path: newPath,
      });
    }
  }

  return {
    solvable: false,
    shortestPath: null,
    moveCount: -1,
    nodesExplored,
  };
}

export function getHint(state: GameState, level: LevelData): string | null {
  const tempLevel: LevelData = {
    ...level,
    tiles: state.tiles
      .filter((t) => !t.removed)
      .map((t) => ({ q: t.q, r: t.r, dir: t.dir })),
  };

  const result = solveLevel(tempLevel, 50000);

  if (result.solvable && result.shortestPath && result.shortestPath.length > 0) {
    return result.shortestPath[0];
  }

  return null;
}

export function validateLevel(level: LevelData): {
  valid: boolean;
  shortestMoves?: number;
  error?: string;
} {
  const result = solveLevel(level);

  if (!result.solvable) {
    return {
      valid: false,
      error: `Level is not solvable (explored ${result.nodesExplored} nodes)`,
    };
  }

  return {
    valid: true,
    shortestMoves: result.moveCount,
  };
}

export function calculateDifficulty(level: LevelData): {
  tier: number;
  shortestMoves: number;
  branchingFactor: number;
} {
  const result = solveLevel(level);

  if (!result.solvable) {
    return { tier: 0, shortestMoves: -1, branchingFactor: 0 };
  }

  const moves = result.moveCount;

  let tier: number;
  if (moves <= 2) tier = 1;
  else if (moves <= 4) tier = 2;
  else if (moves <= 6) tier = 3;
  else if (moves <= 8) tier = 4;
  else if (moves <= 10) tier = 5;
  else if (moves <= 12) tier = 6;
  else if (moves <= 15) tier = 7;
  else if (moves <= 18) tier = 8;
  else if (moves <= 22) tier = 9;
  else tier = 10;

  const branchingFactor = result.nodesExplored / Math.max(moves, 1);

  return {
    tier,
    shortestMoves: moves,
    branchingFactor,
  };
}
