import React, { useMemo } from "react";
import { View, StyleSheet, Dimensions, Pressable } from "react-native";
import Svg from "react-native-svg";
import { GameState } from "@/game/types";
import { axialToPixel, parseHexKey } from "@/game/hexMath";
import { canTileExit } from "@/game/rules";
import { HexCell } from "./HexCell";
import { TileSvg } from "./TileSvg";
import { TileView } from "./TileView";
import { GameSizes } from "@/constants/theme";

interface HexBoardProps {
  gameState: GameState;
  onTilePress: (tileId: string) => void;
  exitingTileId: string | null;
  bumpingTileId?: string | null;
  crackingTileId?: string | null;
  hintedTileId?: string | null;
}

export function HexBoard({
  gameState,
  onTilePress,
  exitingTileId,
  bumpingTileId,
  crackingTileId,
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

  const animatingTileIds = new Set([exitingTileId, bumpingTileId, crackingTileId].filter(Boolean));

  return (
    <View style={[styles.container, { width: boardSize, height: boardSize }]}>
      <Svg width={boardSize} height={boardSize}>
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
        {gameState.tiles.map((tile) => {
          if (tile.removed) return null;
          if (animatingTileIds.has(tile.id)) return null;
          const { x, y } = axialToPixel(tile.q, tile.r, hexSize);
          const screenX = x * scale + offsetX;
          const screenY = y * scale + offsetY;
          return (
            <TileSvg
              key={tile.id}
              tile={tile}
              cx={screenX}
              cy={screenY}
              size={hexSize * scale}
              isHinted={tile.id === hintedTileId}
            />
          );
        })}
      </Svg>
      <View style={styles.tilesLayer}>
        {gameState.tiles.map((tile) => {
          if (tile.removed) return null;
          if (animatingTileIds.has(tile.id)) return null;
          const { x, y } = axialToPixel(tile.q, tile.r, hexSize);
          const screenX = x * scale + offsetX;
          const screenY = y * scale + offsetY;
          const tileScreenSize = hexSize * scale * 2;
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
      {exitingTileId && gameState.tilesById.get(exitingTileId) ? (
        <TileView
          key={`exit-${exitingTileId}`}
          tile={gameState.tilesById.get(exitingTileId)!}
          hexSize={hexSize}
          canMove={true}
          isExiting={true}
          isHinted={false}
          boardScale={scale}
          boardOffsetX={offsetX}
          boardOffsetY={offsetY}
        />
      ) : null}
      {bumpingTileId && gameState.tilesById.get(bumpingTileId) ? (
        <TileView
          key={`bump-${bumpingTileId}`}
          tile={gameState.tilesById.get(bumpingTileId)!}
          hexSize={hexSize}
          canMove={false}
          isExiting={false}
          isBumping={true}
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
          hexSize={hexSize}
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
