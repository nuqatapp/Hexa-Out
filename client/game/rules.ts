import { GameState, Tile, LevelData, MoveResult, HexCoord } from "./types";
import { hexKey, NEIGHBORS } from "./hexMath";

function normalizeRotation(rotation: number): number {
  return ((rotation % 360) + 360) % 360;
}

function areNeighbors(a: HexCoord, b: HexCoord): boolean {
  for (const n of NEIGHBORS) {
    if (a.q + n.q === b.q && a.r + n.r === b.r) {
      return true;
    }
  }
  return false;
}

export function initializeLevel(level: LevelData): GameState {
  const tiles: Tile[] = level.tiles.map((t, i) => ({
    id: `tile_${i}`,
    q: t.q,
    r: t.r,
    rotation: t.rotation ?? 0,
    targetRotation: t.targetRotation ?? 0,
    hits: t.hits ?? 1,
    isLocked: t.isLocked ?? false,
    portalId: t.portalId,
  }));

  const tilesById = new Map<string, Tile>();
  const coordToId = new Map<string, string>();

  for (const tile of tiles) {
    tilesById.set(tile.id, tile);
    coordToId.set(hexKey(tile.q, tile.r), tile.id);
  }

  const adjacency = new Map<string, string[]>();
  for (const tile of tiles) {
    const neighbors: string[] = [];
    for (const other of tiles) {
      if (tile.id !== other.id && areNeighbors(tile, other)) {
        neighbors.push(other.id);
      }
    }
    adjacency.set(tile.id, neighbors);
  }

  const isWon = checkWinCondition(tiles);

  return {
    levelId: level.id,
    tiles,
    tilesById,
    adjacency,
    history: [],
    moveCount: 0,
    isWon,
    animating: false,
    animatingTileId: null,
  };
}

function checkWinCondition(tiles: Tile[]): boolean {
  for (const tile of tiles) {
    if (!tile.isLocked) {
      const currentNorm = normalizeRotation(tile.rotation);
      const targetNorm = normalizeRotation(tile.targetRotation);
      if (currentNorm !== targetNorm) {
        return false;
      }
    }
  }
  return true;
}

export function applyMove(state: GameState, tileId: string): GameState | null {
  const tile = state.tilesById.get(tileId);
  if (!tile || tile.isLocked) {
    return null;
  }

  const affectedTileIds: string[] = [tileId];

  if (tile.portalId) {
    for (const t of state.tiles) {
      if (t.portalId === tile.portalId && t.id !== tileId && !t.isLocked) {
        affectedTileIds.push(t.id);
      }
    }
  }

  const neighborIds = state.adjacency.get(tileId) || [];
  for (const nId of neighborIds) {
    const neighbor = state.tilesById.get(nId);
    if (neighbor && !neighbor.isLocked && !affectedTileIds.includes(nId)) {
      affectedTileIds.push(nId);
    }
  }

  if (tile.hits > 1) {
    const newTile = { ...tile, hits: tile.hits - 1 };
    const newTiles = state.tiles.map((t) =>
      t.id === tileId ? newTile : t
    );
    const newTilesById = new Map(state.tilesById);
    newTilesById.set(tileId, newTile);

    return {
      ...state,
      tiles: newTiles,
      tilesById: newTilesById,
      history: [...state.history, state],
      moveCount: state.moveCount + 1,
      isWon: false,
    };
  }

  const newTiles = state.tiles.map((t) => {
    if (t.id === tileId) {
      return { ...t, rotation: normalizeRotation(t.rotation + 60) };
    }
    if (affectedTileIds.includes(t.id) && t.id !== tileId) {
      return { ...t, rotation: normalizeRotation(t.rotation - 60) };
    }
    return t;
  });

  const newTilesById = new Map<string, Tile>();
  for (const t of newTiles) {
    newTilesById.set(t.id, t);
  }

  const isWon = checkWinCondition(newTiles);

  return {
    ...state,
    tiles: newTiles,
    tilesById: newTilesById,
    history: [...state.history, state],
    moveCount: state.moveCount + 1,
    isWon,
  };
}

export function undoMove(state: GameState): GameState | null {
  if (state.history.length === 0) {
    return null;
  }
  return state.history[state.history.length - 1];
}

export function resetLevel(state: GameState, level: LevelData): GameState {
  return initializeLevel(level);
}

export function getValidMoves(state: GameState): string[] {
  return state.tiles.filter((t) => !t.isLocked).map((t) => t.id);
}

export function isStuck(state: GameState): boolean {
  return false;
}

export function stateHash(state: GameState): string {
  const tileStates = state.tiles
    .filter((t) => !t.isLocked)
    .map((t) => `${t.q},${t.r},${normalizeRotation(t.rotation)}`)
    .sort()
    .join("|");
  return tileStates;
}

export function getAlignedCount(state: GameState): { aligned: number; total: number } {
  let aligned = 0;
  let total = 0;
  for (const tile of state.tiles) {
    if (!tile.isLocked) {
      total++;
      if (normalizeRotation(tile.rotation) === normalizeRotation(tile.targetRotation)) {
        aligned++;
      }
    }
  }
  return { aligned, total };
}
