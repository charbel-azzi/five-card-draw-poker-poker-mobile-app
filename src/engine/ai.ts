/** Computer opponents. They decide only from what their own seat may see (viewFor), never other players' cards or
 *  the deck, and only ever pick an action from legalActions. */
import { Card } from './cards';
import { Category, evaluate } from './evaluate';
import { Action, betSize, GameState, legalActions } from './game';
import { RandomSource } from './random';

export interface OpponentView {
  readonly cards: readonly Card[];
  readonly beforeDraw: boolean;
  readonly pot: number;
  readonly chips: number;
  readonly toCall: number;
  readonly betSize: number;
  readonly raises: number;
  readonly legal: readonly Action[];
  readonly others: readonly { chips: number; folded: boolean; allIn: boolean; drew: number | null; label: string | null }[];
}

export function viewFor(state: GameState, i: number): OpponentView {
  const s = state.seats[i];
  return Object.freeze({
    cards: Object.freeze(s.cards.map((c) => ({ ...c }))),
    beforeDraw: state.phase === 'bet1' || state.phase === 'draw',
    pot: state.pot,
    chips: s.chips,
    toCall: Math.max(0, state.fullBet - s.inRound),
    betSize: betSize(state),
    raises: state.raises,
    legal: Object.freeze(legalActions(state, i)),
    others: Object.freeze(
      state.seats.filter((_, j) => j !== i).map((o) => Object.freeze({ chips: o.chips, folded: o.folded, allIn: o.allIn, drew: o.drew, label: o.label })),
    ),
  });
}

export type Strength = 'strong' | 'medium' | 'weak';

function fourFlushOdd(cards: readonly Card[]): number {
  for (const suit of ['s', 'h', 'd', 'c']) {
    const idx = cards.map((c, i) => (c.suit === suit ? i : -1)).filter((i) => i >= 0);
    if (idx.length === 4) return [0, 1, 2, 3, 4].find((i) => !idx.includes(i))!;
  }
  return -1;
}

/** Index of the card to throw for an open-ended straight draw (4 in a row, not ending at the ace), or -1. */
function openEndedOdd(cards: readonly Card[]): number {
  for (let skip = 0; skip < 5; skip++) {
    const ranks = cards.filter((_, i) => i !== skip).map((c) => c.rank).sort((a, b) => a - b);
    const distinct = new Set(ranks).size === 4;
    if (distinct && ranks[3] - ranks[0] === 3 && ranks[3] < 14 && ranks[0] > 1) return skip;
  }
  return -1;
}

export function strengthOf(cards: readonly Card[], beforeDraw: boolean): Strength {
  const h = evaluate(cards as Card[]);
  if (h.category >= Category.TwoPair) return 'strong';
  if (h.category === Category.OnePair) return 'medium';
  if (beforeDraw && (fourFlushOdd(cards) >= 0 || openEndedOdd(cards) >= 0)) return 'medium';
  return 'weak';
}

function pick(legal: readonly Action[], ...types: Action['type'][]): Action | undefined {
  for (const t of types) {
    const a = legal.find((x) => x.type === t);
    if (a) return a;
  }
  return undefined;
}

export function decideAction(view: OpponentView, rng: RandomSource): Action {
  const { legal } = view;
  if (!legal.length) throw new Error('nothing to decide');
  const st = strengthOf(view.cards, view.beforeDraw);
  const r = rng.float();
  if (view.toCall === 0) {
    const pBet = st === 'strong' ? 0.75 : st === 'medium' ? 0.3 : 0.08; // small bluff with weak hands
    if (r < pBet) return pick(legal, 'bet', 'raise', 'allin', 'check')!;
    return pick(legal, 'check')!;
  }
  // Facing a bet. "call" falls back to all in when the seat cannot cover the call and stays in.
  if (st === 'strong') {
    if (r < 0.5) return pick(legal, 'raise', 'call', 'allin')!;
    return pick(legal, 'call', 'allin')!;
  }
  if (st === 'medium') {
    const pCall = view.raises >= 2 ? 0.5 : 0.75;
    if (r < 0.05) return pick(legal, 'raise', 'call', 'allin')!;
    if (r < pCall) return pick(legal, 'call', 'allin')!;
    return pick(legal, 'fold')!;
  }
  if (r < 0.04) return pick(legal, 'raise', 'call', 'allin')!; // occasional bluff
  if (r < 0.15) return pick(legal, 'call', 'allin')!;
  return pick(legal, 'fold')!;
}

/** Which cards to throw away (indices). */
export function decideDraw(cards: readonly Card[], rng: RandomSource): number[] {
  const h = evaluate(cards as Card[]);
  const kickers = h.scoring.map((s, i) => (s ? -1 : i)).filter((i) => i >= 0);
  if (h.category >= Category.Straight) return [];
  if (h.category >= Category.OnePair) return kickers; // two pair draws 1, trips 2, a pair 3 (quads stand pat above)
  const ff = fourFlushOdd(cards);
  if (ff >= 0 && rng.float() < 0.7) return [ff];
  const oe = openEndedOdd(cards);
  if (oe >= 0 && rng.float() < 0.6) return [oe];
  const order = cards.map((c, i) => ({ r: c.rank, i })).sort((a, b) => b.r - a.r);
  if (order[0].r === 14) return order.slice(1).map((x) => x.i); // keep the ace, draw 4
  return order.slice(2).map((x) => x.i); // keep the two highest, draw 3
}
