import React from "react";
import { View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/hooks/useTheme";

interface LivesDisplayProps {
  lives: number;
  maxLives?: number;
}

export function LivesDisplay({ lives, maxLives = 3 }: LivesDisplayProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      {Array.from({ length: maxLives }).map((_, index) => (
        <Feather
          key={index}
          name="heart"
          size={24}
          color={index < lives ? theme.error : theme.textSecondary}
          style={[
            styles.heart,
            index < lives && styles.heartFilled,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  heart: {
    opacity: 0.3,
  },
  heartFilled: {
    opacity: 1,
  },
});
