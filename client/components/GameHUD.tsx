import React from "react";
import { View, StyleSheet, Pressable, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { Spacing } from "@/constants/theme";
import { BoosterInventory } from "@/constants/shop";

interface GameHUDProps {
  moveCount: number;
  optimalMoves?: number;
  canUndo: boolean;
  onUndo: () => void;
  onRestart: () => void;
  onHint: () => void;
  onShopOpen: () => void;
  bottomInset: number;
  inventory?: BoosterInventory;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface HUDButtonProps {
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  accent?: boolean;
  locked?: boolean;
  count?: number;
}

function HUDButton({
  icon,
  onPress,
  disabled = false,
  accent = false,
  locked = false,
  count,
}: HUDButtonProps) {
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
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.hudButton,
        accent ? styles.accentButton : styles.defaultButton,
        { opacity: disabled && !locked ? 0.4 : 1 },
        animatedStyle,
      ]}
    >
      <Feather
        name={icon}
        size={22}
        color={accent ? "#0F172A" : "#FFFFFF"}
        style={locked ? { opacity: 0.4 } : undefined}
      />
      {locked ? (
        <View style={styles.lockOverlay}>
          <View style={styles.plusBadge}>
            <Feather name="plus" size={12} color="#FFFFFF" />
          </View>
        </View>
      ) : null}
      {count !== undefined && count > 0 ? (
        <View style={styles.countBadge}>
          <ThemedText style={styles.countText}>{count}</ThemedText>
        </View>
      ) : null}
    </AnimatedPressable>
  );
}

export function GameHUD({
  canUndo,
  onUndo,
  onRestart,
  onHint,
  onShopOpen,
  inventory,
}: GameHUDProps) {
  return (
    <View style={styles.container}>
      <View style={styles.buttonsContainer}>
        <HUDButton icon="rotate-ccw" onPress={onUndo} disabled={!canUndo} />
        <HUDButton icon="refresh-cw" onPress={onRestart} />
        <HUDButton icon="zap" onPress={onHint} accent />
        <HUDButton
          icon="shopping-bag"
          onPress={onShopOpen}
        />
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
    position: "relative",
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
  lockOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  plusBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#22C55E",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#1E293B",
  },
  countBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#22D3EE",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: "#1E293B",
  },
  countText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#0F172A",
  },
});
