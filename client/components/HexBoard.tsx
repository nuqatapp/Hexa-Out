import React, { useMemo } from "react";
import { View, StyleSheet, Dimensions, Pressable } from "react-native";
import Svg, { G } from "react-native-svg";
import { GameState } from "@/game/types";
import { axialToPixel, parseHexKey } from "@/game/hexMath";
import { canTileExit } from "@/game/rules";
import { HexCell } from "./HexCell";
import { TileView } from "./TileView";
import { GameSizes } from "@/constants/theme";

interface HexBoardProps {
  gameState: GameState;
  onTilePress: (tileId: string) => void;
  exitingTileId: string | null;
  hintedTileId?: string | null;
}

export function HexBoard({
  gameState,
  onTilePress,
  exitingTileId,
  hintedTileId,
}: HexBoardProps) {
  const { width: screenWidth } = Dimensions.get("window");
  const boardSize = Math.min(screenWidth - 40, 400);
  const hexSize = GameSizes.hexSize;

  const boardBounds = useMemo(() => {
    let minX = Infinity,
      maxX = -Infinity;
    let minY = Infinity,
      maxY = -Infinity;

    for (const key of gameState.boardCells) {
      const { q, r } = parseHexKey(key);
      const { x, y } = axialToPixel(q, r, hexSize);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }

    return {
      minX: minX - hexSize,
      maxX: maxX + hexSize,
      minY: minY - hexSize,
      maxY: maxY + hexSize,
    };
  }, [gameState.boardCells, hexSize]);

  const boardWidth = boardBounds.maxX - boardBounds.minX;
  const boardHeight = boardBounds.maxY - boardBounds.minY;
  const scale = Math.min(boardSize / boardWidth, boardSize / boardHeight) * 0.9;
  const offsetX =
    (boardSize - boardWidth * scale) / 2 - boardBounds.minX * scale;
  const offsetY =
    (boardSize - boardHeight * scale) / 2 - boardBounds.minY * scale;

  const movableTiles = useMemo(() => {
    const movable = new Set<string>();
    for (const tile of gameState.tiles) {
      if (!tile.removed) {
        const result = canTileExit(
          tile,
          gameState.boardCells,
          gameState.occupancy
        );
        if (result.success) {
          movable.add(tile.id);
        }
      }
    }
    return movable;
  }, [gameState]);

  return (
    <View style={styles.container}>
      <Svg width={boardSize} height={boardSize}>
        <G transform={`translate(${offsetX}, ${offsetY}) scale(${scale})`}>
          {Array.from(gameState.boardCells).map((key) => {
            const { q, r } = parseHexKey(key);
            const { x, y } = axialToPixel(q, r, hexSize);
            return <HexCell key={key} cx={x} cy={y} size={hexSize} />;
          })}
          {gameState.tiles.map((tile) => {
            if (tile.removed && tile.id !== exitingTileId) return null;
            return (
              <TileView
                key={tile.id}
                tile={tile}
                hexSize={hexSize}
                canMove={movableTiles.has(tile.id)}
                isExiting={tile.id === exitingTileId}
                isHinted={tile.id === hintedTileId}
                onPress={() => onTilePress(tile.id)}
              />
            );
          })}
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
});
