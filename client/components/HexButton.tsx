import React from "react";
import { StyleSheet, Pressable, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";

interface HexButtonProps {
  label: string;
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
  const fillColor = primary ? theme.primary : theme.surface;
  const textColor = primary ? "#FFFFFF" : theme.text;

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.container, { width: size * 2, height: size * 2 }, animatedStyle]}
    >
      <Svg width={size * 2} height={size * 2} style={StyleSheet.absoluteFill}>
        <Path d={hexPath} fill={fillColor} />
      </Svg>
      <ThemedText type="h4" style={[styles.label, { color: textColor }]}>
        {label}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  label: {
    fontWeight: "700",
    textAlign: "center",
  },
});
