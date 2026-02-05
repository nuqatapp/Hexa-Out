import React, { useMemo } from "react";
import { View, StyleSheet, Dimensions, Pressable } from "react-native";
import Svg from "react-native-svg";
import { GameState } from "@/game/types";
import { axialToPixel, hexKey } from "@/game/hexMath";
import { TileSvg } from "./TileSvg";
import { TileView } from "./TileView";
import { GameSizes } from "@/constants/theme";

interface HexBoardProps {
  gameState: GameState;
  onTilePress: (tileId: string) => void;
  rotatingTileId?: string | null;
  crackingTileId?: string | null;
  hintedTileId?: string | null;
}

export function HexBoard({
  gameState,
  onTilePress,
  rotatingTileId,
  crackingTileId,
  hintedTileId,
}: HexBoardProps) {
  const { width: screenWidth } = Dimensions.get("window");
  const boardSize = Math.min(screenWidth - 40, 400);
  const baseHexSize = GameSizes.hexSize;

  const { scale, offsetX, offsetY, hexSize } = useMemo(() => {
    if (gameState.tiles.length === 0) {
      return { scale: 1, offsetX: boardSize / 2, offsetY: boardSize / 2, hexSize: baseHexSize };
    }

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    for (const tile of gameState.tiles) {
      const { x, y } = axialToPixel(tile.q, tile.r, baseHexSize);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }

    const padding = baseHexSize * 1.5;
    const boardWidth = maxX - minX + padding * 2;
    const boardHeight = maxY - minY + padding * 2;
    
    const s = Math.min(boardSize / boardWidth, boardSize / boardHeight) * 0.85;
    const scaledHexSize = baseHexSize * s;
    
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const ox = boardSize / 2 - centerX * s;
    const oy = boardSize / 2 - centerY * s;

    return { scale: s, offsetX: ox, offsetY: oy, hexSize: scaledHexSize };
  }, [gameState.tiles, baseHexSize, boardSize]);

  const animatingTileIds = new Set([rotatingTileId, crackingTileId].filter(Boolean));

  return (
    <View style={[styles.container, { width: boardSize, height: boardSize }]}>
      <Svg width={boardSize} height={boardSize}>
        {gameState.tiles.map((tile) => {
          if (animatingTileIds.has(tile.id)) return null;
          const { x, y } = axialToPixel(tile.q, tile.r, baseHexSize);
          const screenX = x * scale + offsetX;
          const screenY = y * scale + offsetY;
          return (
            <TileSvg
              key={tile.id}
              tile={tile}
              cx={screenX}
              cy={screenY}
              size={hexSize}
              isHinted={tile.id === hintedTileId}
            />
          );
        })}
      </Svg>
      <View style={styles.tilesLayer}>
        {gameState.tiles.map((tile) => {
          if (animatingTileIds.has(tile.id)) return null;
          const { x, y } = axialToPixel(tile.q, tile.r, baseHexSize);
          const screenX = x * scale + offsetX;
          const screenY = y * scale + offsetY;
          const tileScreenSize = hexSize * 2;
          return (
            <Pressable
              key={tile.id}
              testID={`tile-${tile.id}`}
              onPress={() => onTilePress(tile.id)}
              style={[
                styles.tileHitbox,
                {
                  left: screenX - tileScreenSize / 2,
                  top: screenY - tileScreenSize / 2,
                  width: tileScreenSize,
                  height: tileScreenSize,
                },
              ]}
            />
          );
        })}
      </View>
      {rotatingTileId && gameState.tilesById.get(rotatingTileId) ? (
        <TileView
          key={`rotate-${rotatingTileId}`}
          tile={gameState.tilesById.get(rotatingTileId)!}
          hexSize={baseHexSize}
          canMove={true}
          isExiting={false}
          isRotating={true}
          isHinted={false}
          boardScale={scale}
          boardOffsetX={offsetX}
          boardOffsetY={offsetY}
        />
      ) : null}
      {crackingTileId && gameState.tilesById.get(crackingTileId) ? (
        <TileView
          key={`crack-${crackingTileId}`}
          tile={gameState.tilesById.get(crackingTileId)!}
          hexSize={baseHexSize}
          canMove={true}
          isExiting={false}
          isCracking={true}
          isHinted={false}
          boardScale={scale}
          boardOffsetX={offsetX}
          boardOffsetY={offsetY}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
  },
  tilesLayer: {
    position: "absolute",
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
    pointerEvents: "box-none",
  },
  tileHitbox: {
    position: "absolute",
    borderRadius: 999,
  },
});
