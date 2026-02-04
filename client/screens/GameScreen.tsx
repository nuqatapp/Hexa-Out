import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { HexBoard } from "@/components/HexBoard";
import { GameHUD } from "@/components/GameHUD";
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
        headerTitle: level.name,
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

  return (
    <ThemedView style={styles.container}>
      <View
        style={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.lg,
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
            hintedTileId={hintedTileId}
          />
        </View>
      </View>
      <GameHUD
        moveCount={gameState.moveCount}
        optimalMoves={level.shortestMoves}
        canUndo={canUndo}
        onUndo={handleUndo}
        onRestart={handleRestart}
        onHint={onHint}
        bottomInset={insets.bottom}
      />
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
  stuckBanner: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  stuckText: {
    fontSize: 14,
    fontWeight: "500",
  },
  boardContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
