import React from "react";
import { View, StyleSheet, FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ThemedText } from "@/components/ThemedText";
import { LevelCard } from "@/components/LevelCard";
import { StarfieldBackground } from "@/components/StarfieldBackground";
import { useProgress } from "@/hooks/useProgress";
import { Spacing } from "@/constants/theme";
import { allLevels, getLevelCategory } from "@/game/levels";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface LevelGroup {
  category: string;
  levels: typeof allLevels;
}

export default function LevelSelectScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();
  const { isLevelUnlocked, isLevelCompleted, getStars, refresh } = useProgress();

  useFocusEffect(
    React.useCallback(() => {
      refresh();
    }, [refresh])
  );

  const groupedLevels: LevelGroup[] = React.useMemo(() => {
    const groups: Record<string, typeof allLevels> = {};
    allLevels.forEach((level) => {
      const category = getLevelCategory(level.id);
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(level);
    });
    return Object.entries(groups).map(([category, levels]) => ({
      category,
      levels,
    }));
  }, []);

  const handleLevelPress = (levelId: string) => {
    navigation.navigate("Game", { levelId });
  };

  const renderLevelGroup = ({ item }: { item: LevelGroup }) => (
    <View style={styles.groupContainer}>
      <ThemedText type="h4" style={styles.categoryTitle}>
        {item.category}
      </ThemedText>
      <View style={styles.levelsGrid}>
        {item.levels.map((level) => {
          const levelNumber =
            allLevels.findIndex((l) => l.id === level.id) + 1;
          return (
            <LevelCard
              key={level.id}
              levelNumber={levelNumber}
              isUnlocked={isLevelUnlocked(level.id)}
              isCompleted={isLevelCompleted(level.id)}
              stars={getStars(level.id)}
              onPress={() => handleLevelPress(level.id)}
            />
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StarfieldBackground />
      <FlatList
        data={groupedLevels}
        renderItem={renderLevelGroup}
        keyExtractor={(item) => item.category}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  groupContainer: {
    marginBottom: Spacing["2xl"],
  },
  categoryTitle: {
    marginBottom: Spacing.md,
    marginLeft: Spacing.xs,
    color: "#22D3EE",
  },
  levelsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
});
