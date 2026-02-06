import React from "react";
import { View, StyleSheet, Pressable, Platform, Image } from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { Spacing } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";

import gameOverImage from "../../assets/images/game-over.jpg";

interface GameOverOverlayProps {
  onRestart: () => void;
}

export function GameOverOverlay({ onRestart }: GameOverOverlayProps) {
  return (
    <View style={styles.overlay}>
      <View style={styles.modal}>
        <Image
          source={gameOverImage}
          style={styles.backgroundImage}
          resizeMode="cover"
        />
        <View style={styles.contentOverlay}>
          <ThemedText style={styles.title} adjustsFontSizeToFit numberOfLines={1}>OUT OF LIVES!</ThemedText>
          <ThemedText style={styles.subtitle} adjustsFontSizeToFit numberOfLines={1}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 15, 30, 0.97)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  modal: {
    width: 320,
    height: 380,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "rgba(30, 41, 59, 0.95)",
    borderWidth: 1,
    borderColor: "rgba(251, 146, 60, 0.3)",
    ...Platform.select({
      web: {
        boxShadow: "0 0 40px 10px rgba(251, 146, 60, 0.2)",
      },
      default: {
        shadowColor: "#FB923C",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 25,
        elevation: 10,
      },
    }),
  },
  backgroundImage: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },
  contentOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    padding: Spacing["2xl"],
  },
  title: {
    fontSize: 26,
    lineHeight: 42,
    fontFamily: "Nunito_800ExtraBold",
    fontWeight: "800",
    marginBottom: Spacing.md,
    textAlign: "center",
    color: "#FB923C",
    letterSpacing: 2,
    textShadowColor: "rgba(0, 0, 0, 1)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 24,
    fontFamily: "Nunito_600SemiBold",
    fontWeight: "600",
    textAlign: "center",
    marginBottom: Spacing["2xl"],
    color: "#FFFFFF",
    textShadowColor: "rgba(0, 0, 0, 0.9)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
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
        boxShadow: "0 0 20px 5px rgba(34, 211, 238, 0.4)",
      },
      default: {
        shadowColor: "#22D3EE",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 15,
      },
    }),
  },
  buttonText: {
    color: "#0F172A",
    fontSize: 16,
    lineHeight: 26,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
  },
});
