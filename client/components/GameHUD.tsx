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

type ActiveBooster = "drill" | "hammer" | "bomb" | null;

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
  activeBooster?: ActiveBooster;
  onActivateBooster?: (type: "drill" | "hammer" | "bomb") => void;
  onUseLife?: () => void;
}

// ─── CIRCLE BUTTON COMPONENT ─────────────────────────────────────────────────

interface CircleButtonProps {
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  active?: boolean;
  color?: string;
  badge?: number;
}

function CircleButton({ icon, onPress, disabled = false, active = false, color, badge }: CircleButtonProps) {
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

  const iconColor = color || "rgba(255,255,255,0.85)";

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
          active ? styles.circleButtonActive : null,
          animatedStyle,
        ]}
      >
        <Feather name={icon} size={22} color={active ? "#0F172A" : iconColor} />
        {badge != null && badge > 0 ? (
          <View style={styles.boosterBadge}>
            <ThemedText style={styles.boosterBadgeText}>{badge}</ThemedText>
          </View>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

// ─── GAME HUD COMPONENT ───────────────────────────────────────────────────────

export function GameHUD({
  canUndo,
  onUndo,
  onRestart,
  onHint,
  onShopOpen,
  inventory,
  activeBooster,
  onActivateBooster,
  onUseLife,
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
  const drillCount = inventory?.drill ?? 0;
  const hammerCount = inventory?.hammer ?? 0;
  const bombCount = inventory?.bomb ?? 0;

  const hasAnyBooster = drillCount > 0 || hammerCount > 0 || bombCount > 0 || lifeCount > 0;

  return (
    <View style={styles.wrapper}>
      {activeBooster ? (
        <View style={styles.boosterBanner}>
          <ThemedText style={styles.boosterBannerText}>
            {activeBooster === "drill" ? "Tap a dark tile to drill" : `Tap a tile to use ${activeBooster}`}
          </ThemedText>
          <Pressable onPress={() => onActivateBooster?.(activeBooster)}>
            <ThemedText style={styles.cancelText}>Cancel</ThemedText>
          </Pressable>
        </View>
      ) : null}

      {hasAnyBooster ? (
        <View style={styles.boosterRow}>
          {lifeCount > 0 ? (
            <CircleButton
              icon="heart"
              onPress={() => onUseLife?.()}
              color="#FF6B8A"
              badge={lifeCount}
            />
          ) : null}
          {drillCount > 0 ? (
            <CircleButton
              icon="target"
              onPress={() => onActivateBooster?.("drill")}
              active={activeBooster === "drill"}
              color="#22D3EE"
              badge={drillCount}
            />
          ) : null}
          {hammerCount > 0 ? (
            <CircleButton
              icon="tool"
              onPress={() => onActivateBooster?.("hammer")}
              active={activeBooster === "hammer"}
              color="#FB923C"
              badge={hammerCount}
            />
          ) : null}
          {bombCount > 0 ? (
            <CircleButton
              icon="zap-off"
              onPress={() => onActivateBooster?.("bomb")}
              active={activeBooster === "bomb"}
              color="#EF4444"
              badge={bombCount}
            />
          ) : null}
        </View>
      ) : null}

      <View style={styles.container}>
        <View style={styles.leftGroup}>
          <CircleButton icon="rotate-ccw" onPress={onUndo} disabled={!canUndo} />
          <CircleButton icon="refresh-cw" onPress={onRestart} />
        </View>

        <CircleButton
          icon="help-circle"
          onPress={onHint}
          disabled={hintCount <= 0}
          color="#FBBF24"
          badge={hintCount}
        />

        <Pressable
          onPress={onShopOpen}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={styles.shopPillPressable}
        >
          <Animated.View style={[styles.shopPill, animatedStyle]}>
            <View style={styles.shopPillInner}>
              <View style={styles.shopLabelSection}>
                <Feather name="shopping-bag" size={18} color="#FB923C" />
                <ThemedText style={styles.shopText}>SHOP</ThemedText>
              </View>
            </View>
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.sm,
  },
  boosterBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.lg,
  },
  boosterBannerText: {
    fontSize: 13,
    lineHeight: 20,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#22D3EE",
  },
  cancelText: {
    fontSize: 13,
    lineHeight: 20,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#EF4444",
    textDecorationLine: "underline",
  },
  boosterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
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
  circleButtonActive: {
    backgroundColor: "#22D3EE",
    borderColor: "#22D3EE",
  },
  boosterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#22D3EE",
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  boosterBadgeText: {
    fontSize: 10,
    lineHeight: 14,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#0F172A",
  },
  shopPillPressable: {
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
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  shopLabelSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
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
