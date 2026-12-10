/** Source of uniform integers. The shuffle uses a cryptographically secure one; tests and the preview's sample
 *  data may use the seeded one. */
export interface RandomSource {
  /** Uniform integer in [0, n). */
  int(n: number): number;
  /** Uniform float in [0, 1). */
  float(): number;
}

/** Wraps a function returning uniform 32-bit words (e.g. crypto.getRandomValues). */
export function fromWords(word: () => number): RandomSource {
  return {
    int(n: number) {
      if (!Number.isInteger(n) || n <= 0) throw new Error('n must be a positive integer');
      const limit = Math.floor(0x100000000 / n) * n; // rejection sampling: no modulo bias
      let x = word();
      while (x >= limit) x = word();
      return x % n;
    },
    float() {
      return word() / 0x100000000;
    },
  };
}

/** Deterministic source (mulberry32). Never used for the real shuffle. */
export function seededSource(seed: number): RandomSource {
  let a = seed >>> 0;
  return fromWords(() => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  });
}
