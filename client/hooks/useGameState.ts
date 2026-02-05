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

const START_LIVES = 3;
const MAX_LIVES = 5;
const BUMP_FORWARD_DURATION = 140;
const BUMP_BACK_DURATION = 180;
const CRACK_DURATION = 400;

interface UseGameStateOptions {
  levelId: string;
  onWin?: (moveCount: number) => void;
  hapticEnabled?: boolean;
}

type AnimMode = "none" | "exit" | "bump" | "crack";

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
  lives: number;
  animMode: AnimMode;
  bumpingTileId: string | null;
  crackingTileId: string | null;
  isGameOver: boolean;
  livesLostThisLevel: number;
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
  const [lives, setLives] = useState(START_LIVES);
  const [animMode, setAnimMode] = useState<AnimMode>("none");
  const [bumpingTileId, setBumpingTileId] = useState<string | null>(null);
  const [crackingTileId, setCrackingTileId] = useState<string | null>(null);
  const [isGameOver, setIsGameOver] = useState(false);
  const [livesLostThisLevel, setLivesLostThisLevel] = useState(0);

  useEffect(() => {
    const levelData = getLevelById(levelId);
    if (levelData) {
      setLevel(levelData);
      setGameState(initializeLevel(levelData));
      setExitingTileId(null);
      setLives(START_LIVES);
      setAnimMode("none");
      setBumpingTileId(null);
      setCrackingTileId(null);
      setIsGameOver(false);
      setLivesLostThisLevel(0);
    }
  }, [levelId]);

  const handleTilePress = useCallback(
    (tileId: string) => {
      if (!gameState || animMode !== "none" || isGameOver) return;

      const tile = gameState.tilesById.get(tileId);
      if (!tile || tile.removed || tile.isLocked) return;

      const result = canTileExit(tile, gameState.boardCells, gameState.occupancy);
      
      // For portal tiles, also check if all twins can exit
      let portalBlocked = false;
      if (result.success && tile.portalId) {
        for (const t of gameState.tiles) {
          if (t.portalId === tile.portalId && !t.removed && t.id !== tileId) {
            const twinResult = canTileExit(t, gameState.boardCells, gameState.occupancy);
            if (!twinResult.success) {
              portalBlocked = true;
              break;
            }
          }
        }
      }
      
      // If portal twin is blocked, treat as no-op (like locked tile) - no life loss
      if (portalBlocked) {
        return;
      }

      if (result.success) {
        if (hapticEnabled) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }

        if (tile.hits > 1) {
          setIsAnimating(true);
          setAnimMode("crack");
          setCrackingTileId(tileId);

          setTimeout(() => {
            const newState = applyMove(gameState, tileId);
            if (newState) {
              setGameState(newState);
            }
            setCrackingTileId(null);
            setAnimMode("none");
            setIsAnimating(false);
          }, CRACK_DURATION);
        } else {
          setIsAnimating(true);
          setAnimMode("exit");
          setExitingTileId(tileId);

          setTimeout(() => {
            const newState = applyMove(gameState, tileId);
            if (newState) {
              setGameState(newState);
              setExitingTileId(null);
              setAnimMode("none");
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
        }
      } else {
        if (hapticEnabled) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }

        const newLives = lives - 1;
        setLives(newLives);
        setLivesLostThisLevel((prev) => prev + 1);
        setAnimMode("bump");
        setBumpingTileId(tileId);
        setIsAnimating(true);

        setTimeout(() => {
          setBumpingTileId(null);
          setAnimMode("none");
          setIsAnimating(false);

          if (newLives <= 0) {
            setIsGameOver(true);
          }
        }, BUMP_FORWARD_DURATION + BUMP_BACK_DURATION);
      }
    },
    [gameState, animMode, isGameOver, hapticEnabled, onWin, lives]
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
    setLives(START_LIVES);
    setAnimMode("none");
    setBumpingTileId(null);
    setCrackingTileId(null);
    setIsGameOver(false);
    setLivesLostThisLevel(0);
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
      lives: START_LIVES,
      animMode: "none" as AnimMode,
      bumpingTileId: null,
      crackingTileId: null,
      isGameOver: false,
      livesLostThisLevel: 0,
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
    lives,
    animMode,
    bumpingTileId,
    crackingTileId,
    isGameOver,
    livesLostThisLevel,
  };
}
