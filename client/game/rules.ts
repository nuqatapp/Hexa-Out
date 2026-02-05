import { GameState, Tile, LevelData, Direction } from "./types";
import { hexKey, DIRECTIONS } from "./hexMath";

export function initializeLevel(level: LevelData): GameState {
  const tiles: Tile[] = level.tiles.map((t, i) => ({
    id: `tile_${i}`,
    q: t.q,
    r: t.r,
    direction: t.direction ?? 0,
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
      if (tile.id !== other.id) {
        const dq = Math.abs(tile.q - other.q);
        const dr = Math.abs(tile.r - other.r);
        const ds = Math.abs((tile.q + tile.r) - (other.q + other.r));
        if (dq <= 1 && dr <= 1 && ds <= 1) {
          neighbors.push(other.id);
        }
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
  return tiles.filter(t => !t.isLocked).length === 0;
}

function canTileExit(tile: Tile, allTiles: Tile[]): boolean {
  if (tile.isLocked) return false;
  
  const dir = DIRECTIONS[tile.direction];
  let q = tile.q + dir.q;
  let r = tile.r + dir.r;
  
  for (let step = 0; step < 20; step++) {
    const blockingTile = allTiles.find(t => t.q === q && t.r === r);
    if (blockingTile) {
      return false;
    }
    q += dir.q;
    r += dir.r;
  }
  
  return true;
}

export function applyMove(state: GameState, tileId: string): GameState | null {
  const tile = state.tilesById.get(tileId);
  if (!tile || tile.isLocked) {
    return null;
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

  let tilesToRemove: string[] = [];

  if (tile.portalId) {
    const portalTiles = state.tiles.filter(
      t => t.portalId === tile.portalId && !t.isLocked
    );
    const allCanExit = portalTiles.every(t => canTileExit(t, state.tiles));
    if (!allCanExit) {
      return null;
    }
    tilesToRemove = portalTiles.map(t => t.id);
  } else {
    if (!canTileExit(tile, state.tiles)) {
      return null;
    }
    tilesToRemove = [tileId];
  }

  const newTiles = state.tiles.filter(t => !tilesToRemove.includes(t.id));
  
  const newTilesById = new Map<string, Tile>();
  for (const t of newTiles) {
    newTilesById.set(t.id, t);
  }

  const newAdjacency = new Map<string, string[]>();
  for (const t of newTiles) {
    const neighbors: string[] = [];
    for (const other of newTiles) {
      if (t.id !== other.id) {
        const dq = Math.abs(t.q - other.q);
        const dr = Math.abs(t.r - other.r);
        const ds = Math.abs((t.q + t.r) - (other.q + other.r));
        if (dq <= 1 && dr <= 1 && ds <= 1) {
          neighbors.push(other.id);
        }
      }
    }
    newAdjacency.set(t.id, neighbors);
  }

  const isWon = checkWinCondition(newTiles);

  return {
    ...state,
    tiles: newTiles,
    tilesById: newTilesById,
    adjacency: newAdjacency,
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
  return state.tiles
    .filter(t => !t.isLocked && canTileExit(t, state.tiles))
    .map(t => t.id);
}

export function isStuck(state: GameState): boolean {
  if (state.isWon) return false;
  return getValidMoves(state).length === 0;
}

export function stateHash(state: GameState): string {
  const tileStates = state.tiles
    .filter((t) => !t.isLocked)
    .map((t) => `${t.q},${t.r},${t.direction}`)
    .sort()
    .join("|");
  return tileStates;
}

export function getRemainingCount(state: GameState): { remaining: number; total: number } {
  const nonLocked = state.tiles.filter(t => !t.isLocked);
  return { remaining: nonLocked.length, total: nonLocked.length };
}
