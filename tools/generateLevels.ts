/* tools/generateLevels.ts
   Generates 300 solvable levels (100 easy, 100 medium, 100 hard) for Hexa Out.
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

function shuffle<T>(arr: T[], rnd: () => number) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function canExit(
  tile: TileDef,
  board: Set<string>,
  occ: Map<string, number>
): { ok: true; exitQ: number; exitR: number } | { ok: false } {
  const d = DIRS[tile.dir];
  let q = tile.q;
  let r = tile.r;
  while (true) {
    q += d.q;
    r += d.r;
    const k = key(q, r);
    if (!board.has(k)) return { ok: true, exitQ: q, exitR: r };
    if (occ.has(k)) return { ok: false };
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
    const res = canExit(t, board, occ);
    if (res.ok) moves.push(i);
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

function solveBFS(
  tiles: TileDef[],
  board: Set<string>,
  nodeCap: number
): null | { shortest: number; avgBranch: number; forcedFraction: number } {
  const start: State = {
    pos: tiles.map((t) => ({ q: t.q, r: t.r })),
  };

  const q: State[] = [start];
  const parent = new Map<string, string>();
  const parentMove = new Map<string, number>();
  const dist = new Map<string, number>();

  const sk = stateKey(start);
  parent.set(sk, "");
  parentMove.set(sk, -1);
  dist.set(sk, 0);

  let nodes = 0;
  let solvedKey: string | null = null;

  while (q.length) {
    const cur = q.shift()!;
    const ck = stateKey(cur);
    const d0 = dist.get(ck)!;

    nodes++;
    if (nodes > nodeCap) return null;

    if (isSolved(cur)) {
      solvedKey = ck;
      break;
    }

    const moves = legalMoves(cur, tiles, board);
    for (const mv of moves) {
      const nxt = applyMoveToState(cur, mv);
      const nk = stateKey(nxt);
      if (dist.has(nk)) continue;
      dist.set(nk, d0 + 1);
      parent.set(nk, ck);
      parentMove.set(nk, mv);
      q.push(nxt);
    }
  }

  if (!solvedKey) return null;

  const pathKeys: string[] = [];
  let k = solvedKey;
  while (k && k !== sk) {
    pathKeys.push(k);
    k = parent.get(k)!;
  }
  pathKeys.push(sk);
  pathKeys.reverse();

  let branchSum = 0;
  let forced = 0;
  let steps = 0;

  for (let i = 0; i < pathKeys.length - 1; i++) {
    const state = parseStateKey(pathKeys[i], tiles.length);
    const moves = legalMoves(state, tiles, board);
    branchSum += moves.length;
    if (moves.length === 1) forced += 1;
    steps += 1;
  }

  const shortest = pathKeys.length - 1;
  const avgBranch = steps ? branchSum / steps : 0;
  const forcedFraction = steps ? forced / steps : 1;

  return { shortest, avgBranch, forcedFraction };
}

function parseStateKey(k: string, n: number): State {
  const parts = k.split("|");
  if (parts.length !== n) throw new Error("Bad state key");
  const pos: Array<{ q: number; r: number } | null> = [];
  for (const p of parts) {
    if (p === "x") pos.push(null);
    else {
      const [qs, rs] = p.split(",");
      pos.push({ q: Number(qs), r: Number(rs) });
    }
  }
  return { pos };
}

function generateCandidate(seed: number, radius: number, tileCount: number): Omit<Level, 'shortestMoves'> {
  const rnd = mulberry32(seed);
  const { cells } = hexBoard(radius);

  const shuffled = shuffle(cells.slice(), rnd);
  const chosen = shuffled.slice(0, tileCount);

  const tiles: TileDef[] = chosen.map((c, i) => {
    const dir = Math.floor(rnd() * 6) as Dir;
    return { id: String.fromCharCode(65 + i), q: c.q, r: c.r, dir };
  });

  return { id: 0, radius, tiles };
}

type Tier = "easy" | "medium" | "hard";

function tierOf(score: { shortest: number; avgBranch: number; forcedFraction: number }): Tier | null {
  if (score.shortest >= 3 && score.shortest <= 7 && score.avgBranch <= 2.0 && score.forcedFraction >= 0.35) return "easy";
  if (score.shortest >= 8 && score.shortest <= 14 && score.avgBranch <= 3.0 && score.forcedFraction >= 0.15) return "medium";
  if (score.shortest >= 15 && score.shortest <= 28 && score.avgBranch <= 4.5 && score.forcedFraction >= 0.05) return "hard";
  return null;
}

function main() {
  const easy: Level[] = [];
  const medium: Level[] = [];
  const hard: Level[] = [];

  let idCounter = 1;

  const nodeCapEasy = 60000;
  const nodeCapMed = 180000;
  const nodeCapHard = 400000;

  const configs = [
    { radius: 2, tileMin: 3, tileMax: 6 },
    { radius: 3, tileMin: 6, tileMax: 10 },
    { radius: 4, tileMin: 10, tileMax: 16 },
  ];

  let seed = 12345;
  let attempts = 0;
  const maxAttempts = 50000;

  console.log("Generating 300 solver-verified levels...");

  while ((easy.length < 100 || medium.length < 100 || hard.length < 100) && attempts < maxAttempts) {
    seed += 1;
    attempts++;
    const rnd = mulberry32(seed);

    const cfg = configs[Math.floor(rnd() * configs.length)];
    const tileCount = cfg.tileMin + Math.floor(rnd() * (cfg.tileMax - cfg.tileMin + 1));

    const cand = generateCandidate(seed, cfg.radius, tileCount);
    const { set: board } = hexBoard(cand.radius);

    const cap = (cand.radius <= 2) ? nodeCapEasy : (cand.radius <= 3) ? nodeCapMed : nodeCapHard;
    const score = solveBFS(cand.tiles, board, cap);
    if (!score) continue;

    const tier = tierOf(score);
    if (!tier) continue;

    const lvl: Level = { id: idCounter++, radius: cand.radius, tiles: cand.tiles, shortestMoves: score.shortest };

    if (tier === "easy" && easy.length < 100) {
      easy.push(lvl);
      if (easy.length % 20 === 0) console.log(`  Easy: ${easy.length}/100`);
    }
    if (tier === "medium" && medium.length < 100) {
      medium.push(lvl);
      if (medium.length % 20 === 0) console.log(`  Medium: ${medium.length}/100`);
    }
    if (tier === "hard" && hard.length < 100) {
      hard.push(lvl);
      if (hard.length % 20 === 0) console.log(`  Hard: ${hard.length}/100`);
    }
  }

  console.log(`\nGenerated: Easy=${easy.length}, Medium=${medium.length}, Hard=${hard.length}`);

  const out = {
    meta: {
      format: "hexa-out-levels",
      directions: ["E", "NE", "NW", "W", "SW", "SE"],
      counts: { easy: easy.length, medium: medium.length, hard: hard.length },
      note: "All levels solver-verified solvable with BFS",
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
