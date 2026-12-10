/** Four short effects. Mixes with other audio, follows the silent switch, never changes the volume.
 *  play() does nothing when Sound is off; turning Sound off stops what is playing at once. */
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

export type SoundName = 'deal' | 'chip' | 'check' | 'win';
const SOURCES: Record<SoundName, number> = {
  deal: require('../../assets/sounds/deal.wav'),
  chip: require('../../assets/sounds/chip.wav'),
  check: require('../../assets/sounds/check.wav'),
  win: require('../../assets/sounds/win.wav'),
};

let enabled = true;
let ready = false;
const players: Partial<Record<SoundName, AudioPlayer>> = {};

async function init() {
  if (ready) return;
  ready = true;
  try {
    await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false });
  } catch {}
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (!on) stopAll();
}

export function stopAll() {
  for (const p of Object.values(players)) {
    try {
      p?.pause();
    } catch {}
  }
}

export function play(name: SoundName) {
  if (!enabled) return;
  init();
  try {
    let p = players[name];
    if (!p) p = players[name] = createAudioPlayer(SOURCES[name]);
    p.seekTo(0);
    p.play();
  } catch {
    // Sound is a nice-to-have: never break the game because of it.
  }
}
