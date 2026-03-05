import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

type Player = ReturnType<typeof createAudioPlayer>;

let tileMovePlayer: Player | null = null;
let winPlayer: Player | null = null;
let losePlayer: Player | null = null;
let soundsLoaded = false;

const tileMoveSrc = require('../../assets/sounds/tile-move.mp3');
const winSrc = require('../../assets/sounds/win.mp3');
const loseSrc = require('../../assets/sounds/lose.mp3');

export async function loadSounds() {
  if (soundsLoaded) return;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
    });
    tileMovePlayer = createAudioPlayer(tileMoveSrc);
    winPlayer = createAudioPlayer(winSrc);
    losePlayer = createAudioPlayer(loseSrc);
    soundsLoaded = true;
  } catch (_) {}
}

function playSound(player: Player | null) {
  if (!soundsLoaded || !player) return;
  try {
    player.seekTo(0);
    player.play();
  } catch (_) {}
}

export function playTileMoveSound() {
  playSound(tileMovePlayer);
}

export function playWinSound() {
  playSound(winPlayer);
}

export function playLoseSound() {
  playSound(losePlayer);
}
