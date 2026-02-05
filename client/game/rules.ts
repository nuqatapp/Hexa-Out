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
    hits: t.hits ?? 1,
    isLocked: t.isLocked ?? false,
    removed: false,
    portalId: t.portalId,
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
  if (tile.removed || tile.isLocked) {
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

  // Portal tile logic: all tiles with the same portalId must be able to exit
  const portalTiles: Tile[] = [];
  if (tile.portalId) {
    for (const t of state.tiles) {
      if (t.portalId === tile.portalId && !t.removed) {
        portalTiles.push(t);
      }
    }
    // Check if ALL portal twins can exit
    for (const pt of portalTiles) {
      const ptResult = canTileExit(pt, state.boardCells, state.occupancy);
      if (!ptResult.success) {
        return null; // Cannot move - a portal twin is blocked
      }
    }
  }

  // Handle ice tiles (hits > 1) - only crack the tapped tile, not portal twins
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

  // Remove the tile (and portal twins if applicable)
  const tilesToRemove = tile.portalId ? portalTiles : [tile];
  
  const newOccupancy = new Map(state.occupancy);
  for (const t of tilesToRemove) {
    newOccupancy.delete(hexKey(t.q, t.r));
  }

  const removeIds = new Set(tilesToRemove.map(t => t.id));
  const newTiles = state.tiles.map((t) =>
    removeIds.has(t.id) ? { ...t, removed: true } : t
  );

  const newTilesById = new Map(state.tilesById);
  for (const t of tilesToRemove) {
    newTilesById.set(t.id, { ...t, removed: true });
  }

  const remainingTiles = newTiles.filter((t) => !t.removed && !t.isLocked);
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
    .filter((t) => !t.removed && !t.isLocked)
    .map((t) => `${t.q},${t.r},${t.dir},${t.hits}`)
    .sort()
    .join("|");
  return activeTiles;
}

export function validateFullBoard(level: LevelData): { valid: boolean; missingCells: string[]; duplicateCells: string[] } {
  const boardCells = generateHexBoard(level.boardRadius);
  const tileCells = new Set<string>();
  const duplicateCells: string[] = [];
  const missingCells: string[] = [];

  for (const tile of level.tiles) {
    const key = hexKey(tile.q, tile.r);
    if (tileCells.has(key)) {
      duplicateCells.push(key);
    }
    tileCells.add(key);
  }

  for (const cell of boardCells) {
    if (!tileCells.has(cell)) {
      missingCells.push(cell);
    }
  }

  return {
    valid: missingCells.length === 0 && duplicateCells.length === 0,
    missingCells,
    duplicateCells,
  };
}
