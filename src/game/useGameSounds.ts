import { useEffect, useRef } from 'react';
import { GameState } from '../engine/game';
import { play } from '../services/sound';

/** Plays the deal, chip, check and win sounds from state changes. */
export function useGameSounds(state: GameState) {
  const prev = useRef<GameState | null>(null);
  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    if (!p) return play('deal');
    if (state.handNo !== p.handNo) return play('deal');
    if (state.phase === 'over' && p.phase !== 'over') {
      if (state.result?.playerWon) play('win');
      else play('chip');
      return;
    }
    if (state.pot > p.pot) return play('chip');
    const changed = state.seats.find((s, i) => s.label !== p.seats[i].label);
    if (changed?.label === 'Checks') play('check');
    else if (changed?.label?.startsWith('Draws')) play('deal');
  }, [state]);
}
