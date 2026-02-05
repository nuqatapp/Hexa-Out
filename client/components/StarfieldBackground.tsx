import React, { useMemo, useEffect } from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop, Rect } from "react-native-svg";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

interface Star {
  x: number;
  y: number;
  size: number;
  opacity: number;
}

export function StarfieldBackground() {
  const twinkle = useSharedValue(0.5);

  useEffect(() => {
    twinkle.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [twinkle]);

  const stars = useMemo(() => {
    const result: Star[] = [];
    for (let i = 0; i < 80; i++) {
      result.push({
        x: Math.random() * SCREEN_WIDTH,
        y: Math.random() * SCREEN_HEIGHT,
        size: Math.random() * 2 + 0.5,
        opacity: Math.random() * 0.6 + 0.2,
      });
    }
    return result;
  }, []);

  const twinklingStars = useMemo(() => {
    const result: Star[] = [];
    for (let i = 0; i < 20; i++) {
      result.push({
        x: Math.random() * SCREEN_WIDTH,
        y: Math.random() * SCREEN_HEIGHT,
        size: Math.random() * 1.5 + 1,
        opacity: Math.random() * 0.8 + 0.2,
      });
    }
    return result;
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: twinkle.value,
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="bgGradient" cx="50%" cy="30%" r="80%">
            <Stop offset="0%" stopColor="#1E1B4B" />
            <Stop offset="50%" stopColor="#0F172A" />
            <Stop offset="100%" stopColor="#020617" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={SCREEN_WIDTH} height={SCREEN_HEIGHT} fill="url(#bgGradient)" />
        {stars.map((star, i) => (
          <Circle
            key={`star-${i}`}
            cx={star.x}
            cy={star.y}
            r={star.size}
            fill="#FFFFFF"
            opacity={star.opacity}
          />
        ))}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, animatedStyle]}>
        <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT}>
          {twinklingStars.map((star, i) => (
            <Circle
              key={`twinkle-${i}`}
              cx={star.x}
              cy={star.y}
              r={star.size}
              fill="#22D3EE"
              opacity={star.opacity * 0.5}
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}
