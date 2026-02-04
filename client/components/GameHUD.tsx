import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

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
  const { theme } = useTheme();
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
        {
          backgroundColor: accent ? theme.accent : theme.surface,
          opacity: disabled ? 0.4 : 1,
        },
        animatedStyle,
      ]}
    >
      <Feather
        name={icon}
        size={22}
        color={accent ? "#FFFFFF" : theme.text}
      />
    </AnimatedPressable>
  );
}

export function GameHUD({
  moveCount,
  optimalMoves,
  canUndo,
  onUndo,
  onRestart,
  onHint,
  bottomInset,
}: GameHUDProps) {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { bottom: bottomInset + Spacing.xl }]}>
      <View style={[styles.hud, { backgroundColor: theme.surface }]}>
        <View style={styles.movesContainer}>
          <ThemedText style={styles.movesLabel}>Moves</ThemedText>
          <ThemedText type="h3" style={styles.movesCount}>
            {moveCount}
          </ThemedText>
          {optimalMoves ? (
            <ThemedText style={[styles.optimalMoves, { color: theme.textSecondary }]}>
              Best: {optimalMoves}
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.buttonsContainer}>
          <HUDButton icon="rotate-ccw" onPress={onUndo} disabled={!canUndo} />
          <HUDButton icon="refresh-cw" onPress={onRestart} />
          <HUDButton icon="zap" onPress={onHint} accent />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
  },
  hud: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: BorderRadius["2xl"],
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  movesContainer: {
    alignItems: "flex-start",
  },
  movesLabel: {
    fontSize: 12,
    opacity: 0.6,
    marginBottom: 2,
  },
  movesCount: {
    fontWeight: "700",
  },
  optimalMoves: {
    fontSize: 11,
    marginTop: 2,
  },
  buttonsContainer: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  hudButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
});
