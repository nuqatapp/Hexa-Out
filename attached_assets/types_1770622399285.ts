// Hex directions: 0=E, 1=NE, 2=NW, 3=W, 4=SW, 5=SE
export type Direction = 0 | 1 | 2 | 3 | 4 | 5;

export interface TileData {
  q: number;              // Hex coordinate q
  r: number;              // Hex coordinate r
  direction?: Direction;  // Which direction tile will exit (0-5)
  hits?: number;         // Number of hits needed (1=normal, 2+=ice)
  isLocked?: boolean;    // Locked tiles can't be removed
  portalId?: string;     // Portal ID for teleportation pairs
  isTimed?: boolean;     // Whether this tile has a countdown timer
  timerSeconds?: number; // How many seconds before tile expires (10-20 seconds typical)
}

export interface LevelData {
  id: string;
  name: string;
  tier: number;
  tiles: TileData[];
  shortestMoves: number;
}

export interface GameState {
  currentLevelId: string;
  tiles: TileData[];
  moves: number;
  isComplete: boolean;
  // Track active timers for timed tiles
  activeTimers?: Map<string, number>; // key: "q_r", value: remaining seconds
}
