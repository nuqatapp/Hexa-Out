import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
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
import { getNextLevel } from "@/game/levels";
import { BoosterType, BoosterInventory } from "@/constants/shop";
import { HexaBannerAd } from "@/utils/ads";
import { playWinSound, playLoseSound } from "@/utils/sound";


// ─── TYPES ───────────────────────────────────────────────────────────────────

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteType = RouteProp<RootStackParamList, "Game">;

export default function GameScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteType>();
  const { completeLevelWithReward, progress, addCoins, refresh: refreshProgress } = useProgress();
  const { inventory, coins, buyBooster, useBooster, refresh: refreshInventory } = useInventory();
  const [hintedTileId, setHintedTileId] = useState<string | null>(null);
  const [showWinModal, setShowWinModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [pendingReward, setPendingReward] = useState(0);
  const [winMoveCount, setWinMoveCount] = useState(0);

  const { levelId } = route.params;

  // ─── WIN HANDLER ─────────────────────────────────────────────────────────
  // Calculates coin reward (base + no-life-lost bonus + par bonus),
  // persists the result, and shows the win modal.

  const handleWin = useCallback(
    async (moveCount: number, livesLost: number, optimalMoves: number) => {
      const base = 2;
      const noLifeLostBonus = livesLost === 0 ? 1 : 0;
      const parBonus = moveCount <= optimalMoves ? 1 : 0;
      const reward = base + noLifeLostBonus + parBonus;

      await completeLevelWithReward(levelId, moveCount, reward);

      setWinMoveCount(moveCount);
      setPendingReward(reward);
      setShowWinModal(true);
      if (progress?.soundEnabled !== false) {
        playWinSound();
      }
    },
    [levelId, completeLevelWithReward, progress?.soundEnabled]
  );

  // ─── GAME STATE HOOK ─────────────────────────────────────────────────────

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
    activeTimers,
    bumpingTileId,
    errorFlash,
    highlightedPortalIds,
    activeBooster,
    setActiveBooster,
    applyBoosterToTile,
    addLife,
  } = useGameState({
    levelId,
    onWin: (moveCount: number) => {
      const optimalMoves = level?.shortestMoves || moveCount;
      handleWin(moveCount, livesLostThisLevel, optimalMoves);
    },
    hapticEnabled: progress?.hapticEnabled ?? true,
    soundEnabled: progress?.soundEnabled ?? true,
  });

  // ─── SOUND EFFECTS ───────────────────────────────────────────────────────

  useEffect(() => {
    if (isGameOver && progress?.soundEnabled !== false) {
      playLoseSound();
    }
  }, [isGameOver, progress?.soundEnabled]);

  // ─── BOOSTER & TILE PRESS HANDLERS ───────────────────────────────────────

  const handleTilePressOrBooster = useCallback(async (tileId: string) => {
    if (activeBooster) {
      const success = applyBoosterToTile(tileId);
      if (success) {
        await useBooster(activeBooster);
        await refreshInventory();
      }
    } else {
      handleTilePress(tileId);
    }
  }, [activeBooster, applyBoosterToTile, handleTilePress, useBooster, refreshInventory]);

  const handleActivateBooster = useCallback(async (type: "drill" | "hammer" | "bomb") => {
    const count = inventory?.[type] ?? 0;
    if (count <= 0) return;
    if (activeBooster === type) {
      setActiveBooster(null);
      return;
    }
    setActiveBooster(type);
  }, [inventory, activeBooster, setActiveBooster]);

  const handleUseLifeBooster = useCallback(async () => {
    if ((inventory?.plus1 ?? 0) <= 0) return;
    const used = await useBooster("plus1");
    if (used) {
      addLife();
      await refreshInventory();
    }
  }, [inventory, useBooster, addLife, refreshInventory]);

  const onHint = useCallback(async () => {
    if ((inventory?.hint ?? 0) <= 0) return;
    const tileId = handleHint();
    if (tileId) {
      const used = await useBooster("hint");
      if (used) {
        setHintedTileId(tileId);
        await recordHintUsed();
        setTimeout(() => setHintedTileId(null), 1500);
      }
    }
  }, [handleHint, inventory, useBooster]);

  // ─── NAVIGATION & LEVEL TRANSITIONS ─────────────────────────────────────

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
        await refreshInventory();
      }
    },
    [buyBooster, refreshProgress, refreshInventory]
  );

  const handleOpenShop = useCallback(async () => {
    await refreshInventory();
    await refreshProgress();
    setShowShopModal(true);
  }, [refreshInventory, refreshProgress]);

  const handleCloseShop = useCallback(() => {
    setShowShopModal(false);
  }, []);

  // ─── HEADER TITLE ────────────────────────────────────────────────────────

  useEffect(() => {
    if (level) {
      navigation.setOptions({
        headerTitle: "",
      });
    }
  }, [level, navigation]);

  // ─── RENDER ──────────────────────────────────────────────────────────────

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
      
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 54) + Spacing.sm }]}>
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
            onTilePress={handleTilePressOrBooster}
            exitingTileId={exitingTileId}
            crackingTileId={crackingTileId}
            hintedTileId={hintedTileId}
            activeTimers={activeTimers}
            bumpingTileId={bumpingTileId}
            highlightedPortalIds={highlightedPortalIds}
            moveCount={gameState.moveCount}
          />
          {errorFlash ? (
            <View style={styles.errorFlashContainer}>
              <View style={styles.errorFlashBubble}>
                <ThemedText style={styles.errorFlashText}>{errorFlash}</ThemedText>
              </View>
            </View>
          ) : null}
        </View>
      </View>

      {isGameOver ? <GameOverOverlay onRestart={handleRestart} /> : null}

      <WinModal
        visible={showWinModal}
        rewardCoins={pendingReward}
        onNext={handleNextLevel}
        onAdReward={async (coins) => {
          await addCoins(coins);
          await refreshInventory();
        }}
      />

      <ShopModal
        visible={showShopModal}
        coins={coins}
        inventory={inventory}
        onBuy={handleBuyBooster}
        onClose={handleCloseShop}
      />

      <View style={styles.footer}>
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
          activeBooster={activeBooster}
          onActivateBooster={handleActivateBooster}
          onUseLife={handleUseLifeBooster}
        />
      </View>

      <View style={[styles.adBanner, { paddingBottom: insets.bottom }]}>
        <HexaBannerAd />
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
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  adBanner: {
    backgroundColor: "#1E293B",
    alignItems: "center",
    justifyContent: "center",
  },
  errorFlashContainer: {
    position: "absolute",
    bottom: 8,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 20,
  },
  errorFlashBubble: {
    backgroundColor: "rgba(244, 63, 94, 0.9)",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(251, 113, 133, 0.6)",
  },
  errorFlashText: {
    fontSize: 13,
    lineHeight: 20,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
