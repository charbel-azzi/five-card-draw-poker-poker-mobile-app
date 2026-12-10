import { describe, expect, it } from 'vitest';
import { newGame, playerNeedsRefill, refillPlayer, startHand } from '../src/engine/game';
import { rng } from './helpers';

describe('saved chips and free refill', () => {
  it('needs a refill below the 10-chip ante', () => {
    const g = newGame(2, 6, rng());
    expect(playerNeedsRefill(g)).toBe(true);
    expect(() => startHand(g, rng())).toThrow();
  });
  it('refill sets the balance to 1,000 (not +1,000)', () => {
    expect(refillPlayer(newGame(2, 6, rng())).seats[0].chips).toBe(1000);
  });
  it('no refill at 10 chips or more', () => {
    const g = newGame(2, 10, rng());
    expect(playerNeedsRefill(g)).toBe(false);
    expect(refillPlayer(g).seats[0].chips).toBe(10);
  });
});
