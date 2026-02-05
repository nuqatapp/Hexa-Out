/* tools/generateLevels.ts
   Generates 300 solvable fully-filled hexagonal levels for Hexa Out.
   Each level fills every cell with a tile - no empty cells.
   Run with: npx tsx tools/generateLevels.ts
*/

import fs from "fs";

type Dir = 0 | 1 | 2 | 3 | 4 | 5;

const DIRS: Array<{ q: number; r: number }> = [
  { q: 1, r: 0 },   // 0 E
  { q: 1, r: -1 },  // 1 NE
  { q: 0, r: -1 },  // 2 NW
  { q: -1, r: 0 },  // 3 W
  { q: -1, r: 1 },  // 4 SW
  { q: 0, r: 1 },   // 5 SE
];

type TileDef = { id: string; q: number; r: number; dir: Dir };
type Level = { id: number; radius: number; tiles: TileDef[]; shortestMoves: number };
type Tier = "easy" | "medium" | "hard";

const key = (q: number, r: number) => `${q},${r}`;

function hexBoard(radius: number) {
  const cells: Array<{ q: number; r: number }> = [];
  const set = new Set<string>();
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      cells.push({ q, r });
      set.add(key(q, r));
    }
  }
  return { cells, set };
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canExit(
  tile: TileDef,
  board: Set<string>,
  occ: Map<string, number>
): boolean {
  const d = DIRS[tile.dir];
  let q = tile.q;
  let r = tile.r;
  while (true) {
    q += d.q;
    r += d.r;
    const k = key(q, r);
    if (!board.has(k)) return true;
    if (occ.has(k)) return false;
  }
}

type State = {
  pos: Array<{ q: number; r: number } | null>;
};

function stateKey(state: State) {
  return state.pos
    .map((p) => (p ? `${p.q},${p.r}` : "x"))
    .join("|");
}

function legalMoves(state: State, tiles: TileDef[], board: Set<string>) {
  const occ = new Map<string, number>();
  for (let i = 0; i < state.pos.length; i++) {
    const p = state.pos[i];
    if (p) occ.set(key(p.q, p.r), i);
  }
  const moves: number[] = [];
  for (let i = 0; i < tiles.length; i++) {
    if (!state.pos[i]) continue;
    const t: TileDef = { ...tiles[i], q: state.pos[i]!.q, r: state.pos[i]!.r };
    if (canExit(t, board, occ)) moves.push(i);
  }
  return moves;
}

function applyMoveToState(state: State, moveIdx: number) {
  const next: State = { pos: state.pos.slice() };
  next.pos[moveIdx] = null;
  return next;
}

function isSolved(state: State) {
  for (const p of state.pos) if (p) return false;
  return true;
}

function solveBFS(tiles: TileDef[], board: Set<string>, nodeCap: number): number | null {
  const start: State = { pos: tiles.map((t) => ({ q: t.q, r: t.r })) };
  const q: State[] = [start];
  const dist = new Map<string, number>();
  dist.set(stateKey(start), 0);

  let nodes = 0;

  while (q.length) {
    const cur = q.shift()!;
    const ck = stateKey(cur);
    const d0 = dist.get(ck)!;

    nodes++;
    if (nodes > nodeCap) return null;

    if (isSolved(cur)) return d0;

    const moves = legalMoves(cur, tiles, board);
    for (const mv of moves) {
      const nxt = applyMoveToState(cur, mv);
      const nk = stateKey(nxt);
      if (dist.has(nk)) continue;
      dist.set(nk, d0 + 1);
      q.push(nxt);
    }
  }

  return null;
}

function generateFullyFilledCandidate(seed: number, radius: number): Omit<Level, 'shortestMoves'> {
  const rnd = mulberry32(seed);
  const { cells } = hexBoard(radius);

  const tiles: TileDef[] = cells.map((c, i) => {
    const dir = Math.floor(rnd() * 6) as Dir;
    return { id: `tile_${i}`, q: c.q, r: c.r, dir };
  });

  return { id: 0, radius, tiles };
}

interface TierConfig {
  radius: number;
  target: Tier;
  minSolution: number;
  maxSolution: number;
  nodeCap: number;
  maxImmediateMoves: number;
}

const configs: TierConfig[] = [
  { radius: 1, target: "easy", minSolution: 4, maxSolution: 7, nodeCap: 50000, maxImmediateMoves: 2 },
  
  { radius: 1, target: "medium", minSolution: 5, maxSolution: 7, nodeCap: 50000, maxImmediateMoves: 1 },
  { radius: 2, target: "medium", minSolution: 8, maxSolution: 14, nodeCap: 500000, maxImmediateMoves: 3 },
  
  { radius: 2, target: "hard", minSolution: 10, maxSolution: 19, nodeCap: 1000000, maxImmediateMoves: 3 },
  { radius: 2, target: "hard", minSolution: 14, maxSolution: 19, nodeCap: 1000000, maxImmediateMoves: 2 },
];

function main() {
  const easy: Level[] = [];
  const medium: Level[] = [];
  const hard: Level[] = [];

  let seed = 12345;
  let attempts = 0;
  const maxAttempts = 500000;

  console.log("Generating 300 solver-verified fully-filled hexagonal levels...");
  console.log("Tile counts: R1=7, R2=19 (every cell filled)\n");

  while ((easy.length < 100 || medium.length < 100 || hard.length < 100) && attempts < maxAttempts) {
    seed += 1;
    attempts++;
    const rnd = mulberry32(seed);

    let availableConfigs = configs.filter(c => {
      if (c.target === "easy" && easy.length >= 100) return false;
      if (c.target === "medium" && medium.length >= 100) return false;
      if (c.target === "hard" && hard.length >= 100) return false;
      return true;
    });
    
    if (availableConfigs.length === 0) break;

    const cfg = availableConfigs[Math.floor(rnd() * availableConfigs.length)];
    const cand = generateFullyFilledCandidate(seed, cfg.radius);
    const { set: board, cells } = hexBoard(cand.radius);

    if (cand.tiles.length !== cells.length) continue;

    const startState: State = { pos: cand.tiles.map(t => ({ q: t.q, r: t.r })) };
    const startMoves = legalMoves(startState, cand.tiles, board).length;
    if (startMoves === 0 || startMoves > cfg.maxImmediateMoves) continue;

    const shortest = solveBFS(cand.tiles, board, cfg.nodeCap);
    if (shortest === null) continue;
    if (shortest < cfg.minSolution || shortest > cfg.maxSolution) continue;

    const lvl: Level = { id: 0, radius: cand.radius, tiles: cand.tiles, shortestMoves: shortest };

    if (cfg.target === "easy" && easy.length < 100) {
      easy.push(lvl);
      if (easy.length % 20 === 0) console.log(`  Easy: ${easy.length}/100 (R${cfg.radius}, ${cand.tiles.length} tiles, ${shortest} moves)`);
    }
    if (cfg.target === "medium" && medium.length < 100) {
      medium.push(lvl);
      if (medium.length % 20 === 0) console.log(`  Medium: ${medium.length}/100 (R${cfg.radius}, ${cand.tiles.length} tiles, ${shortest} moves)`);
    }
    if (cfg.target === "hard" && hard.length < 100) {
      hard.push(lvl);
      if (hard.length % 20 === 0) console.log(`  Hard: ${hard.length}/100 (R${cfg.radius}, ${cand.tiles.length} tiles, ${shortest} moves)`);
    }
  }

  console.log(`\nGenerated after ${attempts} attempts: Easy=${easy.length}, Medium=${medium.length}, Hard=${hard.length}`);

  easy.sort((a, b) => a.shortestMoves - b.shortestMoves || a.radius - b.radius);
  medium.sort((a, b) => a.shortestMoves - b.shortestMoves || a.radius - b.radius);
  hard.sort((a, b) => a.shortestMoves - b.shortestMoves || a.radius - b.radius);

  let finalId = 1;
  easy.forEach(l => l.id = finalId++);
  medium.forEach(l => l.id = finalId++);
  hard.forEach(l => l.id = finalId++);

  const out = {
    meta: {
      format: "hexa-out-levels-v2",
      directions: ["E", "NE", "NW", "W", "SW", "SE"],
      counts: { easy: easy.length, medium: medium.length, hard: hard.length },
      fullyFilled: true,
      tileCounts: { R1: 7, R2: 19 },
      note: "All levels fully filled (every cell has a tile), solver-verified",
    },
    easy,
    medium,
    hard,
  };

  fs.mkdirSync("generated", { recursive: true });
  fs.writeFileSync("generated/levels_300.json", JSON.stringify(out, null, 2), "utf8");
  console.log("Wrote generated/levels_300.json");
}

main();
