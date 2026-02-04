import React from "react";
import { Path } from "react-native-svg";
import { hexagonPath } from "@/game/hexMath";
import { useTheme } from "@/hooks/useTheme";

interface HexCellProps {
  cx: number;
  cy: number;
  size: number;
}

export function HexCell({ cx, cy, size }: HexCellProps) {
  const { theme } = useTheme();
  const pathData = hexagonPath(cx, cy, size * 0.92);

  return (
    <Path
      d={pathData}
      fill={theme.hexCell}
      stroke={theme.hexCellStroke}
      strokeWidth={1.5}
    />
  );
}
