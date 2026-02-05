/**
 * Ultra-Fast Level Generator - Uses only radius 1 boards (7 tiles)
 * Generates 300 levels quickly for development
 */

type Direction = 0 | 1 | 2 | 3 | 4 | 5;

interface TileData { q: number; r: number; dir: Direction; }
interface LevelData {
  id: string;
  name: string;
  tier: number;
  boardRadius: number;
  tiles: TileData[];
  shortestMoves?: number;
}

interface Tile extends TileData { id: string; removed: boolean; }
interface GameState {
  boardCells: Set<string>;
  tiles: Tile[];
  occupancy: Map<string, string>;
}

const DIRS = [{ q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 }, { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 }];
const hexKey = (q: number, r: number) => `${q},${r}`;

const R1_CELLS = [
  { q: 0, r: 0 },
  { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
  { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 }
];

const R1_BOARD = new Set(R1_CELLS.map(c => hexKey(c.q, c.r)));

function initLevel(tiles: TileData[]): GameState {
  const tileList: Tile[] = tiles.map((t, i) => ({ ...t, id: `t${i}`, removed: false }));
  const occupancy = new Map<string, string>();
  tileList.forEach(t => occupancy.set(hexKey(t.q, t.r), t.id));
  return { boardCells: R1_BOARD, tiles: tileList, occupancy };
}

function canExit(t: Tile, occ: Map<string, string>): boolean {
  if (t.removed) return false;
  const d = DIRS[t.dir];
  let q = t.q, r = t.r;
  while (true) {
    q += d.q; r += d.r;
    const k = hexKey(q, r);
    if (!R1_BOARD.has(k)) return true;
    if (occ.has(k)) return false;
  }
}

function getValidMoves(s: GameState): string[] {
  return s.tiles.filter(t => !t.removed && canExit(t, s.occupancy)).map(t => t.id);
}

function applyMove(s: GameState, id: string): GameState | null {
  const t = s.tiles.find(x => x.id === id);
  if (!t || t.removed || !canExit(t, s.occupancy)) return null;
  const occ = new Map(s.occupancy);
  occ.delete(hexKey(t.q, t.r));
  const tiles = s.tiles.map(x => x.id === id ? { ...x, removed: true } : x);
  return { boardCells: s.boardCells, tiles, occupancy: occ };
}

function stateHash(s: GameState): string {
  return s.tiles.filter(t => !t.removed).map(t => `${t.q},${t.r},${t.dir}`).sort().join("|");
}

function solve(tiles: TileData[], maxN = 5000): { ok: boolean; len: number; path: string[] } {
  const init = initLevel(tiles);
  if (init.tiles.every(t => t.removed)) return { ok: true, len: 0, path: [] };
  
  const visited = new Set<string>();
  const queue: { s: GameState; p: string[] }[] = [{ s: init, p: [] }];
  let n = 0;
  
  while (queue.length && n < maxN) {
    const { s, p } = queue.shift()!;
    n++;
    const h = stateHash(s);
    if (visited.has(h)) continue;
    visited.add(h);
    
    for (const id of getValidMoves(s)) {
      const ns = applyMove(s, id);
      if (!ns) continue;
      const np = [...p, id];
      if (ns.tiles.every(t => t.removed)) return { ok: true, len: np.length, path: np };
      queue.push({ s: ns, p: np });
    }
  }
  return { ok: false, len: -1, path: [] };
}

function computeMetrics(tiles: TileData[], path: string[]) {
  let state = initLevel(tiles);
  let totalBranch = 0, forced = 0;
  const startMoves = getValidMoves(state).length;
  
  for (const id of path) {
    const moves = getValidMoves(state);
    totalBranch += moves.length;
    if (moves.length === 1) forced++;
    state = applyMove(state, id)!;
  }
  
  return {
    tileCount: 7,
    startLegalMoves: startMoves,
    avgBranch: path.length ? Math.round((totalBranch / path.length) * 100) / 100 : 0,
    forcedFraction: path.length ? Math.round((forced / path.length) * 100) / 100 : 0,
  };
}

function genTiles(): TileData[] {
  return R1_CELLS.map(c => ({
    q: c.q, r: c.r,
    dir: Math.floor(Math.random() * 6) as Direction
  }));
}

async function main() {
  console.log("Ultra-Fast Level Generator (R1 only)\n");
  const start = Date.now();

  const levels: { level: LevelData; len: number; metrics: any }[] = [];
  let attempts = 0;

  while (levels.length < 300 && attempts < 10000) {
    attempts++;
    const tiles = genTiles();
    const res = solve(tiles);
    
    if (res.ok && res.len >= 3 && res.len <= 7) {
      const m = computeMetrics(tiles, res.path);
      levels.push({
        level: {
          id: `level_${levels.length + 1}`,
          name: `Level ${levels.length + 1}`,
          tier: Math.ceil((levels.length + 1) / 50),
          boardRadius: 1,
          tiles,
          shortestMoves: res.len,
        },
        len: res.len,
        metrics: m,
      });
      
      if (levels.length % 50 === 0) {
        console.log(`  Generated ${levels.length} levels...`);
      }
    }
  }

  levels.sort((a, b) => a.len - b.len);

  const output = levels.map((l, i) => ({
    id: `level_${i + 1}`,
    name: `Level ${i + 1}`,
    tier: Math.ceil((i + 1) / 50),
    boardRadius: l.level.boardRadius,
    tiles: l.level.tiles,
    shortestMoves: l.len,
    metrics: l.metrics,
  }));

  console.log(`\nGenerated ${output.length} levels in ${((Date.now() - start) / 1000).toFixed(1)}s`);

  const fs = await import("fs");
  const path = await import("path");
  const outPath = path.join(process.cwd(), "client", "game", "levels_300_ranked.json");
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2));
  console.log(`Saved: ${outPath}`);
}

main().catch(console.error);
