import { GameState, Tile, LevelData, HistorySnapshot } from "./types";
import { hexKey, DIRECTIONS } from "./hexMath";

// Maximum number of moves stored in the undo history stack.
const MAX_HISTORY = 50;

// ─── INDEX BUILDERS ───────────────────────────────────────────────────────────
// These three maps are derived from the tile array and rebuilt after every
// state mutation. They trade memory for O(1) lookup performance.

/**
 * Builds a Map from hexKey("q,r") → tile ID for fast coordinate lookups.
 * Used to check whether a cell is occupied during path validation.
 */
function buildCoordToId(tiles: Tile[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const tile of tiles) {
    map.set(hexKey(tile.q, tile.r), tile.id);
  }
  return map;
}

/**
 * Builds a Map from tile ID → Tile object for O(1) tile retrieval by ID.
 */
function buildTilesById(tiles: Tile[]): Map<string, Tile> {
  const map = new Map<string, Tile>();
  for (const tile of tiles) {
    map.set(tile.id, tile);
  }
  return map;
}

/**
 * Builds a Map from tile ID → array of directly adjacent tile IDs.
 * Only tiles that exist on the board are included as neighbours.
 * Rebuilt after every state change so it always reflects the current board.
 */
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

/**
 * Converts a LevelData definition into a live GameState ready for play.
 *
 * Responsibilities:
 * - Assigns stable string IDs to every tile (tile_0, tile_1, …).
 * - Applies defaults for optional tile fields (direction=0, hits=1, isLocked=false).
 * - Builds the three lookup indexes (tilesById, coordToId, adjacency).
 * - Populates activeTimers for any tiles that carry a countdown.
 * - Runs an initial win check (always false for valid levels, but guards edge cases).
 *
 * @param level - The level definition from the level generator or catalogue.
 * @returns A fully initialised GameState with an empty history and moveCount=0.
 */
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

  // Seed activeTimers from each timed tile's initial countdown value.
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

/**
 * Returns true when every non-locked tile has been removed from the board.
 * Locked tiles are permanent obstacles and are excluded from the win check.
 */
function checkWinCondition(tiles: Tile[]): boolean {
  return tiles.filter(t => !t.isLocked).length === 0;
}

// ─── MOVE VALIDATION ─────────────────────────────────────────────────────────

/**
 * Checks whether tile's exit path is clear in its facing direction.
 *
 * Walks up to 20 cells in the tile's direction; if any occupied cell is
 * encountered the path is blocked. The optional `ignorePositions` set lets
 * portal validation exclude the portal group's own cells from the check, so
 * portal tiles don't block each other during a simultaneous exit.
 *
 * @param tile            - The tile attempting to exit.
 * @param coordToId       - Current coordinate-to-ID map of the board.
 * @param ignorePositions - Optional set of hexKeys to treat as empty (used for portals).
 * @returns true if the path to the board edge is unobstructed.
 */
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

/**
 * Captures a shallow snapshot of the current board for the undo stack.
 * Tiles are shallow-copied so mutations to the live state don't corrupt history.
 */
function createSnapshot(state: GameState): HistorySnapshot {
  return {
    tiles: state.tiles.map(t => ({ ...t })),
    moveCount: state.moveCount,
    activeTimers: new Map(state.activeTimers),
  };
}

// ─── MOVE FAILURE REASON ─────────────────────────────────────────────────────

export type MoveFailReason = "blocked" | "portal_partner_blocked" | null;

/**
 * Diagnoses why a move on `tileId` is invalid without mutating state.
 * Used to produce specific error feedback in the UI (e.g. "Portal partner blocked!").
 *
 * @param state  - Current game state.
 * @param tileId - ID of the tile the player tapped.
 * @returns
 *   - null                    – move is valid
 *   - "blocked"               – tile's own path is blocked (or tile is locked)
 *   - "portal_partner_blocked"– this tile could exit but its portal partner cannot
 */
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

/**
 * Applies a player tap to `tileId` and returns the resulting GameState.
 * Returns null if the move is invalid (locked tile, blocked path, or blocked portal).
 *
 * Three possible outcomes:
 *
 * 1. **Ice tile (hits > 1):** Decrements `hits` by 1. The tile stays on the
 *    board but is cracked. No removal occurs; move count increments.
 *
 * 2. **Portal tile (hits === 1, has portalId):** All non-locked tiles sharing
 *    the same `portalId` must have clear exit paths simultaneously. If so,
 *    the entire group is removed together.
 *
 * 3. **Normal tile (hits === 1, no portalId):** The tile is removed if its
 *    path is unobstructed.
 *
 * After any removal the three lookup indexes are rebuilt, the win condition
 * is checked, and removed tiles are cleared from activeTimers.
 *
 * @param state  - Immutable current game state.
 * @param tileId - ID of the tile to act on.
 * @returns New GameState on success, or null if the move is illegal.
 */
export function applyMove(state: GameState, tileId: string): GameState | null {
  const tile = state.tilesById.get(tileId);
  if (!tile || tile.isLocked) {
    return null;
  }

  // ── Ice tile: absorb the hit, stay on board ──────────────────────────────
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

  // ── Determine which tiles to remove ─────────────────────────────────────
  let tilesToRemove: string[] = [];

  if (tile.portalId) {
    // Portal: every tile sharing this portalId must exit simultaneously.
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
    // Normal tile: exit individually if path is clear.
    if (!canTileExit(tile, state.coordToId)) {
      return null;
    }
    tilesToRemove = [tileId];
  }

  // ── Apply removal and rebuild indexes ────────────────────────────────────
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

/**
 * Converts a timed tile into a permanent locked tile when its countdown
 * reaches zero. Called by the timer interval in useGameState.
 *
 * The tile's `isLocked` flag is set to true, `isTimed` is cleared, and it is
 * removed from `activeTimers`. All three lookup indexes are rebuilt because the
 * tile's lock status affects path validation for neighbouring tiles.
 *
 * @param state  - Current game state.
 * @param tileId - ID of the timed tile whose countdown has expired.
 * @returns Updated GameState with the tile now locked. Returns the original
 *          state unchanged if `tileId` is not found.
 */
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

/**
 * Rolls the game state back one move using the history stack.
 *
 * Pops the most recent HistorySnapshot and restores tiles, moveCount, and
 * activeTimers from it. All three lookup indexes are rebuilt from the
 * restored tile array. `isWon` is always reset to false (you can't undo
 * into a won state).
 *
 * @param state - Current game state.
 * @returns Previous GameState on success, or null if history is empty.
 */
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

/**
 * Resets the level back to its initial state by re-initialising from the
 * original LevelData. This is equivalent to calling initializeLevel() fresh.
 *
 * @param state - Current game state (unused; present for a consistent API).
 * @param level - The original level definition to reinitialise from.
 * @returns A brand-new GameState as if the level had just been loaded.
 */
export function resetLevel(state: GameState, level: LevelData): GameState {
  return initializeLevel(level);
}

// ─── VALID MOVE ENUMERATION ───────────────────────────────────────────────────

/**
 * Returns the IDs of all tiles that can legally move in the current state.
 *
 * For portal tiles: checks the entire group together — the group is only
 * valid if every member has a clear exit path (portal tiles ignore each
 * other's positions during this check). Each portal group is evaluated once.
 *
 * For normal tiles: checks path individually via canTileExit().
 *
 * @param state - Current game state.
 * @returns Array of tile IDs that represent legal moves. May be empty if stuck.
 */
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

/**
 * Returns true when the board has no legal moves remaining and the level is
 * not yet won — i.e. the player is stuck and must undo or restart.
 *
 * @param state - Current game state.
 * @returns true if stuck (no valid moves and not won), false otherwise.
 */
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

/**
 * Removes an arbitrary set of tiles from the board, bypassing all normal move
 * rules. Used by the Drill, Hammer, and Bomb boosters.
 *
 * Unlike applyMove(), this function:
 * - Accepts any combination of tile IDs including locked tiles.
 * - Does NOT increment moveCount (booster use is not counted as a player move).
 * - Still pushes a snapshot onto history so the action can be undone.
 * - Still checks the win condition and clears activeTimers for removed tiles.
 *
 * @param state   - Current game state.
 * @param tileIds - Array of tile IDs to forcibly remove.
 * @returns New GameState with those tiles removed and indexes rebuilt.
 */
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

/**
 * Returns the IDs of all tiles directly adjacent to `tileId`.
 * Only tiles currently present on the board are included.
 *
 * @param state  - Current game state.
 * @param tileId - ID of the tile whose neighbours to find.
 * @returns Array of adjacent tile IDs (0–6 entries). Empty if tile not found.
 */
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

/**
 * Returns the IDs of approximately half the non-locked tiles on the board,
 * selected by BFS expansion outward from `startTileId`.
 *
 * Used by the Bomb booster to remove a spatially coherent region rather than
 * a random sample. Locked tiles are skipped during traversal.
 *
 * @param state       - Current game state.
 * @param startTileId - Tile the player tapped to trigger the bomb.
 * @returns Array of tile IDs to remove (ceil(nonLockedCount / 2) tiles).
 */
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

/**
 * Produces a compact string fingerprint of the board for BFS de-duplication
 * in the solver and solvability checker.
 *
 * Each non-locked tile contributes a "q,r,direction,hits" token. Tokens are
 * sorted before joining so the hash is order-independent (tile array order
 * does not matter). Locked tiles are excluded — they never change and do not
 * affect reachability.
 *
 * Including `hits` is important for ice tiles: a board where an ice tile has
 * 2 hits remaining is a genuinely different state from one where it has 1 hit,
 * and the BFS must treat them as distinct to find correct solution paths.
 *
 * @param state - Current game state.
 * @returns A deterministic string that uniquely identifies the board configuration.
 */
export function stateHash(state: GameState): string {
  const tileStates = state.tiles
    .filter((t) => !t.isLocked)
    .map((t) => `${t.q},${t.r},${t.direction},${t.hits ?? 1}`)
    .sort()
    .join("|");
  return tileStates;
}

/**
 * Returns the number of non-locked tiles still on the board, alongside an
 * optional stable total for progress display.
 *
 * @param state        - Current game state.
 * @param initialTotal - Optional: the non-locked tile count at level start,
 *                       used to compute a stable denominator for progress bars.
 *                       If omitted, `total` falls back to `remaining` (both
 *                       reflect the current count, which shrinks as tiles exit).
 * @returns { remaining, total } where `remaining` is always current and
 *          `total` is stable when `initialTotal` is provided.
 */
export function getRemainingCount(state: GameState, initialTotal?: number): { remaining: number; total: number } {
  const nonLocked = state.tiles.filter(t => !t.isLocked);
  return { remaining: nonLocked.length, total: initialTotal ?? nonLocked.length };
}
