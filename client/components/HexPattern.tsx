import React, { useMemo } from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import Svg, { Path, Defs, ClipPath, Rect } from "react-native-svg";
import Animated, {
  useAnimatedStyle,
  withRepeat,
  withTiming,
  useSharedValue,
  Easing,
} from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { hexagonPath } from "@/game/hexMath";
import { useEffect } from "react";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

interface HexPatternProps {
  opacity?: number;
}

export function HexPattern({ opacity = 0.05 }: HexPatternProps) {
  const { theme } = useTheme();
  const translateY = useSharedValue(0);

  useEffect(() => {
    translateY.value = withRepeat(
      withTiming(-50, { duration: 10000, easing: Easing.linear }),
      -1,
      false
    );
  }, [translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const hexSize = 40;
  const hexWidth = Math.sqrt(3) * hexSize;
  const hexHeight = 2 * hexSize;

  const hexagons = useMemo(() => {
    const cols = Math.ceil(SCREEN_WIDTH / hexWidth) + 2;
    const rows = Math.ceil((SCREEN_HEIGHT + 100) / (hexHeight * 0.75)) + 2;
    const result: { x: number; y: number }[] = [];

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col * hexWidth + (row % 2 === 1 ? hexWidth / 2 : 0);
        const y = row * hexHeight * 0.75;
        result.push({ x, y });
      }
    }

    return result;
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, animatedStyle]}>
        <Svg
          width={SCREEN_WIDTH}
          height={SCREEN_HEIGHT + 100}
          style={{ position: "absolute", top: -50 }}
        >
          {hexagons.map((hex, index) => (
            <Path
              key={index}
              d={hexagonPath(hex.x, hex.y, hexSize - 2)}
              fill="none"
              stroke={theme.border}
              strokeWidth={1}
              opacity={opacity}
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}
