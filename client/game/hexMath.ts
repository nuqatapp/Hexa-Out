import { HexCoord, Direction } from "./types";

// ─── DIRECTION CONSTANTS ─────────────────────────────────────────────────────
// The six unit steps in axial hex coordinates, ordered 0-5 (E, NE, NW, W, SW, SE).

export const DIRECTIONS: readonly HexCoord[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
] as const;

export const NEIGHBORS = DIRECTIONS;

export const DIRECTION_NAMES = ["E", "NE", "NW", "W", "SW", "SE"] as const;

// ─── KEY UTILITIES ───────────────────────────────────────────────────────────

export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

export function parseHexKey(key: string): HexCoord {
  const [q, r] = key.split(",").map(Number);
  return { q, r };
}

// ─── NEIGHBOR & DISTANCE FUNCTIONS ───────────────────────────────────────────

export function hexNeighbor(q: number, r: number, dir: Direction): HexCoord {
  const d = DIRECTIONS[dir];
  return { q: q + d.q, r: r + d.r };
}

export function hexDistance(a: HexCoord, b: HexCoord): number {
  return (
    (Math.abs(a.q - b.q) +
      Math.abs(a.q + a.r - b.q - b.r) +
      Math.abs(a.r - b.r)) /
    2
  );
}

// ─── PIXEL CONVERSION ────────────────────────────────────────────────────────

export function axialToPixel(
  q: number,
  r: number,
  size: number
): { x: number; y: number } {
  const x = size * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const y = size * (3 / 2) * r;
  return { x, y };
}

export function pixelToAxial(px: number, py: number, size: number): HexCoord {
  const q = ((Math.sqrt(3) / 3) * px - (1 / 3) * py) / size;
  const r = ((2 / 3) * py) / size;
  return hexRound(q, r);
}

export function hexRound(q: number, r: number): HexCoord {
  const s = -q - r;

  let rq = Math.round(q);
  let rr = Math.round(r);
  let rs = Math.round(s);

  const dq = Math.abs(rq - q);
  const dr = Math.abs(rr - r);
  const ds = Math.abs(rs - s);

  if (dq > dr && dq > ds) {
    rq = -rr - rs;
  } else if (dr > ds) {
    rr = -rq - rs;
  }

  return { q: rq, r: rr };
}

// ─── BOARD & GEOMETRY HELPERS ────────────────────────────────────────────────

export function generateHexBoard(radius: number): Set<string> {
  const cells = new Set<string>();

  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      cells.add(hexKey(q, r));
    }
  }

  return cells;
}

export function directionAngle(dir: Direction): number {
  const angles = [90, 30, -30, -90, -150, 150];
  return angles[dir];
}

export function oppositeDirection(dir: Direction): Direction {
  return ((dir + 3) % 6) as Direction;
}

export function hexagonPath(cx: number, cy: number, size: number): string {
  const points: string[] = [];

  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    const x = cx + size * Math.cos(angle);
    const y = cy + size * Math.sin(angle);
    points.push(`${x},${y}`);
  }

  return `M ${points.join(" L ")} Z`;
}
