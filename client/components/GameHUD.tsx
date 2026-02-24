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
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
    >
      <Animated.View
        style={[
          styles.circleButton,
          { opacity: disabled ? 0.4 : 1 },
          animatedStyle,
        ]}
      >
        <Feather name={icon} size={22} color="rgba(255,255,255,0.85)" />
      </Animated.View>
    </Pressable>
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

      <Pressable
        onPress={hintCount > 0 ? onHint : undefined}
        disabled={hintCount <= 0}
      >
        <View style={[styles.hintButton, { opacity: hintCount > 0 ? 1 : 0.4 }]}>
          <Feather name="help-circle" size={20} color="#FBBF24" />
          {hintCount > 0 ? (
            <View style={styles.hintBadge}>
              <ThemedText style={styles.hintBadgeText}>{hintCount}</ThemedText>
            </View>
          ) : null}
        </View>
      </Pressable>

      <Pressable
        onPress={onShopOpen}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={styles.shopPillPressable}
      >
        <Animated.View style={[styles.shopPill, animatedStyle]}>
          <View style={styles.shopPillInner}>
            <View style={styles.shopIcons}>
              <View style={styles.shopIconItem}>
                <Feather name="help-circle" size={16} color="#FBBF24" />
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
        </Animated.View>
      </Pressable>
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
    backgroundColor: "rgba(15, 23, 42, 0.7)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.25)",
  },
  hintButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(251, 191, 36, 0.15)",
    borderWidth: 1.5,
    borderColor: "rgba(251, 191, 36, 0.5)",
  },
  hintBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#FBBF24",
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  hintBadgeText: {
    fontSize: 10,
    lineHeight: 14,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#0F172A",
  },
  shopPillPressable: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  shopPill: {
    borderRadius: 28,
    backgroundColor: "rgba(251, 146, 60, 0.2)",
    borderWidth: 1.5,
    borderColor: "rgba(251, 146, 60, 0.6)",
    ...Platform.select({
      web: {
        boxShadow: "0 0 14px 3px rgba(251, 146, 60, 0.25)",
      },
      default: {
        shadowColor: "#FB923C",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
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
    color: "#FBBF24",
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
    color: "#FB923C",
    letterSpacing: 2,
  },
});
