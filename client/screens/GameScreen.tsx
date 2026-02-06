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
import { TopHUD } from "@/components/TopHUD";
import { GameOverOverlay } from "@/components/GameOverOverlay";
import { WinModal } from "@/components/WinModal";
import { ShopModal } from "@/components/ShopModal";
import { StarfieldBackground } from "@/components/StarfieldBackground";
import { useGameState } from "@/hooks/useGameState";
import { useProgress } from "@/hooks/useProgress";
import { useInventory } from "@/hooks/useInventory";
import { Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { recordHintUsed } from "@/storage/progress";
import { getNextLevel, logLevelMetrics } from "@/game/levels";
import { BoosterType } from "@/constants/shop";

const DEV_MODE = __DEV__;

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteType = RouteProp<RootStackParamList, "Game">;

export default function GameScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteType>();
  const { completeLevel, progress, addCoins, refresh: refreshProgress } = useProgress();
  const { inventory, coins, buyBooster, refresh: refreshInventory } = useInventory();
  const [hintedTileId, setHintedTileId] = useState<string | null>(null);
  const [showWinModal, setShowWinModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [pendingReward, setPendingReward] = useState(0);
  const [winMoveCount, setWinMoveCount] = useState(0);

  const { levelId } = route.params;

  const handleWin = useCallback(
    async (moveCount: number, livesLost: number, optimalMoves: number) => {
      const base = 2;
      const noLifeLostBonus = livesLost === 0 ? 1 : 0;
      const parBonus = moveCount <= optimalMoves ? 1 : 0;
      const reward = base + noLifeLostBonus + parBonus;

      await completeLevel(levelId, moveCount);
      await addCoins(reward);

      setWinMoveCount(moveCount);
      setPendingReward(reward);
      setShowWinModal(true);
    },
    [levelId, completeLevel, addCoins]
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
    crackingTileId,
    isGameOver,
    livesLostThisLevel,
    remainingCount,
    totalCount,
  } = useGameState({
    levelId,
    onWin: (moveCount: number) => {
      const optimalMoves = level?.shortestMoves || moveCount;
      handleWin(moveCount, livesLostThisLevel, optimalMoves);
    },
    hapticEnabled: progress?.hapticEnabled ?? true,
  });

  useEffect(() => {
    if (DEV_MODE && levelId) {
      logLevelMetrics(levelId);
    }
  }, [levelId]);

  const onHint = useCallback(async () => {
    const tileId = handleHint();
    if (tileId) {
      setHintedTileId(tileId);
      await recordHintUsed();
      setTimeout(() => setHintedTileId(null), 1500);
    }
  }, [handleHint]);

  const handleNextLevel = useCallback(async () => {
    setShowWinModal(false);
    await refreshProgress();
    await refreshInventory();
    const nextLevel = getNextLevel(levelId);
    if (nextLevel) {
      navigation.replace("Game", { levelId: nextLevel.id });
    } else {
      navigation.navigate("LevelSelect");
    }
  }, [levelId, navigation, refreshProgress, refreshInventory]);

  const handleBuyBooster = useCallback(
    async (type: BoosterType) => {
      const success = await buyBooster(type);
      if (success) {
        await refreshProgress();
      }
    },
    [buyBooster, refreshProgress]
  );

  const handleOpenShop = useCallback(() => {
    setShowShopModal(true);
  }, []);

  const handleCloseShop = useCallback(() => {
    setShowShopModal(false);
  }, []);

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
      
      <View style={[styles.topBar, { paddingTop: insets.top + Spacing.sm }]}>
        <Pressable
          style={styles.backButton}
          onPress={() => navigation.navigate("LevelSelect")}
          testID="back-button"
        >
          <View style={styles.backCircle}>
            <Feather name="arrow-left" size={20} color="#FFFFFF" />
          </View>
        </Pressable>

        <View style={styles.levelInfo}>
          <ThemedText style={styles.levelLabel}>LEVEL {levelNumber}</ThemedText>
          <ThemedText style={styles.movesLabel}>Moves: {gameState.moveCount}</ThemedText>
        </View>

        <TopHUD lives={lives} coins={coins} />
      </View>

      <View style={styles.content}>
        {isStuck ? (
          <View style={styles.stuckBanner}>
            <ThemedText style={styles.stuckText}>
              No moves available - try undoing!
            </ThemedText>
          </View>
        ) : null}
        <View style={styles.boardContainer}>
          <View style={styles.progressInfo}>
            <ThemedText style={styles.progressText}>
              Remaining: {remainingCount}/{totalCount}
            </ThemedText>
          </View>
          <HexBoard
            gameState={gameState}
            onTilePress={handleTilePress}
            exitingTileId={exitingTileId}
            crackingTileId={crackingTileId}
            hintedTileId={hintedTileId}
          />
        </View>
      </View>

      {isGameOver ? <GameOverOverlay onRestart={handleRestart} /> : null}

      <WinModal
        visible={showWinModal}
        rewardCoins={pendingReward}
        onNext={handleNextLevel}
      />

      <ShopModal
        visible={showShopModal}
        coins={coins}
        inventory={inventory}
        onBuy={handleBuyBooster}
        onClose={handleCloseShop}
      />

      <LinearGradient
        colors={["rgba(8, 145, 178, 0.9)", "rgba(34, 211, 238, 0.9)"]}
        style={styles.footer}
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
          onShopOpen={handleOpenShop}
          bottomInset={0}
          inventory={inventory}
        />
      </LinearGradient>

      <View style={[styles.adBanner, { paddingBottom: insets.bottom }]}>
        <View style={styles.adPlaceholder}>
          <ThemedText style={styles.adText}>Ad Space</ThemedText>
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
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
  },
  backButton: {
    zIndex: 10,
  },
  backCircle: {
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
    alignItems: "center",
    flex: 1,
  },
  levelLabel: {
    fontSize: 13,
    lineHeight: 22,
    fontFamily: "Nunito_600SemiBold",
    fontWeight: "600",
    letterSpacing: 1,
    color: "rgba(255, 255, 255, 0.7)",
  },
  movesLabel: {
    fontSize: 18,
    lineHeight: 28,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#FFFFFF",
  },
  stuckBanner: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  stuckText: {
    fontSize: 13,
    lineHeight: 22,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#FB923C",
  },
  boardContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  progressInfo: {
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  progressText: {
    fontSize: 16,
    lineHeight: 26,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#22D3EE",
  },
  footer: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  adBanner: {
    backgroundColor: "#1E293B",
    alignItems: "center",
    justifyContent: "center",
  },
  adPlaceholder: {
    height: 50,
    width: "100%",
    backgroundColor: "rgba(30, 41, 59, 0.9)",
    alignItems: "center",
    justifyContent: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(34, 211, 238, 0.2)",
  },
  adText: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.3)",
    fontWeight: "500",
  },
});
