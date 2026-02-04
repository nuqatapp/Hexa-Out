import React, { useMemo } from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import Svg from "react-native-svg";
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

  const { boardBounds, scale, offsetX, offsetY } = useMemo(() => {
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

    const bounds = {
      minX: minX - hexSize,
      maxX: maxX + hexSize,
      minY: minY - hexSize,
      maxY: maxY + hexSize,
    };

    const boardWidth = bounds.maxX - bounds.minX;
    const boardHeight = bounds.maxY - bounds.minY;
    const s = Math.min(boardSize / boardWidth, boardSize / boardHeight) * 0.9;
    const ox = (boardSize - boardWidth * s) / 2 - bounds.minX * s;
    const oy = (boardSize - boardHeight * s) / 2 - bounds.minY * s;

    return { boardBounds: bounds, scale: s, offsetX: ox, offsetY: oy };
  }, [gameState.boardCells, hexSize, boardSize]);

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
    <View style={[styles.container, { width: boardSize, height: boardSize }]}>
      <Svg width={boardSize} height={boardSize} style={StyleSheet.absoluteFill}>
        {Array.from(gameState.boardCells).map((key) => {
          const { q, r } = parseHexKey(key);
          const { x, y } = axialToPixel(q, r, hexSize);
          const screenX = x * scale + offsetX;
          const screenY = y * scale + offsetY;
          return (
            <HexCell
              key={key}
              cx={screenX}
              cy={screenY}
              size={hexSize * scale}
            />
          );
        })}
      </Svg>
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
            boardScale={scale}
            boardOffsetX={offsetX}
            boardOffsetY={offsetY}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
});
