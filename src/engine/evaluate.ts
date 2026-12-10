import { Card, rankWord } from './cards';

export enum Category {
  HighCard = 0,
  OnePair,
  TwoPair,
  ThreeOfAKind,
  Straight,
  Flush,
  FullHouse,
  FourOfAKind,
  StraightFlush,
  RoyalFlush,
}

/** The 10 hands, best first. Help reads this list, so Help and the showdown always agree. */
export const HAND_TYPES: { category: Category; name: string; description: string; example: string }[] = [
  { category: Category.RoyalFlush, name: 'Royal Flush', description: 'A, K, Q, J and 10, all of the same suit.', example: 'As Ks Qs Js 10s' },
  { category: Category.StraightFlush, name: 'Straight Flush', description: 'Five cards in a row, all of the same suit.', example: '9h 8h 7h 6h 5h' },
  { category: Category.FourOfAKind, name: 'Four of a Kind', description: 'Four cards of the same rank.', example: 'Qs Qh Qd Qc 7s' },
  { category: Category.FullHouse, name: 'Full House', description: 'Three of a kind plus a pair.', example: 'Ks Kh Kd 4c 4s' },
  { category: Category.Flush, name: 'Flush', description: 'Any five cards of the same suit.', example: 'Ad Jd 8d 6d 2d' },
  { category: Category.Straight, name: 'Straight', description: 'Five cards in a row, any suits. A-2-3-4-5 is the lowest.', example: '10c 9d 8h 7s 6c' },
  { category: Category.ThreeOfAKind, name: 'Three of a Kind', description: 'Three cards of the same rank.', example: '7s 7h 7d Kc 3s' },
  { category: Category.TwoPair, name: 'Two Pair', description: 'Two different pairs.', example: 'Js Jh 4d 4c As' },
  { category: Category.OnePair, name: 'One Pair', description: 'Two cards of the same rank.', example: '10s 10h Kd 8c 3s' },
  { category: Category.HighCard, name: 'High Card', description: 'None of the above: the highest card plays.', example: 'Ah Jc 8d 6s 3h' },
];

export interface HandValue {
  category: Category;
  /** Tie-break ranks, most important first (suits never break ties). */
  values: number[];
  /** Plain name, e.g. "Two Pair, Kings and Fives". */
  name: string;
  /** Short name, e.g. "Two Pair". */
  short: string;
  /** Per card (same order as the input): true when the card makes the hand, false for a kicker. */
  scoring: boolean[];
}

export function evaluate(cards: Card[]): HandValue {
  if (cards.length !== 5) throw new Error('a hand has 5 cards');
  const counts = new Map<number, number>();
  for (const c of cards) counts.set(c.rank, (counts.get(c.rank) || 0) + 1);
  // groups sorted by count desc, then rank desc
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const flush = cards.every((c) => c.suit === cards[0].suit);
  const distinct = [...counts.keys()].sort((a, b) => b - a);
  let straightHigh = 0;
  if (distinct.length === 5) {
    if (distinct[0] - distinct[4] === 4) straightHigh = distinct[0];
    else if (distinct.join() === '14,5,4,3,2') straightHigh = 5; // the wheel: A-2-3-4-5
  }
  const all = cards.map(() => true);
  const ofRanks = (ranks: number[]) => cards.map((c) => ranks.includes(c.rank));
  const high = (r: number) => rankWord(r);
  const pl = (r: number) => rankWord(r, true);

  if (straightHigh && flush) {
    if (straightHigh === 14) return { category: Category.RoyalFlush, values: [14], name: 'Royal Flush', short: 'Royal Flush', scoring: all };
    return { category: Category.StraightFlush, values: [straightHigh], name: `Straight Flush, ${high(straightHigh)} high`, short: 'Straight Flush', scoring: all };
  }
  if (groups[0][1] === 4) {
    return { category: Category.FourOfAKind, values: [groups[0][0], groups[1][0]], name: `Four of a Kind, ${pl(groups[0][0])}`, short: 'Four of a Kind', scoring: ofRanks([groups[0][0]]) };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return { category: Category.FullHouse, values: [groups[0][0], groups[1][0]], name: `Full House, ${pl(groups[0][0])} over ${pl(groups[1][0])}`, short: 'Full House', scoring: all };
  }
  if (flush) {
    return { category: Category.Flush, values: distinct, name: `Flush, ${high(distinct[0])} high`, short: 'Flush', scoring: all };
  }
  if (straightHigh) {
    return { category: Category.Straight, values: [straightHigh], name: `Straight, ${high(straightHigh)} high`, short: 'Straight', scoring: all };
  }
  if (groups[0][1] === 3) {
    return { category: Category.ThreeOfAKind, values: groups.map((g) => g[0]), name: `Three of a Kind, ${pl(groups[0][0])}`, short: 'Three of a Kind', scoring: ofRanks([groups[0][0]]) };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return { category: Category.TwoPair, values: groups.map((g) => g[0]), name: `Two Pair, ${pl(groups[0][0])} and ${pl(groups[1][0])}`, short: 'Two Pair', scoring: ofRanks([groups[0][0], groups[1][0]]) };
  }
  if (groups[0][1] === 2) {
    return { category: Category.OnePair, values: groups.map((g) => g[0]), name: `Pair of ${pl(groups[0][0])}`, short: 'One Pair', scoring: ofRanks([groups[0][0]]) };
  }
  return { category: Category.HighCard, values: distinct, name: `High Card, ${high(distinct[0])}`, short: 'High Card', scoring: ofRanks([distinct[0]]) };
}

/** > 0 when a beats b, 0 for a tie. */
export function compareHands(a: HandValue, b: HandValue): number {
  if (a.category !== b.category) return a.category - b.category;
  for (let i = 0; i < Math.max(a.values.length, b.values.length); i++) {
    const d = (a.values[i] || 0) - (b.values[i] || 0);
    if (d) return d;
  }
  return 0;
}
