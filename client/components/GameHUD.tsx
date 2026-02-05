import React from "react";
import { View, StyleSheet, Pressable, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Spacing } from "@/constants/theme";

interface GameHUDProps {
  moveCount: number;
  optimalMoves?: number;
  canUndo: boolean;
  onUndo: () => void;
  onRestart: () => void;
  onHint: () => void;
  bottomInset: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface HUDButtonProps {
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  accent?: boolean;
}

function HUDButton({ icon, onPress, disabled = false, accent = false }: HUDButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (!disabled) {
      scale.value = withSpring(0.9, { damping: 15, stiffness: 150 });
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  return (
    <AnimatedPressable
      onPress={disabled ? undefined : onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.hudButton,
        accent ? styles.accentButton : styles.defaultButton,
        { opacity: disabled ? 0.4 : 1 },
        animatedStyle,
      ]}
    >
      <Feather
        name={icon}
        size={22}
        color={accent ? "#0F172A" : "#FFFFFF"}
      />
    </AnimatedPressable>
  );
}

export function GameHUD({
  canUndo,
  onUndo,
  onRestart,
  onHint,
}: GameHUDProps) {
  return (
    <View style={styles.container}>
      <View style={styles.buttonsContainer}>
        <HUDButton icon="rotate-ccw" onPress={onUndo} disabled={!canUndo} />
        <HUDButton icon="refresh-cw" onPress={onRestart} />
        <HUDButton icon="zap" onPress={onHint} accent />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  buttonsContainer: {
    flexDirection: "row",
    gap: Spacing.lg,
  },
  hudButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  defaultButton: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  accentButton: {
    backgroundColor: "#FB923C",
    ...Platform.select({
      web: {
        boxShadow: "0 0 15px 3px rgba(251, 146, 60, 0.4)",
      },
      default: {
        shadowColor: "#FB923C",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
      },
    }),
  },
});
