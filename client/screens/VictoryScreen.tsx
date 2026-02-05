import React, { useEffect } from "react";
import { View, StyleSheet, Image, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { StarfieldBackground } from "@/components/StarfieldBackground";
import { GlassCard } from "@/components/GlassCard";
import { Spacing } from "@/constants/theme";
import { getLevelById, getNextLevel, getLevelIndex, calculateStars } from "@/game/levels";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteType = RouteProp<RootStackParamList, "Victory">;

export default function VictoryScreen() {
  const insets = useSafeAreaInsets();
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
  const stars = calculateStars(moveCount, optimalMoves);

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
    <View style={styles.container}>
      <StarfieldBackground />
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
          <View style={styles.successGlow}>
            <Image
              source={require("../../assets/images/success-celebration.png")}
              style={styles.successImage}
              resizeMode="contain"
            />
          </View>
        </Animated.View>

        <ThemedText type="h1" style={styles.title}>
          Level Complete!
        </ThemedText>

        <ThemedText style={styles.levelName}>
          Level {levelNumber}: {level?.name}
        </ThemedText>

        <View style={styles.starsContainer}>
          <Animated.View style={star1Style}>
            <Feather
              name="star"
              size={40}
              color={stars >= 1 ? "#FB923C" : "rgba(255,255,255,0.2)"}
            />
          </Animated.View>
          <Animated.View style={[star2Style, styles.middleStar]}>
            <Feather
              name="star"
              size={48}
              color={stars >= 2 ? "#FB923C" : "rgba(255,255,255,0.2)"}
            />
          </Animated.View>
          <Animated.View style={star3Style}>
            <Feather
              name="star"
              size={40}
              color={stars >= 3 ? "#FB923C" : "rgba(255,255,255,0.2)"}
            />
          </Animated.View>
        </View>

        <GlassCard style={styles.statsCard}>
          <View style={styles.statRow}>
            <ThemedText style={styles.statLabel}>Your Moves</ThemedText>
            <ThemedText style={styles.statValue}>
              {moveCount}
            </ThemedText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statRow}>
            <ThemedText style={styles.statLabel}>Optimal</ThemedText>
            <ThemedText style={styles.optimalValue}>
              {optimalMoves}
            </ThemedText>
          </View>
        </GlassCard>

        <View style={styles.buttonsContainer}>
          <Button onPress={handleNextLevel} style={styles.nextButton}>
            {nextLevel ? "Next Level" : "More Levels"}
          </Button>
          <ThemedText
            style={styles.backLink}
            onPress={handleBackToLevels}
          >
            Back to Levels
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  content: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  imageContainer: {
    marginBottom: Spacing.xl,
  },
  successGlow: {
    ...Platform.select({
      web: {
        filter: "drop-shadow(0 0 30px rgba(34, 211, 238, 0.5))",
      },
      default: {
        shadowColor: "#22D3EE",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 25,
      },
    }),
  },
  successImage: {
    width: 160,
    height: 160,
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.sm,
    color: "#FFFFFF",
  },
  levelName: {
    fontSize: 16,
    marginBottom: Spacing["2xl"],
    color: "rgba(255, 255, 255, 0.6)",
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
  statsCard: {
    flexDirection: "row",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing["2xl"],
    marginBottom: Spacing["3xl"],
  },
  statRow: {
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
  },
  statDivider: {
    width: 1,
    height: "100%",
    backgroundColor: "rgba(34, 211, 238, 0.2)",
  },
  statLabel: {
    fontSize: 14,
    marginBottom: 4,
    color: "rgba(255, 255, 255, 0.6)",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#22D3EE",
  },
  optimalValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.5)",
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
    color: "#22D3EE",
    fontSize: 16,
  },
});
