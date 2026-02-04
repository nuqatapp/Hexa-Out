import React from "react";
import { G, Path } from "react-native-svg";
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

function getTileColor(tileId: string, direction: number) {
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

export function TileSvg({ tile, cx, cy, size, isHinted = false }: TileSvgProps) {
  const tileColor = getTileColor(tile.id, tile.dir);
  const rotation = directionAngle(tile.dir);
  
  const shadowHexPath = hexagonPath(cx, cy + 3, size * 0.9);
  const hexPath = hexagonPath(cx, cy, size * 0.88);
  const arrowPath = getArrowPath(cx, cy, size);

  const fillColor = isHinted ? "#FBBF24" : tileColor.fill;
  const shadowColor = isHinted ? "#D97706" : tileColor.shadow;

  return (
    <G>
      <Path d={shadowHexPath} fill={shadowColor} />
      <Path d={hexPath} fill={fillColor} />
      <G transform={`rotate(${rotation}, ${cx}, ${cy})`}>
        <Path d={arrowPath} fill="#FFFFFF" />
      </G>
    </G>
  );
}
