import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { HexBoard } from "@/components/HexBoard";
import { GameHUD } from "@/components/GameHUD";
import { LivesDisplay } from "@/components/LivesDisplay";
import { GameOverOverlay } from "@/components/GameOverOverlay";
import { useTheme } from "@/hooks/useTheme";
import { useGameState } from "@/hooks/useGameState";
import { useProgress } from "@/hooks/useProgress";
import { Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { recordHintUsed } from "@/storage/progress";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteType = RouteProp<RootStackParamList, "Game">;

export default function GameScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteType>();
  const { completeLevel, progress } = useProgress();
  const [hintedTileId, setHintedTileId] = useState<string | null>(null);

  const { levelId } = route.params;

  const handleWin = useCallback(
    async (moveCount: number) => {
      await completeLevel(levelId, moveCount);
      navigation.navigate("Victory", {
        levelId,
        moveCount,
      });
    },
    [levelId, completeLevel, navigation]
  );

  const {
    gameState,
    level,
    handleTilePress,
    handleUndo,
    handleRestart,
    handleHint,
    isAnimating,
    canUndo,
    isStuck,
    exitingTileId,
    lives,
    bumpingTileId,
    isGameOver,
  } = useGameState({
    levelId,
    onWin: handleWin,
    hapticEnabled: progress?.hapticEnabled ?? true,
  });

  const onHint = useCallback(async () => {
    const tileId = handleHint();
    if (tileId) {
      setHintedTileId(tileId);
      await recordHintUsed();
      setTimeout(() => setHintedTileId(null), 1500);
    }
  }, [handleHint]);

  useEffect(() => {
    if (level) {
      navigation.setOptions({
        headerTitle: "",
      });
    }
  }, [level, navigation]);

  if (!gameState || !level) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ThemedText>Loading level...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  const levelNumber = levelId.split("_")[1] || "1";

  return (
    <ThemedView style={styles.container}>
      <Pressable
        style={[styles.settingsButton, { top: insets.top + Spacing.md }]}
        onPress={() => navigation.navigate("Settings")}
      >
        <View style={[styles.settingsCircle, { backgroundColor: theme.primary }]}>
          <Feather name="settings" size={20} color="#FFFFFF" />
        </View>
      </Pressable>

      <View style={[styles.levelInfo, { top: insets.top + Spacing.md }]}>
        <ThemedText style={styles.levelLabel}>LEVEL {levelNumber}</ThemedText>
        <ThemedText style={styles.movesLabel}>Moves: {gameState.moveCount}</ThemedText>
      </View>

      <View style={[styles.livesContainer, { top: insets.top + Spacing.md }]}>
        <LivesDisplay lives={lives} />
      </View>

      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + 60,
          },
        ]}
      >
        {isStuck ? (
          <View style={styles.stuckBanner}>
            <ThemedText style={[styles.stuckText, { color: theme.error }]}>
              No moves available - try undoing!
            </ThemedText>
          </View>
        ) : null}
        <View style={styles.boardContainer}>
          <HexBoard
            gameState={gameState}
            onTilePress={handleTilePress}
            exitingTileId={exitingTileId}
            bumpingTileId={bumpingTileId}
            hintedTileId={hintedTileId}
          />
        </View>
      </View>

      {isGameOver ? <GameOverOverlay onRestart={handleRestart} /> : null}

      <LinearGradient
        colors={[theme.footerGradientStart, theme.footerGradientEnd]}
        style={[styles.footer, { paddingBottom: insets.bottom + Spacing.xl }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <GameHUD
          moveCount={gameState.moveCount}
          optimalMoves={level.shortestMoves}
          canUndo={canUndo}
          onUndo={handleUndo}
          onRestart={handleRestart}
          onHint={onHint}
          bottomInset={0}
        />
      </LinearGradient>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsButton: {
    position: "absolute",
    left: Spacing.lg,
    zIndex: 10,
  },
  settingsCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  levelInfo: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 5,
  },
  livesContainer: {
    position: "absolute",
    right: Spacing.lg,
    zIndex: 10,
  },
  levelLabel: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
    opacity: 0.7,
  },
  movesLabel: {
    fontSize: 18,
    fontWeight: "700",
  },
  stuckBanner: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  stuckText: {
    fontSize: 13,
    fontWeight: "700",
  },
  boardContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
});
