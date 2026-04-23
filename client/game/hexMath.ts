import { HexCoord, Direction } from "./types";

// ─── DIRECTION CONSTANTS ─────────────────────────────────────────────────────
// Six unit vectors in axial (q, r) coordinates covering all hex neighbours.
// Index maps to direction name: 0=E, 1=NE, 2=NW, 3=W, 4=SW, 5=SE.
// A tile's `direction` field is one of these indices and determines which way
// it will slide when tapped.

export const DIRECTIONS: readonly HexCoord[] = [
  { q: 1,  r: 0  }, // 0 – East
  { q: 1,  r: -1 }, // 1 – North-East
  { q: 0,  r: -1 }, // 2 – North-West
  { q: -1, r: 0  }, // 3 – West
  { q: -1, r: 1  }, // 4 – South-West
  { q: 0,  r: 1  }, // 5 – South-East
] as const;

// NEIGHBORS is an alias for DIRECTIONS — both describe the six adjacent cells.
export const NEIGHBORS = DIRECTIONS;

export const DIRECTION_NAMES = ["E", "NE", "NW", "W", "SW", "SE"] as const;

// ─── KEY UTILITIES ───────────────────────────────────────────────────────────

/**
 * Produces a compact string key for an axial hex coordinate.
 * Used as Map/Set keys throughout the engine for O(1) lookups.
 *
 * @param q - The q-axis coordinate.
 * @param r - The r-axis coordinate.
 * @returns A string of the form "q,r".
 */
export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

/**
 * Parses a hexKey string back into a HexCoord.
 *
 * @param key - A string produced by hexKey(), e.g. "2,-1".
 * @returns The corresponding { q, r } object.
 */
export function parseHexKey(key: string): HexCoord {
  const [q, r] = key.split(",").map(Number);
  return { q, r };
}

// ─── NEIGHBOR & DISTANCE FUNCTIONS ───────────────────────────────────────────

/**
 * Returns the hex cell that is one step from (q, r) in direction `dir`.
 *
 * @param q   - Starting q coordinate.
 * @param r   - Starting r coordinate.
 * @param dir - Direction index (0–5).
 * @returns The adjacent HexCoord in that direction.
 */
export function hexNeighbor(q: number, r: number, dir: Direction): HexCoord {
  const d = DIRECTIONS[dir];
  return { q: q + d.q, r: r + d.r };
}

/**
 * Computes the minimum number of hex steps between two cells.
 * Uses the cube-coordinate formula: distance = max(|dq|, |dr|, |ds|)
 * expressed in axial form as (|dq| + |dq+dr| + |dr|) / 2.
 *
 * @param a - First hex cell.
 * @param b - Second hex cell.
 * @returns Integer step count.
 */
export function hexDistance(a: HexCoord, b: HexCoord): number {
  return (
    (Math.abs(a.q - b.q) +
      Math.abs(a.q + a.r - b.q - b.r) +
      Math.abs(a.r - b.r)) /
    2
  );
}

// ─── PIXEL CONVERSION ────────────────────────────────────────────────────────
// Converts between axial hex coordinates and flat-top pixel positions.
// `size` is the circumradius (centre to vertex) in pixels.

/**
 * Converts an axial hex coordinate to pixel (x, y) for a flat-top hex grid.
 *
 * @param q    - Axial q coordinate.
 * @param r    - Axial r coordinate.
 * @param size - Hex circumradius in pixels.
 * @returns { x, y } pixel position of the hex centre.
 */
export function axialToPixel(
  q: number,
  r: number,
  size: number
): { x: number; y: number } {
  const x = size * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const y = size * (3 / 2) * r;
  return { x, y };
}

/**
 * Converts raw pixel coordinates back to the nearest axial hex cell.
 * Performs fractional conversion then snaps to the closest integer cell
 * via hexRound().
 *
 * @param px   - Pixel x offset from grid origin.
 * @param py   - Pixel y offset from grid origin.
 * @param size - Hex circumradius used when rendering.
 * @returns The nearest HexCoord.
 */
export function pixelToAxial(px: number, py: number, size: number): HexCoord {
  const q = ((Math.sqrt(3) / 3) * px - (1 / 3) * py) / size;
  const r = ((2 / 3) * py) / size;
  return hexRound(q, r);
}

/**
 * Snaps fractional axial coordinates to the nearest integer hex cell.
 * Converts to cube coordinates (q, r, s) where s = -q - r, rounds each
 * axis independently, then corrects whichever axis deviated the most so
 * that q + r + s = 0 is preserved.
 *
 * @param q - Fractional q value.
 * @param r - Fractional r value.
 * @returns Integer-valued HexCoord of the nearest cell.
 */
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

/**
 * Generates all axial hex keys for a regular hexagonal board of the given
 * radius. The result contains (3r² + 3r + 1) cells for radius r.
 *
 * @param radius - Number of rings around the centre cell (0 = single cell).
 * @returns A Set of hexKey strings covering the entire board.
 */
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

/**
 * Returns the visual rotation angle (degrees) for the arrow drawn on a tile
 * facing in direction `dir`. 0° points right (East).
 *
 * @param dir - Direction index (0–5).
 * @returns Clockwise angle in degrees: E=90, NE=30, NW=-30, W=-90, SW=-150, SE=150.
 */
export function directionAngle(dir: Direction): number {
  const angles = [90, 30, -30, -90, -150, 150];
  return angles[dir];
}

/**
 * Returns the direction index directly opposite to `dir`.
 * E.g. E(0) → W(3), NE(1) → SW(4).
 *
 * @param dir - Source direction index (0–5).
 * @returns Opposite direction index.
 */
export function oppositeDirection(dir: Direction): Direction {
  return ((dir + 3) % 6) as Direction;
}

/**
 * Builds an SVG path string for a pointy-top hexagon centred at (cx, cy).
 * Vertices are placed at 60° intervals starting at -30° (top-right).
 *
 * @param cx   - Centre x in SVG units.
 * @param cy   - Centre y in SVG units.
 * @param size - Circumradius (centre to vertex) in SVG units.
 * @returns An SVG path "M … L … Z" string.
 */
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
