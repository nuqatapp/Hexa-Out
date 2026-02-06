import React from "react";
import { View, StyleSheet, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { Spacing } from "@/constants/theme";

interface TopHUDProps {
  lives: number;
  maxLives?: number;
  coins: number;
}

export function TopHUD({ lives, maxLives = 5, coins }: TopHUDProps) {
  const isMaxLives = lives >= maxLives;

  return (
    <View style={styles.container}>
      <View style={styles.livesContainer}>
        <View style={styles.iconWrapper}>
          <Feather name="heart" size={20} color="#FB923C" />
        </View>
        <ThemedText style={styles.valueText}>
          {isMaxLives ? "MAX" : lives}
        </ThemedText>
      </View>

      <View style={styles.coinsContainer}>
        <View style={styles.coinIconWrapper}>
          <View style={styles.coinIcon} />
        </View>
        <ThemedText style={styles.valueText}>{coins}</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  livesContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(30, 41, 59, 0.8)",
    borderRadius: 20,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: "rgba(251, 146, 60, 0.3)",
  },
  iconWrapper: {
    marginRight: Spacing.sm,
  },
  valueText: {
    fontSize: 16,
    lineHeight: 26,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#FFFFFF",
  },
  coinsContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(30, 41, 59, 0.8)",
    borderRadius: 20,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: "rgba(251, 146, 60, 0.3)",
  },
  coinIconWrapper: {
    marginRight: Spacing.sm,
  },
  coinIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#FBBF24",
    borderWidth: 2,
    borderColor: "#F59E0B",
    ...Platform.select({
      web: {
        boxShadow: "0 0 8px 2px rgba(251, 191, 36, 0.4)",
      },
      default: {
        shadowColor: "#FBBF24",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 5,
      },
    }),
  },
});
