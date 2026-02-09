import AsyncStorage from "@react-native-async-storage/async-storage";
import { PlayerProgress } from "@/game/types";

const STORAGE_KEY = "hexa_out_progress";

const defaultProgress: PlayerProgress = {
  completedLevelIds: [],
  currentLevelIndex: 0,
  bestMovesByLevel: {},
  hintsUsed: 0,
  soundEnabled: true,
  hapticEnabled: true,
  coins: 25,
};

export async function loadProgress(): Promise<PlayerProgress> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (json) {
      const parsed = JSON.parse(json);
      return { ...defaultProgress, ...parsed };
    }
  } catch (error) {
    console.error("Failed to load progress:", error);
  }
  return { ...defaultProgress };
}

export async function saveProgress(progress: PlayerProgress): Promise<void> {
  try {
    const json = JSON.stringify(progress);
    await AsyncStorage.setItem(STORAGE_KEY, json);
  } catch (error) {
    console.error("Failed to save progress:", error);
  }
}

export async function completeLevelWithReward(
  levelId: string,
  moveCount: number,
  coinReward: number
): Promise<PlayerProgress> {
  const progress = await loadProgress();

  if (!progress.completedLevelIds.includes(levelId)) {
    progress.completedLevelIds.push(levelId);
  }

  const currentBest = progress.bestMovesByLevel[levelId];
  if (!currentBest || moveCount < currentBest) {
    progress.bestMovesByLevel[levelId] = moveCount;
  }

  progress.currentLevelIndex = progress.completedLevelIds.length;
  progress.coins += coinReward;

  await saveProgress(progress);
  return progress;
}

export async function completeLevel(
  levelId: string,
  moveCount: number
): Promise<PlayerProgress> {
  return completeLevelWithReward(levelId, moveCount, 0);
}

export async function addCoins(amount: number): Promise<PlayerProgress> {
  const progress = await loadProgress();
  progress.coins += amount;
  await saveProgress(progress);
  return progress;
}

export async function getCoins(): Promise<number> {
  const progress = await loadProgress();
  return progress.coins;
}

export async function recordHintUsed(): Promise<void> {
  const progress = await loadProgress();
  progress.hintsUsed++;
  await saveProgress(progress);
}

export async function updateSettings(
  settings: Partial<Pick<PlayerProgress, "soundEnabled" | "hapticEnabled">>
): Promise<void> {
  const progress = await loadProgress();
  Object.assign(progress, settings);
  await saveProgress(progress);
}

export async function resetProgress(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
