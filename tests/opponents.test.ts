import { describe, expect, it } from 'vitest';
import { decideAction, decideDraw, viewFor } from '../src/engine/ai';
import { parseCards } from '../src/engine/cards';
import { act, draw, legalActions } from '../src/engine/game';
import { game, rng } from './helpers';

describe('computer opponents', () => {
  it('only see their own cards and public information', () => {
    const st = game(3);
    const v = viewFor(st, 1);
    expect(v.cards).toEqual(st.seats[1].cards);
    expect(JSON.stringify(v)).not.toContain(JSON.stringify(st.seats[0].cards[0]));
    expect(Object.isFrozen(v)).toBe(true);
    expect((v as any).deck).toBeUndefined();
  });
  it('always pick a legal action, over many seeded hands', () => {
    for (let seed = 1; seed < 150; seed++) {
      let st = game(4, 1000, seed);
      const r = rng(seed * 13);
      let guard = 0;
      while (st.phase !== 'over' && guard++ < 200) {
        const i = st.toAct!;
        if (st.phase === 'draw') {
          const d = decideDraw(st.seats[i].cards, r);
          st = draw(st, i, d);
        } else {
          const a = decideAction(viewFor(st, i), r);
          expect(legalActions(st, i).some((l) => l.type === a.type)).toBe(true);
          st = act(st, i, a);
        }
      }
      expect(st.phase).toBe('over');
      expect(st.seats.reduce((a, s) => a + s.chips, 0)).toBe(5000);
    }
  });
  it('draw sensibly', () => {
    expect(decideDraw(parseCards('9c 8h 7s 6h 5d'), rng())).toEqual([]);
    expect(decideDraw(parseCards('Ks Kh 5c 5s 2d'), rng())).toEqual([4]);
    expect(decideDraw(parseCards('Js Jc 9h 6d 3h'), rng())).toEqual([2, 3, 4]);
    expect(decideDraw(parseCards('As 8c 5h 3c 2d'), rng(5)).length).toBeLessThanOrEqual(4);
    expect(decideDraw(parseCards('Kd 9c 6h 4s 2c'), rng(5)).sort()).toEqual([2, 3, 4]);
  });
});
