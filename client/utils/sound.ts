import { createAudioPlayer } from 'expo-audio';

let tileMovePlayer: ReturnType<typeof createAudioPlayer> | null = null;
let soundReady = false;

export function loadSounds() {
  try {
    tileMovePlayer = createAudioPlayer(require('../../assets/sounds/tile-move.mp3'));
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
