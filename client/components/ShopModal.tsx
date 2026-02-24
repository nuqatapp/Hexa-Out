import React from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Platform,
  Modal,
  ScrollView,
  Dimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { Spacing } from "@/constants/theme";
import { BOOSTERS, BoosterInventory, BoosterType } from "@/constants/shop";

interface ShopModalProps {
  visible: boolean;
  coins: number;
  inventory: BoosterInventory;
  onBuy: (type: BoosterType) => void;
  onClose: () => void;
}

export function ShopModal({
  visible,
  coins,
  inventory,
  onBuy,
  onClose,
}: ShopModalProps) {
  return (
    <Modal transparent visible={visible} animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <ThemedText style={styles.title}>SHOP</ThemedText>
            <Pressable style={styles.closeButton} onPress={onClose}>
              <Feather name="x" size={24} color="#FFFFFF" />
            </Pressable>
          </View>

          <View style={styles.coinsRow}>
            <View style={styles.coinIcon} />
            <ThemedText style={styles.coinsText}>{coins}</ThemedText>
          </View>

          <ScrollView
            style={styles.itemsList}
            contentContainerStyle={styles.itemsContent}
            showsVerticalScrollIndicator={false}
          >
            {BOOSTERS.map((booster) => {
              const owned = inventory[booster.id];
              const canAfford = coins >= booster.price;

              return (
                <View key={booster.id} style={styles.itemCard}>
                  <View style={styles.itemIconContainer}>
                    <Feather
                      name={booster.icon as keyof typeof Feather.glyphMap}
                      size={28}
                      color="#22D3EE"
                    />
                  </View>

                  <View style={styles.itemInfo}>
                    <ThemedText style={styles.itemName}>
                      {booster.name}
                    </ThemedText>
                    <ThemedText style={styles.itemDescription}>
                      {booster.description}
                    </ThemedText>
                    <View style={styles.ownedRow}>
                      <ThemedText style={styles.ownedText}>
                        Owned: {owned}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.buySection}>
                    <View style={styles.priceRow}>
                      <View style={styles.smallCoin} />
                      <ThemedText style={styles.priceText}>
                        {booster.price}
                      </ThemedText>
                    </View>
                    <Pressable
                      style={[
                        styles.buyButton,
                        !canAfford && styles.buyButtonDisabled,
                      ]}
                      onPress={() => canAfford && onBuy(booster.id)}
                      disabled={!canAfford}
                    >
                      <ThemedText
                        style={[
                          styles.buyButtonText,
                          !canAfford && styles.buyButtonTextDisabled,
                        ]}
                      >
                        BUY
                      </ThemedText>
                    </Pressable>
                    {!canAfford ? (
                      <ThemedText style={styles.notEnoughText}>
                        Not enough
                      </ThemedText>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.9)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#1E293B",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Spacing.xl,
    maxHeight: Dimensions.get("window").height * 0.8,
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.3)",
    ...Platform.select({
      web: {
        boxShadow: "0 -10px 40px 10px rgba(34, 211, 238, 0.2)",
      },
      default: {
        shadowColor: "#22D3EE",
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
      },
    }),
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 22,
    lineHeight: 34,
    fontFamily: "Nunito_800ExtraBold",
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 2,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  coinsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
    backgroundColor: "rgba(251, 191, 36, 0.1)",
    borderRadius: 16,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    alignSelf: "center",
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.2)",
  },
  coinIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FBBF24",
    borderWidth: 2,
    borderColor: "#F59E0B",
    marginRight: Spacing.sm,
  },
  coinsText: {
    fontSize: 20,
    lineHeight: 32,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#FBBF24",
  },
  itemsList: {
    flexGrow: 1,
    flexShrink: 1,
  },
  itemsContent: {
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  itemCard: {
    flexDirection: "row",
    backgroundColor: "rgba(30, 41, 59, 0.8)",
    borderRadius: 16,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.2)",
  },
  itemIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: "rgba(34, 211, 238, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  itemInfo: {
    flex: 1,
    justifyContent: "center",
  },
  itemName: {
    fontSize: 16,
    lineHeight: 26,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 2,
  },
  itemDescription: {
    fontSize: 12,
    lineHeight: 20,
    fontFamily: "Nunito_400Regular",
    color: "rgba(255, 255, 255, 0.6)",
    marginBottom: 4,
  },
  ownedRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  ownedText: {
    fontSize: 12,
    fontFamily: "Nunito_600SemiBold",
    fontWeight: "600",
    color: "#22D3EE",
  },
  buySection: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 70,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  smallCoin: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#FBBF24",
    borderWidth: 1,
    borderColor: "#F59E0B",
    marginRight: 4,
  },
  priceText: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#FBBF24",
  },
  buyButton: {
    backgroundColor: "#22C55E",
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  buyButtonDisabled: {
    backgroundColor: "rgba(100, 100, 100, 0.3)",
  },
  buyButtonText: {
    fontSize: 13,
    lineHeight: 22,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#FFFFFF",
  },
  buyButtonTextDisabled: {
    color: "rgba(255, 255, 255, 0.4)",
  },
  notEnoughText: {
    fontSize: 9,
    fontFamily: "Nunito_600SemiBold",
    fontWeight: "600",
    color: "#EF4444",
    marginTop: 2,
  },
});
