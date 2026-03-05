import AsyncStorage from "@react-native-async-storage/async-storage";
import { PlayerProgress } from "@/game/types";

// ─── CONSTANTS & DEFAULTS ────────────────────────────────────────────────────

const STORAGE_KEY = "hexa_out_progress";

const defaultProgress: PlayerProgress = {
  completedLevelIds: [],
  currentLevelIndex: 0,
  bestMovesByLevel: {},
  hintsUsed: 0,
  soundEnabled: true,
  hapticEnabled: true,
  coins: 50,
};

// ─── VALIDATION ──────────────────────────────────────────────────────────────

function isValidProgress(data: unknown): data is Partial<PlayerProgress> {
  if (typeof data !== "object" || data === null) return false;
  const d = data as Record<string, unknown>;
  if ("completedLevelIds" in d && !Array.isArray(d.completedLevelIds)) return false;
  if ("currentLevelIndex" in d && typeof d.currentLevelIndex !== "number") return false;
  if ("bestMovesByLevel" in d && (typeof d.bestMovesByLevel !== "object" || d.bestMovesByLevel === null)) return false;
  if ("hintsUsed" in d && typeof d.hintsUsed !== "number") return false;
  if ("soundEnabled" in d && typeof d.soundEnabled !== "boolean") return false;
  if ("hapticEnabled" in d && typeof d.hapticEnabled !== "boolean") return false;
  if ("coins" in d && typeof d.coins !== "number") return false;
  return true;
}

// ─── LOAD / SAVE ─────────────────────────────────────────────────────────────

export async function loadProgress(): Promise<PlayerProgress> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (json) {
      const parsed = JSON.parse(json);
      if (!isValidProgress(parsed)) {
        return { ...defaultProgress };
      }
      return { ...defaultProgress, ...parsed };
    }
  } catch (_) {}
  return { ...defaultProgress };
}

export async function saveProgress(progress: PlayerProgress): Promise<void> {
  try {
    const json = JSON.stringify(progress);
    await AsyncStorage.setItem(STORAGE_KEY, json);
  } catch (_) {}
}

// ─── LEVEL COMPLETION ────────────────────────────────────────────────────────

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

// ─── COIN OPERATIONS ─────────────────────────────────────────────────────────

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

// ─── SETTINGS, HINTS & RESET ─────────────────────────────────────────────────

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
