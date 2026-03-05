import { createAudioPlayer } from 'expo-audio';

let tileMovePlayer: ReturnType<typeof createAudioPlayer> | null = null;
let winPlayer: ReturnType<typeof createAudioPlayer> | null = null;
let losePlayer: ReturnType<typeof createAudioPlayer> | null = null;
let soundReady = false;

export function loadSounds() {
  try {
    tileMovePlayer = createAudioPlayer(require('../../assets/sounds/tile-move.mp3'));
    winPlayer = createAudioPlayer(require('../../assets/sounds/win.mp3'));
    losePlayer = createAudioPlayer(require('../../assets/sounds/lose.mp3'));
    soundReady = true;
  } catch (_) {
    soundReady = false;
  }
}

export async function playTileMoveSound() {
  if (!soundReady || !tileMovePlayer) return;
  try {
    await tileMovePlayer.seekTo(0);
    tileMovePlayer.play();
  } catch (_) {}
}

export async function playWinSound() {
  if (!soundReady || !winPlayer) return;
  try {
    await winPlayer.seekTo(0);
    winPlayer.play();
  } catch (_) {}
}

export async function playLoseSound() {
  if (!soundReady || !losePlayer) return;
  try {
    await losePlayer.seekTo(0);
    losePlayer.play();
  } catch (_) {}
}
