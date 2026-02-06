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

interface CircleButtonProps {
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
  disabled?: boolean;
}

function CircleButton({ icon, onPress, disabled = false }: CircleButtonProps) {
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
        styles.circleButton,
        { opacity: disabled ? 0.4 : 1 },
        animatedStyle,
      ]}
    >
      <Feather name={icon} size={22} color="#FFFFFF" />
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
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96, { damping: 15, stiffness: 150 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  const hintCount = inventory?.hint ?? 0;
  const lifeCount = inventory?.plus1 ?? 0;

  return (
    <View style={styles.container}>
      <View style={styles.leftGroup}>
        <CircleButton icon="rotate-ccw" onPress={onUndo} disabled={!canUndo} />
        <CircleButton icon="refresh-cw" onPress={onRestart} />
      </View>

      <AnimatedPressable
        onPress={onShopOpen}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[styles.shopPill, animatedStyle]}
      >
        <View style={styles.shopPillInner}>
          <View style={styles.shopIcons}>
            <View style={styles.shopIconItem}>
              <Feather name="help-circle" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.shopIconItem}>
              <Feather name="heart" size={16} color="#FF6B8A" />
              {lifeCount > 0 ? (
                <ThemedText style={styles.itemCount}>+{lifeCount}</ThemedText>
              ) : null}
            </View>
            <View style={styles.shopIconItem}>
              <Feather name="crosshair" size={16} color="#22D3EE" />
            </View>
          </View>
          <View style={styles.shopLabelSection}>
            <ThemedText style={styles.shopText}>SHOP</ThemedText>
            <Feather name="chevron-right" size={18} color="#FFFFFF" />
          </View>
        </View>
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
  },
  leftGroup: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  circleButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  shopPill: {
    flex: 1,
    marginLeft: Spacing.lg,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "rgba(34, 211, 238, 0.25)",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.5)",
    ...Platform.select({
      web: {
        boxShadow: "0 0 12px 2px rgba(34, 211, 238, 0.2)",
      },
      default: {
        shadowColor: "#22D3EE",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
    }),
  },
  shopPillInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  shopIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  shopIconItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  itemCount: {
    fontSize: 11,
    lineHeight: 16,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#FFFFFF",
  },
  shopLabelSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  shopText: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: "Nunito_800ExtraBold",
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 2,
  },
});
