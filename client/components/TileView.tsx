import React, { useEffect, useMemo } from "react";
import { Pressable, StyleSheet } from "react-native";
import Svg, { G, Path } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { hexagonPath, directionAngle, axialToPixel, DIRECTIONS } from "@/game/hexMath";
import { Tile, Direction } from "@/game/types";
import { useTheme } from "@/hooks/useTheme";
import { GameSizes, TileColors } from "@/constants/theme";

function getArrowPath(size: number): string {
  const s = size * 0.5;
  const headWidth = s * 0.55;
  const headLength = s * 0.5;
  const tailWidth = s * 0.22;
  const tailLength = s * 0.45;
  
  const tipX = headLength;
  const baseX = -tailLength;
  
  return `
    M ${tipX} 0
    L 0 ${-headWidth}
    L 0 ${-tailWidth}
    L ${baseX} ${-tailWidth}
    L ${baseX} ${tailWidth}
    L 0 ${tailWidth}
    L 0 ${headWidth}
    Z
  `;
}

interface TileViewProps {
  tile: Tile;
  hexSize: number;
  canMove: boolean;
  isExiting: boolean;
  isBumping?: boolean;
  isHinted?: boolean;
  onPress?: () => void;
  boardScale: number;
  boardOffsetX: number;
  boardOffsetY: number;
}

function getTileColor(tileId: string, direction: Direction) {
  const hash = tileId.split('_').pop() || '0';
  const index = (parseInt(hash, 10) + direction) % TileColors.length;
  return TileColors[index];
}

const BUMP_FORWARD_DURATION = 140;
const BUMP_BACK_DURATION = 180;
const BUMP_DISTANCE = 14;

export function TileView({
  tile,
  hexSize,
  canMove,
  isExiting,
  isBumping = false,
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

  const tileColor = useMemo(() => getTileColor(tile.id, tile.dir), [tile.id, tile.dir]);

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
    } else if (isBumping) {
      const dir = DIRECTIONS[tile.dir];
      const bumpX = dir.q * BUMP_DISTANCE;
      const bumpY = dir.r * BUMP_DISTANCE * 0.866;

      translateX.value = withSequence(
        withTiming(bumpX, {
          duration: BUMP_FORWARD_DURATION,
          easing: Easing.out(Easing.quad),
        }),
        withTiming(0, {
          duration: BUMP_BACK_DURATION,
          easing: Easing.in(Easing.quad),
        })
      );

      translateY.value = withSequence(
        withTiming(bumpY, {
          duration: BUMP_FORWARD_DURATION,
          easing: Easing.out(Easing.quad),
        }),
        withTiming(0, {
          duration: BUMP_BACK_DURATION,
          easing: Easing.in(Easing.quad),
        })
      );
    } else {
      translateX.value = 0;
      translateY.value = 0;
      opacity.value = 1;
      scale.value = 1;
    }
  }, [isExiting, isBumping, tile.dir, translateX, translateY, opacity, scale]);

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

  const tileSize = GameSizes.tileSize;
  const hexPath = hexagonPath(0, 0, tileSize);
  const shadowHexPath = hexagonPath(0, 3, tileSize * 0.95);
  const rotation = directionAngle(tile.dir);
  const arrowPath = getArrowPath(tileSize);

  const screenX = pixelX * boardScale + boardOffsetX;
  const screenY = pixelY * boardScale + boardOffsetY;
  const tileScreenSize = tileSize * boardScale * 2.2;

  const fillColor = isHinted ? "#FBBF24" : tileColor.fill;
  const shadowColor = isHinted ? "#D97706" : tileColor.shadow;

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
          viewBox={`${-tileSize * 1.1} ${-tileSize * 1.1} ${tileSize * 2.2} ${tileSize * 2.2}`}
        >
          <Path
            d={shadowHexPath}
            fill={shadowColor}
          />
          <Path
            d={hexPath}
            fill={fillColor}
          />
          <G transform={`rotate(${rotation})`}>
            <Path d={arrowPath} fill="#FFFFFF" />
          </G>
        </Svg>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tileContainer: {
    position: "absolute",
    zIndex: 10,
    overflow: "visible",
  },
  pressable: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
