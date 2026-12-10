/** Pure game engine for one table of Five-Card Draw. Every function returns a new state; nothing here touches the
 *  screen, storage or the network. Seat 0 is the player; seats go clockwise. */
import { Card, sortHighToLow } from './cards';
import { newDeck, shuffle } from './deck';
import { compareHands, evaluate, HandValue } from './evaluate';
import { colorFor, nextName } from './opponents';
import { buildPots, splitPot } from './pots';
import { RandomSource } from './random';
import { betSizeFor, RULES } from './rules';

export type Phase = 'bet1' | 'draw' | 'bet2' | 'over';
export type LabelKind = 'neutral' | 'raise' | 'fold' | 'win' | 'allin';

export interface Seat {
  name: string;
  isPlayer: boolean;
  color: string;
  chips: number;
  cards: Card[];
  folded: boolean;
  allIn: boolean;
  /** Chips put in during the current betting round. */
  inRound: number;
  /** Chips put in during the whole hand (ante included), for side pots. */
  total: number;
  /** Acted since the last full bet or raise (a short all-in does not reopen betting). */
  acted: boolean;
  label: string | null;
  labelKind: LabelKind | null;
  /** Cards drawn this hand (null before the draw). */
  drew: number | null;
  /** Took the seat this hand after the previous opponent ran out of chips. */
  isNew: boolean;
  /** Cards shown at the showdown. */
  revealed: boolean;
  hand?: HandValue;
}

export type ActionType = 'check' | 'bet' | 'call' | 'raise' | 'fold' | 'allin';
export interface Action {
  type: ActionType;
  /** Chips this action moves from the seat to the pot. */
  amount: number;
  /** The seat's total in this round after the action. */
  to: number;
}

export interface ResultPot {
  label: string;
  amount: number;
  winners: number[];
  shares: number[];
  handName?: string;
  /** An uncontested side pot given back to the only player in it. */
  returned?: boolean;
}

export interface HandResult {
  kind: 'fold' | 'showdown';
  winners: number[];
  headline: string;
  detail: string;
  pots: ResultPot[];
  oddChipNote?: string;
  /** Chips the player received. */
  playerWon: number;
}

export interface GameState {
  seats: Seat[];
  dealer: number;
  phase: Phase;
  round: 1 | 2;
  deck: Card[];
  /** Amount to match in the current betting round. */
  fullBet: number;
  /** Raises this round (the opening bet is not a raise). */
  raises: number;
  /** Whose turn it is (betting or drawing), null when nobody acts. */
  toAct: number | null;
  pot: number;
  handNo: number;
  result: HandResult | null;
  /** One-line notice for the toast at the start of a hand. */
  notice: string | null;
  /** Last round's labels are cleared at the first action of the new round. */
  staleLabels: boolean;
}

const clone = (s: GameState): GameState => ({ ...s, seats: s.seats.map((x) => ({ ...x, cards: x.cards.slice() })) });

function emptySeat(name: string, isPlayer: boolean, chips: number): Seat {
  return {
    name, isPlayer, color: isPlayer ? '#f7f1e1' : colorFor(name), chips, cards: [], folded: false, allIn: false,
    inRound: 0, total: 0, acted: false, label: null, labelKind: null, drew: null, isNew: false, revealed: false,
  };
}

export function newGame(opponents: number, balance: number, rng: RandomSource): GameState {
  const n = Math.min(RULES.maxOpponents, Math.max(RULES.minOpponents, Math.round(opponents)));
  const seats: Seat[] = [emptySeat('You', true, balance)];
  for (let i = 0; i < n; i++) {
    seats.push(emptySeat(nextName(seats.map((s) => s.name), (k) => rng.int(k)), false, RULES.startingChips));
  }
  // The first startHand moves the button to seat 0: the player deals first.
  return {
    seats, dealer: seats.length - 1, phase: 'over', round: 1, deck: [], fullBet: 0, raises: 0, toAct: null, pot: 0,
    handNo: 0, result: null, notice: null, staleLabels: false,
  };
}

export const live = (st: GameState) => st.seats.map((s, i) => (s.folded ? -1 : i)).filter((i) => i >= 0);
const canAct = (s: Seat) => !s.folded && !s.allIn;
export const betSize = (st: GameState) => betSizeFor(st.round);

export function playerNeedsRefill(st: GameState): boolean {
  return st.seats[0].chips < RULES.ante;
}

/** Refill: sets the balance to the starting amount (not + it), only when below the ante. */
export function refillPlayer(state: GameState): GameState {
  if (state.seats[0].chips >= RULES.ante) return state;
  const seats = state.seats.slice();
  seats[0] = { ...seats[0], chips: RULES.startingChips };
  return { ...state, seats };
}

/** Ante from everyone, replace broke opponents, move the button, shuffle and deal five cards each. */
export function startHand(prev: GameState, rng: RandomSource): GameState {
  if (playerNeedsRefill(prev)) throw new Error('the player needs a refill before the next hand');
  const st = clone(prev);
  const n = st.seats.length;
  const notices: string[] = [];
  st.seats.forEach((s, i) => {
    if (i > 0 && s.chips < RULES.ante) {
      const taken = st.seats.map((x) => x.name);
      const name = nextName(taken, (k) => rng.int(k));
      notices.push(`${s.name} ran out of chips and left · ${name} takes the seat with ${RULES.startingChips.toLocaleString('en-US')} chips.`);
      st.seats[i] = { ...emptySeat(name, false, RULES.startingChips), isNew: true };
    } else {
      st.seats[i] = { ...emptySeat(s.name, s.isPlayer, s.chips), color: s.color };
    }
  });
  st.dealer = (st.dealer + 1) % n;
  st.handNo += 1;
  st.result = null;
  st.pot = 0;
  for (const s of st.seats) {
    const ante = Math.min(RULES.ante, s.chips);
    s.chips -= ante;
    s.total = ante;
    st.pot += ante;
    if (s.chips === 0) {
      s.allIn = true;
      s.label = 'All in';
      s.labelKind = 'allin';
    }
  }
  st.deck = shuffle(newDeck(), rng);
  for (let round = 0; round < 5; round++) {
    for (let k = 1; k <= n; k++) st.seats[(st.dealer + k) % n].cards.push(st.deck.shift()!);
  }
  st.seats[0].cards = sortHighToLow(st.seats[0].cards);
  st.notice = notices.length ? notices.join(' ') : `New hand · everyone paid the ${RULES.ante}-chip ante`;
  st.phase = 'bet1';
  st.round = 1;
  return startRound(st);
}

function startRound(st: GameState): GameState {
  st.fullBet = 0;
  st.raises = 0;
  st.staleLabels = true;
  for (const s of st.seats) {
    s.inRound = 0;
    s.acted = false;
  }
  if (st.seats.filter(canAct).length < 2) return endRound(st);
  st.toAct = nextToAct(st, st.dealer);
  return st;
}

function needsToAct(st: GameState, s: Seat) {
  return canAct(s) && (!s.acted || s.inRound < st.fullBet);
}

function nextToAct(st: GameState, after: number): number | null {
  const n = st.seats.length;
  for (let k = 1; k <= n; k++) {
    const j = (after + k) % n;
    if (needsToAct(st, st.seats[j])) return j;
  }
  return null;
}

export function legalActions(st: GameState, i: number): Action[] {
  if ((st.phase !== 'bet1' && st.phase !== 'bet2') || st.toAct !== i) return [];
  const s = st.seats[i];
  const b = betSize(st);
  const toCall = Math.max(0, st.fullBet - s.inRound);
  const out: Action[] = [];
  const allIn = (): Action => ({ type: 'allin', amount: s.chips, to: s.inRound + s.chips });
  const mayRaise = st.fullBet === 0 || (st.raises < RULES.maxRaises && !s.acted);
  if (toCall <= 0) {
    out.push({ type: 'check', amount: 0, to: s.inRound });
    if (st.fullBet === 0) out.push(s.chips > b ? { type: 'bet', amount: b, to: b } : allIn());
    else if (mayRaise) {
      const need = st.fullBet + b - s.inRound;
      out.push(s.chips > need ? { type: 'raise', amount: need, to: st.fullBet + b } : allIn());
    }
    return out;
  }
  out.push({ type: 'fold', amount: 0, to: s.inRound });
  if (s.chips <= toCall) {
    out.push(allIn());
    return out;
  }
  out.push({ type: 'call', amount: toCall, to: st.fullBet });
  if (mayRaise) {
    const target = st.fullBet + b;
    const need = target - s.inRound;
    out.push(s.chips > need ? { type: 'raise', amount: need, to: target } : allIn());
  }
  return out;
}

function clearStale(st: GameState) {
  if (!st.staleLabels) return;
  for (const s of st.seats) {
    if (s.folded) {
      s.label = 'Folded';
      s.labelKind = 'fold';
    } else if (s.allIn) {
      s.label = 'All in';
      s.labelKind = 'allin';
    } else {
      s.label = null;
      s.labelKind = null;
    }
  }
  st.staleLabels = false;
}

function reopen(st: GameState, except: number) {
  st.seats.forEach((s, j) => {
    if (j !== except) s.acted = false;
  });
}

export function act(prev: GameState, i: number, action: Action): GameState {
  const legal = legalActions(prev, i).find((a) => a.type === action.type);
  if (!legal) throw new Error(`${action.type} is not allowed now`);
  const st = clone(prev);
  clearStale(st);
  const s = st.seats[i];
  const b = betSize(st);
  const move = (amount: number) => {
    s.chips -= amount;
    s.inRound += amount;
    s.total += amount;
    st.pot += amount;
  };
  switch (legal.type) {
    case 'check':
      s.label = 'Checks';
      s.labelKind = 'neutral';
      break;
    case 'fold':
      s.folded = true;
      s.label = i === 0 ? 'Folded' : 'Folds';
      s.labelKind = 'fold';
      break;
    case 'call':
      move(legal.amount);
      s.label = `Calls ${legal.amount}`;
      s.labelKind = 'neutral';
      break;
    case 'bet':
      move(legal.amount);
      st.fullBet = s.inRound;
      reopen(st, i);
      s.label = `Bets ${legal.amount}`;
      s.labelKind = 'raise';
      break;
    case 'raise':
      move(legal.amount);
      st.fullBet = s.inRound;
      st.raises += 1;
      reopen(st, i);
      s.label = `Raises to ${s.inRound}`;
      s.labelKind = 'raise';
      break;
    case 'allin': {
      const amount = s.chips;
      move(amount);
      s.allIn = true;
      if (s.inRound > st.fullBet) {
        const full = st.fullBet === 0 ? s.inRound >= b : s.inRound >= st.fullBet + b;
        if (full) {
          if (st.fullBet > 0) st.raises += 1;
          reopen(st, i);
        }
        st.fullBet = s.inRound;
      }
      s.label = `All in ${amount}`;
      s.labelKind = 'allin';
      break;
    }
  }
  s.acted = true;
  return afterAction(st, i);
}

function afterAction(st: GameState, i: number): GameState {
  if (live(st).length === 1) return finishFold(st, live(st)[0]);
  const able = st.seats.filter(canAct);
  if (able.length <= 1 && able.every((s) => s.inRound >= st.fullBet)) return endRound(st);
  const next = nextToAct(st, i);
  if (next === null) return endRound(st);
  st.toAct = next;
  return st;
}

function endRound(st: GameState): GameState {
  st.toAct = null;
  if (st.phase === 'bet1') {
    st.phase = 'draw';
    st.toAct = nextDrawer(st, st.dealer);
    if (st.toAct === null) return startSecondRound(st);
    return st;
  }
  return showdown(st);
}

function startSecondRound(st: GameState): GameState {
  st.phase = 'bet2';
  st.round = 2;
  return startRound(st);
}

function nextDrawer(st: GameState, after: number): number | null {
  const n = st.seats.length;
  for (let k = 1; k <= n; k++) {
    const j = (after + k) % n;
    const s = st.seats[j];
    if (!s.folded && s.drew === null) return j;
  }
  return null;
}

/** Draw limit for a set of marked cards: 3, or 4 when a kept card is an ace. */
export function drawLimit(cards: Card[], marked: number[]): number {
  const keepsAce = cards.some((c, i) => c.rank === 14 && !marked.includes(i));
  return keepsAce ? RULES.maxDrawWithAce : RULES.maxDraw;
}

export function canDiscard(cards: Card[], marked: number[]): boolean {
  return marked.length <= drawLimit(cards, marked);
}

/** May the card at `index` be toggled? Unmarking is always allowed. */
export function canToggle(cards: Card[], marked: number[], index: number): boolean {
  if (marked.includes(index)) return true;
  return canDiscard(cards, [...marked, index]);
}

export function draw(prev: GameState, i: number, discard: number[]): GameState {
  if (prev.phase !== 'draw' || prev.toAct !== i) throw new Error('not this seat\'s draw');
  const unique = [...new Set(discard)].filter((k) => k >= 0 && k < 5);
  if (!canDiscard(prev.seats[i].cards, unique)) throw new Error('too many cards');
  const st = clone(prev);
  clearStale(st);
  const s = st.seats[i];
  for (const k of unique) s.cards[k] = st.deck.shift()!;
  s.drew = unique.length;
  s.label = unique.length ? `Draws ${unique.length}` : 'Stands pat';
  s.labelKind = 'neutral';
  const next = nextDrawer(st, i);
  if (next !== null) {
    st.toAct = next;
    return st;
  }
  st.staleLabels = true;
  return startSecondRound(st);
}

function nameOf(st: GameState, i: number) {
  return i === 0 ? 'You' : st.seats[i].name;
}
function fmt(n: number) {
  return n.toLocaleString('en-US');
}

function finishFold(st: GameState, winner: number): GameState {
  const amount = st.pot;
  const w = st.seats[winner];
  w.chips += amount;
  w.label = `Wins ${fmt(amount)}`;
  w.labelKind = 'win';
  const skipped = st.phase === 'bet1';
  st.result = {
    kind: 'fold',
    winners: [winner],
    headline: winner === 0 ? `You win ${fmt(amount)} chips` : `${w.name} wins ${fmt(amount)} chips`,
    detail: winner === 0 && skipped ? 'Everyone else folded · the draw is skipped, no cards are shown' : 'Everyone else folded · no cards are shown',
    pots: [{ label: 'Pot', amount, winners: [winner], shares: [amount] }],
    playerWon: winner === 0 ? amount : 0,
  };
  st.pot = 0;
  st.phase = 'over';
  st.toAct = null;
  st.staleLabels = false;
  return st;
}

function showdown(st: GameState): GameState {
  st.staleLabels = false;
  const n = st.seats.length;
  for (const s of st.seats) {
    if (!s.folded) {
      s.revealed = true;
      s.hand = evaluate(s.cards);
      s.label = s.hand.name;
      s.labelKind = 'neutral';
    }
  }
  const pots = buildPots(st.seats);
  const won = new Map<number, number>();
  const rows: ResultPot[] = [];
  let oddChipNote: string | undefined;
  pots.forEach((pot, k) => {
    const label = pots.length === 1 ? 'Pot' : k === 0 ? 'Main pot' : pots.length > 2 ? `Side pot ${k}` : 'Side pot';
    const eligible = pot.eligible.length ? pot.eligible : live(st);
    let best: number[] = [];
    for (const i of eligible) {
      if (!best.length) best = [i];
      else {
        const c = compareHands(st.seats[i].hand!, st.seats[best[0]].hand!);
        if (c > 0) best = [i];
        else if (c === 0) best.push(i);
      }
    }
    const shares = splitPot(pot.amount, best, st.dealer, n);
    if (best.length > 1 && pot.amount % best.length) {
      const first = [...shares.entries()].find(([, v]) => v > Math.floor(pot.amount / best.length))![0];
      oddChipNote = `The odd chip goes to ${first === 0 ? 'you' : st.seats[first].name}, the first winner after the dealer.`;
    }
    for (const [i, v] of shares) won.set(i, (won.get(i) || 0) + v);
    rows.push({
      label, amount: pot.amount, winners: best, shares: best.map((i) => shares.get(i)!),
      handName: eligible.length > 1 ? st.seats[best[0]].hand!.name : undefined, returned: eligible.length === 1 && k > 0,
    });
  });
  for (const [i, v] of won) {
    st.seats[i].chips += v;
  }
  // Labels: winners show what they won, everyone keeps the hand name under the cards.
  for (const [i, v] of won) {
    const s = st.seats[i];
    const onlySide = rows.every((r) => !r.winners.includes(i) || r.label !== 'Main pot' && r.label !== 'Pot') && rows.length > 1;
    const returnedOnly = rows.filter((r) => r.winners.includes(i)).every((r) => r.returned);
    s.labelKind = returnedOnly ? 'neutral' : 'win';
    s.label = returnedOnly ? `Gets back ${fmt(v)}` : onlySide ? `Wins side pot ${fmt(v)}` : `Wins ${fmt(v)}`;
  }
  const main = rows[0];
  const winners = main.winners;
  let headline: string;
  let detail: string;
  const others = live(st).filter((i) => !winners.includes(i));
  const theirHand = (i: number) => (i === 0 ? `your ${st.seats[0].hand!.name}` : `${st.seats[i].name}'s ${st.seats[i].hand!.category <= 1 ? st.seats[i].hand!.name : st.seats[i].hand!.short}`);
  const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
  if (winners.length > 1) {
    headline = `Split pot · ${fmt(main.amount)} chips`;
    const names = list(winners.map((i) => nameOf(st, i)));
    detail = `${names} both have ${st.seats[winners[0]].hand!.name}. Each wins ${fmt(main.shares[0])}.`;
    if (winners.length > 2) detail = detail.replace(' both ', ' all ');
  } else {
    const w = winners[0];
    const what = rows.length > 1 ? 'the main pot' : `${fmt(main.amount)} chips`;
    headline = w === 0 ? `You win ${what}` : `${st.seats[w].name} wins ${what}`;
    detail = others.length ? `${st.seats[w].hand!.name} beats ${list(others.map(theirHand))}` : `${st.seats[w].hand!.name}`;
  }
  st.result = { kind: 'showdown', winners, headline, detail, pots: rows, oddChipNote, playerWon: won.get(0) || 0 };
  st.pot = 0;
  st.phase = 'over';
  st.toAct = null;
  return st;
}

/** Leaving mid-hand: the chips already in the pot are lost; the rest of the balance is kept. */
export function chipsInPot(st: GameState): number {
  return st.phase === 'over' ? 0 : st.seats[0].total;
}
