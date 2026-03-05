import React, { useEffect, useMemo, useRef } from "react";
import { View, StyleSheet, Dimensions, Pressable } from "react-native";
import Svg from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { GameState, Tile } from "@/game/types";
import { axialToPixel, hexKey } from "@/game/hexMath";
import { TileSvg } from "./TileSvg";
import { TileView } from "./TileView";
import { GameSizes } from "@/constants/theme";

interface HexBoardProps {
  gameState: GameState;
  onTilePress: (tileId: string) => void;
  exitingTileId?: string | null;
  crackingTileId?: string | null;
  hintedTileId?: string | null;
  activeTimers?: Map<string, number>;
  bumpingTileId?: string | null;
  highlightedPortalIds?: Set<string>;
  moveCount?: number;
}

export function HexBoard({
  gameState,
  onTilePress,
  exitingTileId,
  crackingTileId,
  hintedTileId,
  activeTimers,
  bumpingTileId,
  highlightedPortalIds,
  moveCount = 0,
}: HexBoardProps) {
  const { width: screenWidth, height: screenHeight } = Dimensions.get("window");
  const boardSize = Math.min(screenWidth - 16, screenHeight * 0.65);
  const baseHexSize = GameSizes.hexSize;

  // ─── LAYOUT COMPUTATION ────────────────────────────────────────────────────
  // On each new level, compute scale + offset to centre-fit all tiles.
  // Cached so the board doesn't jump when tiles are removed mid-level.

  const initialLayoutRef = useRef<{ scale: number; offsetX: number; offsetY: number; hexSize: number } | null>(null);
  const levelIdRef = useRef<string | null>(null);

  const { scale, offsetX, offsetY, hexSize } = useMemo(() => {
    if (levelIdRef.current !== gameState.levelId) {
      levelIdRef.current = gameState.levelId;
      initialLayoutRef.current = null;
    }

    if (initialLayoutRef.current) {
      return initialLayoutRef.current;
    }

    if (gameState.tiles.length === 0) {
      const layout = { scale: 1, offsetX: boardSize / 2, offsetY: boardSize / 2, hexSize: baseHexSize };
      initialLayoutRef.current = layout;
      return layout;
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
    
    const s = Math.min(boardSize / boardWidth, boardSize / boardHeight) * 0.92;
    const scaledHexSize = baseHexSize * s;
    
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const ox = boardSize / 2 - centerX * s;
    const oy = boardSize / 2 - centerY * s;

    const layout = { scale: s, offsetX: ox, offsetY: oy, hexSize: scaledHexSize };
    initialLayoutRef.current = layout;
    return layout;
  }, [gameState.levelId, gameState.tiles.length === 0, baseHexSize, boardSize]);

  // ─── BOARD ROTATION ────────────────────────────────────────────────────────
  // Rotates the entire board 60° for every 5 moves to add visual variety.

  const rotationDeg = useSharedValue(0);
  const prevRotationStep = useRef(0);
  const prevLevelId = useRef(gameState.levelId);
  const rotationStep = Math.floor(moveCount / 5);

  useEffect(() => {
    if (prevLevelId.current !== gameState.levelId) {
      prevLevelId.current = gameState.levelId;
      prevRotationStep.current = 0;
      rotationDeg.value = 0;
      return;
    }
    if (rotationStep !== prevRotationStep.current) {
      prevRotationStep.current = rotationStep;
      rotationDeg.value = withTiming(rotationStep * 60, {
        duration: 500,
        easing: Easing.inOut(Easing.cubic),
      });
    }
  }, [rotationStep, gameState.levelId]);

  const boardRotationStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: rotationDeg.value + 'deg' }],
  }));

  // ─── RENDER ────────────────────────────────────────────────────────────────
  // Layer order: SVG static tiles → absolute TileView animated tiles →
  // invisible Pressable hitboxes → special-state TileViews on top.

  const animatingTileIds = new Set([exitingTileId, crackingTileId, bumpingTileId].filter(Boolean));

  const timedTileIds = new Set(
    gameState.tiles
      .filter((t) => t.isTimed && !t.isLocked && !animatingTileIds.has(t.id))
      .map((t) => t.id)
  );

  return (
    <View style={[styles.container, { width: boardSize, height: boardSize }]}>
    <Animated.View style={[styles.rotatingWrapper, { width: boardSize, height: boardSize }, boardRotationStyle]}>
      <Svg width={boardSize} height={boardSize}>
        {gameState.tiles.map((tile) => {
          if (animatingTileIds.has(tile.id)) return null;
          if (timedTileIds.has(tile.id)) return null;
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
              timerRemaining={activeTimers?.get(tile.id)}
              isPortalHighlighted={highlightedPortalIds?.has(tile.id) ?? false}
            />
          );
        })}
      </Svg>
      {gameState.tiles.map((tile) => {
        if (!timedTileIds.has(tile.id)) return null;
        const remaining = activeTimers?.get(tile.id);
        const tileWithTimer = remaining !== undefined
          ? { ...tile, timerSeconds: remaining }
          : tile;
        return (
          <TileView
            key={`timed-${tile.id}`}
            tile={tileWithTimer}
            hexSize={baseHexSize}
            canMove={true}
            isExiting={false}
            isHinted={tile.id === hintedTileId}
            onPress={() => onTilePress(tile.id)}
            boardScale={scale}
            boardOffsetX={offsetX}
            boardOffsetY={offsetY}
          />
        );
      })}
      <View style={styles.tilesLayer}>
        {gameState.tiles.map((tile) => {
          if (animatingTileIds.has(tile.id)) return null;
          if (timedTileIds.has(tile.id)) return null;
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
      {exitingTileId && gameState.tilesById.get(exitingTileId) ? (
        <TileView
          key={`exit-${exitingTileId}`}
          tile={gameState.tilesById.get(exitingTileId)!}
          hexSize={baseHexSize}
          canMove={true}
          isExiting={true}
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
      {bumpingTileId && gameState.tilesById.get(bumpingTileId) ? (
        <TileView
          key={`bump-${bumpingTileId}`}
          tile={gameState.tilesById.get(bumpingTileId)!}
          hexSize={baseHexSize}
          canMove={false}
          isExiting={false}
          isBumping={true}
          isHinted={false}
          boardScale={scale}
          boardOffsetX={offsetX}
          boardOffsetY={offsetY}
          onPress={() => onTilePress(bumpingTileId)}
        />
      ) : null}
    </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
  },
  rotatingWrapper: {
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
