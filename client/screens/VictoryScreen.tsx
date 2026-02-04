import React, { useEffect } from "react";
import { View, StyleSheet, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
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
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { getLevelById, getNextLevel, getLevelIndex } from "@/game/levels";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteType = RouteProp<RootStackParamList, "Victory">;

export default function VictoryScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteType>();

  const { levelId, moveCount } = route.params;
  const level = getLevelById(levelId);
  const nextLevel = getNextLevel(levelId);
  const levelNumber = getLevelIndex(levelId) + 1;

  const imageScale = useSharedValue(0);
  const starScale1 = useSharedValue(0);
  const starScale2 = useSharedValue(0);
  const starScale3 = useSharedValue(0);

  const optimalMoves = level?.shortestMoves || moveCount;
  const stars =
    moveCount <= optimalMoves ? 3 : moveCount <= optimalMoves + 2 ? 2 : 1;

  useEffect(() => {
    imageScale.value = withSpring(1, { damping: 12, stiffness: 100 });
    starScale1.value = withDelay(
      300,
      withSpring(stars >= 1 ? 1 : 0.5, { damping: 10 })
    );
    starScale2.value = withDelay(
      450,
      withSpring(stars >= 2 ? 1 : 0.5, { damping: 10 })
    );
    starScale3.value = withDelay(
      600,
      withSpring(stars >= 3 ? 1 : 0.5, { damping: 10 })
    );
  }, [stars, imageScale, starScale1, starScale2, starScale3]);

  const imageAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: imageScale.value }],
  }));

  const star1Style = useAnimatedStyle(() => ({
    transform: [{ scale: starScale1.value }],
    opacity: stars >= 1 ? 1 : 0.3,
  }));

  const star2Style = useAnimatedStyle(() => ({
    transform: [{ scale: starScale2.value }],
    opacity: stars >= 2 ? 1 : 0.3,
  }));

  const star3Style = useAnimatedStyle(() => ({
    transform: [{ scale: starScale3.value }],
    opacity: stars >= 3 ? 1 : 0.3,
  }));

  const handleNextLevel = () => {
    if (nextLevel) {
      navigation.replace("Game", { levelId: nextLevel.id });
    } else {
      navigation.navigate("LevelSelect");
    }
  };

  const handleBackToLevels = () => {
    navigation.navigate("LevelSelect");
  };

  return (
    <ThemedView style={styles.container}>
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + Spacing["3xl"],
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
      >
        <Animated.View style={[styles.imageContainer, imageAnimatedStyle]}>
          <Image
            source={require("../../assets/images/success-celebration.png")}
            style={styles.successImage}
            resizeMode="contain"
          />
        </Animated.View>

        <ThemedText type="h1" style={styles.title}>
          Level Complete!
        </ThemedText>

        <ThemedText style={[styles.levelName, { color: theme.textSecondary }]}>
          Level {levelNumber}: {level?.name}
        </ThemedText>

        <View style={styles.starsContainer}>
          <Animated.View style={star1Style}>
            <Feather
              name="star"
              size={40}
              color={stars >= 1 ? theme.accent : theme.border}
            />
          </Animated.View>
          <Animated.View style={[star2Style, styles.middleStar]}>
            <Feather
              name="star"
              size={48}
              color={stars >= 2 ? theme.accent : theme.border}
            />
          </Animated.View>
          <Animated.View style={star3Style}>
            <Feather
              name="star"
              size={40}
              color={stars >= 3 ? theme.accent : theme.border}
            />
          </Animated.View>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statRow}>
            <ThemedText style={styles.statLabel}>Moves</ThemedText>
            <ThemedText type="h4" style={styles.statValue}>
              {moveCount}
            </ThemedText>
          </View>
          <View style={styles.statRow}>
            <ThemedText style={styles.statLabel}>Optimal</ThemedText>
            <ThemedText
              type="h4"
              style={[styles.statValue, { color: theme.textSecondary }]}
            >
              {optimalMoves}
            </ThemedText>
          </View>
        </View>

        <View style={styles.buttonsContainer}>
          <Button onPress={handleNextLevel} style={styles.nextButton}>
            {nextLevel ? "Next Level" : "More Levels"}
          </Button>
          <ThemedText
            type="link"
            style={styles.backLink}
            onPress={handleBackToLevels}
          >
            Back to Levels
          </ThemedText>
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
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  imageContainer: {
    marginBottom: Spacing.xl,
  },
  successImage: {
    width: 160,
    height: 160,
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  levelName: {
    fontSize: 16,
    marginBottom: Spacing["2xl"],
  },
  starsContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    marginBottom: Spacing["3xl"],
  },
  middleStar: {
    marginHorizontal: Spacing.md,
    marginBottom: 6,
  },
  statsContainer: {
    flexDirection: "row",
    gap: Spacing["4xl"],
    marginBottom: Spacing["3xl"],
  },
  statRow: {
    alignItems: "center",
  },
  statLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  statValue: {
    fontWeight: "700",
  },
  buttonsContainer: {
    width: "100%",
    alignItems: "center",
    marginTop: "auto",
  },
  nextButton: {
    width: "100%",
    marginBottom: Spacing.lg,
  },
  backLink: {
    paddingVertical: Spacing.sm,
  },
});
