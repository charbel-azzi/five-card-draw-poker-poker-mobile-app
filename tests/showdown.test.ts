import { describe, expect, it } from 'vitest';
import { parseCards } from '../src/engine/cards';
import { Category, compareHands, evaluate, HAND_TYPES } from '../src/engine/evaluate';
import { act, draw, GameState, legalActions } from '../src/engine/game';
import { buildPots, splitPot } from '../src/engine/pots';
import { game, withHands } from './helpers';

const ev = (s: string) => evaluate(parseCards(s));

describe('hand evaluation', () => {
  it('names every category', () => {
    expect(ev('As Ks Qs Js 10s').name).toBe('Royal Flush');
    expect(ev('9h 8h 7h 6h 5h').name).toBe('Straight Flush, Nine high');
    expect(ev('Qs Qh Qd Qc 7s').name).toBe('Four of a Kind, Queens');
    expect(ev('9s 9h 9d 4c 4s').name).toBe('Full House, Nines over Fours');
    expect(ev('Qd 9d 4d 6d Jd').name).toBe('Flush, Queen high');
    expect(ev('9c 8h 7s 6h 5d').name).toBe('Straight, Nine high');
    expect(ev('As 2d 3c 4h 5s').name).toBe('Straight, Five high');
    expect(ev('7s 7h 7d Kc 3s').name).toBe('Three of a Kind, Sevens');
    expect(ev('Ks Kh 5c 5s 2d').name).toBe('Two Pair, Kings and Fives');
    expect(ev('Js Jc 9h 6d 3h').name).toBe('Pair of Jacks');
    expect(ev('Ah Jc 8d 6s 3h').name).toBe('High Card, Ace');
  });
  it('Help examples evaluate to their own category', () => {
    for (const h of HAND_TYPES) expect(ev(h.example).category).toBe(h.category);
  });
  it('A-2-3-4-5 is the lowest straight', () => {
    expect(compareHands(ev('As 2d 3c 4h 5s'), ev('2s 3d 4c 5h 6s'))).toBeLessThan(0);
  });
  it('kickers break ties; suits never do', () => {
    expect(compareHands(ev('Js Jc As 6d 3h'), ev('Jh Jd Ks 6c 3s'))).toBeGreaterThan(0);
    expect(compareHands(ev('Ad Kc Qh Js 10h'), ev('As Kh Qc Jd 10s'))).toBe(0);
  });
  it('marks kickers as not scoring', () => {
    expect(ev('Ks Kh 5c 5s 2d').scoring).toEqual([true, true, true, true, false]);
    expect(ev('Ks Kh 5c 5s 2d').category).toBe(Category.TwoPair);
  });
});

describe('pots', () => {
  it('builds a main pot and a side pot from contributions', () => {
    const pots = buildPots([
      { total: 25, folded: false },
      { total: 60, folded: false },
      { total: 60, folded: false },
      { total: 10, folded: true },
    ]);
    expect(pots).toEqual([
      { amount: 85, eligible: [0, 1, 2] },
      { amount: 70, eligible: [1, 2] },
    ]);
  });
  it('gives the odd chip to the first winner clockwise after the dealer', () => {
    const s = splitPot(131, [0, 2], 1, 4);
    expect(s.get(2)).toBe(66);
    expect(s.get(0)).toBe(65);
  });
});

function toShowdown(st: GameState): GameState {
  while (st.phase !== 'over') {
    if (st.phase === 'draw') st = draw(st, st.toAct!, []);
    else st = act(st, st.toAct!, legalActions(st, st.toAct!).find((a) => a.type === 'check' || a.type === 'call')!);
  }
  return st;
}

describe('showdown', () => {
  it('pays the pot to the best hand and explains why', () => {
    let st = withHands(game(2), ['Qd 9d 4d 6d Jd', '9c 8h 7s 6h 5d', 'Ks Kh 5c 5s 2d']);
    st = toShowdown(st);
    expect(st.result!.headline).toBe('You win 30 chips');
    expect(st.result!.detail).toBe("Flush, Queen high beats Ben's Straight and Dev's Two Pair".replace('Ben', st.seats[1].name).replace('Dev', st.seats[2].name));
    expect(st.seats[0].chips).toBe(1020);
    expect(st.seats.every((s) => s.revealed)).toBe(true);
  });
  it('splits a tie', () => {
    let st = withHands(game(2), ['As Kh Qc Jd 10s', 'Ad Kc Qh Js 10h', 'Qs Qc 8h 8d 3h']);
    st = toShowdown(st);
    expect(st.result!.headline).toBe('Split pot · 30 chips');
    expect(st.seats[0].chips).toBe(1005);
    expect(st.seats[1].chips).toBe(1005);
  });
  it('an all-in player can only win what they matched', () => {
    let st = withHands(game(2, 15), ['7s 7h 7d Kc 3s', 'Ks Kh 5c 5s 2d', 'Js Jc 9h 6d 3h']);
    // seat 1 bets 10, seat 2 calls, player (5 left) goes all in for 5
    const pick = (t: string) => legalActions(st, st.toAct!).find((a) => a.type === t)!;
    st = act(st, st.toAct!, pick('bet'));
    st = act(st, st.toAct!, pick('call'));
    st = act(st, 0, pick('allin'));
    st = toShowdown(st);
    expect(st.result!.pots.map((p) => p.amount)).toEqual([45, 10]);
    expect(st.seats[0].chips).toBe(45);
    expect(st.result!.headline).toBe('You win the main pot');
    expect(st.seats[1].chips).toBe(980 + 10);
  });
});
