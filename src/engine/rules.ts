/** House rules. Every number shown to the player (Help, hints, buttons) is read from here. */
export const RULES = Object.freeze({
  startingChips: 1000,
  ante: 10,
  smallBet: 10, // bet size in round 1 (before the draw)
  bigBet: 20, // bet size in round 2 (after the draw)
  maxRaises: 3, // per round; the opening bet is not a raise
  maxDraw: 3,
  maxDrawWithAce: 4, // when an ace is kept
  minOpponents: 1,
  maxOpponents: 4,
  defaultOpponents: 3,
});

export const STARTING_BALANCE = RULES.startingChips;

export function betSizeFor(round: 1 | 2): number {
  return round === 1 ? RULES.smallBet : RULES.bigBet;
}
