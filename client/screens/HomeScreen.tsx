import React from "react";
import { View, StyleSheet, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { HexButton } from "@/components/HexButton";
import { IconButton } from "@/components/IconButton";
import { HexPattern } from "@/components/HexPattern";
import { useTheme } from "@/hooks/useTheme";
import { useProgress } from "@/hooks/useProgress";
import { Spacing } from "@/constants/theme";
import { getTotalLevels } from "@/game/levels";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { progress, loading } = useProgress();

  const completedCount = progress?.completedLevelIds.length || 0;
  const totalLevels = getTotalLevels();

  const handlePlay = () => {
    navigation.navigate("LevelSelect");
  };

  const handleSettings = () => {
    navigation.navigate("Settings");
  };

  return (
    <ThemedView style={styles.container}>
      <HexPattern opacity={0.04} />
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + Spacing["4xl"],
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
      >
        <View style={styles.header}>
          <Image
            source={require("../../assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <ThemedText type="h1" style={styles.title}>
            Hexa Away
          </ThemedText>
          <ThemedText
            style={[styles.progressText, { color: theme.textSecondary }]}
          >
            {loading ? "Loading..." : `Level ${completedCount + 1} / ${totalLevels}`}
          </ThemedText>
        </View>

        <View style={styles.playContainer}>
          <HexButton label="Play" onPress={handlePlay} size={90} />
        </View>

        <View style={styles.footer}>
          <IconButton icon="settings" onPress={handleSettings} />
        </View>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
  },
  header: {
    alignItems: "center",
    marginTop: Spacing["3xl"],
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: Spacing.lg,
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  progressText: {
    fontSize: 16,
  },
  playContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
});
