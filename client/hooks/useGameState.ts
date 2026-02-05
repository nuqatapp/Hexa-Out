import { useState, useCallback, useEffect } from "react";
import { GameState, LevelData } from "@/game/types";
import {
  initializeLevel,
  applyMove,
  undoMove,
  getValidMoves,
  isStuck as checkIsStuck,
  getAlignedCount,
} from "@/game/rules";
import { getLevelById } from "@/game/levels";
import * as Haptics from "expo-haptics";

const START_LIVES = 3;
const MAX_LIVES = 5;
const ROTATE_DURATION = 200;
const CRACK_DURATION = 400;

interface UseGameStateOptions {
  levelId: string;
  onWin?: (moveCount: number) => void;
  hapticEnabled?: boolean;
}

type AnimMode = "none" | "rotate" | "crack";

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
  rotatingTileId: string | null;
  lives: number;
  animMode: AnimMode;
  crackingTileId: string | null;
  isGameOver: boolean;
  livesLostThisLevel: number;
  alignedCount: number;
  totalCount: number;
}

export function useGameState({
  levelId,
  onWin,
  hapticEnabled = true,
}: UseGameStateOptions): UseGameStateReturn {
  const [level, setLevel] = useState<LevelData | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [rotatingTileId, setRotatingTileId] = useState<string | null>(null);
  const [lives, setLives] = useState(START_LIVES);
  const [animMode, setAnimMode] = useState<AnimMode>("none");
  const [crackingTileId, setCrackingTileId] = useState<string | null>(null);
  const [isGameOver, setIsGameOver] = useState(false);
  const [livesLostThisLevel, setLivesLostThisLevel] = useState(0);

  useEffect(() => {
    const levelData = getLevelById(levelId);
    if (levelData) {
      setLevel(levelData);
      setGameState(initializeLevel(levelData));
      setRotatingTileId(null);
      setLives(START_LIVES);
      setAnimMode("none");
      setCrackingTileId(null);
      setIsGameOver(false);
      setLivesLostThisLevel(0);
    }
  }, [levelId]);

  const handleTilePress = useCallback(
    (tileId: string) => {
      if (!gameState || animMode !== "none" || isGameOver) return;

      const tile = gameState.tilesById.get(tileId);
      if (!tile || tile.isLocked) return;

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
        setAnimMode("rotate");
        setRotatingTileId(tileId);

        setTimeout(() => {
          const newState = applyMove(gameState, tileId);
          if (newState) {
            setGameState(newState);
            setRotatingTileId(null);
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
        }, ROTATE_DURATION);
      }
    },
    [gameState, animMode, isGameOver, hapticEnabled, onWin]
  );

  const handleUndo = useCallback(() => {
    if (!gameState || isAnimating) return;

    const prevState = undoMove(gameState);
    if (prevState) {
      setGameState(prevState);
    }
  }, [gameState, isAnimating]);

  const handleRestart = useCallback(() => {
    if (!level) return;

    setGameState(initializeLevel(level));
    setRotatingTileId(null);
    setLives(START_LIVES);
    setAnimMode("none");
    setCrackingTileId(null);
    setIsGameOver(false);
    setLivesLostThisLevel(0);
    setIsAnimating(false);
  }, [level]);

  const handleHint = useCallback((): string | null => {
    return null;
  }, []);

  const canUndo = gameState ? gameState.history.length > 0 : false;
  const isStuck = false;
  
  const { aligned: alignedCount, total: totalCount } = gameState 
    ? getAlignedCount(gameState) 
    : { aligned: 0, total: 0 };

  return {
    gameState,
    level,
    handleTilePress,
    handleUndo,
    handleRestart,
    handleHint,
    isAnimating,
    canUndo,
    isStuck,
    rotatingTileId,
    lives,
    animMode,
    crackingTileId,
    isGameOver,
    livesLostThisLevel,
    alignedCount,
    totalCount,
  };
}
