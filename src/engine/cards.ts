export type Suit = 's' | 'h' | 'd' | 'c';
/** 2..14, where 11 = J, 12 = Q, 13 = K, 14 = A. */
export type Rank = number;
export interface Card {
  rank: Rank;
  suit: Suit;
}

export const SUITS: Suit[] = ['s', 'h', 'd', 'c'];
export const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export const SUIT_SYMBOL: Record<Suit, string> = { s: '♠', h: '♥', d: '♦', c: '♣' };
export const SUIT_NAME: Record<Suit, string> = { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' };

export function rankLabel(r: Rank): string {
  return r === 14 ? 'A' : r === 13 ? 'K' : r === 12 ? 'Q' : r === 11 ? 'J' : String(r);
}

const RANK_WORD: Record<number, [string, string]> = {
  2: ['Two', 'Twos'], 3: ['Three', 'Threes'], 4: ['Four', 'Fours'], 5: ['Five', 'Fives'], 6: ['Six', 'Sixes'],
  7: ['Seven', 'Sevens'], 8: ['Eight', 'Eights'], 9: ['Nine', 'Nines'], 10: ['Ten', 'Tens'], 11: ['Jack', 'Jacks'],
  12: ['Queen', 'Queens'], 13: ['King', 'Kings'], 14: ['Ace', 'Aces'],
};
export function rankWord(r: Rank, plural = false): string {
  return RANK_WORD[r][plural ? 1 : 0];
}

export function isRed(c: Card): boolean {
  return c.suit === 'h' || c.suit === 'd';
}

export function cardLabel(c: Card): string {
  return rankLabel(c.rank) + SUIT_SYMBOL[c.suit];
}

/** Screen-reader name, e.g. "Queen of diamonds". */
export function cardName(c: Card): string {
  return `${rankWord(c.rank)} of ${SUIT_NAME[c.suit]}`;
}

export function sortHighToLow(cards: Card[]): Card[] {
  return cards.slice().sort((a, b) => b.rank - a.rank || SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit));
}

/** Parse "Qd" / "10h" / "As" (tests and samples). */
export function parseCard(s: string): Card {
  const suit = s.slice(-1) as Suit;
  const r = s.slice(0, -1).toUpperCase();
  const rank = r === 'A' ? 14 : r === 'K' ? 13 : r === 'Q' ? 12 : r === 'J' ? 11 : Number(r);
  if (!SUITS.includes(suit) || !(rank >= 2 && rank <= 14)) throw new Error('bad card ' + s);
  return { rank, suit };
}
export function parseCards(s: string): Card[] {
  return s.trim().split(/\s+/).map(parseCard);
}
