export interface PotSeat {
  /** Chips put in during the whole hand (ante + both rounds). */
  total: number;
  folded: boolean;
}
export interface Pot {
  amount: number;
  /** Seats that can win it (not folded and matched this level). */
  eligible: number[];
}

/** One main pot and one side pot per all-in level, from each seat's total contribution. Chips a folded seat put in
 *  above every live seat's level join the last pot. */
export function buildPots(seats: PotSeat[]): Pot[] {
  const live = seats.filter((s) => !s.folded);
  const levels = [...new Set(live.map((s) => s.total))].filter((l) => l > 0).sort((a, b) => a - b);
  const pots: Pot[] = [];
  let prev = 0;
  for (const level of levels) {
    const amount = seats.reduce((sum, s) => sum + Math.max(0, Math.min(s.total, level) - Math.min(s.total, prev)), 0);
    const eligible = seats.map((s, i) => (!s.folded && s.total >= level ? i : -1)).filter((i) => i >= 0);
    if (amount > 0) pots.push({ amount, eligible });
    prev = level;
  }
  const rest = seats.reduce((sum, s) => sum + Math.max(0, s.total - prev), 0);
  if (rest > 0) {
    if (pots.length) pots[pots.length - 1].amount += rest;
    else pots.push({ amount: rest, eligible: [] });
  }
  return pots;
}

/** Split a pot between winners. Odd chips go one at a time from the first winner clockwise after the dealer. */
export function splitPot(amount: number, winners: number[], dealer: number, seatCount: number): Map<number, number> {
  const order = winners.slice().sort((a, b) => ((a - dealer - 1 + seatCount) % seatCount) - ((b - dealer - 1 + seatCount) % seatCount));
  const share = Math.floor(amount / winners.length);
  let odd = amount - share * winners.length;
  const out = new Map<number, number>();
  for (const w of order) {
    out.set(w, share + (odd > 0 ? 1 : 0));
    if (odd > 0) odd--;
  }
  return out;
}
