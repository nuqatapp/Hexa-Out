import React from "react";
import { View, StyleSheet, Pressable, Platform } from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { Spacing } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";

interface GameOverOverlayProps {
  onRestart: () => void;
}

export function GameOverOverlay({ onRestart }: GameOverOverlayProps) {
  return (
    <View style={styles.overlay}>
      <View style={styles.modal}>
        <View style={styles.iconContainer}>
          <View style={styles.iconCircle}>
            <Feather name="heart" size={40} color="#FB923C" />
          </View>
        </View>
        
        <ThemedText style={styles.title}>Out of Lives!</ThemedText>
        <ThemedText style={styles.subtitle}>
          You've run out of lives. Try again?
        </ThemedText>

        <Pressable
          style={styles.restartButton}
          onPress={onRestart}
          testID="restart-button"
        >
          <Feather name="rotate-ccw" size={20} color="#0F172A" />
          <ThemedText style={styles.buttonText}>Try Again</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  modal: {
    width: 280,
    borderRadius: 24,
    padding: Spacing.xl,
    alignItems: "center",
    backgroundColor: "rgba(30, 41, 59, 0.95)",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.3)",
    ...Platform.select({
      web: {
        backdropFilter: "blur(20px)",
        boxShadow: "0 0 30px 5px rgba(34, 211, 238, 0.2)",
      },
      default: {
        shadowColor: "#22D3EE",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 8,
      },
    }),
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
    backgroundColor: "rgba(251, 146, 60, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(251, 146, 60, 0.3)",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: Spacing.sm,
    textAlign: "center",
    color: "#FFFFFF",
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: Spacing.xl,
    color: "rgba(255, 255, 255, 0.6)",
  },
  restartButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: 16,
    backgroundColor: "#22D3EE",
    ...Platform.select({
      web: {
        boxShadow: "0 0 15px 3px rgba(34, 211, 238, 0.4)",
      },
      default: {
        shadowColor: "#22D3EE",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
      },
    }),
  },
  buttonText: {
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "600",
  },
});
