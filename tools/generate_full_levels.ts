/**
 * Full Board Level Generator
 * 
 * Generates 300 validated levels for the hex puzzle game.
 * All boards are fully filled (every cell has a tile).
 * Supports Ice tiles (hits=2) with gradual introduction.
 * 
 * Usage: npx tsx tools/generate_full_levels.ts
 */

type Direction = 0 | 1 | 2 | 3 | 4 | 5;

interface TileData {
  q: number;
  r: number;
  dir: Direction;
  hits: number;
}

interface LevelData {
  id: number;
  radius: number;
  tiles: TileData[];
  shortestMoves: number;
  metrics: LevelMetrics;
}

interface LevelMetrics {
  tileCount: number;
  iceTileCount: number;
  startLegalMoves: number;
  shortestSolutionLength: number;
  avgBranch: number;
  forcedFraction: number;
}

interface BandConfig {
  start: number;
  end: number;
  radius: number;
  shortestMin: number;
  shortestMax: number;
  maxStartLegalMoves: number;
  avgBranchMin: number;
  avgBranchMax: number;
  maxForcedFraction: number;
  iceCountMin: number;
  iceCountMax: number;
}

const BANDS: BandConfig[] = [
  { start: 1, end: 20, radius: 3, shortestMin: 12, shortestMax: 18, maxStartLegalMoves: 2, avgBranchMin: 2.0, avgBranchMax: 3.2, maxForcedFraction: 0.55, iceCountMin: 0, iceCountMax: 0 },
  { start: 21, end: 50, radius: 3, shortestMin: 20, shortestMax: 28, maxStartLegalMoves: 2, avgBranchMin: 2.4, avgBranchMax: 3.8, maxForcedFraction: 0.40, iceCountMin: 2, iceCountMax: 6 },
  { start: 51, end: 100, radius: 3, shortestMin: 28, shortestMax: 40, maxStartLegalMoves: 3, avgBranchMin: 2.8, avgBranchMax: 4.2, maxForcedFraction: 0.32, iceCountMin: 6, iceCountMax: 12 },
  { start: 101, end: 160, radius: 4, shortestMin: 35, shortestMax: 50, maxStartLegalMoves: 4, avgBranchMin: 3.0, avgBranchMax: 4.8, maxForcedFraction: 0.28, iceCountMin: 10, iceCountMax: 18 },
  { start: 161, end: 220, radius: 4, shortestMin: 50, shortestMax: 65, maxStartLegalMoves: 5, avgBranchMin: 3.2, avgBranchMax: 5.2, maxForcedFraction: 0.25, iceCountMin: 14, iceCountMax: 24 },
  { start: 221, end: 260, radius: 5, shortestMin: 60, shortestMax: 80, maxStartLegalMoves: 6, avgBranchMin: 3.2, avgBranchMax: 5.6, maxForcedFraction: 0.22, iceCountMin: 18, iceCountMax: 30 },
  { start: 261, end: 300, radius: 5, shortestMin: 80, shortestMax: 110, maxStartLegalMoves: 8, avgBranchMin: 3.4, avgBranchMax: 6.0, maxForcedFraction: 0.20, iceCountMin: 24, iceCountMax: 40 },
];

const DIRS = [{ q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 }, { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 }];
const hexKey = (q: number, r: number) => `${q},${r}`;

function getCells(radius: number): { q: number; r: number }[] {
  const cells: { q: number; r: number }[] = [];
  for (let q = -radius; q <= radius; q++) {
    for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) {
      cells.push({ q, r });
    }
  }
  return cells;
}

function genBoard(radius: number): Set<string> {
  return new Set(getCells(radius).map(c => hexKey(c.q, c.r)));
}

interface Tile { id: string; q: number; r: number; dir: Direction; hits: number; removed: boolean; }
interface GameState { board: Set<string>; tiles: Tile[]; occupancy: Map<string, string>; }

function initState(tiles: TileData[], radius: number): GameState {
  const board = genBoard(radius);
  const tileList: Tile[] = tiles.map((t, i) => ({ ...t, id: `t${i}`, removed: false }));
  const occupancy = new Map<string, string>();
  tileList.forEach(t => occupancy.set(hexKey(t.q, t.r), t.id));
  return { board, tiles: tileList, occupancy };
}

function canExit(t: Tile, board: Set<string>, occ: Map<string, string>): boolean {
  if (t.removed) return false;
  const d = DIRS[t.dir];
  let q = t.q, r = t.r;
  while (true) {
    q += d.q; r += d.r;
    const k = hexKey(q, r);
    if (!board.has(k)) return true;
    if (occ.has(k)) return false;
  }
}

function getValidMoves(s: GameState): string[] {
  return s.tiles.filter(t => !t.removed && canExit(t, s.board, s.occupancy)).map(t => t.id);
}

function applyMove(s: GameState, id: string): GameState | null {
  const t = s.tiles.find(x => x.id === id);
  if (!t || t.removed || !canExit(t, s.board, s.occupancy)) return null;
  
  if (t.hits > 1) {
    const tiles = s.tiles.map(x => x.id === id ? { ...x, hits: x.hits - 1 } : x);
    return { board: s.board, tiles, occupancy: s.occupancy };
  }
  
  const occ = new Map(s.occupancy);
  occ.delete(hexKey(t.q, t.r));
  const tiles = s.tiles.map(x => x.id === id ? { ...x, removed: true } : x);
  return { board: s.board, tiles, occupancy: occ };
}

function stateHash(s: GameState): string {
  return s.tiles.filter(t => !t.removed).map(t => `${t.q},${t.r},${t.dir},${t.hits}`).sort().join("|");
}

interface SolveResult {
  ok: boolean;
  path: string[];
  metrics: LevelMetrics | null;
}

function solve(tiles: TileData[], radius: number, maxN = 200000): SolveResult {
  const init = initState(tiles, radius);
  const tileCount = tiles.length;
  const iceTileCount = tiles.filter(t => t.hits > 1).length;
  const startMoves = getValidMoves(init).length;
  
  if (init.tiles.every(t => t.removed)) {
    return { ok: true, path: [], metrics: { tileCount, iceTileCount, startLegalMoves: startMoves, shortestSolutionLength: 0, avgBranch: 0, forcedFraction: 1 } };
  }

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
      if (ns.tiles.every(t => t.removed)) {
        const metrics = computeMetrics(tiles, radius, np, tileCount, iceTileCount, startMoves);
        return { ok: true, path: np, metrics };
      }
      queue.push({ s: ns, p: np });
    }
  }
  return { ok: false, path: [], metrics: null };
}

function computeMetrics(
  tiles: TileData[],
  radius: number,
  path: string[],
  tileCount: number,
  iceTileCount: number,
  startMoves: number
): LevelMetrics {
  let state = initState(tiles, radius);
  let totalBranch = 0, forced = 0;

  for (const id of path) {
    const moves = getValidMoves(state);
    totalBranch += moves.length;
    if (moves.length === 1) forced++;
    state = applyMove(state, id)!;
  }

  return {
    tileCount,
    iceTileCount,
    startLegalMoves: startMoves,
    shortestSolutionLength: path.length,
    avgBranch: path.length > 0 ? Math.round((totalBranch / path.length) * 100) / 100 : 0,
    forcedFraction: path.length > 0 ? Math.round((forced / path.length) * 100) / 100 : 0,
  };
}

function meetsGates(m: LevelMetrics, b: BandConfig): boolean {
  if (m.shortestSolutionLength < b.shortestMin || m.shortestSolutionLength > b.shortestMax) return false;
  if (m.startLegalMoves > b.maxStartLegalMoves) return false;
  if (m.avgBranch < b.avgBranchMin || m.avgBranch > b.avgBranchMax) return false;
  if (m.forcedFraction > b.maxForcedFraction) return false;
  if (m.iceTileCount < b.iceCountMin || m.iceTileCount > b.iceCountMax) return false;
  if (m.startLegalMoves > m.tileCount * 0.1) return false;
  return true;
}

function genLevel(radius: number, iceCount: number): TileData[] {
  const cells = getCells(radius);
  const tiles: TileData[] = cells.map(c => ({
    q: c.q, r: c.r,
    dir: Math.floor(Math.random() * 6) as Direction,
    hits: 1,
  }));
  
  const iceIndices = new Set<number>();
  while (iceIndices.size < iceCount && iceIndices.size < tiles.length) {
    iceIndices.add(Math.floor(Math.random() * tiles.length));
  }
  iceIndices.forEach(i => { tiles[i].hits = 2; });
  
  return tiles;
}

interface GeneratedLevel {
  level: LevelData;
  metrics: LevelMetrics;
}

function generateBandLevels(band: BandConfig): GeneratedLevel[] {
  const count = band.end - band.start + 1;
  const levels: GeneratedLevel[] = [];
  let attempts = 0;
  const maxAttempts = count * 500;

  console.log(`Generating levels ${band.start}-${band.end} (r=${band.radius}, ice=${band.iceCountMin}-${band.iceCountMax})...`);

  while (levels.length < count && attempts < maxAttempts) {
    attempts++;
    const iceCount = band.iceCountMin + Math.floor(Math.random() * (band.iceCountMax - band.iceCountMin + 1));
    const tiles = genLevel(band.radius, iceCount);
    const result = solve(tiles, band.radius, 150000);

    if (result.ok && result.metrics && meetsGates(result.metrics, band)) {
      levels.push({
        level: {
          id: band.start + levels.length,
          radius: band.radius,
          tiles,
          shortestMoves: result.metrics.shortestSolutionLength,
          metrics: result.metrics,
        },
        metrics: result.metrics,
      });
      
      if (levels.length % 10 === 0) {
        console.log(`  Progress: ${levels.length}/${count}`);
      }
    }
  }

  if (levels.length < count) {
    console.log(`  Warning: Only generated ${levels.length}/${count} with strict gates. Relaxing...`);
    
    while (levels.length < count) {
      const iceCount = band.iceCountMin + Math.floor(Math.random() * (band.iceCountMax - band.iceCountMin + 1));
      const tiles = genLevel(band.radius, iceCount);
      const result = solve(tiles, band.radius, 200000);

      if (result.ok && result.metrics) {
        const relaxedPass = 
          result.metrics.shortestSolutionLength >= band.shortestMin * 0.7 &&
          result.metrics.shortestSolutionLength <= band.shortestMax * 1.3 &&
          result.metrics.startLegalMoves <= band.maxStartLegalMoves + 2;

        if (relaxedPass) {
          levels.push({
            level: {
              id: band.start + levels.length,
              radius: band.radius,
              tiles,
              shortestMoves: result.metrics.shortestSolutionLength,
              metrics: result.metrics,
            },
            metrics: result.metrics,
          });
        }
      }
    }
  }

  levels.sort((a, b) => {
    if (a.metrics.shortestSolutionLength !== b.metrics.shortestSolutionLength) {
      return a.metrics.shortestSolutionLength - b.metrics.shortestSolutionLength;
    }
    return a.metrics.startLegalMoves - b.metrics.startLegalMoves;
  });

  levels.forEach((l, i) => { l.level.id = band.start + i; });

  console.log(`  Done: ${levels.length} levels (${attempts} attempts)`);
  return levels;
}

async function main() {
  console.log("=".repeat(50));
  console.log("Full Board Level Generator");
  console.log("=".repeat(50));

  const start = Date.now();
  const all: GeneratedLevel[] = [];

  for (const band of BANDS) {
    const bandLevels = generateBandLevels(band);
    all.push(...bandLevels);
  }

  console.log(`\nGenerated ${all.length} levels in ${((Date.now() - start) / 1000).toFixed(1)}s`);

  const output = all.map(g => ({
    id: g.level.id,
    radius: g.level.radius,
    tiles: g.level.tiles,
    shortestMoves: g.level.shortestMoves,
    metrics: g.level.metrics,
  }));

  const fs = await import("fs");
  const path = await import("path");
  const outPath = path.join(process.cwd(), "client", "game", "levels_300_full_ranked.json");
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2));
  console.log(`Saved: ${outPath}`);

  console.log("\n" + "=".repeat(50));
  console.log("Summary by Band");
  console.log("=".repeat(50));

  for (const band of BANDS) {
    const bandLevels = all.slice(band.start - 1, band.end);
    if (bandLevels.length === 0) continue;
    
    const avgShortest = bandLevels.reduce((s, l) => s + l.metrics.shortestSolutionLength, 0) / bandLevels.length;
    const avgIce = bandLevels.reduce((s, l) => s + l.metrics.iceTileCount, 0) / bandLevels.length;
    
    console.log(`Levels ${band.start}-${band.end}: r=${band.radius}, avgShortest=${avgShortest.toFixed(1)}, avgIce=${avgIce.toFixed(1)}`);
  }
}

main().catch(console.error);
