import { getRandomValues } from 'expo-crypto';
import { fromWords, RandomSource } from '../engine/random';

/** Cryptographically secure source used for every real shuffle. */
export function secureSource(): RandomSource {
  const buf = new Uint32Array(64);
  let i = buf.length;
  return fromWords(() => {
    if (i >= buf.length) {
      getRandomValues(buf);
      i = 0;
    }
    return buf[i++];
  });
}
