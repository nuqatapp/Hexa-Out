import { GameState, LevelData, LevelMetrics } from "./types";
import { initializeLevel, applyMove, getValidMoves, stateHash } from "./rules";

// ─── SOLVER TYPES ─────────────────────────────────────────────────────────────

interface SolverResult {
  solvable: boolean;
  shortestPath: string[] | null;
  moveCount: number;
  nodesExplored: number;
  metrics: LevelMetrics | null;
}

interface SolverNode {
  state: GameState;
  path: string[];
}

// ─── BFS SOLVER ───────────────────────────────────────────────────────────────
// Breadth-first search over all reachable game states to find the shortest
// solution. Returns early if the board is already solved or is unsolvable.

export function solveLevel(
  level: LevelData,
  maxNodes: number = 100000
): SolverResult {
  const initialState = initializeLevel(level);
  const tileCount = level.tiles.length;
  const iceTileCount = level.tiles.filter(t => (t.hits ?? 1) > 1).length;
  const lockedTileCount = level.tiles.filter(t => t.isLocked).length;
  const portalIds = new Set(level.tiles.filter(t => t.portalId).map(t => t.portalId));
  const portalPairCount = portalIds.size;
  const startLegalMoves = getValidMoves(initialState).length;

  if (initialState.isWon) {
    return {
      solvable: true,
      shortestPath: [],
      moveCount: 0,
      nodesExplored: 1,
      metrics: {
        tileCount,
        iceTileCount,
        lockedTileCount,
        portalPairCount,
        startLegalMoves,
        shortestSolutionLength: 0,
        avgBranch: 0,
        forcedFraction: 1,
      },
    };
  }

  const visited = new Set<string>();
  const queue: SolverNode[] = [{ state: initialState, path: [] }];
  let nodesExplored = 0;

  while (queue.length > 0 && nodesExplored < maxNodes) {
    const { state, path } = queue.shift()!;
    nodesExplored++;

    const hash = stateHash(state);
    if (visited.has(hash)) continue;
    visited.add(hash);

    const validMoves = getValidMoves(state);

    for (const tileId of validMoves) {
      const newState = applyMove(state, tileId);
      if (!newState) continue;

      const newPath = [...path, tileId];

      if (newState.isWon) {
        const metrics = computeMetrics(level, newPath, tileCount, iceTileCount, lockedTileCount, portalPairCount, startLegalMoves);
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

// ─── METRICS COMPUTATION ─────────────────────────────────────────────────────
// Replays the solution path and records branching factor and forced-move rate.

function computeMetrics(
  level: LevelData,
  solutionPath: string[],
  tileCount: number,
  iceTileCount: number,
  lockedTileCount: number,
  portalPairCount: number,
  startLegalMoves: number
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
    iceTileCount,
    lockedTileCount,
    portalPairCount,
    startLegalMoves,
    shortestSolutionLength: solutionPath.length,
    avgBranch: Math.round(avgBranch * 100) / 100,
    forcedFraction: Math.round(forcedFraction * 100) / 100,
  };
}

// ─── PUBLIC API ───────────────────────────────────────────────────────────────

export function getHint(state: GameState, level: LevelData): string | null {
  const tempLevel: LevelData = {
    ...level,
    tiles: state.tiles
      .map((t) => ({ q: t.q, r: t.r, direction: t.direction, hits: t.hits, isLocked: t.isLocked, portalId: t.portalId })),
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
  metrics?: LevelMetrics;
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
    metrics: result.metrics ?? undefined,
  };
}

export function solveLevelWithMetrics(
  level: LevelData,
  maxNodes: number = 100000
): SolverResult {
  return solveLevel(level, maxNodes);
}
