/** Web preview / end-to-end tests only: `?seed=N` in the address makes the shuffle and the opponents repeatable
 *  (sample data). Phones always use the secure source. */
import { Platform } from 'react-native';
import { RandomSource, seededSource } from '../engine/random';
import { secureSource } from '../services/random';

export function testSeed(): number | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get('seed');
  return v && /^\d+$/.test(v) ? Number(v) : null;
}

/** Shuffle source and a separate behaviour source for the opponents (seeded once from the secure source). */
export function makeSources(): { shuffle: RandomSource; ai: RandomSource } {
  const seed = testSeed();
  if (seed !== null) return { shuffle: seededSource(seed), ai: seededSource(seed * 7919 + 1) };
  const secure = secureSource();
  return { shuffle: secure, ai: seededSource(secure.int(0x7fffffff)) };
}
