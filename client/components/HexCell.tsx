import React from "react";
import { Path } from "react-native-svg";
import { hexagonPath } from "@/game/hexMath";
import { useTheme } from "@/hooks/useTheme";
import { GameSizes } from "@/constants/theme";

interface HexCellProps {
  cx: number;
  cy: number;
  size?: number;
}

export function HexCell({ cx, cy, size = GameSizes.hexSize }: HexCellProps) {
  const { theme } = useTheme();
  const pathData = hexagonPath(cx, cy, size);

  return (
    <Path
      d={pathData}
      fill={theme.hexCell}
      stroke={theme.hexCellStroke}
      strokeWidth={2}
    />
  );
}
