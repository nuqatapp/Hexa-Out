import { GameState, Tile, LevelData, HistorySnapshot } from "./types";
import { hexKey, DIRECTIONS } from "./hexMath";

const MAX_HISTORY = 50;

// ─── INDEX BUILDERS ───────────────────────────────────────────────────────────
// Fast lookup maps rebuilt after every state change.

function buildCoordToId(tiles: Tile[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const tile of tiles) {
    map.set(hexKey(tile.q, tile.r), tile.id);
  }
  return map;
}

function buildTilesById(tiles: Tile[]): Map<string, Tile> {
  const map = new Map<string, Tile>();
  for (const tile of tiles) {
    map.set(tile.id, tile);
  }
  return map;
}

function buildAdjacency(tiles: Tile[], coordToId: Map<string, string>): Map<string, string[]> {
  const adjacency = new Map<string, string[]>();
  for (const tile of tiles) {
    const neighbors: string[] = [];
    for (const dir of DIRECTIONS) {
      const nKey = hexKey(tile.q + dir.q, tile.r + dir.r);
      const nId = coordToId.get(nKey);
      if (nId !== undefined) {
        neighbors.push(nId);
      }
    }
    adjacency.set(tile.id, neighbors);
  }
  return adjacency;
}

// ─── LEVEL INITIALISATION ────────────────────────────────────────────────────

export function initializeLevel(level: LevelData): GameState {
  const tiles: Tile[] = level.tiles.map((t, i) => ({
    id: `tile_${i}`,
    q: t.q,
    r: t.r,
    direction: t.direction ?? 0,
    hits: t.hits ?? 1,
    isLocked: t.isLocked ?? false,
    portalId: t.portalId,
    isTimed: t.isTimed,
    timerSeconds: t.timerSeconds,
  }));

  const tilesById = buildTilesById(tiles);
  const coordToId = buildCoordToId(tiles);
  const adjacency = buildAdjacency(tiles, coordToId);
  const isWon = checkWinCondition(tiles);

  const activeTimers = new Map<string, number>();
  for (const tile of tiles) {
    if (tile.isTimed && tile.timerSeconds) {
      activeTimers.set(tile.id, tile.timerSeconds);
    }
  }

  return {
    levelId: level.id,
    tiles,
    tilesById,
    coordToId,
    adjacency,
    history: [],
    moveCount: 0,
    isWon,
    animating: false,
    animatingTileId: null,
    activeTimers,
  };
}

// ─── WIN CONDITION ────────────────────────────────────────────────────────────

function checkWinCondition(tiles: Tile[]): boolean {
  return tiles.filter(t => !t.isLocked).length === 0;
}

// ─── MOVE VALIDATION ─────────────────────────────────────────────────────────
// Check whether a tile's path is clear in its facing direction.

function canTileExit(tile: Tile, coordToId: Map<string, string>, ignorePositions?: Set<string>): boolean {
  if (tile.isLocked) return false;
  
  const dir = DIRECTIONS[tile.direction];
  let q = tile.q + dir.q;
  let r = tile.r + dir.r;
  
  for (let step = 0; step < 20; step++) {
    const key = hexKey(q, r);
    if (coordToId.has(key) && !(ignorePositions && ignorePositions.has(key))) {
      return false;
    }
    q += dir.q;
    r += dir.r;
  }
  
  return true;
}

function createSnapshot(state: GameState): HistorySnapshot {
  return {
    tiles: state.tiles.map(t => ({ ...t })),
    moveCount: state.moveCount,
    activeTimers: new Map(state.activeTimers),
  };
}

export type MoveFailReason = "blocked" | "portal_partner_blocked" | null;

export function getMoveFailReason(state: GameState, tileId: string): MoveFailReason {
  const tile = state.tilesById.get(tileId);
  if (!tile || tile.isLocked) return "blocked";

  if (tile.portalId) {
    const ownPathClear = canTileExit(tile, state.coordToId, new Set([hexKey(tile.q, tile.r)]));
    if (!ownPathClear) return "blocked";

    const portalTiles = state.tiles.filter(
      t => t.portalId === tile.portalId && !t.isLocked
    );
    const portalPositions = new Set(portalTiles.map(t => hexKey(t.q, t.r)));
    const allCanExit = portalTiles.every(t => canTileExit(t, state.coordToId, portalPositions));
    if (!allCanExit) return "portal_partner_blocked";
    return null;
  }

  if (!canTileExit(tile, state.coordToId)) return "blocked";
  return null;
}

// ─── MOVE APPLICATION ─────────────────────────────────────────────────────────
// Returns a new immutable GameState after a tile move, or null if invalid.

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

    const snapshot = createSnapshot(state);
    const history = [...state.history, snapshot];
    if (history.length > MAX_HISTORY) history.shift();

    return {
      ...state,
      tiles: newTiles,
      tilesById: newTilesById,
      history,
      moveCount: state.moveCount + 1,
      isWon: false,
    };
  }

  let tilesToRemove: string[] = [];

  if (tile.portalId) {
    const portalTiles = state.tiles.filter(
      t => t.portalId === tile.portalId && !t.isLocked
    );
    const portalPositions = new Set(portalTiles.map(t => hexKey(t.q, t.r)));
    const allCanExit = portalTiles.every(t => canTileExit(t, state.coordToId, portalPositions));
    if (!allCanExit) {
      return null;
    }
    tilesToRemove = portalTiles.map(t => t.id);
  } else {
    if (!canTileExit(tile, state.coordToId)) {
      return null;
    }
    tilesToRemove = [tileId];
  }

  const removeSet = new Set(tilesToRemove);
  const newTiles = state.tiles.filter(t => !removeSet.has(t.id));
  
  const newTilesById = buildTilesById(newTiles);
  const newCoordToId = buildCoordToId(newTiles);
  const newAdjacency = buildAdjacency(newTiles, newCoordToId);

  const isWon = checkWinCondition(newTiles);

  const snapshot = createSnapshot(state);
  const history = [...state.history, snapshot];
  if (history.length > MAX_HISTORY) history.shift();

  const newActiveTimers = new Map(state.activeTimers);
  for (const id of tilesToRemove) {
    newActiveTimers.delete(id);
  }

  return {
    ...state,
    tiles: newTiles,
    tilesById: newTilesById,
    coordToId: newCoordToId,
    adjacency: newAdjacency,
    history,
    moveCount: state.moveCount + 1,
    isWon,
    activeTimers: newActiveTimers,
  };
}

// ─── TIMED TILE EXPIRY ────────────────────────────────────────────────────────
// Converts a timed tile to a locked tile when its countdown reaches zero.

export function expireTimedTile(state: GameState, tileId: string): GameState {
  const tile = state.tilesById.get(tileId);
  if (!tile) return state;

  const newTile: Tile = { ...tile, isLocked: true, isTimed: false, timerSeconds: undefined };
  const newTiles = state.tiles.map(t => t.id === tileId ? newTile : t);
  const newTilesById = buildTilesById(newTiles);
  const newCoordToId = buildCoordToId(newTiles);
  const newAdjacency = buildAdjacency(newTiles, newCoordToId);

  const newActiveTimers = new Map(state.activeTimers);
  newActiveTimers.delete(tileId);

  return {
    ...state,
    tiles: newTiles,
    tilesById: newTilesById,
    coordToId: newCoordToId,
    adjacency: newAdjacency,
    activeTimers: newActiveTimers,
  };
}

// ─── UNDO & RESET ────────────────────────────────────────────────────────────

export function undoMove(state: GameState): GameState | null {
  if (state.history.length === 0) {
    return null;
  }
  const snapshot = state.history[state.history.length - 1];
  const tiles = snapshot.tiles;
  const tilesById = buildTilesById(tiles);
  const coordToId = buildCoordToId(tiles);
  const adjacency = buildAdjacency(tiles, coordToId);

  return {
    ...state,
    tiles,
    tilesById,
    coordToId,
    adjacency,
    history: state.history.slice(0, -1),
    moveCount: snapshot.moveCount,
    isWon: false,
    activeTimers: snapshot.activeTimers ?? new Map(),
  };
}

export function resetLevel(state: GameState, level: LevelData): GameState {
  return initializeLevel(level);
}

// ─── VALID MOVE ENUMERATION ───────────────────────────────────────────────────

export function getValidMoves(state: GameState): string[] {
  const validIds: string[] = [];
  const checkedPortals = new Set<string>();

  for (const tile of state.tiles) {
    if (tile.isLocked) continue;

    if (tile.portalId) {
      if (checkedPortals.has(tile.portalId)) {
        if (validIds.some(id => {
          const t = state.tilesById.get(id);
          return t && t.portalId === tile.portalId;
        })) {
          validIds.push(tile.id);
        }
        continue;
      }
      checkedPortals.add(tile.portalId);

      const portalTiles = state.tiles.filter(
        t => t.portalId === tile.portalId && !t.isLocked
      );
      const portalPositions = new Set(portalTiles.map(t => hexKey(t.q, t.r)));
      const allCanExit = portalTiles.every(t => canTileExit(t, state.coordToId, portalPositions));
      if (allCanExit) {
        for (const pt of portalTiles) {
          validIds.push(pt.id);
        }
      }
    } else {
      if (canTileExit(tile, state.coordToId)) {
        validIds.push(tile.id);
      }
    }
  }

  return validIds;
}

export function isStuck(state: GameState): boolean {
  if (state.isWon) return false;
  
  const checkedPortals = new Set<string>();

  for (const tile of state.tiles) {
    if (tile.isLocked) continue;

    if (tile.portalId) {
      if (checkedPortals.has(tile.portalId)) continue;
      checkedPortals.add(tile.portalId);

      const portalTiles = state.tiles.filter(
        t => t.portalId === tile.portalId && !t.isLocked
      );
      const portalPositions = new Set(portalTiles.map(t => hexKey(t.q, t.r)));
      const allCanExit = portalTiles.every(t => canTileExit(t, state.coordToId, portalPositions));
      if (allCanExit) return false;
    } else {
      if (canTileExit(tile, state.coordToId)) {
        return false;
      }
    }
  }
  return true;
}

// ─── BOOSTER: FORCE REMOVE ───────────────────────────────────────────────────
// Used by drill/hammer/bomb boosters to bypass normal move rules.

export function forceRemoveTiles(state: GameState, tileIds: string[]): GameState {
  const removeSet = new Set(tileIds);
  const snapshot = createSnapshot(state);
  const history = [...state.history, snapshot];
  if (history.length > MAX_HISTORY) history.shift();

  const newTiles = state.tiles.filter(t => !removeSet.has(t.id));
  const newTilesById = buildTilesById(newTiles);
  const newCoordToId = buildCoordToId(newTiles);
  const newAdjacency = buildAdjacency(newTiles, newCoordToId);
  const isWon = checkWinCondition(newTiles);

  const newActiveTimers = new Map(state.activeTimers);
  for (const id of tileIds) {
    newActiveTimers.delete(id);
  }

  return {
    ...state,
    tiles: newTiles,
    tilesById: newTilesById,
    coordToId: newCoordToId,
    adjacency: newAdjacency,
    history,
    moveCount: state.moveCount,
    isWon,
    activeTimers: newActiveTimers,
  };
}

// ─── NEIGHBOR & BFS HELPERS ───────────────────────────────────────────────────

export function getNeighborTileIds(state: GameState, tileId: string): string[] {
  const tile = state.tilesById.get(tileId);
  if (!tile) return [];
  const ids: string[] = [];
  for (const dir of DIRECTIONS) {
    const key = hexKey(tile.q + dir.q, tile.r + dir.r);
    const nId = state.coordToId.get(key);
    if (nId !== undefined) {
      ids.push(nId);
    }
  }
  return ids;
}

export function getHalfTilesBFS(state: GameState, startTileId: string): string[] {
  const nonLocked = state.tiles.filter(t => !t.isLocked);
  const halfCount = Math.ceil(nonLocked.length / 2);
  const visited = new Set<string>();
  const queue: string[] = [startTileId];
  visited.add(startTileId);

  while (queue.length > 0 && visited.size < halfCount) {
    const current = queue.shift()!;
    for (const dir of DIRECTIONS) {
      const tile = state.tilesById.get(current);
      if (!tile) continue;
      const key = hexKey(tile.q + dir.q, tile.r + dir.r);
      const nId = state.coordToId.get(key);
      if (nId !== undefined && !visited.has(nId)) {
        const neighbor = state.tilesById.get(nId);
        if (neighbor && !neighbor.isLocked) {
          visited.add(nId);
          queue.push(nId);
          if (visited.size >= halfCount) break;
        }
      }
    }
  }

  return Array.from(visited);
}

// ─── STATE HASH ───────────────────────────────────────────────────────────────
// Produces a compact string fingerprint of the board for BFS de-duplication.

export function stateHash(state: GameState): string {
  const tileStates = state.tiles
    .filter((t) => !t.isLocked)
    .map((t) => `${t.q},${t.r},${t.direction},${t.hits ?? 1}`)
    .sort()
    .join("|");
  return tileStates;
}

export function getRemainingCount(state: GameState, initialTotal?: number): { remaining: number; total: number } {
  const nonLocked = state.tiles.filter(t => !t.isLocked);
  return { remaining: nonLocked.length, total: initialTotal ?? nonLocked.length };
}
