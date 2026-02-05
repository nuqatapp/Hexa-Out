export interface HexCoord {
  q: number;
  r: number;
}

export type Direction = 0 | 1 | 2 | 3 | 4 | 5;

export interface Tile {
  id: string;
  q: number;
  r: number;
  dir: Direction;
  hits: number;
  isLocked: boolean;
  removed: boolean;
  portalId?: string; // Portal tiles share the same portalId - they exit together
}

export interface TileData {
  q: number;
  r: number;
  dir: Direction;
  hits?: number;
  isLocked?: boolean;
  portalId?: string;
}

export interface LevelData {
  id: string;
  name: string;
  tier: number;
  boardRadius: number;
  customCells?: HexCoord[];
  tiles: TileData[];
  shortestMoves?: number;
  solution?: string[];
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

export interface GameState {
  levelId: string;
  boardCells: Set<string>;
  tiles: Tile[];
  tilesById: Map<string, Tile>;
  occupancy: Map<string, string>;
  history: GameState[];
  moveCount: number;
  isWon: boolean;
  animating: boolean;
  animatingTileId: string | null;
}

export interface MoveResult {
  success: boolean;
  exitPath?: HexCoord[];
  cracked?: boolean;
}

export interface PlayerProgress {
  completedLevelIds: string[];
  currentLevelIndex: number;
  bestMovesByLevel: Record<string, number>;
  hintsUsed: number;
  soundEnabled: boolean;
  hapticEnabled: boolean;
  coins: number;
}

// Difficulty tier configuration
export interface DifficultyConfig {
  levelRange: [number, number];
  numIslands: number;
  tilesPerIslandBase: number;
  tilesPerIslandScale: number;
  lockChance: number;
  hasVoids: boolean;
  bridgeWidth: number;
}
