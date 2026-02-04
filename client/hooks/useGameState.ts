import { useState, useCallback, useEffect } from "react";
import { GameState, LevelData } from "@/game/types";
import {
  initializeLevel,
  applyMove,
  undoMove,
  getValidMoves,
  isStuck as checkIsStuck,
  canTileExit,
} from "@/game/rules";
import { getLevelById } from "@/game/levels";
import { getHint as getSolverHint } from "@/game/solver";
import * as Haptics from "expo-haptics";

interface UseGameStateOptions {
  levelId: string;
  onWin?: (moveCount: number) => void;
  hapticEnabled?: boolean;
}

interface UseGameStateReturn {
  gameState: GameState | null;
  level: LevelData | null;
  handleTilePress: (tileId: string) => void;
  handleUndo: () => void;
  handleRestart: () => void;
  handleHint: () => string | null;
  isAnimating: boolean;
  canUndo: boolean;
  isStuck: boolean;
  exitingTileId: string | null;
}

export function useGameState({
  levelId,
  onWin,
  hapticEnabled = true,
}: UseGameStateOptions): UseGameStateReturn {
  const [level, setLevel] = useState<LevelData | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [exitingTileId, setExitingTileId] = useState<string | null>(null);

  useEffect(() => {
    const levelData = getLevelById(levelId);
    if (levelData) {
      setLevel(levelData);
      setGameState(initializeLevel(levelData));
      setExitingTileId(null);
    }
  }, [levelId]);

  const handleTilePress = useCallback(
    (tileId: string) => {
      if (!gameState || isAnimating) return;

      const tile = gameState.tilesById.get(tileId);
      if (!tile || tile.removed) return;

      const result = canTileExit(tile, gameState.boardCells, gameState.occupancy);

      if (result.success) {
        if (hapticEnabled) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }

        setIsAnimating(true);
        setExitingTileId(tileId);

        setTimeout(() => {
          const newState = applyMove(gameState, tileId);
          if (newState) {
            setGameState(newState);
            setExitingTileId(null);
            setIsAnimating(false);

            if (newState.isWon) {
              if (hapticEnabled) {
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success
                );
              }
              onWin?.(newState.moveCount);
            }
          }
        }, 300);
      } else {
        if (hapticEnabled) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }
      }
    },
    [gameState, isAnimating, hapticEnabled, onWin]
  );

  const handleUndo = useCallback(() => {
    if (!gameState || isAnimating) return;

    const previousState = undoMove(gameState);
    if (previousState) {
      if (hapticEnabled) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      setGameState(previousState);
    }
  }, [gameState, isAnimating, hapticEnabled]);

  const handleRestart = useCallback(() => {
    if (!level) return;

    if (hapticEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setGameState(initializeLevel(level));
    setExitingTileId(null);
  }, [level, hapticEnabled]);

  const handleHint = useCallback((): string | null => {
    if (!gameState || !level) return null;

    const hintTileId = getSolverHint(gameState, level);
    if (hintTileId) {
      if (hapticEnabled) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      return hintTileId;
    }
    
    const validMoves = getValidMoves(gameState);
    if (validMoves.length > 0) {
      if (hapticEnabled) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      return validMoves[0];
    }
    return null;
  }, [gameState, level, hapticEnabled]);

  if (!gameState) {
    return {
      gameState: null,
      level: null,
      handleTilePress: () => {},
      handleUndo: () => {},
      handleRestart: () => {},
      handleHint: () => null,
      isAnimating: false,
      canUndo: false,
      isStuck: false,
      exitingTileId: null,
    };
  }

  return {
    gameState,
    level,
    handleTilePress,
    handleUndo,
    handleRestart,
    handleHint,
    isAnimating,
    canUndo: gameState.history.length > 0,
    isStuck: checkIsStuck(gameState),
    exitingTileId,
  };
}
