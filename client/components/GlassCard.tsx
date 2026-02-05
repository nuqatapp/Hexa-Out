import React from "react";
import { View, StyleSheet, ViewStyle, Platform } from "react-native";

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export function GlassCard({ children, style }: GlassCardProps) {
  return (
    <View style={[styles.container, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "rgba(30, 41, 59, 0.7)",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.2)",
    borderRadius: 24,
    ...Platform.select({
      web: {
        backdropFilter: "blur(20px)",
      },
      default: {},
    }),
  },
});
