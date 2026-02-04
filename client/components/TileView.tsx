import React, { useEffect } from "react";
import { G, Path, Polygon } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { hexagonPath, directionAngle, axialToPixel, DIRECTIONS } from "@/game/hexMath";
import { Tile } from "@/game/types";
import { useTheme } from "@/hooks/useTheme";
import { GameSizes } from "@/constants/theme";

const AnimatedG = Animated.createAnimatedComponent(G);

interface TileViewProps {
  tile: Tile;
  hexSize: number;
  canMove: boolean;
  isExiting: boolean;
  isHinted?: boolean;
  onPress?: () => void;
}

export function TileView({
  tile,
  hexSize,
  canMove,
  isExiting,
  isHinted = false,
  onPress,
}: TileViewProps) {
  const { theme } = useTheme();
  const { x: startX, y: startY } = axialToPixel(tile.q, tile.r, hexSize);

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

  const animatedProps = useAnimatedProps(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
    opacity: opacity.value,
  }));

  if (tile.removed && !isExiting) return null;

  const hexPath = hexagonPath(startX, startY, GameSizes.tileSize);
  const rotation = directionAngle(tile.dir);
  const arrowColor = canMove ? theme.arrow : theme.arrowBlocked;

  const arrowSize = GameSizes.arrowSize;
  const arrowPoints = `${arrowSize * 0.5},0 ${-arrowSize * 0.3},${arrowSize * 0.4} ${-arrowSize * 0.3},${-arrowSize * 0.4}`;

  const tileColor = isHinted ? theme.accent : theme.tile;
  const strokeColor = isHinted ? theme.accent : (canMove ? theme.tileHighlight : theme.tileStroke);
  const strokeWidth = canMove || isHinted ? 4 : 3;

  return (
    <AnimatedG animatedProps={animatedProps} onPress={onPress}>
      <Path
        d={hexPath}
        fill={tileColor}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />
      <G transform={`translate(${startX}, ${startY}) rotate(${rotation})`}>
        <Polygon points={arrowPoints} fill={arrowColor} />
      </G>
    </AnimatedG>
  );
}
