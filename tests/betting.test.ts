import { describe, expect, it } from 'vitest';
import { act, Action, draw, GameState, legalActions } from '../src/engine/game';
import { game } from './helpers';

const types = (st: GameState) => legalActions(st, st.toAct!).map((a) => `${a.type}:${a.amount}`);
const doAct = (st: GameState, type: Action['type']) => act(st, st.toAct!, legalActions(st, st.toAct!).find((a) => a.type === type)!);

describe('betting rounds', () => {
  it('nobody has bet: Check or Bet 10 (no Fold)', () => {
    const st = game(3);
    expect(st.toAct).toBe(1); // left of the dealer (the player)
    expect(types(st)).toEqual(['check:0', 'bet:10']);
  });
  it('facing a bet: Fold, Call 10, Raise to 20', () => {
    const st = doAct(game(3), 'bet');
    expect(st.seats[1].label).toBe('Bets 10');
    expect(types(st)).toEqual(['fold:0', 'call:10', 'raise:20']);
  });
  it('after 3 raises, Raise disappears', () => {
    let st = doAct(game(3), 'bet');
    st = doAct(st, 'raise');
    st = doAct(st, 'raise');
    st = doAct(st, 'raise');
    expect(st.raises).toBe(3);
    expect(types(st).map((t) => t.split(':')[0])).toEqual(['fold', 'call']);
  });
  it('a short stack sees Fold and All in with the amount', () => {
    let st = game(2);
    st = { ...st, seats: st.seats.map((s, i) => (i === 0 ? { ...s, chips: 5 } : s)) };
    st = doAct(st, 'bet'); // seat 1 bets 10
    st = doAct(st, 'call'); // seat 2 calls
    expect(st.toAct).toBe(0);
    expect(types(st)).toEqual(['fold:0', 'allin:5']);
  });
  it('a short all-in does not reopen betting', () => {
    let st = game(2);
    st = { ...st, seats: st.seats.map((s, i) => (i === 0 ? { ...s, chips: 15 } : s)) };
    st = doAct(st, 'bet'); // 1 bets 10
    st = doAct(st, 'call'); // 2 calls 10
    st = doAct(st, 'allin'); // player all in 15: short of a full raise to 20
    expect(st.fullBet).toBe(15);
    expect(st.raises).toBe(0);
    expect(types(st)).toEqual(['fold:0', 'call:5']);
  });
  it('everyone else folds: the last player takes the pot without a showdown, draw skipped', () => {
    let st = doAct(game(2), 'bet'); // seat 1 bets
    st = doAct(st, 'fold'); // seat 2
    st = doAct(st, 'fold'); // player
    expect(st.phase).toBe('over');
    expect(st.result!.kind).toBe('fold');
    expect(st.result!.headline).toMatch(/wins 40 chips/);
    expect(st.seats[1].chips).toBe(1020); // 990 - 10 bet + 40 pot
    expect(st.seats.every((s) => !s.revealed)).toBe(true);
  });
  it('round 2 bets are 20 and labels of round 1 are cleared at the first action', () => {
    let st = game(1);
    while (st.phase === 'bet1') st = doAct(st, 'check');
    while (st.phase === 'draw') st = draw(st, st.toAct!, []);
    expect(st.phase).toBe('bet2');
    expect(types(st)).toEqual(['check:0', 'bet:20']);
    st = doAct(st, 'check');
    expect(st.seats.filter((s) => s.label === 'Stands pat')).toHaveLength(0);
    expect(st.seats.filter((s) => s.label === 'Checks')).toHaveLength(1);
  });
  it('chips are conserved', () => {
    let st = doAct(game(4), 'bet');
    st = doAct(st, 'raise');
    st = doAct(st, 'call');
    const total = st.seats.reduce((a, s) => a + s.chips, 0) + st.pot;
    expect(total).toBe(5000);
  });
});
