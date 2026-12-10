import { describe, expect, it } from 'vitest';
import { parseCards } from '../src/engine/cards';
import { newDeck, shuffle } from '../src/engine/deck';
import { act, canToggle, draw, legalActions, newGame, startHand } from '../src/engine/game';
import { fromWords } from '../src/engine/random';
import { game, rng } from './helpers';

describe('ante and deal', () => {
  it('everyone pays the 10-chip ante and gets five different cards', () => {
    const st = game(3);
    expect(st.pot).toBe(40);
    expect(st.seats.map((s) => s.chips)).toEqual([990, 990, 990, 990]);
    const all = st.seats.flatMap((s) => s.cards.map((c) => c.rank + c.suit));
    expect(all).toHaveLength(20);
    expect(new Set(all).size).toBe(20);
    expect(st.deck).toHaveLength(32);
    expect(st.notice).toBe('New hand · everyone paid the 10-chip ante');
  });
  it('the player deals first, then the button moves clockwise', () => {
    const st = game(2);
    expect(st.dealer).toBe(0);
    const over = { ...st, phase: 'over' as const };
    expect(startHand(over, rng(3)).dealer).toBe(1);
  });
  it('seats exactly the chosen number of opponents', () => {
    for (const n of [1, 2, 3, 4]) expect(newGame(n, 1000, rng()).seats).toHaveLength(n + 1);
  });
  it('an opponent below the ante is replaced by a new player with 1,000 chips', () => {
    const g = newGame(2, 1000, rng());
    g.seats[1] = { ...g.seats[1], chips: 4 };
    const st = startHand(g, rng(2));
    expect(st.seats[1].isNew).toBe(true);
    expect(st.seats[1].chips).toBe(990);
    expect(st.notice).toMatch(/ran out of chips and left/);
  });
  it('with exactly 10 chips the player plays the hand all in', () => {
    const st = game(2, 10);
    expect(st.seats[0].allIn).toBe(true);
    expect(st.seats[0].chips).toBe(0);
  });
});

describe('secure shuffle', () => {
  it('rejection sampling never returns out of range and has no modulo bias', () => {
    let x = 0xfffffff0; // values above the limit must be rejected
    const src = fromWords(() => (x = (x + 0x9e3779b9) >>> 0));
    const counts = [0, 0, 0];
    for (let i = 0; i < 30000; i++) counts[src.int(3)]++;
    for (const c of counts) expect(c).toBeGreaterThan(9000);
  });
  it('is a permutation of the deck', () => {
    const d = shuffle(newDeck(), rng(42));
    expect(new Set(d.map((c) => c.rank + c.suit)).size).toBe(52);
  });
});

describe('draw', () => {
  const noAce = parseCards('Qd 9d Kc 6d 2s');
  const ace = parseCards('As 8c 5h 3c 2d');
  it('allows up to 3 cards', () => {
    expect(canToggle(noAce, [0, 1], 2)).toBe(true);
    expect(canToggle(noAce, [0, 1, 2], 3)).toBe(false);
  });
  it('allows 4 when an ace is kept, and marking the ace counts', () => {
    expect(canToggle(ace, [1, 2, 3], 4)).toBe(true);
    expect(canToggle(ace, [1, 2, 3], 0)).toBe(false);
  });
  it('replaces the marked cards in place from the deck, in order', () => {
    let st = game(1);
    // play round 1 by checking until the draw
    while (st.phase === 'bet1') st = act(st, st.toAct!, legalActions(st, st.toAct!).find((a) => a.type === 'check')!);
    expect(st.phase).toBe('draw');
    const i = st.toAct!;
    const top = st.deck.slice(0, 2);
    const before = st.seats[i].cards;
    const after = draw(st, i, [1, 3]);
    expect(after.seats[i].cards[1]).toEqual(top[0]);
    expect(after.seats[i].cards[3]).toEqual(top[1]);
    expect(after.seats[i].cards[0]).toEqual(before[0]);
    expect(after.seats[i].label).toBe('Draws 2');
    expect(() => draw(st, i, [0, 1, 2, 3])).toThrow();
  });
});
