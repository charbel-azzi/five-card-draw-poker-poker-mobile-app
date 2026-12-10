/** Hand flow controller: holds the table state, runs the opponents' turns after a pause, and stops while paused
 *  (Help or Settings open over the table). */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { decideAction, decideDraw, viewFor } from '../engine/ai';
import { act, Action, draw, GameState, newGame, playerNeedsRefill, refillPlayer, startHand } from '../engine/game';
import { makeSources } from './e2eHook';
import { thinkingPause } from './pacing';

export interface UseGame {
  state: GameState;
  thinking: number | null;
  needsRefill: boolean;
  justRefilled: boolean;
  playerAct: (a: Action) => void;
  playerDraw: (discard: number[]) => void;
  nextHand: () => void;
  refill: () => void;
}

export function useGame(opts: { opponents: number; balance: number; paused: boolean; animations: boolean; onBalance: (chips: number) => void; refilled?: boolean }): UseGame {
  const sources = useMemo(() => makeSources(), []);
  const [state, setState] = useState<GameState>(() => {
    const g = newGame(opts.opponents, opts.balance, sources.ai);
    return playerNeedsRefill(g) ? g : startHand(g, sources.shuffle);
  });
  const [needsRefill, setNeedsRefill] = useState(() => opts.balance < 10);
  const [justRefilled, setJustRefilled] = useState(!!opts.refilled);
  const [thinking, setThinking] = useState<number | null>(null);
  const onBalance = useRef(opts.onBalance);
  onBalance.current = opts.onBalance;

  // Save the balance whenever the player's chips change (ante, bets, payout, refill).
  const chips = state.seats[0].chips;
  useEffect(() => {
    onBalance.current(chips);
  }, [chips]);

  // Opponents' turns.
  useEffect(() => {
    const i = state.toAct;
    if (opts.paused || i === null || i === 0 || state.phase === 'over') {
      setThinking(null);
      return;
    }
    setThinking(i);
    const t = setTimeout(() => {
      setThinking(null);
      setState((st) => {
        if (st.toAct !== i) return st;
        if (st.phase === 'draw') return draw(st, i, decideDraw(st.seats[i].cards, sources.ai));
        return act(st, i, decideAction(viewFor(st, i), sources.ai));
      });
    }, thinkingPause(opts.animations, sources.ai));
    return () => clearTimeout(t);
  }, [state, opts.paused, opts.animations]);

  const playerAct = useCallback((a: Action) => setState((st) => (st.toAct === 0 ? act(st, 0, a) : st)), []);
  const playerDraw = useCallback((d: number[]) => setState((st) => (st.toAct === 0 && st.phase === 'draw' ? draw(st, 0, d) : st)), []);
  const nextHand = useCallback(() => {
    setJustRefilled(false);
    setState((st) => {
      if (playerNeedsRefill(st)) {
        setNeedsRefill(true);
        return st;
      }
      return startHand(st, sources.shuffle);
    });
  }, []);
  const refill = useCallback(() => {
    setNeedsRefill(false);
    setJustRefilled(true);
    setState((st) => startHand(refillPlayer(st), sources.shuffle));
  }, []);

  return { state, thinking, needsRefill, justRefilled, playerAct, playerDraw, nextHand, refill };
}
