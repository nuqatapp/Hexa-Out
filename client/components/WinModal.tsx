import React, { useEffect } from "react";
import { View, StyleSheet, Pressable, Platform, Modal } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { Spacing } from "@/constants/theme";

interface WinModalProps {
  visible: boolean;
  rewardCoins: number;
  onNext: () => void;
}

export function WinModal({ visible, rewardCoins, onNext }: WinModalProps) {
  const scale = useSharedValue(0);
  const coinScale = useSharedValue(0);
  const buttonScale = useSharedValue(1);

  useEffect(() => {
    if (visible) {
      scale.value = withSpring(1, { damping: 12, stiffness: 100 });
      coinScale.value = withDelay(300, withSpring(1, { damping: 10 }));
    } else {
      scale.value = 0;
      coinScale.value = 0;
    }
  }, [visible, scale, coinScale]);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: scale.value,
  }));

  const coinAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: coinScale.value }],
  }));

  const handlePressIn = () => {
    buttonScale.value = withSpring(0.95, { damping: 15, stiffness: 200 });
  };

  const handlePressOut = () => {
    buttonScale.value = withSpring(1, { damping: 15, stiffness: 200 });
  };

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.overlay}>
        <Animated.View style={[styles.card, cardAnimatedStyle]}>
          <View style={styles.celebrationIcon}>
            <Feather name="award" size={48} color="#FBBF24" />
          </View>

          <ThemedText style={styles.title}>CONGRATS!!</ThemedText>

          <Animated.View style={[styles.rewardContainer, coinAnimatedStyle]}>
            <View style={styles.coinStack}>
              <View style={[styles.coin, styles.coin1]} />
              <View style={[styles.coin, styles.coin2]} />
              <View style={[styles.coin, styles.coin3]} />
            </View>
            <ThemedText style={styles.rewardText}>+{rewardCoins}</ThemedText>
          </Animated.View>

          <Animated.View style={[styles.buttonWrapper, buttonAnimatedStyle]}>
            <Pressable
              style={styles.nextButton}
              onPress={onNext}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              testID="win-next-button"
            >
              <ThemedText style={styles.buttonText}>NEXT</ThemedText>
            </Pressable>
          </Animated.View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: 300,
    borderRadius: 24,
    padding: Spacing["2xl"],
    alignItems: "center",
    backgroundColor: "rgba(30, 41, 59, 0.95)",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.3)",
    ...Platform.select({
      web: {
        backdropFilter: "blur(20px)",
        boxShadow: "0 0 40px 10px rgba(34, 211, 238, 0.2)",
      },
      default: {
        shadowColor: "#22D3EE",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 25,
        elevation: 10,
      },
    }),
  },
  celebrationIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(251, 191, 36, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#FFFFFF",
    marginBottom: Spacing.xl,
    letterSpacing: 2,
  },
  rewardContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing["2xl"],
    backgroundColor: "rgba(251, 191, 36, 0.1)",
    borderRadius: 16,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.2)",
  },
  coinStack: {
    width: 40,
    height: 40,
    position: "relative",
    marginRight: Spacing.md,
  },
  coin: {
    position: "absolute",
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FBBF24",
    borderWidth: 2,
    borderColor: "#F59E0B",
  },
  coin1: {
    left: 0,
    top: 0,
  },
  coin2: {
    left: 6,
    top: 4,
  },
  coin3: {
    left: 12,
    top: 8,
  },
  rewardText: {
    fontSize: 32,
    fontWeight: "800",
    color: "#FBBF24",
  },
  buttonWrapper: {
    width: "100%",
  },
  nextButton: {
    backgroundColor: "#22C55E",
    borderRadius: 16,
    paddingVertical: Spacing.lg,
    alignItems: "center",
    ...Platform.select({
      web: {
        boxShadow: "0 0 20px 5px rgba(34, 197, 94, 0.4)",
      },
      default: {
        shadowColor: "#22C55E",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 15,
        elevation: 8,
      },
    }),
  },
  buttonText: {
    fontSize: 20,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 2,
  },
});
