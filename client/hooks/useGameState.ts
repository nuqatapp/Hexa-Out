import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { GameState, LevelData } from "@/game/types";
import {
  initializeLevel,
  applyMove,
  undoMove,
  getValidMoves,
  isStuck as checkIsStuck,
  getRemainingCount,
  expireTimedTile,
} from "@/game/rules";
import { getLevelById } from "@/game/levels";
import * as Haptics from "expo-haptics";

const START_LIVES = 3;
const MAX_LIVES = 5;
const EXIT_DURATION = 300;
const CRACK_DURATION = 400;
const TIMER_INTERVAL = 1000;

interface UseGameStateOptions {
  levelId: string;
  onWin?: (moveCount: number) => void;
  hapticEnabled?: boolean;
}

type AnimMode = "none" | "exit" | "crack";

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
  crackingTileId: string | null;
  isGameOver: boolean;
  livesLostThisLevel: number;
  remainingCount: number;
  totalCount: number;
  activeTimers: Map<string, number>;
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
  const [crackingTileId, setCrackingTileId] = useState<string | null>(null);
  const [isGameOver, setIsGameOver] = useState(false);
  const [livesLostThisLevel, setLivesLostThisLevel] = useState(0);
  const [initialTotal, setInitialTotal] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const levelData = getLevelById(levelId);
    if (levelData) {
      setLevel(levelData);
      const initialState = initializeLevel(levelData);
      setGameState(initialState);
      setExitingTileId(null);
      setLives(START_LIVES);
      setAnimMode("none");
      setCrackingTileId(null);
      setIsGameOver(false);
      setLivesLostThisLevel(0);
      setInitialTotal(initialState.tiles.filter(t => !t.isLocked).length);
    }
  }, [levelId]);

  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (!gameState || gameState.isWon || isGameOver) return;
    if (gameState.activeTimers.size === 0) return;

    timerRef.current = setInterval(() => {
      setGameState(prev => {
        if (!prev || prev.isWon) return prev;
        
        const newTimers = new Map(prev.activeTimers);
        const expiredTileIds: string[] = [];

        for (const [tileId, remaining] of newTimers) {
          const newRemaining = remaining - 1;
          if (newRemaining <= 0) {
            expiredTileIds.push(tileId);
            newTimers.delete(tileId);
          } else {
            newTimers.set(tileId, newRemaining);
          }
        }

        let newState = { ...prev, activeTimers: newTimers };

        for (const tileId of expiredTileIds) {
          newState = expireTimedTile(newState, tileId);
        }

        if (expiredTileIds.length > 0 && hapticEnabled) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }

        return newState;
      });
    }, TIMER_INTERVAL);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [gameState?.activeTimers.size, gameState?.isWon, isGameOver, hapticEnabled]);

  const handleTilePress = useCallback(
    (tileId: string) => {
      if (!gameState || animMode !== "none" || isGameOver) return;

      const tile = gameState.tilesById.get(tileId);
      if (!tile || tile.isLocked) return;

      const validMoves = getValidMoves(gameState);
      if (!validMoves.includes(tileId)) {
        if (hapticEnabled) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }
        const newLives = lives - 1;
        setLives(newLives);
        setLivesLostThisLevel(livesLostThisLevel + 1);
        if (newLives <= 0) {
          setIsGameOver(true);
        }
        return;
      }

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
        }, EXIT_DURATION);
      }
    },
    [gameState, animMode, isGameOver, hapticEnabled, onWin, lives, livesLostThisLevel]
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

    const initialState = initializeLevel(level);
    setGameState(initialState);
    setExitingTileId(null);
    setLives(START_LIVES);
    setAnimMode("none");
    setCrackingTileId(null);
    setIsGameOver(false);
    setLivesLostThisLevel(0);
    setIsAnimating(false);
    setInitialTotal(initialState.tiles.filter(t => !t.isLocked).length);
  }, [level]);

  const handleHint = useCallback((): string | null => {
    if (!gameState) return null;
    const validMoves = getValidMoves(gameState);
    return validMoves.length > 0 ? validMoves[0] : null;
  }, [gameState]);

  const canUndo = gameState ? gameState.history.length > 0 : false;
  
  const isStuck = useMemo(() => {
    if (!gameState) return false;
    return checkIsStuck(gameState);
  }, [gameState]);
  
  const remainingCount = useMemo(() => {
    if (!gameState) return 0;
    return getRemainingCount(gameState).remaining;
  }, [gameState]);

  const activeTimers = gameState?.activeTimers ?? new Map<string, number>();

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
    exitingTileId,
    lives,
    animMode,
    crackingTileId,
    isGameOver,
    livesLostThisLevel,
    remainingCount,
    totalCount: initialTotal,
    activeTimers,
  };
}
