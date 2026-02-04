import React from "react";
import { StyleSheet, Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface LevelCardProps {
  levelNumber: number;
  isUnlocked: boolean;
  isCompleted: boolean;
  stars: number;
  onPress: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function LevelCard({
  levelNumber,
  isUnlocked,
  isCompleted,
  stars,
  onPress,
}: LevelCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (isUnlocked) {
      scale.value = withSpring(0.95, { damping: 15, stiffness: 200 });
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 200 });
  };

  const backgroundColor = !isUnlocked
    ? theme.surfaceSecondary
    : isCompleted
    ? theme.primary
    : theme.surface;

  const textColor = !isUnlocked
    ? theme.textSecondary
    : isCompleted
    ? "#FFFFFF"
    : theme.text;

  return (
    <AnimatedPressable
      onPress={isUnlocked ? onPress : undefined}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.card,
        { backgroundColor, opacity: isUnlocked ? 1 : 0.6 },
        animatedStyle,
      ]}
    >
      {!isUnlocked ? (
        <Feather name="lock" size={20} color={theme.textSecondary} />
      ) : (
        <>
          <ThemedText
            type="h4"
            style={[styles.levelNumber, { color: textColor }]}
          >
            {levelNumber}
          </ThemedText>
          {isCompleted && stars > 0 ? (
            <View style={styles.starsContainer}>
              {[1, 2, 3].map((star) => (
                <Feather
                  key={star}
                  name="star"
                  size={12}
                  color={star <= stars ? theme.accent : "rgba(255,255,255,0.3)"}
                  style={styles.star}
                />
              ))}
            </View>
          ) : null}
        </>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 72,
    height: 72,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  levelNumber: {
    fontWeight: "700",
  },
  starsContainer: {
    flexDirection: "row",
    marginTop: 4,
  },
  star: {
    marginHorizontal: 1,
  },
});
