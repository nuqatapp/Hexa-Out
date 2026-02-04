import React from "react";
import { G, Path, Polygon } from "react-native-svg";
import { hexagonPath, directionAngle } from "@/game/hexMath";
import { Tile } from "@/game/types";
import { GameSizes, TileColors } from "@/constants/theme";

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

export function TileSvg({ tile, cx, cy, size, isHinted = false }: TileSvgProps) {
  const tileColor = getTileColor(tile.id, tile.dir);
  const rotation = directionAngle(tile.dir);
  
  const shadowHexPath = hexagonPath(cx, cy + 3, size * 0.9);
  const hexPath = hexagonPath(cx, cy, size * 0.88);
  
  const arrowSize = size * 0.35;
  const arrowPoints = `${cx + arrowSize * 0.6},${cy} ${cx - arrowSize * 0.35},${cy + arrowSize * 0.45} ${cx - arrowSize * 0.35},${cy - arrowSize * 0.45}`;

  const fillColor = isHinted ? "#FBBF24" : tileColor.fill;
  const shadowColor = isHinted ? "#D97706" : tileColor.shadow;

  return (
    <G>
      <Path d={shadowHexPath} fill={shadowColor} />
      <Path d={hexPath} fill={fillColor} />
      <G transform={`rotate(${rotation}, ${cx}, ${cy})`}>
        <Polygon 
          points={arrowPoints} 
          fill="#FFFFFF"
        />
      </G>
    </G>
  );
}
