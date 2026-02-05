import React from "react";
import { G, Path, Circle, Defs, RadialGradient, Stop, Line } from "react-native-svg";
import { hexagonPath, directionAngle } from "@/game/hexMath";
import { Tile } from "@/game/types";
import { TileColors } from "@/constants/theme";

interface TileSvgProps {
  tile: Tile;
  cx: number;
  cy: number;
  size: number;
  isHinted?: boolean;
}

function getTileColor(tileId: string, direction: number, isIce: boolean, isLocked: boolean) {
  if (isLocked) {
    return { fill: "#4B5563", shadow: "#1F2937" }; // Dark grey for locked
  }
  if (isIce) {
    return { fill: "#67E8F9", shadow: "#0891B2" };
  }
  const hash = tileId.split('_').pop() || '0';
  const index = (parseInt(hash, 10) + direction) % TileColors.length;
  return TileColors[index];
}

function getArrowPath(cx: number, cy: number, size: number): string {
  const s = size * 0.4;
  const headWidth = s * 0.55;
  const headLength = s * 0.5;
  const tailWidth = s * 0.22;
  const tailLength = s * 0.45;
  
  const tipX = cx + headLength;
  const baseX = cx - tailLength;
  
  return `
    M ${tipX} ${cy}
    L ${cx} ${cy - headWidth}
    L ${cx} ${cy - tailWidth}
    L ${baseX} ${cy - tailWidth}
    L ${baseX} ${cy + tailWidth}
    L ${cx} ${cy + tailWidth}
    L ${cx} ${cy + headWidth}
    Z
  `;
}

function getIceCrackPath(cx: number, cy: number, size: number): string {
  const s = size * 0.5;
  return `
    M ${cx} ${cy - s * 0.8}
    L ${cx + s * 0.15} ${cy - s * 0.4}
    L ${cx + s * 0.4} ${cy - s * 0.3}
    M ${cx + s * 0.15} ${cy - s * 0.4}
    L ${cx - s * 0.1} ${cy}
    L ${cx + s * 0.2} ${cy + s * 0.3}
    M ${cx - s * 0.1} ${cy}
    L ${cx - s * 0.35} ${cy + s * 0.2}
    L ${cx - s * 0.2} ${cy + s * 0.6}
    M ${cx - s * 0.35} ${cy + s * 0.2}
    L ${cx - s * 0.5} ${cy - s * 0.1}
  `;
}

function getLockIcon(cx: number, cy: number, size: number): React.ReactNode {
  const s = size * 0.25;
  return (
    <G>
      <Path
        d={`M ${cx - s * 0.6} ${cy - s * 0.2} 
            L ${cx - s * 0.6} ${cy + s * 0.6} 
            L ${cx + s * 0.6} ${cy + s * 0.6} 
            L ${cx + s * 0.6} ${cy - s * 0.2} Z`}
        fill="#9CA3AF"
        stroke="#6B7280"
        strokeWidth={1}
      />
      <Path
        d={`M ${cx - s * 0.35} ${cy - s * 0.2}
            L ${cx - s * 0.35} ${cy - s * 0.5}
            A ${s * 0.35} ${s * 0.35} 0 0 1 ${cx + s * 0.35} ${cy - s * 0.5}
            L ${cx + s * 0.35} ${cy - s * 0.2}`}
        fill="none"
        stroke="#6B7280"
        strokeWidth={2}
      />
    </G>
  );
}

export function TileSvg({ tile, cx, cy, size, isHinted = false }: TileSvgProps) {
  const isIce = tile.hits > 1;
  const isLocked = tile.isLocked;
  const tileColor = getTileColor(tile.id, tile.dir, isIce, isLocked);
  const rotation = directionAngle(tile.dir);
  
  const shadowHexPath = hexagonPath(cx, cy + 3, size * 0.9);
  const hexPath = hexagonPath(cx, cy, size * 0.88);
  const arrowPath = getArrowPath(cx, cy, size);

  const fillColor = isHinted ? "#FBBF24" : tileColor.fill;
  const shadowColor = isHinted ? "#D97706" : tileColor.shadow;
  
  const gradientId = `ice-${tile.id}`;
  const lockedGradientId = `locked-${tile.id}`;

  return (
    <G>
      {isIce && !isLocked && (
        <Defs>
          <RadialGradient id={gradientId} cx="30%" cy="30%">
            <Stop offset="0%" stopColor="#A5F3FC" />
            <Stop offset="70%" stopColor="#67E8F9" />
            <Stop offset="100%" stopColor="#22D3EE" />
          </RadialGradient>
        </Defs>
      )}
      {isLocked && (
        <Defs>
          <RadialGradient id={lockedGradientId} cx="50%" cy="50%">
            <Stop offset="0%" stopColor="#6B7280" />
            <Stop offset="100%" stopColor="#374151" />
          </RadialGradient>
        </Defs>
      )}
      <Path d={shadowHexPath} fill={shadowColor} />
      <Path 
        d={hexPath} 
        fill={isLocked ? `url(#${lockedGradientId})` : (isIce ? `url(#${gradientId})` : fillColor)} 
      />
      {isIce && !isLocked && (
        <>
          <Circle cx={cx - size * 0.25} cy={cy - size * 0.15} r={size * 0.06} fill="rgba(255,255,255,0.6)" />
          <Circle cx={cx + size * 0.2} cy={cy + size * 0.12} r={size * 0.04} fill="rgba(255,255,255,0.4)" />
          <Path
            d={getIceCrackPath(cx, cy, size)}
            stroke="rgba(255,255,255,0.5)"
            strokeWidth={1}
            fill="none"
          />
        </>
      )}
      {isLocked ? (
        getLockIcon(cx, cy, size)
      ) : (
        <G transform={`rotate(${rotation}, ${cx}, ${cy})`}>
          <Path d={arrowPath} fill="#FFFFFF" />
        </G>
      )}
    </G>
  );
}
