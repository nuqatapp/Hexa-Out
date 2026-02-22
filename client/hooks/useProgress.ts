import { useState, useEffect, useCallback } from "react";
import { PlayerProgress } from "@/game/types";
import {
  loadProgress,
  saveProgress,
  completeLevel as completeLevelStorage,
  completeLevelWithReward as completeLevelWithRewardStorage,
  recordHintUsed as recordHintUsedStorage,
  updateSettings as updateSettingsStorage,
  resetProgress as resetProgressStorage,
  addCoins as addCoinsStorage,
} from "@/storage/progress";
import { allLevels } from "@/game/levels";

interface UseProgressReturn {
  progress: PlayerProgress | null;
  loading: boolean;
  completeLevel: (levelId: string, moveCount: number) => Promise<void>;
  completeLevelWithReward: (levelId: string, moveCount: number, coinReward: number) => Promise<void>;
  recordHintUsed: () => Promise<void>;
  updateSettings: (
    settings: Partial<Pick<PlayerProgress, "soundEnabled" | "hapticEnabled">>
  ) => Promise<void>;
  resetProgress: () => Promise<void>;
  isLevelUnlocked: (levelId: string) => boolean;
  isLevelCompleted: (levelId: string) => boolean;
  getStars: (levelId: string) => number;
  getCurrentLevelId: () => string;
  refresh: () => Promise<void>;
  addCoins: (amount: number) => Promise<void>;
}

export function useProgress(): UseProgressReturn {
  const [progress, setProgress] = useState<PlayerProgress | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const data = await loadProgress();
    setProgress(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const completeLevel = useCallback(
    async (levelId: string, moveCount: number) => {
      const updatedProgress = await completeLevelStorage(levelId, moveCount);
      setProgress(updatedProgress);
    },
    []
  );

  const completeLevelWithReward = useCallback(
    async (levelId: string, moveCount: number, coinReward: number) => {
      const updatedProgress = await completeLevelWithRewardStorage(levelId, moveCount, coinReward);
      setProgress(updatedProgress);
    },
    []
  );

  const recordHintUsed = useCallback(async () => {
    await recordHintUsedStorage();
    await refresh();
  }, [refresh]);

  const addCoins = useCallback(async (amount: number) => {
    const updatedProgress = await addCoinsStorage(amount);
    setProgress(updatedProgress);
  }, []);

  const updateSettings = useCallback(
    async (
      settings: Partial<Pick<PlayerProgress, "soundEnabled" | "hapticEnabled">>
    ) => {
      await updateSettingsStorage(settings);
      await refresh();
    },
    [refresh]
  );

  const resetProgressHandler = useCallback(async () => {
    await resetProgressStorage();
    await refresh();
  }, [refresh]);

  const isLevelUnlocked = useCallback(
    (levelId: string): boolean => {
      if (!progress) return false;
      const levelIndex = allLevels.findIndex((l) => l.id === levelId);
      if (levelIndex === -1) return false;
      
      if (levelIndex === 0) return true;
      
      // Unlock if previous level is completed
      const previousLevelId = allLevels[levelIndex - 1]?.id;
      if (previousLevelId && progress.completedLevelIds.includes(previousLevelId)) {
        return true;
      }
      
      // Find the highest completed level index to unlock everything up to it + 1
      let highestCompletedIndex = -1;
      for (const completedId of progress.completedLevelIds) {
        const idx = allLevels.findIndex((l) => l.id === completedId);
        if (idx > highestCompletedIndex) {
          highestCompletedIndex = idx;
        }
      }
      if (levelIndex <= highestCompletedIndex + 1) {
        return true;
      }
      
      // First 5 of each tier are always unlocked
      const tierStarts = [0, 10, 110, 210];
      for (const start of tierStarts) {
        if (levelIndex >= start && levelIndex < start + 5) {
          return true;
        }
      }
      
      return false;
    },
    [progress]
  );

  const isLevelCompleted = useCallback(
    (levelId: string): boolean => {
      if (!progress) return false;
      return progress.completedLevelIds.includes(levelId);
    },
    [progress]
  );

  const getStars = useCallback(
    (levelId: string): number => {
      if (!progress) return 0;
      const level = allLevels.find((l) => l.id === levelId);
      if (!level || !level.shortestMoves) return 0;

      const bestMoves = progress.bestMovesByLevel[levelId];
      if (!bestMoves) return 0;

      const optimal = level.shortestMoves;
      if (bestMoves <= optimal) return 3;
      if (bestMoves <= optimal + 2) return 2;
      return 1;
    },
    [progress]
  );

  const getCurrentLevelId = useCallback((): string => {
    if (!progress) return allLevels[0]?.id || "";
    const index = Math.min(progress.currentLevelIndex, allLevels.length - 1);
    return allLevels[index]?.id || allLevels[0]?.id || "";
  }, [progress]);

  return {
    progress,
    loading,
    completeLevel,
    completeLevelWithReward,
    recordHintUsed,
    updateSettings,
    resetProgress: resetProgressHandler,
    isLevelUnlocked,
    isLevelCompleted,
    getStars,
    getCurrentLevelId,
    refresh,
    addCoins,
  };
}
