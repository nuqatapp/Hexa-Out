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
  removed: boolean;
}

export interface LevelData {
  id: string;
  name: string;
  tier: number;
  boardRadius: number;
  customCells?: HexCoord[];
  tiles: Array<{
    q: number;
    r: number;
    dir: Direction;
  }>;
  shortestMoves?: number;
  solution?: string[];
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
