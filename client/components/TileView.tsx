import React, { useEffect } from "react";
import { Platform, Pressable, View, StyleSheet } from "react-native";
import Svg, { G, Path, Polygon } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { hexagonPath, directionAngle, axialToPixel, DIRECTIONS } from "@/game/hexMath";
import { Tile } from "@/game/types";
import { useTheme } from "@/hooks/useTheme";
import { GameSizes } from "@/constants/theme";

interface TileViewProps {
  tile: Tile;
  hexSize: number;
  canMove: boolean;
  isExiting: boolean;
  isHinted?: boolean;
  onPress?: () => void;
  boardScale: number;
  boardOffsetX: number;
  boardOffsetY: number;
}

export function TileView({
  tile,
  hexSize,
  canMove,
  isExiting,
  isHinted = false,
  onPress,
  boardScale,
  boardOffsetX,
  boardOffsetY,
}: TileViewProps) {
  const { theme } = useTheme();
  const { x: pixelX, y: pixelY } = axialToPixel(tile.q, tile.r, hexSize);

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (isExiting) {
      const dir = DIRECTIONS[tile.dir];
      const exitDistance = 200;
      const targetX = dir.q * exitDistance;
      const targetY = dir.r * exitDistance * 0.866;

      translateX.value = withTiming(targetX, {
        duration: GameSizes.exitDuration,
        easing: Easing.out(Easing.cubic),
      });

      translateY.value = withTiming(targetY, {
        duration: GameSizes.exitDuration,
        easing: Easing.out(Easing.cubic),
      });

      opacity.value = withTiming(0, {
        duration: GameSizes.exitDuration,
        easing: Easing.out(Easing.quad),
      });

      scale.value = withTiming(0.8, {
        duration: GameSizes.exitDuration,
        easing: Easing.out(Easing.quad),
      });
    } else {
      translateX.value = 0;
      translateY.value = 0;
      opacity.value = 1;
      scale.value = 1;
    }
  }, [isExiting, tile.dir, translateX, translateY, opacity, scale]);

  useEffect(() => {
    if (isHinted) {
      scale.value = withSequence(
        withTiming(1.1, { duration: 200 }),
        withTiming(1, { duration: 200 }),
        withTiming(1.1, { duration: 200 }),
        withTiming(1, { duration: 200 })
      );
    }
  }, [isHinted, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value * boardScale },
      { translateY: translateY.value * boardScale },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  if (tile.removed && !isExiting) return null;

  const hexPath = hexagonPath(0, 0, GameSizes.tileSize);
  const rotation = directionAngle(tile.dir);
  const arrowColor = canMove ? theme.arrow : theme.arrowBlocked;

  const arrowSize = GameSizes.arrowSize;
  const arrowPoints = `${arrowSize * 0.5},0 ${-arrowSize * 0.3},${arrowSize * 0.4} ${-arrowSize * 0.3},${-arrowSize * 0.4}`;

  const tileColor = isHinted ? theme.accent : theme.tile;
  const strokeColor = isHinted ? theme.accent : (canMove ? theme.tileHighlight : theme.tileStroke);
  const strokeWidth = canMove || isHinted ? 3 : 2;

  const screenX = pixelX * boardScale + boardOffsetX;
  const screenY = pixelY * boardScale + boardOffsetY;
  const tileScreenSize = GameSizes.tileSize * boardScale * 2;

  return (
    <Animated.View
      style={[
        styles.tileContainer,
        {
          left: screenX - tileScreenSize / 2,
          top: screenY - tileScreenSize / 2,
          width: tileScreenSize,
          height: tileScreenSize,
        },
        animatedStyle,
      ]}
    >
      <Pressable
        onPress={onPress}
        style={styles.pressable}
        testID={`tile-${tile.id}`}
      >
        <Svg
          width={tileScreenSize}
          height={tileScreenSize}
          viewBox={`${-GameSizes.tileSize} ${-GameSizes.tileSize} ${GameSizes.tileSize * 2} ${GameSizes.tileSize * 2}`}
        >
          <Path
            d={hexPath}
            fill={tileColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          <G transform={`rotate(${rotation})`}>
            <Polygon points={arrowPoints} fill={arrowColor} />
          </G>
        </Svg>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tileContainer: {
    position: "absolute",
  },
  pressable: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
