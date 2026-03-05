// ─── IMPORTS ─────────────────────────────────────────────────────────────────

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
  getMoveFailReason,
  forceRemoveTiles,
  getNeighborTileIds,
  getHalfTilesBFS,
} from "@/game/rules";
import { getLevelById } from "@/game/levels";
import * as Haptics from "expo-haptics";
import { playTileMoveSound } from "@/utils/sound";

// ─── CONSTANTS ───────────────────────────────────────────────────────────────

const START_LIVES = 3;
const MAX_LIVES = 5;
const EXIT_DURATION = 300;
const CRACK_DURATION = 400;
const TIMER_INTERVAL = 1000;
const BUMP_DURATION = 320;
const ERROR_FLASH_DURATION = 1200;

// ─── TYPES ───────────────────────────────────────────────────────────────────

interface UseGameStateOptions {
  levelId: string;
  onWin?: (moveCount: number) => void;
  hapticEnabled?: boolean;
  soundEnabled?: boolean;
}

import { BoosterType } from "@/constants/shop";

type AnimMode = "none" | "exit" | "crack";

type ActiveBooster = "drill" | "hammer" | "bomb" | null;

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
  bumpingTileId: string | null;
  errorFlash: string | null;
  highlightedPortalIds: Set<string>;
  activeBooster: ActiveBooster;
  setActiveBooster: (b: ActiveBooster) => void;
  applyBoosterToTile: (tileId: string) => boolean;
  addLife: () => void;
}

// ─── HOOK STATE ──────────────────────────────────────────────────────────────

export function useGameState({
  levelId,
  onWin,
  hapticEnabled = true,
  soundEnabled = true,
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
  const [bumpingTileId, setBumpingTileId] = useState<string | null>(null);
  const [errorFlash, setErrorFlash] = useState<string | null>(null);
  const [highlightedPortalIds, setHighlightedPortalIds] = useState<Set<string>>(new Set());
  const [activeBooster, setActiveBooster] = useState<ActiveBooster>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const bumpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const portalHighlightRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── LEVEL LOADING EFFECT ────────────────────────────────────────────────
  // Runs whenever levelId changes: generates the level, resets all state.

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
      setBumpingTileId(null);
      setErrorFlash(null);
      setHighlightedPortalIds(new Set());
      setActiveBooster(null);
    }
  }, [levelId]);

  // ─── COUNTDOWN TIMER EFFECT ──────────────────────────────────────────────
  // Decrements active tile timers every second; locks tiles on expiry.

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

  // ─── FEEDBACK HELPERS ────────────────────────────────────────────────────
  // Short-lived UI states: bump nudge, error flash, portal group highlight.

  const showBump = useCallback((tileId: string) => {
    if (bumpTimerRef.current) clearTimeout(bumpTimerRef.current);
    setBumpingTileId(tileId);
    bumpTimerRef.current = setTimeout(() => {
      setBumpingTileId(null);
      bumpTimerRef.current = null;
    }, BUMP_DURATION);
  }, []);

  const showError = useCallback((message: string) => {
    if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    setErrorFlash(message);
    errorTimerRef.current = setTimeout(() => {
      setErrorFlash(null);
      errorTimerRef.current = null;
    }, ERROR_FLASH_DURATION);
  }, []);

  const highlightPortalGroup = useCallback((portalId: string, tiles: readonly { id: string; portalId?: string }[]) => {
    if (portalHighlightRef.current) clearTimeout(portalHighlightRef.current);
    const ids = new Set(tiles.filter(t => t.portalId === portalId).map(t => t.id));
    setHighlightedPortalIds(ids);
    portalHighlightRef.current = setTimeout(() => {
      setHighlightedPortalIds(new Set());
      portalHighlightRef.current = null;
    }, 1500);
  }, []);

  // ─── TILE PRESS HANDLER ───────────────────────────────────────────────────
  // Validates the move, applies feedback animations, deducts a life on a
  // blocked tap, and sequences the exit/crack animation before updating state.

  const handleTilePress = useCallback(
    (tileId: string) => {
      if (!gameState || animMode !== "none" || isGameOver) return;
      if (bumpingTileId) return;

      const tile = gameState.tilesById.get(tileId);
      if (!tile || tile.isLocked) return;

      if (tile.portalId) {
        highlightPortalGroup(tile.portalId, gameState.tiles);
      }

      const validMoves = getValidMoves(gameState);
      if (!validMoves.includes(tileId)) {
        const reason = getMoveFailReason(gameState, tileId);

        showBump(tileId);

        if (reason === "portal_partner_blocked") {
          if (hapticEnabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          }
          showError("Portal partner blocked!");
        } else {
          if (hapticEnabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          }
          showError("Path blocked!");
          const newLives = lives - 1;
          setLives(newLives);
          setLivesLostThisLevel(livesLostThisLevel + 1);
          if (newLives <= 0) {
            setIsGameOver(true);
          }
        }
        return;
      }

      if (hapticEnabled) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      if (soundEnabled) {
        playTileMoveSound();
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

            if (newState.isWon) {
              if (hapticEnabled) {
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success
                );
              }
              onWin?.(newState.moveCount);
            }
          }
          setExitingTileId(null);
          setAnimMode("none");
          setIsAnimating(false);
        }, EXIT_DURATION);
      }
    },
    [gameState, animMode, isGameOver, hapticEnabled, soundEnabled, onWin, lives, livesLostThisLevel, bumpingTileId, showBump, showError, highlightPortalGroup]
  );

  // ─── UNDO / RESTART / HINT ────────────────────────────────────────────────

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
    setBumpingTileId(null);
    setErrorFlash(null);
    setHighlightedPortalIds(new Set());
    setActiveBooster(null);
  }, [level]);

  const handleHint = useCallback((): string | null => {
    if (!gameState) return null;
    const validMoves = getValidMoves(gameState);
    return validMoves.length > 0 ? validMoves[0] : null;
  }, [gameState]);

  // ─── BOOSTER APPLICATION ──────────────────────────────────────────────────
  // Applies drill (remove locked tile), hammer (tile + 2 neighbours),
  // or bomb (BFS half of all tiles) when a booster is active.

  const applyBoosterToTile = useCallback((tileId: string): boolean => {
    if (!gameState || !activeBooster || isAnimating || isGameOver) return false;
    const tile = gameState.tilesById.get(tileId);
    if (!tile) return false;

    if (activeBooster === "drill" && !tile.isLocked) return false;

    if (hapticEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    if (soundEnabled) {
      playTileMoveSound();
    }

    let tilesToRemove: string[] = [];

    if (activeBooster === "hammer") {
      const neighborIds = getNeighborTileIds(gameState, tileId);
      const removable = neighborIds.filter(id => {
        const t = gameState.tilesById.get(id);
        return t && !t.isLocked;
      });
      tilesToRemove = [tileId, ...removable.slice(0, 2)];
    } else if (activeBooster === "drill") {
      tilesToRemove = [tileId];
      const neighborIds = getNeighborTileIds(gameState, tileId);
      const lockedNeighbors = neighborIds.filter(id => {
        const t = gameState.tilesById.get(id);
        return t && t.isLocked && id !== tileId;
      });
      tilesToRemove.push(...lockedNeighbors.slice(0, 1));
    } else if (activeBooster === "bomb") {
      tilesToRemove = getHalfTilesBFS(gameState, tileId);
    }

    if (tilesToRemove.length === 0) return false;

    const newState = forceRemoveTiles(gameState, tilesToRemove);
    setGameState(newState);
    setActiveBooster(null);

    if (newState.isWon) {
      if (hapticEnabled) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onWin?.(newState.moveCount);
    }

    return true;
  }, [gameState, activeBooster, isAnimating, isGameOver, hapticEnabled, soundEnabled, onWin]);

  // ─── LIFE MANAGEMENT ─────────────────────────────────────────────────────

  const addLife = useCallback(() => {
    setLives(prev => Math.min(prev + 1, MAX_LIVES));
  }, []);

  // ─── DERIVED STATE & RETURN ───────────────────────────────────────────────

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
    bumpingTileId,
    errorFlash,
    highlightedPortalIds,
    activeBooster,
    setActiveBooster,
    applyBoosterToTile,
    addLife,
  };
}
