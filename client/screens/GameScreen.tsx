import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { HexBoard } from "@/components/HexBoard";
import { GameHUD } from "@/components/GameHUD";
import { LivesDisplay } from "@/components/LivesDisplay";
import { GameOverOverlay } from "@/components/GameOverOverlay";
import { StarfieldBackground } from "@/components/StarfieldBackground";
import { useGameState } from "@/hooks/useGameState";
import { useProgress } from "@/hooks/useProgress";
import { Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { recordHintUsed } from "@/storage/progress";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteType = RouteProp<RootStackParamList, "Game">;

export default function GameScreen() {
  const insets = useSafeAreaInsets();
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
      <View style={styles.container}>
        <StarfieldBackground />
        <View style={styles.loadingContainer}>
          <ThemedText>Loading level...</ThemedText>
        </View>
      </View>
    );
  }

  const levelNumber = levelId.split("_")[1] || "1";

  return (
    <View style={styles.container}>
      <StarfieldBackground />
      
      <Pressable
        style={[styles.settingsButton, { top: insets.top + Spacing.md }]}
        onPress={() => navigation.navigate("Settings")}
      >
        <View style={styles.settingsCircle}>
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
            <ThemedText style={styles.stuckText}>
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
        colors={["rgba(8, 145, 178, 0.9)", "rgba(34, 211, 238, 0.9)"]}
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
    backgroundColor: "rgba(34, 211, 238, 0.3)",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.5)",
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      web: {
        boxShadow: "0 0 15px 3px rgba(34, 211, 238, 0.3)",
      },
      default: {
        shadowColor: "#22D3EE",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
      },
    }),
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
    color: "rgba(255, 255, 255, 0.6)",
  },
  movesLabel: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  stuckBanner: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  stuckText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FB923C",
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
