import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

type Player = ReturnType<typeof createAudioPlayer>;

const TILE_POOL_SIZE = 4;
let tileMovePool: Player[] = [];
let tilePoolIndex = 0;
let winPlayer: Player | null = null;
let losePlayer: Player | null = null;
let gameStartPlayer: Player | null = null;
let soundsLoaded = false;

const tileMoveSrc = require('../../assets/sounds/tile-move.mp3');
const winSrc = require('../../assets/sounds/win.mp3');
const loseSrc = require('../../assets/sounds/lose.mp3');
const gameStartSrc = require('../../assets/sounds/game-start.mp3');

export async function loadSounds() {
  if (soundsLoaded) return;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
    });
    for (let i = 0; i < TILE_POOL_SIZE; i++) {
      tileMovePool.push(createAudioPlayer(tileMoveSrc));
    }
    winPlayer = createAudioPlayer(winSrc);
    losePlayer = createAudioPlayer(loseSrc);
    gameStartPlayer = createAudioPlayer(gameStartSrc);
    soundsLoaded = true;

    setTimeout(() => {
      try {
        for (const p of tileMovePool) {
          p.volume = 0;
          p.play();
        }
        if (winPlayer) { winPlayer.volume = 0; winPlayer.play(); }
        if (losePlayer) { losePlayer.volume = 0; losePlayer.play(); }
        if (gameStartPlayer) { gameStartPlayer.volume = 0; gameStartPlayer.play(); }
        setTimeout(() => {
          for (const p of tileMovePool) { p.volume = 1; }
          if (winPlayer) winPlayer.volume = 1;
          if (losePlayer) losePlayer.volume = 1;
          if (gameStartPlayer) gameStartPlayer.volume = 1;
        }, 300);
      } catch (_) {}
    }, 500);
  } catch (_) {}
}

export function playTileMoveSound() {
  if (!soundsLoaded || tileMovePool.length === 0) return;
  try {
    const player = tileMovePool[tilePoolIndex];
    tilePoolIndex = (tilePoolIndex + 1) % tileMovePool.length;
    player.seekTo(0);
    player.play();
  } catch (_) {}
}

export function playWinSound() {
  if (!soundsLoaded || !winPlayer) return;
  try {
    winPlayer.seekTo(0);
    winPlayer.play();
  } catch (_) {}
}

export function playLoseSound() {
  if (!soundsLoaded || !losePlayer) return;
  try {
    losePlayer.seekTo(0);
    losePlayer.play();
  } catch (_) {}
}

export function playGameStartSound() {
  if (!soundsLoaded || !gameStartPlayer) return;
  try {
    gameStartPlayer.seekTo(0);
    gameStartPlayer.play();
  } catch (_) {}
}
