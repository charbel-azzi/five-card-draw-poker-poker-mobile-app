import { parseCards } from '../src/engine/cards';
import { GameState, newGame, startHand } from '../src/engine/game';
import { seededSource } from '../src/engine/random';

export const rng = (seed = 1) => seededSource(seed);

export function game(opponents = 3, balance = 1000, seed = 7): GameState {
  return startHand(newGame(opponents, balance, rng(seed)), rng(seed + 1));
}

/** Give seats fixed hands (for showdown tests). */
export function withHands(st: GameState, hands: string[]): GameState {
  return { ...st, seats: st.seats.map((s, i) => (hands[i] ? { ...s, cards: parseCards(hands[i]) } : s)) };
}
