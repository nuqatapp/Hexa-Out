import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";

interface GameOverOverlayProps {
  onRestart: () => void;
}

export function GameOverOverlay({ onRestart }: GameOverOverlayProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.overlay}>
      <View style={[styles.modal, { backgroundColor: theme.surface }]}>
        <View style={styles.iconContainer}>
          <View style={[styles.iconCircle, { backgroundColor: theme.error + "20" }]}>
            <Feather name="heart" size={40} color={theme.error} />
          </View>
        </View>
        
        <ThemedText style={styles.title}>Out of Lives!</ThemedText>
        <ThemedText style={[styles.subtitle, { color: theme.textSecondary }]}>
          You've run out of lives. Try again?
        </ThemedText>

        <Pressable
          style={[styles.restartButton, { backgroundColor: theme.primary }]}
          onPress={onRestart}
          testID="restart-button"
        >
          <Feather name="rotate-ccw" size={20} color="#FFFFFF" />
          <ThemedText style={styles.buttonText}>Try Again</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  modal: {
    width: 280,
    borderRadius: 24,
    padding: Spacing.xl,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  iconContainer: {
    marginBottom: Spacing.lg,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: Spacing.xl,
  },
  restartButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: 16,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
