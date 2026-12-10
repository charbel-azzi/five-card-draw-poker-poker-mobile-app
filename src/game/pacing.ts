import { RandomSource } from '../engine/random';

/** Pause before a computer opponent acts: 0.6–1.2 s, or 0.3 s with animations off. */
export function thinkingPause(animations: boolean, rng: RandomSource): number {
  return animations ? 600 + Math.floor(rng.float() * 600) : 300;
}
