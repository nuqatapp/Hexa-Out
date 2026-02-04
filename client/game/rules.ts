import { GameState, Tile, LevelData, MoveResult, HexCoord } from "./types";
import { hexKey, DIRECTIONS, generateHexBoard } from "./hexMath";

export function initializeLevel(level: LevelData): GameState {
  const boardCells = level.customCells
    ? new Set(level.customCells.map((c) => hexKey(c.q, c.r)))
    : generateHexBoard(level.boardRadius);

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

  return {
    levelId: level.id,
    boardCells,
    tiles,
    tilesById,
    occupancy,
    history: [],
    moveCount: 0,
    isWon: false,
    animating: false,
    animatingTileId: null,
  };
}

export function canTileExit(
  tile: Tile,
  boardCells: Set<string>,
  occupancy: Map<string, string>
): MoveResult {
  if (tile.removed) {
    return { success: false };
  }

  const dir = DIRECTIONS[tile.dir];
  const path: HexCoord[] = [{ q: tile.q, r: tile.r }];

  let q = tile.q;
  let r = tile.r;

  while (true) {
    q += dir.q;
    r += dir.r;
    const key = hexKey(q, r);

    if (!boardCells.has(key)) {
      path.push({ q, r });
      return { success: true, exitPath: path };
    }

    if (occupancy.has(key)) {
      return { success: false };
    }

    path.push({ q, r });
  }
}

export function applyMove(state: GameState, tileId: string): GameState | null {
  const tile = state.tilesById.get(tileId);
  if (!tile || tile.removed) {
    return null;
  }

  const result = canTileExit(tile, state.boardCells, state.occupancy);
  if (!result.success) {
    return null;
  }

  const newOccupancy = new Map(state.occupancy);
  newOccupancy.delete(hexKey(tile.q, tile.r));

  const newTiles = state.tiles.map((t) =>
    t.id === tileId ? { ...t, removed: true } : t
  );

  const newTilesById = new Map(state.tilesById);
  newTilesById.set(tileId, { ...tile, removed: true });

  const remainingTiles = newTiles.filter((t) => !t.removed);
  const isWon = remainingTiles.length === 0;

  return {
    ...state,
    tiles: newTiles,
    tilesById: newTilesById,
    occupancy: newOccupancy,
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
  const validMoves: string[] = [];

  for (const tile of state.tiles) {
    if (!tile.removed) {
      const result = canTileExit(tile, state.boardCells, state.occupancy);
      if (result.success) {
        validMoves.push(tile.id);
      }
    }
  }

  return validMoves;
}

export function isStuck(state: GameState): boolean {
  if (state.isWon) return false;
  return getValidMoves(state).length === 0;
}

export function stateHash(state: GameState): string {
  const activeTiles = state.tiles
    .filter((t) => !t.removed)
    .map((t) => `${t.q},${t.r},${t.dir}`)
    .sort()
    .join("|");
  return activeTiles;
}
