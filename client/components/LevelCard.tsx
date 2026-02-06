import React from "react";
import { StyleSheet, Pressable, View, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { Spacing } from "@/constants/theme";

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
    ? "rgba(51, 65, 85, 0.4)"
    : isCompleted
    ? "rgba(34, 211, 238, 0.2)"
    : "rgba(30, 41, 59, 0.7)";

  const borderColor = !isUnlocked
    ? "rgba(100, 116, 139, 0.3)"
    : isCompleted
    ? "rgba(34, 211, 238, 0.5)"
    : "rgba(34, 211, 238, 0.2)";

  const textColor = !isUnlocked
    ? "rgba(148, 163, 184, 0.6)"
    : isCompleted
    ? "#22D3EE"
    : "#FFFFFF";

  return (
    <AnimatedPressable
      onPress={isUnlocked ? onPress : undefined}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.card,
        { 
          backgroundColor, 
          borderColor,
          opacity: isUnlocked ? 1 : 0.6,
          ...(isCompleted && Platform.OS !== "web" ? {
            shadowColor: "#22D3EE",
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
          } : {}),
        },
        animatedStyle,
      ]}
    >
      {!isUnlocked ? (
        <Feather name="lock" size={20} color="rgba(148, 163, 184, 0.6)" />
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
                  size={10}
                  color={star <= stars ? "#FB923C" : "rgba(255,255,255,0.2)"}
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
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  levelNumber: {
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    lineHeight: 28,
  },
  starsContainer: {
    flexDirection: "row",
    marginTop: 4,
  },
  star: {
    marginHorizontal: 1,
  },
});
