import React from "react";
import { StyleSheet, Pressable, View, Platform } from "react-native";
import Svg, { Path, Defs, LinearGradient, Stop } from "react-native-svg";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";

interface HexButtonProps {
  label: string;
  subLabel?: string;
  onPress: () => void;
  size?: number;
  primary?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function getHexPath(size: number): string {
  const points: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    const x = size + size * Math.cos(angle);
    const y = size + size * Math.sin(angle);
    points.push(`${x},${y}`);
  }
  return `M ${points.join(" L ")} Z`;
}

export function HexButton({
  label,
  subLabel,
  onPress,
  size = 80,
  primary = true,
}: HexButtonProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15, stiffness: 200 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 200 });
  };

  const hexPath = getHexPath(size);

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.container, { width: size * 2, height: size * 2 }, animatedStyle]}
    >
      <View style={[styles.glowOuter, { 
        width: size * 2.4, 
        height: size * 2.4,
        borderRadius: size * 1.2,
        ...Platform.select({
          web: {
            boxShadow: `0 0 40px 10px ${theme.primary}40, 0 0 80px 20px ${theme.primary}20`,
          },
          default: {
            shadowColor: theme.primary,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.6,
            shadowRadius: 30,
          },
        }),
      }]} />
      <Svg width={size * 2} height={size * 2} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="hexGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={theme.primary} />
            <Stop offset="100%" stopColor="#0891B2" />
          </LinearGradient>
        </Defs>
        <Path 
          d={hexPath} 
          fill="url(#hexGradient)"
          stroke={theme.primary}
          strokeWidth={2}
        />
      </Svg>
      <View style={styles.labelContainer}>
        <ThemedText type="h3" style={styles.label}>
          {label}
        </ThemedText>
        {subLabel ? (
          <ThemedText style={styles.subLabel}>
            {subLabel}
          </ThemedText>
        ) : null}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  glowOuter: {
    position: "absolute",
    backgroundColor: "transparent",
  },
  labelContainer: {
    alignItems: "center",
  },
  label: {
    fontFamily: "Nunito_800ExtraBold",
    fontWeight: "800",
    lineHeight: 32,
    textAlign: "center",
    color: "#FFFFFF",
  },
  subLabel: {
    fontSize: 12,
    lineHeight: 20,
    fontFamily: "Nunito_600SemiBold",
    fontWeight: "600",
    color: "rgba(255,255,255,0.8)",
    marginTop: 2,
  },
});
