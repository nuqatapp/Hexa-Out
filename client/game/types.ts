// ─── COORDINATE TYPES ────────────────────────────────────────────────────────

export interface HexCoord {
  q: number;
  r: number;
}

export type Direction = 0 | 1 | 2 | 3 | 4 | 5;

// ─── TILE TYPES ───────────────────────────────────────────────────────────────

export interface Tile {
  id: string;
  q: number;
  r: number;
  direction: Direction;
  hits: number;
  isLocked: boolean;
  portalId?: string;
  isTimed?: boolean;
  timerSeconds?: number;
}

export interface TileData {
  q: number;
  r: number;
  direction?: Direction;
  hits?: number;
  isLocked?: boolean;
  portalId?: string;
  isTimed?: boolean;
  timerSeconds?: number;
}

// ─── LEVEL TYPES ─────────────────────────────────────────────────────────────

export interface LevelData {
  id: string;
  name: string;
  tier: number;
  tiles: TileData[];
  shortestMoves: number;
}

export interface LevelMetrics {
  tileCount: number;
  iceTileCount: number;
  lockedTileCount: number;
  portalPairCount: number;
  startLegalMoves: number;
  shortestSolutionLength: number;
  avgBranch: number;
  forcedFraction: number;
}

// ─── GAME STATE TYPES ────────────────────────────────────────────────────────

export interface HistorySnapshot {
  tiles: Tile[];
  moveCount: number;
  activeTimers?: Map<string, number>;
}

export interface GameState {
  levelId: string;
  tiles: Tile[];
  tilesById: Map<string, Tile>;
  coordToId: Map<string, string>;
  adjacency: Map<string, string[]>;
  history: HistorySnapshot[];
  moveCount: number;
  isWon: boolean;
  animating: boolean;
  animatingTileId: string | null;
  activeTimers: Map<string, number>;
}

export interface MoveResult {
  success: boolean;
  affectedTiles?: string[];
}

// ─── PLAYER PROGRESS & CONFIG TYPES ─────────────────────────────────────────

export interface PlayerProgress {
  completedLevelIds: string[];
  currentLevelIndex: number;
  bestMovesByLevel: Record<string, number>;
  hintsUsed: number;
  soundEnabled: boolean;
  hapticEnabled: boolean;
  coins: number;
}

export interface DifficultyConfig {
  levelRange: [number, number];
  targetTileCount: number;
  lockChance: number;
  iceChance: number;
  portalPairs: number;
  shuffleMoves: number;
}
