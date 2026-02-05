import React from "react";
import { View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

interface LivesDisplayProps {
  lives: number;
  maxLives?: number;
}

export function LivesDisplay({ lives, maxLives = 5 }: LivesDisplayProps) {
  return (
    <View style={styles.container}>
      {Array.from({ length: maxLives }).map((_, index) => (
        <Feather
          key={index}
          name="heart"
          size={20}
          color={index < lives ? "#FB923C" : "rgba(148, 163, 184, 0.3)"}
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
    gap: 4,
  },
  heart: {
    opacity: 0.3,
  },
  heartFilled: {
    opacity: 1,
  },
});
